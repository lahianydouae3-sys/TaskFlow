// Test de bout en bout de l'API. Prérequis : base seedée (npm run seed) + serveur lancé (npm run dev).
//   npm run smoke            → http://localhost:5000/api
//   API_URL=http://... npm run smoke
import { io } from "socket.io-client";

const API = process.env.API_URL ?? "http://localhost:5000/api";
const SOCKET = API.replace(/\/api\/?$/, "");

let passed = 0;
const failures: string[] = [];
const check = (name: string, ok: boolean, detail?: unknown) => {
  if (ok) { passed++; console.log(`  ✓ ${name}`); }
  else { failures.push(name); console.log(`  ✗ ${name}`, detail !== undefined ? JSON.stringify(detail) : ""); }
};
const section = (t: string) => console.log(`\n${t}`);

async function call(method: string, path: string, token?: string, body?: unknown) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const stamp = Date.now();
const emailB = `bob.${stamp}@test.io`;

async function main() {
  section("Santé");
  const health = await call("GET", "/health");
  check("GET /health → ok + connected", health.status === 200 && health.data.db === "connected", health);

  section("Auth");
  const bad = await call("POST", "/auth/login", undefined, { email: "demo@taskflow.com", password: "faux" });
  check("login mauvais mot de passe → 401 + message", bad.status === 401 && /incorrect/.test(bad.data.message), bad);
  const noUser = await call("POST", "/auth/login", undefined, { email: "nobody@x.io", password: "Demo1234" });
  check("login e-mail inconnu → même 401", noUser.status === 401 && noUser.data.message === bad.data.message);
  const login = await call("POST", "/auth/login", undefined, { email: "DEMO@taskflow.com", password: "Demo1234" });
  check("login démo (e-mail insensible à la casse)", login.status === 200 && !!login.data.token, login);
  check("réponse login sans passwordHash", !("passwordHash" in login.data.user));
  const A: string = login.data.token;
  const meA = await call("GET", "/auth/me", A);
  check("GET /auth/me", meA.status === 200 && meA.data.email === "demo@taskflow.com");
  check("sans token → 401", (await call("GET", "/workspaces")).status === 401);
  check("token falsifié → 401", (await call("GET", "/workspaces", A.slice(0, -3) + "abc")).status === 401);

  const weak = await call("POST", "/auth/register", undefined, { name: "B", email: "x", password: "abc" });
  check("register invalide → 400 + errors", weak.status === 400 && !!weak.data.errors?.password, weak);
  const reg = await call("POST", "/auth/register", undefined, { name: "Bob Test", email: emailB, password: "Secret123" });
  check("register → 201 + token", reg.status === 201 && !!reg.data.token, reg);
  let B: string = reg.data.token;
  const bobId: string = reg.data.user.id;
  check("register doublon → 409", (await call("POST", "/auth/register", undefined, { name: "Bob", email: emailB, password: "Secret123" })).status === 409);

  section("Données seedées (compte démo)");
  const ws = await call("GET", "/workspaces", A);
  check("2 workspaces avec membres peuplés", ws.data.length === 2 && ws.data.every((w: any) => w.members[0].user.name), ws.data?.length);
  const projects = await call("GET", "/projects", A);
  check("4 projets", projects.data.length === 4, projects.data?.length);
  const tasks = await call("GET", "/tasks", A);
  check("18 tâches", tasks.data.length === 18, tasks.data?.length);
  const omarId: string = ws.data.find((w: any) => w.name === "Agence Atlas").members.find((m: any) => m.user.email === "omar@atlas.io").user.id;
  const p1 = projects.data.find((p: any) => p.name === "Refonte site e-commerce");
  const t3 = tasks.data.find((t: any) => t.title === "Page catalogue produits");
  check("GET /tasks?projectId= filtre", (await call("GET", `/tasks?projectId=${p1.id}`, A)).data.length === 6);
  const comments = await call("GET", `/tasks/${t3.id}/comments`, A);
  check("commentaires + auteur peuplé", comments.data.length === 2 && comments.data[0].author.name === "Lina Chraibi");
  const notifs = await call("GET", "/notifications", A);
  check("notifications ≥ 6", notifs.data.length >= 6, notifs.data?.length);
  check("notification sans userId/dedupeKey", !("userId" in notifs.data[0]) && !("dedupeKey" in notifs.data[0]));

  section("Isolation entre utilisateurs");
  check("Bob ne voit aucun workspace", (await call("GET", "/workspaces", B)).data.length === 0);
  check("Bob ne voit aucun projet/tâche", (await call("GET", "/projects", B)).data.length === 0 && (await call("GET", "/tasks", B)).data.length === 0);
  check("Bob → tâche d'un autre = 404", (await call("GET", `/tasks/${t3.id}`, B)).status === 404);
  check("Bob → commenter chez un autre = 404", (await call("POST", `/tasks/${t3.id}/comments`, B, { content: "hack" })).status === 404);
  check("id invalide → 400", (await call("GET", "/tasks/pas-un-id", A)).status === 400);

  section("Workspace + membres + rôles");
  const wsNew = await call("POST", "/workspaces", A, { name: "Smoke WS", description: "test", color: "#ff0000" });
  check("créer workspace → 201, propriétaire = moi", wsNew.status === 201 && wsNew.data.members[0].role === "owner", wsNew);
  const wsId: string = wsNew.data.id;
  check("workspace invalide → 400", (await call("POST", "/workspaces", A, { name: "x", color: "rouge" })).status === 400);
  check("inviter e-mail inconnu → 404", (await call("POST", `/workspaces/${wsId}/members`, A, { email: "ghost@x.io" })).status === 404);

  // Bob se connecte au socket AVANT d'être invité : il doit être poussé dans la room à l'invitation.
  const events: { event: string; payload: any }[] = [];
  const sock = io(SOCKET, { auth: { token: B }, transports: ["websocket"] });
  await new Promise<void>((resolve, reject) => { sock.on("connect", () => resolve()); sock.on("connect_error", reject); setTimeout(() => reject(new Error("socket timeout")), 5000); });
  for (const e of ["task:changed", "project:changed", "workspace:changed", "comment:created", "notification:new"]) sock.on(e, (payload) => events.push({ event: e, payload }));
  const badSock = io(SOCKET, { auth: { token: "nope" }, transports: ["websocket"], reconnection: false });
  const rejected = await new Promise<boolean>((resolve) => { badSock.on("connect_error", () => resolve(true)); badSock.on("connect", () => resolve(false)); setTimeout(() => resolve(false), 3000); });
  badSock.close();
  check("socket sans JWT valide → refusé", rejected);

  const invite = await call("POST", `/workspaces/${wsId}/members`, A, { email: emailB.toUpperCase(), role: "viewer" });
  check("inviter Bob (viewer) → 201", invite.status === 201 && invite.data.members.length === 2, invite);
  check("inviter 2× → 409", (await call("POST", `/workspaces/${wsId}/members`, A, { email: emailB })).status === 409);
  await wait(300);
  check("Bob reçoit workspace:changed + notification:new (temps réel)", events.some((e) => e.event === "workspace:changed") && events.some((e) => e.event === "notification:new"), events.map((e) => e.event));
  check("Bob voit le workspace", (await call("GET", "/workspaces", B)).data.length === 1);
  check("viewer ne peut pas modifier le workspace → 403", (await call("PUT", `/workspaces/${wsId}`, B, { name: "Hack", color: "#000000" })).status === 403);
  check("viewer ne peut pas créer de projet → 403", (await call("POST", "/projects", B, { workspaceId: wsId, name: "Nope", startDate: "2026-01-01", endDate: "2026-02-01" })).status === 403);

  section("Projets");
  const proj = await call("POST", "/projects", A, { workspaceId: wsId, name: "Projet smoke", description: "", status: "active", color: "#00aa00", startDate: "2026-12-01", endDate: "2026-12-31", memberIds: [meA.data.id, bobId] });
  check("créer projet → 201", proj.status === 201 && proj.data.memberIds.length === 2, proj);
  const projId: string = proj.data.id;
  check("dates incohérentes → 400", (await call("POST", "/projects", A, { workspaceId: wsId, name: "Bad", startDate: "2026-12-31", endDate: "2026-12-01" })).status === 400);
  check("membre hors workspace → 400", (await call("POST", "/projects", A, { workspaceId: wsId, name: "Bad2", startDate: "2026-12-01", endDate: "2026-12-31", memberIds: [omarId] })).status === 400);
  const upd = await call("PUT", `/projects/${projId}`, A, { workspaceId: wsId, name: "Projet smoke 2", status: "on_hold", color: "#00aa00", startDate: "2026-12-01", endDate: "2026-12-31", memberIds: [meA.data.id] });
  check("modifier projet", upd.status === 200 && upd.data.name === "Projet smoke 2" && upd.data.status === "on_hold");

  section("Tâches, Kanban, sous-tâches");
  const mk = (title: string, extra: object = {}) => call("POST", "/tasks", A, { projectId: projId, title, status: "todo", priority: "medium", assigneeIds: [], labels: [], ...extra });
  const [ta, tb, tc] = [await mk("A"), await mk("B"), await mk("C", { assigneeIds: [bobId], dueDate: "2026-12-30T00:00:00.000Z", startDate: "" })];
  check("créer 3 tâches (order 0,1,2)", [ta, tb, tc].every((t) => t.status === 201) && [ta, tb, tc].map((t) => t.data.order).join() === "0,1,2", [ta.data?.order, tb.data?.order, tc.data?.order]);
  check("startDate vide ignorée (pas 1970)", tc.data.startDate === undefined && !!tc.data.dueDate);
  check("viewer ne peut pas créer de tâche → 403", (await call("POST", "/tasks", B, { projectId: projId, title: "Nope" })).status === 403);
  check("assigné hors workspace → 400", (await mk("X", { assigneeIds: [omarId] })).status === 400);
  await wait(300);
  check("Bob notifié de l'assignation (temps réel + REST)", events.some((e) => e.event === "notification:new" && e.payload.type === "task_assigned") && (await call("GET", "/notifications", B)).data.some((n: any) => n.type === "task_assigned" && n.link === `/app/tasks/${tc.data.id}`));
  check("Bob reçoit task:changed (room du workspace)", events.some((e) => e.event === "task:changed"));

  const mv = await call("PATCH", `/tasks/${tc.data.id}/move`, A, { status: "todo", index: 0 });
  const col = (await call("GET", `/tasks?projectId=${projId}`, A)).data.filter((t: any) => t.status === "todo").sort((a: any, b: any) => a.order - b.order).map((t: any) => t.title + t.order).join();
  check("move C en tête → C0,A1,B2", mv.status === 204 && col === "C0,A1,B2", col);
  await call("PATCH", `/tasks/${ta.data.id}/move`, A, { status: "done", index: 0 });
  const all = (await call("GET", `/tasks?projectId=${projId}`, A)).data;
  const todo = all.filter((t: any) => t.status === "todo").sort((a: any, b: any) => a.order - b.order).map((t: any) => t.title + t.order).join();
  const done = all.filter((t: any) => t.status === "done").map((t: any) => t.title + t.order).join();
  check("move A vers done → colonnes renumérotées", todo === "C0,B1" && done === "A0", { todo, done });

  const sub = await call("PATCH", `/tasks/${tb.data.id}`, A, { subtasks: [{ id: "s1734000000000", title: "Étape 1", done: false }, { id: "s1734000000001", title: "Étape 2", done: true }] });
  check("sous-tâches : ids temporaires remplacés par de vrais ids", sub.status === 200 && sub.data.subtasks.length === 2 && /^[a-f0-9]{24}$/.test(sub.data.subtasks[0].id), sub.data?.subtasks);
  const sub2 = await call("PATCH", `/tasks/${tb.data.id}`, A, { subtasks: sub.data.subtasks.map((s: any, i: number) => ({ ...s, done: i === 0 })) });
  check("sous-tâches : ids stables + toggle", sub2.data.subtasks[0].id === sub.data.subtasks[0].id && sub2.data.subtasks[0].done === true && sub2.data.subtasks[1].done === false);
  const pat = await call("PATCH", `/tasks/${tb.data.id}`, A, { title: "B renommée", dueDate: null, priority: "urgent" });
  check("PATCH partiel : titre/priorité changés, statut intact", pat.data.title === "B renommée" && pat.data.priority === "urgent" && pat.data.status === "todo" && pat.data.subtasks.length === 2);
  const stat = await call("PATCH", `/tasks/${tb.data.id}`, A, { status: "in_review" });
  check("PATCH status → fin de la nouvelle colonne", stat.data.status === "in_review" && stat.data.order === 0);
  check("status invalide → 400", (await call("PATCH", `/tasks/${tb.data.id}`, A, { status: "nope" })).status === 400);
  const unassign = await call("PATCH", `/tasks/${tc.data.id}`, A, { assigneeIds: [] });
  check("désassigner", unassign.data.assigneeIds.length === 0);

  section("Commentaires");
  check("viewer ne peut pas commenter → 403", (await call("POST", `/tasks/${tc.data.id}/comments`, B, { content: "salut" })).status === 403);
  await call("PATCH", `/tasks/${tc.data.id}`, A, { assigneeIds: [bobId] });
  const before = events.length;
  const cm = await call("POST", `/tasks/${tc.data.id}/comments`, A, { content: "Premier commentaire" });
  check("commenter → 201, auteur = moi", cm.status === 201 && cm.data.author.email === "demo@taskflow.com", cm);
  check("commentaire vide → 400", (await call("POST", `/tasks/${tc.data.id}/comments`, A, { content: "   " })).status === 400);
  await wait(300);
  check("assigné notifié du commentaire (REST + socket)", (await call("GET", "/notifications", B)).data.some((n: any) => n.type === "comment") && events.slice(before).some((e) => e.event === "comment:created"));
  check("Bob (viewer) peut lire les commentaires", (await call("GET", `/tasks/${tc.data.id}/comments`, B)).data.length === 1);

  section("Notifications");
  const nb = (await call("GET", "/notifications", B)).data;
  check("Bob a des notifications non lues", nb.filter((n: any) => !n.read).length >= 2, nb.length);
  check("marquer une notification lue", (await call("PATCH", `/notifications/${nb[0].id}/read`, B)).data.read === true);
  check("pas touche aux notifications d'autrui → 404", (await call("PATCH", `/notifications/${notifs.data[0].id}/read`, B)).status === 404 && (await call("DELETE", `/notifications/${notifs.data[0].id}`, B)).status === 404);
  check("tout marquer lu", (await call("PATCH", "/notifications/read-all", B)).status === 204 && (await call("GET", "/notifications", B)).data.every((n: any) => n.read));
  check("supprimer", (await call("DELETE", `/notifications/${nb[0].id}`, B)).status === 204 && (await call("GET", "/notifications", B)).data.length === nb.length - 1);

  section("Profil & mot de passe");
  const prof = await call("PATCH", "/auth/me", B, { name: "Bob Renommé", jobTitle: "QA" });
  check("modifier profil", prof.data.name === "Bob Renommé" && prof.data.jobTitle === "QA");
  check("jobTitle vide → supprimé", (await call("PATCH", "/auth/me", B, { name: "Bob Renommé", jobTitle: "" })).data.jobTitle === undefined);
  const wrong = await call("PATCH", "/auth/password", B, { currentPassword: "Mauvais123", newPassword: "Nouveau123" });
  check("mauvais mot de passe actuel → 400 (pas 401)", wrong.status === 400 && /actuel/.test(wrong.data.message), wrong);
  check("nouveau mot de passe faible → 400", (await call("PATCH", "/auth/password", B, { currentPassword: "Secret123", newPassword: "abc" })).status === 400);
  const changedPw = await call("PATCH", "/auth/password", B, { currentPassword: "Secret123", newPassword: "Nouveau123" });
  check("changer le mot de passe", changedPw.status === 200);
  check("ancien token révoqué → 401", (await call("GET", "/auth/me", B)).status === 401);
  B = changedPw.data.token;
  check("login avec ancien refusé / nouveau accepté", (await call("POST", "/auth/login", undefined, { email: emailB, password: "Secret123" })).status === 401 && (await call("POST", "/auth/login", undefined, { email: emailB, password: "Nouveau123" })).status === 200);
  check("forgot-password → 200 (même réponse si inconnu)", (await call("POST", "/auth/forgot-password", undefined, { email: emailB })).status === 200 && (await call("POST", "/auth/forgot-password", undefined, { email: "ghost@x.io" })).status === 200);

  section("Recherche, préférences, compte");
  const found = await call("GET", "/search?q=smoke", A);
  check("recherche trouve le projet", found.status === 200 && found.data.projects.some((p: any) => p.id === projId), found);
  check("recherche limitée à ses workspaces", (await call("GET", "/search?q=smoke", B)).data.projects.every((p: any) => p.workspaceId === wsId));
  check("lien de réinitialisation invalide → 400", (await call("POST", "/auth/reset-password", undefined, { token: "faux", password: "Nouveau123" })).status === 400);
  const prefs = { assigned: false, comments: true, deadlines: true, members: true };
  check("préférences enregistrées", (await call("PATCH", "/auth/preferences", B, prefs)).data.notificationPrefs.assigned === false);
  const temp = await call("POST", "/auth/register", undefined, { name: "Temp", email: `tmp.${stamp}@test.io`, password: "Secret123" });
  check("supprimer son compte", (await call("DELETE", "/auth/me", temp.data.token)).status === 204 && (await call("GET", "/auth/me", temp.data.token)).status === 401);
  check("propriétaire d'un workspace partagé → 400", (await call("DELETE", "/auth/me", A)).status === 400);

  section("Suppressions en cascade");
  check("viewer ne peut pas supprimer → 403", (await call("DELETE", `/projects/${projId}`, B)).status === 403 && (await call("DELETE", `/tasks/${tb.data.id}`, B)).status === 403);
  check("supprimer une tâche", (await call("DELETE", `/tasks/${tb.data.id}`, A)).status === 204 && (await call("GET", `/tasks/${tb.data.id}`, A)).status === 404);
  check("retirer Bob du workspace", (await call("DELETE", `/workspaces/${wsId}/members/${bobId}`, A)).status === 204 && (await call("GET", "/workspaces", B)).data.length === 0);
  check("Bob retiré n'est plus assigné", (await call("GET", `/tasks/${tc.data.id}`, A)).data.assigneeIds.length === 0);
  check("propriétaire ne peut pas être retiré → 403", (await call("DELETE", `/workspaces/${wsId}/members/${meA.data.id}`, A)).status === 403);
  check("supprimer le projet", (await call("DELETE", `/projects/${projId}`, A)).status === 204 && (await call("GET", `/tasks/${tc.data.id}`, A)).status === 404);
  check("supprimer le workspace (propriétaire)", (await call("DELETE", `/workspaces/${wsId}`, A)).status === 204 && (await call("GET", "/workspaces", A)).data.length === 2);

  sock.close();
  console.log(`\n${failures.length === 0 ? "✅" : "❌"} ${passed} OK, ${failures.length} échec(s)`);
  if (failures.length) { console.log("Échecs :\n - " + failures.join("\n - ")); process.exitCode = 1; }
}

main().catch((e) => { console.error("💥", e); process.exit(1); });
