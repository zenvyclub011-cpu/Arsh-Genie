# StudyGenie — Product Requirements

## Original problem
Minimalist AI-powered study web app: upload PDF or text → AI notes, TTS narration (EN + HI), quizzes, exam mode with timer, PDF download with watermark. Clean white + blue minimalist UI, mobile-first.

## Architecture
- React 19 + Tailwind + Shadcn UI (frontend)
- FastAPI + Motor/MongoDB (backend)
- Gemini 3 Flash via Emergent Universal LLM key (notes + tests)
- ElevenLabs `eleven_multilingual_v2` for EN/HI TTS
- ReportLab for watermarked PDF export

## User personas
- Class 6–12 / College students preparing chapter-wise
- Hindi + English medium; mobile-first

## Delivered (dates = 2026-05-02)
- 2026-05-02 MVP: auth (JWT), onboarding, dashboard, upload (PDF/text), AI study pack (notes, EN+HI explanations, 12 Qs), PDF download with watermark, exam mode with timer, mobile responsive UI
- 2026-05-02 Feature pack v2:
  - Detailed notes (headings + examples + quick recap)
  - 3-level test system (Starter 60% / Genius 70% / Thinker 75%) with lock/unlock + per-chapter progress persisted in Mongo
  - Separate exam_questions pool (15 Qs) — different from test/levels
  - Exam mode: choose 5/10/15 Qs, 1 min/question timer, score + weak areas + answer key
  - Inline voice player on Notes tab (EN/HI toggle, play/pause, progress bar)
  - Functional "Send to WhatsApp" share (wa.me deep link)
  - Expanded onboarding subjects (Class 11/12 streams)
  - Upload error surfaces backend detail (budget/proxy messages)
  - Retry with backoff on LLM 502/503/504

## Backlog
- P1: Top up flow when Universal Key budget nears zero (banner)
- P1: Real daily-streak logic (current is placeholder)
- P2: Shareable read-only public results page (growth)
- P2: Profile/settings page
- P2: Tab `role="tab"` for a11y (minor)

## Next tasks
- Wait for user to upgrade ElevenLabs to a paid plan for voice
- Add streaks + shareable public links once above unblocks
