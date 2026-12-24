# TaskFlow — Client (Frontend)

Plateforme de gestion de projets et de tâches : workspaces, projets, Kanban, liste,
calendrier, Gantt, équipe, notifications, recherche globale, profil, paramètres, mode clair/sombre.

## Stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · Zustand · TanStack Query ·
Axios · React Hook Form · Zod · dnd-kit · Recharts · Lucide · date-fns

## Démarrer

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # vérification TypeScript + build de production
```

Compte de démonstration : `demo@taskflow.com` / `Demo1234`
(ou créez votre propre compte depuis `/register`).

## Mode démo (données simulées)

Sans `VITE_USE_MOCKS=false`, l'application utilise le mode démo (voir `.env.example`) :
les données viennent de `src/mocks/` et vivent en mémoire (elles sont réinitialisées au rechargement).
Un bandeau « Mode démo » le signale sur les pages de connexion.

## Architecture

```
src/
├── app/          router (routes lazy), providers, routes protégées
├── components/   ui/ (Button, Input, Modal…), layout/, kanban/, views/, charts/, tasks/…
├── hooks/        hooks TanStack Query (useProjects, useTasks…)  ← utilisés par les pages
├── services/     accès aux données : mock OU API Axios          ← seul endroit à changer
├── mocks/        données de démonstration
├── schemas/      validations Zod
├── store/        Zustand (auth, thème, préférences)
├── pages/        écrans
└── lib/          axios, utilitaires, libellés
```

Flux : **page → hook → service → (mock | API)**.
Pour passer à l'API réelle : `VITE_USE_MOCKS=false` et `VITE_API_URL` pointant vers le backend ;
les pages et les hooks ne changent pas.
