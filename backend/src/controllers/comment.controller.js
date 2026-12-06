const service = require("../services/comment.service");
exports.list = async (req, res) => res.json({ success: true, data: { comments: await service.list(req.params.taskId, req.user.id) } });
exports.create = async (req, res) => res.status(201).json({ success: true, data: { comment: await service.create(req.params.taskId, req.user.id, req.body.content, req.body.mentionUserIds) } });
exports.update = async (req, res) => res.json({ success: true, data: { comment: await service.update(req.params.commentId, req.user.id, req.body.content) } });
exports.remove = async (req, res) => res.json({ success: true, data: await service.remove(req.params.commentId, req.user.id) });
