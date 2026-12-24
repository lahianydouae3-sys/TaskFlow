import { createServer } from "node:http";
import { createApp } from "./app.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { env } from "./config/env.js";
import { startDeadlineJob } from "./services/deadlines.js";
import { closeRealtime, initRealtime } from "./services/realtime.js";

async function main() {
  await connectDb();

  const server = createServer(createApp());
  initRealtime(server);
  server.listen(env.PORT, () => {
    console.log(`🚀 API sur http://localhost:${env.PORT}/api (${env.NODE_ENV})`);
    startDeadlineJob();
  });

  const shutdown = (signal: string) => {
    console.log(`\n${signal} reçu, arrêt en cours…`);
    closeRealtime();
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("❌ Démarrage impossible :", err.message);
  console.error("   MongoDB est-il lancé ? (docker compose up -d)");
  process.exit(1);
});
