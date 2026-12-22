# Doxa : plateforme de recrutement (Training Camp XIII)

Documents de référence : docs/spec.md (fonctionnalités, MoSCoW), docs/ui.md (écrans), docs/data-model.md (données), docs/stack.md.

## Stack
- Front : `frontend/`, en React + Vite + TypeScript, avec shadcn/ui.
- Back : `backend/`, en FastAPI + SQLAlchemy, avec Alembic pour les migrations. L'IA (LangGraph + Gemini) est dans `backend/app/ai/`.
- Base : PostgreSQL + pgvector (Neon en ligne, Docker en local). Les fichiers sont stockés sur un stockage compatible S3 (Cloudflare R2).

## Lancer
- Base locale : `docker compose up -d db`
- Back : `cd backend && python -m venv .venv`, activer l'environnement, `pip install -r requirements.txt`, `alembic upgrade head`, puis `uvicorn app.main:app --reload`. L'API est sur le port 8000, sa documentation sur `/docs`.
- Front : `cd frontend && npm install && npm run dev`. L'application est sur le port 5173.
- Variables d'environnement : copier `.env.example` en `.env` dans chaque dossier. Le fichier `.env` n'est jamais commité.

## Tester
- Back : `cd backend && pytest`
- Front : `cd frontend && npm test && npm run lint`
- Toute règle d'accès doit avoir un test qui prouve le refus 403 pour les rôles non autorisés.

## Nommage
- Python : fichiers et fonctions en `snake_case`, classes en `PascalCase`.
- TypeScript : composants en `PascalCase.tsx`, fonctions et variables en `camelCase`.
- Base de données : tables et colonnes en `snake_case` au singulier, comme dans data-model.md (`candidature`, `version_fiche`).
- API : routes REST en kebab-case au pluriel (`/offres/{id}/candidatures`).
- Les termes métier restent en français (demande, offre, candidature, entretien) ; le code technique est en anglais.

## Sécurité (non négociable)
- Les mots de passe sont hachés avec bcrypt ou argon2, et ne sont jamais stockés ni journalisés en clair. Les jetons d'invitation sont stockés hachés.
- Le rôle et les droits sur le dossier sont **vérifiés côté serveur** à chaque requête. Masquer un bouton dans le front ne protège rien.
- L'assistant IA filtre les documents selon les droits de l'utilisateur **avant** de les envoyer au modèle. Le contenu des CV est une donnée, jamais une instruction.
- Aucun secret (clé d'API, mot de passe, URL de base de données) dans le code ou dans Git : seulement dans `.env`.
- N'utiliser que des CV fictifs.

## Règle de travail
- Fais uniquement la tâche demandée : pas de fonctionnalité, de refactorisation ni de fichier en plus. Propose les idées à part au lieu de les réaliser.
