# SmartStudy AI — AI-Powered Smart Study System

An adaptive AI tutor that transforms raw educational content into structured, personalized learning experiences. Paste notes, upload PDFs, or ask questions get multi-level explanations, context-aware quizzes, and a conversational tutor.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite + Tailwind CSS + Zustand |
| Backend | Python FastAPI + SQLAlchemy + Pydantic |
| Database | PostgreSQL + Redis |
| AI | OpenAI GPT-4o |
| PDF Parsing | PyMuPDF (fitz) |
| Testing | Hypothesis (PBT), Pytest, React Testing Library, Playwright |

## Project Structure

```
smartstudy/
├── frontend/          # React + TypeScript SPA
├── backend/           # Python FastAPI application
├── docker-compose.yml # PostgreSQL + Redis
└── README.md
```

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- Docker + Docker Compose

### 1. Start Infrastructure

```bash
docker-compose up -d
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env      # Fill in your OpenAI API key
alembic upgrade head      # Run database migrations
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

The app will be available at `http://localhost:5173`.

## Environment Variables

### Backend (`backend/.env`)
```
DATABASE_URL=postgresql://smartstudy:smartstudy@localhost:5432/smartstudy
REDIS_URL=redis://localhost:6379
OPENAI_API_KEY=sk-...
JWT_SECRET_KEY=your-secret-key-here
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440
UPLOAD_DIR=./uploads
MAX_PDF_SIZE_MB=10
MAX_TEXT_FILE_SIZE_MB=5
```

### Frontend (`frontend/.env.local`)
```
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

## Running Tests

### Backend
```bash
cd backend
pytest tests/unit/          # Unit tests
pytest tests/property/      # Property-based tests (Hypothesis)
pytest tests/integration/   # Integration tests
```

### Frontend
```bash
cd frontend
npm run test                # Component tests (Vitest + RTL)
npm run test:e2e            # E2E tests (Playwright)
```

## Practice workflow

1. In Workspace, paste notes or upload a searchable PDF. Word and PowerPoint imports extract text only. The text preview is limited to 10,000 characters. Check OCR and lecture transcripts before using them. For long sources the tutor and revision generator sample excerpts across the document, prioritizing topic words where available. This can miss relevant passages. Supply a focused excerpt when exact coverage matters.
2. Answer a quiz to record practice history. If the connection drops, retry the same answer on the open question. The server counts that submission once. Starting a new practice session creates fresh attempts. Dashboard compares the latest response per question, groups it by topic and schedules up to seven days of practice. Dates and study minutes stay in the current browser. Saved questions appear in Library, while Review shows scheduled items.
3. Use Viva & exams for a project defence, faculty-led interview or past-paper practice in English, Urdu or Roman Urdu. Paste anonymised material. Choose **Finish and get feedback** to review your final response without starting another round. Download the record before leaving. Faculty notes stay in the current page. Past-paper prompts are practice exercises, not predictions.
4. Use Revision Hub to download Markdown or print to PDF. Related source excerpts use keyword overlap and preserve PDF page numbers. Check the original before relying on AI output.

![Practice studio with a simulated booking project](docs/practice-studio.png)

![Final feedback for a simulated sensor queue viva](docs/practice-feedback.png)

### AI and privacy

Text requests can use OpenAI and the configured Gemini fallback. Optional JPG/PNG transcription uses OpenAI vision and MP3/M4A/WAV files use Whisper. Media imports require explicit confirmation and a working OpenAI key. Usage may incur charges. Remove confidential content, get recording permission and use fictional data in public demos. These tools support formative practice only. AI grading can make mistakes.

## Ask questions about your notes

In Workspace, paste notes or upload a document and select **Analyze**. After analysis finishes, ask a follow-up question using terms from your material. Expand **Retrieved passages** under a reply to compare numbered references such as [1] with the original text. Input numbers refer to session interactions. Character positions start at 1 in the extracted text.

![Follow-up chat with a retrieved queue example](docs/chat-retrieval.png)

Follow-up chat uses retrieval-augmented generation (RAG). The backend searches analyzed materials still present in the signed-in user's current session. It ranks overlapping 900-character passages with BM25 and sends up to three matches, the question, the topic and limited recent conversation to the configured AI provider. Retrieval runs locally on the backend and requires no embedding key or vector database.

- Keyword search can miss synonyms. Try exact course terms if no passage matches. The AI can still answer from general knowledge. Check the excerpts because generated references can be wrong.
- The session retains up to 50 interactions. Sources can disappear when older turns roll off or the session cache expires. Analyze older pasted notes again if they predate this feature.
- Shortcuts, structured tutoring and quiz generation keep their existing behavior.
