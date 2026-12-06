const service = require("../services/notification.service");

exports.list = async (req, res) => {
  const notifications = await service.listForUser(req.user.id);
  res.json({ success: true, data: { notifications } });
};

exports.markRead = async (req, res) => {
  const notification = await service.markRead(req.user.id, req.params.notificationId);
  res.json({ success: true, message: "Notification marked as read", data: { notification } });
};

exports.markAllRead = async (req, res) => {
  const result = await service.markAllRead(req.user.id);
  res.json({ success: true, message: "Notifications marked as read", data: result });
};

exports.unreadCount = async (req, res) => res.json({ success: true, data: { unreadCount: await service.unreadCount(req.user.id) } });
exports.remove = async (req, res) => res.json({ success: true, data: await service.remove(req.user.id, req.params.notificationId) });
