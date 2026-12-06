require("dotenv").config();

const env = require("./config/env");
const app = require("./app");
const prisma = require("./config/prisma");
const logger = require("./config/logger");
const expireInvitations = require("./jobs/invitationExpiry");
const sendTaskReminders = require("./jobs/taskReminders");
const cleanupArchivedTasks = require("./jobs/archivedTaskCleanup");

const PORT = env.PORT;
const server = app.listen(PORT, () => logger.info("TeamFlow server started", { port: PORT }));

let shuttingDown = false;
const runJob = (name, job) => job().catch((error) => logger.error(`${name} failed`, { message: error.message }));
// Jobs are intentionally lightweight and idempotent; run every 15 minutes.
const jobTimer = setInterval(() => {
  runJob("invitation_expiry", expireInvitations);
  runJob("task_reminders", sendTaskReminders);
  runJob("archived_task_cleanup", cleanupArchivedTasks);
}, 15 * 60 * 1000);
if (jobTimer.unref) jobTimer.unref();

const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info("Graceful shutdown started", { signal });
  clearInterval(jobTimer);
  server.close(async (error) => {
    try {
      await prisma.$disconnect();
      if (error) throw error;
      logger.info("Graceful shutdown completed");
      process.exit(0);
    } catch (shutdownError) {
      logger.error("Graceful shutdown failed", { message: shutdownError.message });
      process.exit(1);
    }
  });
  setTimeout(() => { logger.error("Forced shutdown after timeout"); process.exit(1); }, 10000).unref();
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (error) => { logger.error("Unhandled promise rejection", { message: error?.message }); shutdown("unhandledRejection"); });
