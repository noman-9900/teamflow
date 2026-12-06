const service = require("../services/dashboard.service");
exports.personal = async (req, res) => res.json({ success: true, data: await service.personal(req.user.id) });
exports.workspace = async (req, res) => res.json({ success: true, data: await service.workspace(req.params.workspaceId, req.user.id) });
