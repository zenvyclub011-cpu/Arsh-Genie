"""StudyGenie backend — FastAPI + MongoDB + Claude + ElevenLabs."""
from fastapi import FastAPI, APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import logging
import uuid
from pathlib import Path
from datetime import datetime, timezone
from typing import List, Optional, Literal
from pydantic import BaseModel, EmailStr, Field

from auth import (
    hash_password, verify_password, create_token, get_current_user_id,
)
from ai_service import generate_study_pack
from voice_service import synthesize_speech
from pdf_service import build_notes_pdf

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# MongoDB
mongo_url = os.environ["MONGO_URL"]
mongo = AsyncIOMotorClient(mongo_url)
db = mongo[os.environ["DB_NAME"]]

app = FastAPI(title="StudyGenie API")
api = APIRouter(prefix="/api")

logger = logging.getLogger("studygenie")
logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")


# ---------- Models ----------
class SignupReq(BaseModel):
    name: str
    email: EmailStr
    mobile: str
    password: str = Field(min_length=6)


class LoginReq(BaseModel):
    email: EmailStr
    password: str


class OnboardReq(BaseModel):
    grade: str
    subjects: List[str]


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    mobile: str
    grade: Optional[str] = None
    subjects: List[str] = []
    onboarded: bool = False
    streak: int = 0


class AuthResponse(BaseModel):
    token: str
    user: UserOut


class ChapterCreate(BaseModel):
    title: Optional[str] = None
    text: str = Field(min_length=20)


class Question(BaseModel):
    type: Literal["mcq", "short"]
    question: str
    options: Optional[List[str]] = None
    answer: str
    explanation: str


class LevelBank(BaseModel):
    starter: List[Question] = []
    genius: List[Question] = []
    thinker: List[Question] = []


class LevelProgress(BaseModel):
    starter: dict = Field(default_factory=lambda: {"passed": False, "best_score": 0, "attempts": 0})
    genius: dict = Field(default_factory=lambda: {"passed": False, "best_score": 0, "attempts": 0})
    thinker: dict = Field(default_factory=lambda: {"passed": False, "best_score": 0, "attempts": 0})


class ChapterSummary(BaseModel):
    id: str
    title: str
    created_at: str
    source: str


class ChapterFull(BaseModel):
    id: str
    title: str
    created_at: str
    source: str
    notes_markdown: str
    explanation_en: str
    explanation_hi: str
    questions: List[Question]  # = learn_questions (backward-compatible alias)
    levels: LevelBank = Field(default_factory=LevelBank)
    exam_questions: List[Question] = []
    level_progress: LevelProgress = Field(default_factory=LevelProgress)
    public_token: Optional[str] = None
    audio_en: Optional[str] = None
    audio_hi: Optional[str] = None


class PublicChapter(BaseModel):
    id: str
    title: str
    created_at: str
    source: str
    notes_markdown: str
    explanation_en: str
    explanation_hi: str
    audio_en: Optional[str] = None
    audio_hi: Optional[str] = None


class TtsReq(BaseModel):
    lang: Literal["en", "hi"]


class LevelSubmitReq(BaseModel):
    level: Literal["starter", "genius", "thinker"]
    score: int
    total: int
    passed: bool


# ---------- Helpers ----------
async def _user_doc(user_id: str) -> dict:
    doc = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="User not found")
    return doc


def _user_out(doc: dict) -> UserOut:
    return UserOut(
        id=doc["id"], name=doc["name"], email=doc["email"], mobile=doc["mobile"],
        grade=doc.get("grade"), subjects=doc.get("subjects", []),
        onboarded=bool(doc.get("onboarded")), streak=int(doc.get("streak", 0)),
    )


# ---------- Auth Routes ----------
@api.post("/auth/signup", response_model=AuthResponse)
async def signup(body: SignupReq):
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    uid = str(uuid.uuid4())
    doc = {
        "id": uid,
        "name": body.name.strip(),
        "email": body.email.lower(),
        "mobile": body.mobile.strip(),
        "password_hash": hash_password(body.password),
        "grade": None,
        "subjects": [],
        "onboarded": False,
        "streak": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    token = create_token(uid)
    return AuthResponse(token=token, user=_user_out(doc))


@api.post("/auth/login", response_model=AuthResponse)
async def login(body: LoginReq):
    doc = await db.users.find_one({"email": body.email.lower()})
    if not doc or not verify_password(body.password, doc.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(doc["id"])
    return AuthResponse(token=token, user=_user_out(doc))


@api.get("/auth/me", response_model=UserOut)
async def me(uid: str = Depends(get_current_user_id)):
    return _user_out(await _user_doc(uid))


@api.post("/auth/onboard", response_model=UserOut)
async def onboard(body: OnboardReq, uid: str = Depends(get_current_user_id)):
    await db.users.update_one(
        {"id": uid},
        {"$set": {"grade": body.grade, "subjects": body.subjects, "onboarded": True}},
    )
    return _user_out(await _user_doc(uid))


@api.post("/auth/streak-ping", response_model=UserOut)
async def streak_ping(uid: str = Depends(get_current_user_id)):
    """Increment the user's daily streak.
    Called by the frontend on dashboard load / chapter creation."""
    doc = await _user_doc(uid)
    today = datetime.now(timezone.utc).date().isoformat()
    last = doc.get("last_study_date")
    streak = int(doc.get("streak", 0))

    if last == today:
        new_streak = streak  # already counted today
    else:
        try:
            last_date = datetime.fromisoformat(last).date() if last else None
        except Exception:
            last_date = None
        if last_date and (datetime.now(timezone.utc).date() - last_date).days == 1:
            new_streak = streak + 1
        else:
            new_streak = 1

    await db.users.update_one(
        {"id": uid},
        {"$set": {"streak": new_streak, "last_study_date": today}},
    )
    return _user_out(await _user_doc(uid))


# ---------- Chapter Routes ----------
def _extract_pdf_text(content: bytes) -> str:
    from PyPDF2 import PdfReader
    reader = PdfReader(io.BytesIO(content))
    parts = []
    for page in reader.pages:
        try:
            parts.append(page.extract_text() or "")
        except Exception:
            continue
    return "\n".join(parts).strip()


@api.post("/chapters/upload-pdf", response_model=ChapterFull)
async def upload_pdf(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    uid: str = Depends(get_current_user_id),
):
    content = await file.read()
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")
    text = _extract_pdf_text(content)
    if len(text) < 30:
        raise HTTPException(
            status_code=400,
            detail="Could not extract text from PDF. Try pasting the chapter text instead.",
        )
    return await _create_chapter(uid, title or file.filename.rsplit(".", 1)[0], text, "pdf")


@api.post("/chapters", response_model=ChapterFull)
async def create_chapter(body: ChapterCreate, uid: str = Depends(get_current_user_id)):
    return await _create_chapter(uid, body.title, body.text, "text")


async def _create_chapter(uid: str, fallback_title: Optional[str], text: str, source: str) -> ChapterFull:
    try:
        pack = await generate_study_pack(text)
    except Exception as e:
        logger.exception("AI generation failed")
        raise HTTPException(status_code=500, detail=f"AI generation failed: {e}")

    # Support both new schema (learn_questions) and legacy (questions)
    learn = pack.get("learn_questions") or pack.get("questions") or []
    levels_raw = pack.get("levels") or {}
    levels = {
        "starter": levels_raw.get("starter", []) or [],
        "genius": levels_raw.get("genius", []) or [],
        "thinker": levels_raw.get("thinker", []) or [],
    }

    cid = str(uuid.uuid4())
    doc = {
        "id": cid,
        "user_id": uid,
        "title": (pack.get("title") or fallback_title or "Study Chapter").strip(),
        "source": source,
        "raw_text": text[:25000],
        "notes_markdown": pack.get("notes_markdown", ""),
        "explanation_en": pack.get("explanation_en", ""),
        "explanation_hi": pack.get("explanation_hi", ""),
        "questions": learn,
        "levels": levels,
        "exam_questions": pack.get("exam_questions") or [],
        "level_progress": {
            "starter": {"passed": False, "best_score": 0, "attempts": 0},
            "genius": {"passed": False, "best_score": 0, "attempts": 0},
            "thinker": {"passed": False, "best_score": 0, "attempts": 0},
        },
        "audio_en": None,
        "audio_hi": None,
        "public_token": uuid.uuid4().hex[:12],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.chapters.insert_one(doc)
    return _chapter_out(doc)


def _safe_questions(arr) -> List[Question]:
    out = []
    for q in arr or []:
        if not isinstance(q, dict):
            continue
        try:
            out.append(Question(**q))
        except Exception:
            continue
    return out


def _chapter_out(doc: dict) -> ChapterFull:
    levels_raw = doc.get("levels") or {}
    levels = LevelBank(
        starter=_safe_questions(levels_raw.get("starter")),
        genius=_safe_questions(levels_raw.get("genius")),
        thinker=_safe_questions(levels_raw.get("thinker")),
    )
    lp_raw = doc.get("level_progress") or {}
    level_progress = LevelProgress(
        starter=lp_raw.get("starter") or {"passed": False, "best_score": 0, "attempts": 0},
        genius=lp_raw.get("genius") or {"passed": False, "best_score": 0, "attempts": 0},
        thinker=lp_raw.get("thinker") or {"passed": False, "best_score": 0, "attempts": 0},
    )
    return ChapterFull(
        id=doc["id"], title=doc["title"], created_at=doc["created_at"],
        source=doc.get("source", "text"),
        notes_markdown=doc.get("notes_markdown", ""),
        explanation_en=doc.get("explanation_en", ""),
        explanation_hi=doc.get("explanation_hi", ""),
        questions=_safe_questions(doc.get("questions")),
        levels=levels,
        exam_questions=_safe_questions(doc.get("exam_questions")),
        level_progress=level_progress,
        public_token=doc.get("public_token"),
        audio_en=doc.get("audio_en"), audio_hi=doc.get("audio_hi"),
    )


@api.get("/chapters", response_model=List[ChapterSummary])
async def list_chapters(uid: str = Depends(get_current_user_id)):
    cursor = db.chapters.find(
        {"user_id": uid},
        {"_id": 0, "id": 1, "title": 1, "created_at": 1, "source": 1},
    ).sort("created_at", -1)
    docs = await cursor.to_list(length=100)
    return [ChapterSummary(**d) for d in docs]


@api.get("/chapters/{cid}", response_model=ChapterFull)
async def get_chapter(cid: str, uid: str = Depends(get_current_user_id)):
    doc = await db.chapters.find_one({"id": cid, "user_id": uid}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Chapter not found")
    # Backfill public_token for older chapters so share works
    if not doc.get("public_token"):
        token = uuid.uuid4().hex[:12]
        await db.chapters.update_one({"id": cid}, {"$set": {"public_token": token}})
        doc["public_token"] = token
    return _chapter_out(doc)


# ---------- Public share (no auth) ----------
@api.get("/public/chapters/{cid}", response_model=PublicChapter)
async def public_chapter(cid: str, t: str):
    doc = await db.chapters.find_one({"id": cid, "public_token": t}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    return PublicChapter(
        id=doc["id"], title=doc["title"], created_at=doc["created_at"],
        source=doc.get("source", "text"),
        notes_markdown=doc.get("notes_markdown", ""),
        explanation_en=doc.get("explanation_en", ""),
        explanation_hi=doc.get("explanation_hi", ""),
        audio_en=doc.get("audio_en"), audio_hi=doc.get("audio_hi"),
    )


@api.delete("/chapters/{cid}")
async def delete_chapter(cid: str, uid: str = Depends(get_current_user_id)):
    res = await db.chapters.delete_one({"id": cid, "user_id": uid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Chapter not found")
    return {"ok": True}


@api.post("/chapters/{cid}/level-progress", response_model=ChapterFull)
async def save_level_progress(cid: str, body: LevelSubmitReq, uid: str = Depends(get_current_user_id)):
    doc = await db.chapters.find_one({"id": cid, "user_id": uid}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Chapter not found")
    lp = doc.get("level_progress") or {}
    current = lp.get(body.level) or {"passed": False, "best_score": 0, "attempts": 0}
    pct = int(round((body.score / body.total) * 100)) if body.total else 0
    new_state = {
        "passed": bool(current.get("passed") or body.passed),
        "best_score": max(int(current.get("best_score", 0)), pct),
        "attempts": int(current.get("attempts", 0)) + 1,
    }
    await db.chapters.update_one(
        {"id": cid},
        {"$set": {f"level_progress.{body.level}": new_state}},
    )
    doc["level_progress"] = {**lp, body.level: new_state}
    return _chapter_out(doc)


# ---------- Voice ----------
@api.post("/chapters/{cid}/voice")
async def chapter_voice(cid: str, body: TtsReq, uid: str = Depends(get_current_user_id)):
    doc = await db.chapters.find_one({"id": cid, "user_id": uid}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Chapter not found")
    cached_key = "audio_en" if body.lang == "en" else "audio_hi"
    if doc.get(cached_key):
        return {"audio": doc[cached_key], "cached": True}
    text = doc.get("explanation_en" if body.lang == "en" else "explanation_hi", "")
    if not text:
        raise HTTPException(status_code=400, detail="No explanation text available")
    try:
        audio_url = synthesize_speech(text, lang=body.lang)
    except Exception as e:
        logger.exception("TTS failed")
        raise HTTPException(status_code=500, detail=f"Voice generation failed: {e}")
    await db.chapters.update_one({"id": cid}, {"$set": {cached_key: audio_url}})
    return {"audio": audio_url, "cached": False}


# ---------- PDF download ----------
@api.get("/chapters/{cid}/pdf")
async def chapter_pdf(cid: str, uid: str = Depends(get_current_user_id)):
    doc = await db.chapters.find_one({"id": cid, "user_id": uid}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Chapter not found")
    pdf_bytes = build_notes_pdf(doc.get("title", "Study Notes"), doc.get("notes_markdown", ""))
    safe_name = "".join(ch if ch.isalnum() else "-" for ch in doc.get("title", "notes"))[:40]
    return Response(
        pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="StudyGenie-{safe_name}.pdf"'},
    )


@api.get("/health")
async def health():
    return {"status": "ok"}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown():
    mongo.close()
