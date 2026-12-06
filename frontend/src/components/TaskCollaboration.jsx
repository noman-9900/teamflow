import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

export default function TaskCollaboration({ task, members, onClose }) {
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [content, setContent] = useState("");
  const [mentions, setMentions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const [commentResponse, attachmentResponse] = await Promise.all([
        api.get(`/tasks/${task.id}/comments`), api.get(`/tasks/${task.id}/attachments`),
      ]);
      setComments(commentResponse.data.data.comments || []);
      setAttachments(attachmentResponse.data.data.attachments || []);
    } catch (err) { setError(err.response?.data?.error?.message || "Could not load task collaboration."); }
    finally { setLoading(false); }
  }, [task.id]);
  useEffect(() => { Promise.resolve().then(load); }, [load]);
  const submitComment = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try { await api.post(`/tasks/${task.id}/comments`, { content: content.trim(), mentionUserIds: mentions }); setContent(""); setMentions([]); await load(); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not add comment."); }
    finally { setBusy(false); }
  };
  const uploadFile = async (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    setBusy(true); setError("");
    try { await api.post(`/tasks/${task.id}/attachments?fileName=${encodeURIComponent(file.name)}`, file, { headers: { "Content-Type": file.type || "application/octet-stream" }, transformRequest: [(data) => data] }); await load(); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not upload attachment. Maximum size is 10 MB."); }
    finally { setBusy(false); event.target.value = ""; }
  };
  const download = async (attachment) => {
    try { const response = await api.get(`/tasks/${task.id}/attachments/${attachment.id}`, { responseType: "blob" }); const url = URL.createObjectURL(response.data); const anchor = document.createElement("a"); anchor.href = url; anchor.download = attachment.fileName; anchor.click(); URL.revokeObjectURL(url); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not download attachment."); }
  };
  const deleteAttachment = async (id) => { setBusy(true); try { await api.delete(`/tasks/${task.id}/attachments/${id}`); await load(); } catch (err) { setError(err.response?.data?.error?.message || "Could not delete attachment."); } finally { setBusy(false); } };
  const editComment = async (comment) => { const next = window.prompt("Edit comment:", comment.content); if (next === null || !next.trim()) return; setBusy(true); try { await api.patch(`/tasks/${task.id}/comments/${comment.id}`, { content: next.trim() }); await load(); } catch (err) { setError(err.response?.data?.error?.message || "Could not edit comment."); } finally { setBusy(false); } };
  const deleteComment = async (comment) => { if (!window.confirm("Delete this comment?")) return; setBusy(true); try { await api.delete(`/tasks/${task.id}/comments/${comment.id}`); await load(); } catch (err) { setError(err.response?.data?.error?.message || "Could not delete comment."); } finally { setBusy(false); } };
  return <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="panel task-collaboration-modal" role="dialog" aria-modal="true" aria-labelledby="task-collaboration-title"><div className="section-heading"><div><p className="eyebrow">TASK COLLABORATION</p><h2 id="task-collaboration-title">{task.title}</h2></div><button type="button" className="button-secondary" onClick={onClose}>Close</button></div>{error && <p className="error" role="alert">{error}</p>}{loading ? <p className="loading">Loading comments and files...</p> : <><h3>Comments</h3><div className="task-comment-list">{comments.length === 0 ? <p className="muted">No comments yet.</p> : comments.map((comment) => <article className="task-comment" key={comment.id}><strong>{comment.author?.name || "Former member"}</strong><time>{new Date(comment.createdAt).toLocaleString()}</time><p>{comment.content} {comment.editedAt && <small>(Edited)</small>}</p>{(comment.mentions || []).length > 0 && <small>Mentions: {comment.mentions.map((item) => item.user?.name).filter(Boolean).join(", ")}</small>}<div className="action-row"><button type="button" className="button-secondary" disabled={busy} onClick={() => editComment(comment)}>Edit</button><button type="button" className="button-danger" disabled={busy} onClick={() => deleteComment(comment)}>Delete</button></div></article>)}</div><form className="task-comment-form" onSubmit={submitComment}><label htmlFor="task-comment-content">Add a comment</label><textarea id="task-comment-content" rows={3} maxLength={5000} required value={content} onChange={(e) => setContent(e.target.value)} /><label htmlFor="task-comment-mentions">Mention workspace members</label><select id="task-comment-mentions" multiple value={mentions} onChange={(e) => setMentions([...e.target.selectedOptions].map((option) => option.value))}>{members.map((member) => <option key={member.userId} value={member.userId}>{member.user?.name || member.name || member.userId}</option>)}</select><button disabled={busy || !content.trim()}>{busy ? "Saving..." : "Post comment"}</button></form><h3>Attachments</h3><p className="muted">Common document and image formats · maximum 10 MB per file</p><input type="file" disabled={busy} onChange={uploadFile} />{attachments.map((attachment) => <div className="attachment-row" key={attachment.id}><span>{attachment.fileName} · {(attachment.fileSize / 1024 / 1024).toFixed(2)} MB</span><div className="action-row"><button type="button" className="button-secondary" onClick={() => download(attachment)}>Download</button><button type="button" className="button-danger" disabled={busy} onClick={() => deleteAttachment(attachment.id)}>Delete</button></div></div>)}</>}</section></div>;
}
