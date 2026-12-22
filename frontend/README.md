# Doxa — Frontend

Frontend application for the **Doxa Intelligent Recruitment Management Platform**, built with React, Vite, JavaScript (JSX), React Router DOM, Motion (`motion/react`), Axios, and Lucide React.

The backend is developed separately using **Python FastAPI**.

## Getting Started

```bash
cd doxa-frontend
npm install
cp .env.example .env
npm run dev
```

The development server runs at `http://localhost:5173`.

## Available Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Build for production into `dist/`
- `npm run preview` — Preview the production build locally

## Environment Variables

Configure `.env` based on `.env.example`:

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL of the FastAPI backend | `http://localhost:8000` |

## Initial Routes

- `/login` — Authentication placeholder
- `/manager` — Manager placeholder
- `/hr` — HR placeholder
- `/recruiter` — Recruiter placeholder
- `/internal-evaluator` — Internal Evaluator placeholder
- `/external-evaluator` — External Evaluator placeholder
- `/candidate` — Candidate placeholder
- `/` — Redirects to `/login`
- `*` — Not Found page

## Project Structure

```text
doxa-frontend/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   └── layout/
│   ├── context/
│   ├── hooks/
│   ├── layouts/
│   ├── pages/
│   │   ├── auth/
│   │   ├── candidate/
│   │   ├── external-evaluator/
│   │   ├── hr/
│   │   ├── internal-evaluator/
│   │   ├── manager/
│   │   └── recruiter/
│   ├── routes/
│   ├── services/
│   ├── styles/
│   ├── utils/
│   ├── App.jsx
│   └── main.jsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
└── README.md
```
