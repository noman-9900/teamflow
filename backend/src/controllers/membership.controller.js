const service = require("../services/membership.service");
exports.list = async (req, res) => res.json({ success: true, data: { members: await service.listMembers(req.params.workspaceId, req.user.id) } });
exports.get = async (req, res) => res.json({ success: true, data: { member: await service.getMember(req.params.workspaceId, req.user.id, req.params.userId) } });
exports.transfer = async (req, res) => res.json({ success: true, message: "Workspace ownership transferred successfully", data: { membership: await service.transferOwnership(req.params.workspaceId, req.user.id, req.params.userId) } });
exports.remove = async (req, res) => { await service.removeMember(req.params.workspaceId, req.user.id, req.params.userId); res.json({ success: true, message: "Workspace member removed successfully" }); };
