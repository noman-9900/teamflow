const service = require("../services/attachment.service");
exports.upload = async (req, res) => { const row = await service.upload(req.params.taskId, req.user.id, req.body, req.query.fileName, req.headers["content-type"]?.split(";")[0]); res.status(201).json({ success: true, data: { attachment: row } }); };
exports.list = async (req, res) => res.json({ success: true, data: { attachments: await service.list(req.params.taskId, req.user.id) } });
exports.download = async (req, res) => { const { attachment, buffer } = await service.get(req.params.attachmentId, req.user.id); res.setHeader("Content-Type", attachment.fileType); res.setHeader("Content-Length", attachment.fileSize); res.setHeader("Content-Disposition", `attachment; filename="${attachment.fileName.replace(/"/g, "")}"`); res.send(buffer); };
exports.remove = async (req, res) => res.json({ success: true, data: await service.remove(req.params.attachmentId, req.user.id) });
