# KNOWORA – Full-stack project

This project preserves the supplied cinematic homepage video and the existing React frontend, fixes the ScrollJourney null-reference / GSAP scope errors, fixes the HomepageSections JSX link, and adds an Express + MongoDB backend aligned to `frontend/docs/API_CONTRACT.md`.

## Structure
- `frontend/` – React 18, TypeScript, Vite, React Router, GSAP and original video assets.
- `backend/` – Express API, MongoDB models, JWT auth, document upload/text extraction, conversations, profile endpoints and NeMo QA adapter.

## Requirements
- Node.js 22 recommended
- MongoDB running locally
- A NeMo QA HTTP inference endpoint for actual question answering

## Start backend
```powershell
cd backend
Copy-Item .env.example .env
npm install
# Set MONGO_URI and JWT_SECRET in .env
npm run dev
```

## Start frontend (second terminal)
```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Frontend runs on Vite's default port (usually 5173); backend runs on port 5000.

## QA integration
Set `NEMO_QA_URL` in `backend/.env` to an HTTP endpoint accepting:
`POST { "question": "...", "context": "..." }`
and returning `{ "answer": "...", "sourcePassage": "...", "confidence": 0.0 }`.
Until configured, `/api/ask` explicitly returns `answered:false` and `status:"qa_model_not_configured"`; it does not invent answers.

## Security / production notes
- Change `JWT_SECRET` to a long random secret.
- Add email delivery and a one-time password-reset token flow before enabling password reset.
- Add virus scanning and private object storage for production uploads.
- Add refresh-token rotation if long-lived sessions are required.
- Do not expose uploaded files as static public assets.
- The upload processor extracts PDF, DOCX and TXT text for QA context.
