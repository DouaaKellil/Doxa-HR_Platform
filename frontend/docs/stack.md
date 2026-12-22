# Stack technique retenue : plateforme de recrutement Doxa

> Choix de l'équipe : **React + FastAPI + PostgreSQL** (stack B).
> Sources : [spec.md](spec.md), [ui.md](ui.md), [data-model.md](data-model.md).
> Les composants marqués *(par défaut)* sont des choix recommandés qui n'ont pas encore été confirmés par l'équipe.

## 1. Composants

| Couche | Choix | Hébergement gratuit |
|---|---|---|
| UI/UX | Figma | — |
| Frontend | **React** + Vite + TypeScript, avec shadcn/ui *(par défaut)* | Vercel ou Netlify *(par défaut : Vercel)* |
| Backend | **FastAPI** (Python), avec SQLAlchemy pour l'accès aux données et Alembic pour les migrations | Render Free |
| Base de données | **PostgreSQL** + extension **pgvector** pour le RAG | Neon Free *(par défaut)* |
| Fichiers (CV, pièces) | Stockage compatible S3 | Cloudflare R2 *(par défaut)* |
| Authentification | JWT émis par FastAPI ; contrôle des rôles et des droits par dossier côté serveur (data-model §7) | — |
| Notifications | In-app, par interrogation régulière du serveur (polling) ou flux SSE | — |
| IA agentique | **LangGraph** pour l'orchestration, **Gemini** pour le modèle de langage et les embeddings *(par défaut)* | Niveau gratuit de Gemini |
| Contrat d'API | Spécification OpenAPI générée par FastAPI, qui sert de référence entre binômes (R8) | — |

## 2. Contraintes à retenir

- **Ne pas utiliser la base Postgres gratuite de Render.** Elle est supprimée au bout de 30 jours. La base est hébergée chez Neon.
- **Render se met en veille** après 15 minutes sans trafic et met environ une minute à redémarrer. Il faut le réveiller avant la démonstration.
- **Le disque de Render est effacé** à chaque redémarrage. Aucun fichier ne doit y être conservé : tout passe par R2.
- **Gemini gratuit :** quotas modestes, et les données envoyées peuvent servir à Google (à confirmer). Il ne faut utiliser que des **CV fictifs**, et construire l'index du RAG avant la démonstration (R10).
- **Les limites de Vercel, Cloudflare R2 et Groq sont à confirmer.** Celles de Render, Neon et Gemini ont été vérifiées en décembre 2026.

## 3. Répartition entre binômes

| Binôme | Périmètre |
|---|---|
| UI/UX | Maquettes Figma des 7 écrans, 2 panneaux et 4 fenêtres modales de [ui.md](ui.md). |
| Frontend | Application React. Elle travaille contre le contrat OpenAPI, avec un serveur simulé (mock) tant que le backend n'est pas prêt. |
| Backend | Modèle de données, règles d'intégrité et transitions de [data-model.md](data-model.md), authentification, droits d'accès, API. |
| IA agentique | Service LangGraph en Python, dans le même dépôt que le backend (module séparé). Il appelle les mêmes règles de droits que l'API (F29). |
