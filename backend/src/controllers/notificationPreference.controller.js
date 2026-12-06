const service = require("../services/notificationPreference.service");
exports.list = async (req, res) => res.json({ success: true, data: { preferences: await service.list(req.user.id) } });
exports.update = async (req, res) => res.json({ success: true, data: { preference: await service.update(req.user.id, req.params.eventType, req.body) } });
