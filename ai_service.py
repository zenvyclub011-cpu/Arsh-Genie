"""Generate study materials with Gemini 3 Flash via Emergent LLM key."""
import os
import json
import re
import random
import hashlib  # noqa: F401 (used below via sha256 alias)
import uuid
from pathlib import Path
from dotenv import load_dotenv
from emergentintegrations.llm.chat import LlmChat, UserMessage

load_dotenv(Path(__file__).parent / ".env")

SYSTEM_PROMPT = """You are StudyGenie, an expert educational AI for school students.
Given a chapter (text), you produce a structured JSON study pack.

Always respond with ONLY valid minified JSON (no markdown fences, no commentary).
The JSON object must have exactly these keys:

{
  "title": "short chapter title (5-10 words)",
  "notes_markdown": "Detailed but digestible markdown notes (aim ~500-700 words). Structure it with multiple ## sub-topic headings, each followed by 3-6 bullet points using - . Use **bold** for key terms and definitions. After the main content, include a '## Examples' section with 3 simple, relatable real-life examples that a school student can immediately understand. Finish with a '## Quick Recap' section of 4-6 one-line takeaways. Language must be easy and student-friendly.",
  "explanation_en": "Friendly teacher-style spoken explanation in clear English (300-450 words). Conversational and warm, like a favourite teacher. Suitable for text-to-speech (avoid markdown/lists).",
  "explanation_hi": "Friendly teacher-style spoken explanation in Hindi (Devanagari script, 300-450 words). Conversational tone. Suitable for TTS.",
  "learn_questions": [
    // exactly 12 items: 7 MCQ + 5 short-answer. Practice set — mixed difficulty, concept-based, some "why / how" reasoning.
    {"type":"mcq","question":"...","options":["A","B","C","D"],"answer":"exact text of correct option","explanation":"1-2 line explanation"},
    {"type":"short","question":"...","answer":"ideal short answer (1-3 sentences)","explanation":"what makes a complete answer"}
  ],
  "levels": {
    "starter": [
      // exactly 8 MCQs, STARTER = BASIC CONCEPTS (direct recall, definitions, simple identification)
      {"type":"mcq","question":"...","options":["A","B","C","D"],"answer":"...","explanation":"..."}
    ],
    "genius": [
      // exactly 10 MCQs, GENIUS = APPLICATION (apply the concept to a scenario, connect two ideas, pick the correct example)
      {"type":"mcq","question":"...","options":["A","B","C","D"],"answer":"...","explanation":"..."}
    ],
    "thinker": [
      // exactly 10 MCQs, THINKER = ANALYTICAL / PROBLEM SOLVING (reason why, what-if scenarios, multi-step inference, trick elimination)
      {"type":"mcq","question":"...","options":["A","B","C","D"],"answer":"...","explanation":"..."}
    ]
  },
  "exam_questions": [
    // exactly 15 MCQs for a mock exam. Mix of easy/medium/hard including at least 4 analytical items.
    {"type":"mcq","question":"...","options":["A","B","C","D"],"answer":"...","explanation":"..."}
  ]
}

=== CRITICAL UNIQUENESS RULES ===
1. NO question may be repeated or near-duplicated across the 5 sets (learn_questions, levels.starter, levels.genius, levels.thinker, exam_questions).
2. If the same underlying fact must be covered in two sets, REPHRASE it completely and test a different angle (cause vs effect, example vs definition, identification vs comparison).
3. Shuffle the order of options per question — the correct answer should NOT always be option A.
4. Each MCQ's "answer" must be EXACTLY one of its "options" (character-for-character).
5. Keep explanations to 1-2 lines, concept-focused, no fluff.
6. Difficulty must clearly increase from Starter → Genius → Thinker.
"""


def _extract_json(text: str) -> dict:
    text = text.strip()
    # remove ```json fences if present
    text = re.sub(r"^```(?:json)?", "", text).strip()
    text = re.sub(r"```$", "", text).strip()
    # find first { ... last }
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1:
        text = text[start : end + 1]
    return json.loads(text)


def _qkey(q: dict) -> str:
    """Normalised fingerprint for dedup — lowercased question text (SHA-256)."""
    s = (q.get("question") or "").strip().lower()
    s = re.sub(r"\s+", " ", s)
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def _shuffle_mcq_options(q: dict) -> dict:
    """Shuffle options so the correct answer isn't always at the same index."""
    if q.get("type") != "mcq":
        return q
    opts = list(q.get("options") or [])
    if len(opts) < 2:
        return q
    ans = q.get("answer")
    random.shuffle(opts)
    q["options"] = opts
    # keep answer text identical (exact match was guaranteed by prompt)
    q["answer"] = ans
    return q


def _dedupe_and_shuffle(pack: dict) -> dict:
    """Remove cross-set duplicates and shuffle MCQ options + order.

    Priority order when a duplicate is found: learn > starter > genius > thinker > exam.
    A duplicate in a lower-priority set is dropped so every question is globally unique.
    """
    seen: set[str] = set()
    order = [
        ("learn_questions", pack.get("learn_questions") or []),
        ("starter", (pack.get("levels") or {}).get("starter") or []),
        ("genius", (pack.get("levels") or {}).get("genius") or []),
        ("thinker", (pack.get("levels") or {}).get("thinker") or []),
        ("exam_questions", pack.get("exam_questions") or []),
    ]
    cleaned: dict[str, list] = {}
    for name, arr in order:
        keep = []
        for q in arr:
            if not isinstance(q, dict):
                continue
            k = _qkey(q)
            if not k or k in seen:
                continue
            seen.add(k)
            keep.append(_shuffle_mcq_options(q))
        random.shuffle(keep)
        cleaned[name] = keep

    pack["learn_questions"] = cleaned["learn_questions"]
    pack.setdefault("levels", {})
    pack["levels"]["starter"] = cleaned["starter"]
    pack["levels"]["genius"] = cleaned["genius"]
    pack["levels"]["thinker"] = cleaned["thinker"]
    pack["exam_questions"] = cleaned["exam_questions"]
    return pack


async def generate_study_pack(chapter_text: str) -> dict:
    """Send chapter text to Gemini 3 Flash and return parsed study pack.
    Retries up to 3 times on transient upstream errors (502/503/timeout)."""
    import asyncio
    api_key = os.environ.get("EMERGENT_LLM_KEY", "")

    # Truncate long texts to keep prompt within reasonable size
    excerpt = chapter_text.strip()
    if len(excerpt) > 18000:
        excerpt = excerpt[:18000]

    last_err: Exception | None = None
    for attempt in range(3):
        try:
            chat = LlmChat(
                api_key=api_key,
                session_id=f"studygenie-{uuid.uuid4()}",
                system_message=SYSTEM_PROMPT,
            ).with_model("gemini", "gemini-3-flash-preview")

            user_msg = UserMessage(
                text=f"Chapter content:\n\n{excerpt}\n\nReturn the JSON study pack now."
            )
            response = await chat.send_message(user_msg)
            pack = _extract_json(response)
            return _dedupe_and_shuffle(pack)
        except Exception as e:
            last_err = e
            msg = str(e).lower()
            # Make budget-exceeded errors crystal clear to the user
            if "budget has been exceeded" in msg or "budget_exceeded" in msg:
                raise RuntimeError(
                    "Your Emergent Universal LLM key budget is exhausted. "
                    "Top up balance: Profile → Universal Key → Add Balance."
                )
            transient = any(t in msg for t in ("502", "503", "504", "bad gateway", "timeout", "rate limit", "overloaded"))
            if attempt < 2 and transient:
                await asyncio.sleep(1.5 * (attempt + 1))
                continue
            raise
    raise last_err  # pragma: no cover
