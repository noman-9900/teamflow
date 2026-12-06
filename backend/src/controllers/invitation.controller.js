const service = require("../services/invitation.service");
exports.create = async (req, res) => res.status(201).json({ success: true, message: "Invitation created successfully", data: await service.create(req.params.workspaceId, req.user.id, req.body.email) });
exports.list = async (req, res) => res.json({ success: true, data: { invitations: await service.list(req.params.workspaceId, req.user.id) } });
exports.get = async (req, res) => res.json({ success: true, data: { invitation: await service.get(req.params.workspaceId, req.user.id, req.params.invitationId) } });
exports.resend = async (req, res) => res.json({ success: true, message: "Invitation resent successfully", data: await service.resend(req.params.workspaceId, req.user.id, req.params.invitationId) });
exports.revoke = async (req, res) => { await service.revoke(req.params.workspaceId, req.user.id, req.params.invitationId); res.json({ success: true, message: "Invitation revoked successfully" }); };
exports.accept = async (req, res) => res.json({ success: true, message: "Invitation accepted successfully", data: { membership: await service.accept(req.user.id, req.body.token) } });
