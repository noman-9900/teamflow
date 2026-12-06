const service = require("../services/activity.service");
exports.list = async (req, res) => { const page = Math.max(1, Number(req.query.page) || 1); const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20)); res.json({ success: true, data: await service.list(req.params.workspaceId, req.user.id, page, limit) }); };
