async function createInAppNotification(tx, data) {
  const preference = await tx.notificationPreference.findUnique({ where: { userId_eventType: { userId: data.userId, eventType: data.type } } });
  if (preference && !preference.inAppEnabled) return null;
  return tx.notification.create({ data });
}
async function emailEnabled(tx, userId, eventType) {
  const preference = await tx.notificationPreference.findUnique({ where: { userId_eventType: { userId, eventType } } });
  return preference ? preference.emailEnabled : true;
}
module.exports = { createInAppNotification, emailEnabled };
