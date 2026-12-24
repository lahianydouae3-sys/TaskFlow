# TaskFlow

Plateforme de gestion de projets et de tâches : workspaces, projets, tableau Kanban (glisser-déposer),
vues liste / calendrier / Gantt, commentaires, notifications en temps réel, équipe et recherche.

| | Technologies |
|---|---|
| **client/** | React 19, Vite, TypeScript, Tailwind 4, React Router, TanStack Query, Zustand, dnd-kit, Recharts, Socket.io client |
| **server/** | Node ≥ 22.9, Express 5, TypeScript, MongoDB (Mongoose), JWT, Socket.io, Zod |

## Démarrage rapide

Prérequis : **Node.js ≥ 22.9** et **MongoDB** (Docker, ou un cluster gratuit MongoDB Atlas).

```bash
# 1. MongoDB (depuis la racine du projet) — ou utilisez Atlas et changez MONGODB_URI
docker compose up -d

# 2. Backend  (terminal 1)
cd server
npm install
npm run seed        # données de démo (⚠️ vide la base !)
npm run dev         # http://localhost:5000/api/health

# 3. Frontend (terminal 2)
cd client
npm install
npm run dev         # http://localhost:5173
```

Avant de démarrer, créez les fichiers d'environnement :

```bash
cp server/.env.example server/.env   # puis mettez un vrai JWT_SECRET
cp client/.env.example client/.env   # VITE_USE_MOCKS=false pour utiliser le backend
```

### Comptes de démo (mot de passe : `Demo1234`)

| E-mail | Rôle dans « Agence Atlas » |
|---|---|
| `demo@taskflow.com` | propriétaire |
| `omar@atlas.io` | admin |
| `youssef@atlas.io`, `lina@atlas.io` | membre |
| `nadia@atlas.io` | lecteur (lecture seule) |

**Tester le temps réel** : ouvrez deux navigateurs (ou une fenêtre privée), connectez-vous avec deux comptes
différents, puis déplacez une tâche dans le Kanban, commentez ou assignez une tâche : l'autre écran se met à jour.

### Mode sans backend

Dans `client/.env`, mettez `VITE_USE_MOCKS=true` : l'application tourne avec des données de démonstration
en mémoire (rien n'est conservé au rechargement).

## Vérifier que tout fonctionne

Avec la base seedée et le serveur lancé :

```bash
cd server
npm run smoke       # ~75 vérifications de bout en bout (auth, droits, Kanban, temps réel…)
```

## Rôles et droits (par workspace)

| Action | Lecteur | Membre | Admin | Propriétaire |
|---|:-:|:-:|:-:|:-:|
| Voir workspace, projets, tâches, commentaires | ✓ | ✓ | ✓ | ✓ |
| Créer / modifier / déplacer / supprimer des tâches, commenter | | ✓ | ✓ | ✓ |
| Créer / modifier / supprimer des projets, gérer les membres, modifier le workspace | | | ✓ | ✓ |
| Supprimer le workspace | | | | ✓ |

Un non-membre reçoit un **404** (l'existence des ressources n'est pas révélée), un rôle insuffisant un **403**.

## API (préfixe `/api`, `Authorization: Bearer <token>`)

| Ressource | Routes |
|---|---|
| Auth | `POST /auth/register` · `POST /auth/login` · `POST /auth/forgot-password` · `GET/PATCH /auth/me` · `PATCH /auth/password` · `POST /auth/reset-password` · `PATCH /auth/preferences` · `DELETE /auth/me` · `GET /search?q=` |
| Workspaces | `GET/POST /workspaces` · `PUT/DELETE /workspaces/:id` · `POST /workspaces/:id/members` · `PATCH/DELETE /workspaces/:id/members/:userId` |
| Projets | `GET/POST /projects` · `PUT/DELETE /projects/:id` |
| Tâches | `GET/POST /tasks` (`?projectId=`) · `GET/PATCH/DELETE /tasks/:id` · `PATCH /tasks/:id/move` |
| Commentaires | `GET/POST /tasks/:id/comments` |
| Notifications | `GET /notifications` · `PATCH /notifications/:id/read` · `PATCH /notifications/read-all` · `DELETE /notifications/:id` |
| Santé | `GET /health` |

Les erreurs ont toujours la forme `{ "message": "...", "errors": { "champ": "..." } }`.

**Socket.io** (même serveur, authentification par `auth.token`) : `task:changed`, `project:changed`,
`workspace:changed`, `comment:created`, `notification:new`.

**Notifications automatiques** : tâche assignée, nouveau commentaire, nouveau membre, et rappels d'échéance
(tâche en retard ou à rendre sous 48 h, vérifiés toutes les heures).

## Structure

```
client/src   pages · components · hooks (TanStack Query) · services (API + mocks) · store · schemas (zod)
server/src   routes · models (Mongoose) · services (accès, notifications, temps réel) · middleware · seed
```

## Limites connues

- **Membres** : on ajoute une personne qui a déjà un compte ; pas d'invitation par e-mail.
- **Sessions** : un JWT de 7 jours, sans refresh token.
- **E-mails** : « mot de passe oublié » nécessite `SMTP_URL` en production.
- **Limitation de débit** et **rappels d'échéance** tournent en mémoire (une seule instance).
- Pas d'upload d'avatar, pas de tests automatisés de l'interface.

## Mise en production

1. **MongoDB Atlas** : créez un cluster et copiez l'URI.
2. **Render** (backend) : New → Blueprint → ce dépôt (`render.yaml`). Renseignez `MONGODB_URI` et `CLIENT_URL` (URL du front, sans `/` final).
3. **Vercel** (frontend) : importez le dépôt, *Root Directory* = `client`, variables `VITE_USE_MOCKS=false` et `VITE_API_URL=https://VOTRE-API.onrender.com/api`.

Ne lancez jamais `npm run seed` sur la base de production.
