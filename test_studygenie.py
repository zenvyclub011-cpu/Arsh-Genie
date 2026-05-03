"""StudyGenie backend test suite — covers auth, chapters, voice friendly error, PDF download."""
import io
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://smart-study-272.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

TS = int(time.time())
TEST_EMAIL = f"test+{TS}@studygenie.com"
TEST_PASSWORD = "test1234"
TEST_NAME = "Test User"
TEST_MOBILE = "+919876543210"

SAMPLE_TEXT = (
    "Photosynthesis is the process by which green plants use sunlight, water and carbon dioxide "
    "to produce oxygen and glucose. The chlorophyll in the chloroplasts of plant cells absorbs "
    "light energy, which is converted into chemical energy stored in glucose. The overall equation "
    "is 6CO2 + 6H2O + light -> C6H12O6 + 6O2. Photosynthesis has two stages: the light-dependent "
    "reactions that occur in the thylakoid membranes, and the Calvin cycle in the stroma."
)


@pytest.fixture(scope="session")
def state():
    return {"token": None, "user": None, "chapter_id": None, "pdf_chapter_id": None}


@pytest.fixture(scope="session")
def headers(state):
    return lambda: {"Authorization": f"Bearer {state['token']}"} if state["token"] else {}


# ---------- Health ----------
def test_health():
    r = requests.get(f"{API}/health", timeout=15)
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


# ---------- Auth ----------
def test_signup(state):
    r = requests.post(f"{API}/auth/signup", json={
        "name": TEST_NAME, "email": TEST_EMAIL, "mobile": TEST_MOBILE, "password": TEST_PASSWORD,
    }, timeout=30)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data and isinstance(data["token"], str) and len(data["token"]) > 10
    assert data["user"]["email"] == TEST_EMAIL
    assert data["user"]["onboarded"] is False
    state["token"] = data["token"]
    state["user"] = data["user"]


def test_login(state):
    r = requests.post(f"{API}/auth/login", json={"email": TEST_EMAIL, "password": TEST_PASSWORD}, timeout=20)
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data
    assert data["user"]["email"] == TEST_EMAIL
    state["token"] = data["token"]


def test_me_without_token():
    r = requests.get(f"{API}/auth/me", timeout=15)
    assert r.status_code in (401, 403)


def test_me_with_token(state, headers):
    r = requests.get(f"{API}/auth/me", headers=headers(), timeout=15)
    assert r.status_code == 200
    assert r.json()["email"] == TEST_EMAIL


def test_onboard(state, headers):
    r = requests.post(f"{API}/auth/onboard", headers=headers(),
                      json={"grade": "10", "subjects": ["Science", "Math"]}, timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert data["onboarded"] is True
    assert data["grade"] == "10"
    assert "Science" in data["subjects"]


# ---------- Chapters ----------
def test_create_chapter_text(state, headers):
    r = requests.post(f"{API}/chapters", headers=headers(),
                      json={"title": "Photosynthesis", "text": SAMPLE_TEXT}, timeout=120)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["id"]
    assert data["notes_markdown"]
    assert data["explanation_en"]
    assert data["explanation_hi"]
    qs = data["questions"]
    assert len(qs) >= 10, f"Expected ~12 questions, got {len(qs)}"
    mcq = [q for q in qs if q["type"] == "mcq"]
    short = [q for q in qs if q["type"] == "short"]
    assert len(mcq) >= 6, f"Expected ~8 MCQ, got {len(mcq)}"
    assert len(short) >= 2, f"Expected ~4 short, got {len(short)}"
    state["chapter_id"] = data["id"]


def test_list_chapters(state, headers):
    r = requests.get(f"{API}/chapters", headers=headers(), timeout=15)
    assert r.status_code == 200
    ids = [c["id"] for c in r.json()]
    assert state["chapter_id"] in ids


def test_get_chapter(state, headers):
    r = requests.get(f"{API}/chapters/{state['chapter_id']}", headers=headers(), timeout=15)
    assert r.status_code == 200
    assert r.json()["id"] == state["chapter_id"]


def test_chapter_pdf(state, headers):
    r = requests.get(f"{API}/chapters/{state['chapter_id']}/pdf", headers=headers(), timeout=30)
    assert r.status_code == 200
    assert r.headers.get("content-type", "").startswith("application/pdf")
    assert r.content[:4] == b"%PDF"


def test_voice_friendly_error(state, headers):
    """ElevenLabs free tier is flagged. Endpoint should return 500 with friendly message, not crash."""
    r = requests.post(f"{API}/chapters/{state['chapter_id']}/voice",
                      headers=headers(), json={"lang": "en"}, timeout=60)
    # Either success (if key works) or a 500 with friendly detail
    if r.status_code == 200:
        assert "audio" in r.json()
    else:
        assert r.status_code == 500
        detail = (r.json().get("detail") or "").lower()
        assert any(k in detail for k in ("elevenlabs", "free tier", "voice generation", "unusual"))


def test_upload_pdf(state, headers):
    """Generate a small PDF via reportlab and upload it."""
    from reportlab.pdfgen import canvas
    from reportlab.lib.pagesizes import letter
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=letter)
    y = 750
    for line in SAMPLE_TEXT.split(". "):
        c.drawString(50, y, line[:90])
        y -= 20
    c.showPage()
    c.save()
    buf.seek(0)
    files = {"file": ("photosynthesis.pdf", buf.getvalue(), "application/pdf")}
    r = requests.post(f"{API}/chapters/upload-pdf", headers=headers(),
                      files=files, data={"title": "PDF Photosynthesis"}, timeout=120)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["id"]
    assert data["notes_markdown"]
    state["pdf_chapter_id"] = data["id"]


def test_delete_chapter(state, headers):
    cid = state["pdf_chapter_id"] or state["chapter_id"]
    r = requests.delete(f"{API}/chapters/{cid}", headers=headers(), timeout=15)
    assert r.status_code == 200
    # Verify it's gone
    r2 = requests.get(f"{API}/chapters/{cid}", headers=headers(), timeout=15)
    assert r2.status_code == 404
