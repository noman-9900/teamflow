const prisma = require("../config/prisma");
const sendEmail = require("../utils/sendEmail");
const { createInAppNotification, emailEnabled } = require("../services/notification.helper");

async function sendTaskReminders(now = new Date()) {
  const from = new Date(now.getTime() + 23 * 60 * 60 * 1000);
  const to = new Date(now.getTime() + 25 * 60 * 60 * 1000);
  const tasks = await prisma.task.findMany({
    where: { dueDate: { gte: from, lte: to }, archivedAt: null, status: { not: "DONE" }, assignedToId: { not: null } },
    include: { assignedTo: true, project: true },
  });
  let sent = 0;
  for (const task of tasks) {
    const alreadySent = await prisma.notification.findFirst({
      where: { userId: task.assignedToId, taskId: task.id, type: "TASK_DUE_REMINDER", createdAt: { gte: new Date(now.getTime() - 26 * 60 * 60 * 1000) } },
    });
    if (alreadySent) continue;
    await prisma.$transaction(async (tx) => createInAppNotification(tx, {
      userId: task.assignedToId, workspaceId: task.workspaceId, projectId: task.projectId,
      taskId: task.id, type: "TASK_DUE_REMINDER", message: `Task "${task.title}" is due in approximately 24 hours.`,
    }));
    try {
      if (await emailEnabled(prisma, task.assignedToId, "TASK_DUE_REMINDER")) {
        await sendEmail({ to: task.assignedTo.email, subject: `Reminder: ${task.title} is due soon`, text: `Your task in ${task.project.name} is due in approximately 24 hours.` });
        sent += 1;
      }
    } catch (error) {
      // The in-app notification remains available if email delivery is temporarily unavailable.
      process.stderr.write(`${JSON.stringify({ level: "error", event: "task_reminder_email_failed", taskId: task.id, message: error.message })}\n`);
    }
  }
  return { candidates: tasks.length, emailsSent: sent };
}
module.exports = sendTaskReminders;
