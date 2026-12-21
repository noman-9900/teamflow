import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import TaskCollaboration from "../components/TaskCollaboration";
import { useAuth } from "../context/AuthContext";

const STATUSES = [
  { value: "TODO", label: "To do" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "IN_REVIEW", label: "In review" },
  { value: "DONE", label: "Done" },
];
const initialForm = { title: "", description: "", priority: "MEDIUM", dueDate: "", assignedToId: "" };

export default function ProjectTasks() {
  const { workspaceId, projectId } = useParams();
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 100, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
  const [page, setPage] = useState(1);
  const [members, setMembers] = useState([]);
  const [canCreateTasks, setCanCreateTasks] = useState(false);
  const [canAssignTasks, setCanAssignTasks] = useState(false);
  const [canManageTasks, setCanManageTasks] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [filters, setFilters] = useState({ search: "", status: "", priority: "" });
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [view, setView] = useState("board");
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [collaborationTask, setCollaborationTask] = useState(null);

  const endpoint = `/workspaces/${workspaceId}/projects/${projectId}/tasks`;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(filters.search.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const params = { page, limit: 100, includeArchived: showArchived, ...(debouncedSearch ? { search: debouncedSearch } : {}), ...(filters.status ? { status: filters.status } : {}), ...(filters.priority ? { priority: filters.priority } : {}) };
      const [taskRes, memberRes, permissionRes, projectRes] = await Promise.all([
        api.get(endpoint, { params }),
        api.get(`/workspaces/${workspaceId}/members`),
        api.get(`/workspaces/${workspaceId}/projects/${projectId}/permissions`),
        api.get(`/workspaces/${workspaceId}/projects/${projectId}`),
      ]);
      setTasks(taskRes.data.data.tasks || []);
      setPagination(taskRes.data.data.pagination);
      setMembers(memberRes.data.data.members || []);
      const currentMembership = memberRes.data.data.members.find((item) => item.userId === user?.id);
      const isOwner = currentMembership?.role === "OWNER";
      const isManager = projectRes.data.data.project.managers?.some((item) => item.userId === user?.id);
      const myPermission = permissionRes.data.data.permissions.find((item) => item.userId === user?.id);
      setCanManageTasks(Boolean(isOwner || isManager));
      setCanCreateTasks(Boolean(isOwner || isManager || myPermission?.canCreateTasks));
      setCanAssignTasks(Boolean(isOwner || isManager || myPermission?.canAssignTasks));
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not load project tasks.");
    } finally {
      setLoading(false);
    }
  }, [endpoint, workspaceId, projectId, page, filters.status, filters.priority, debouncedSearch, showArchived, user?.id]);
  
  useEffect(() => {
    // Defer the initial request to the microtask queue so the effect does not
    // synchronously trigger state updates during React's effect flush.
    Promise.resolve().then(load);
  }, [load]);

  const groupedTasks = useMemo(() => {
    return STATUSES.reduce((groups, status) => {
      groups[status.value] = tasks.filter((task) => task.status === status.value);
      return groups;
    }, {});
  }, [tasks]);

  const createTask = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await api.post(endpoint, {
        title: form.title.trim(), description: form.description.trim() || null, priority: form.priority,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
        assignedToId: form.assignedToId || null,
      });
      setForm(initialForm); setMessage("Task created successfully."); await load();
    } catch (err) { setError(err.response?.data?.error?.message || "Could not create task."); }
    finally { setBusy(false); }
  };

  const updateTask = async (task) => {
    const title = window.prompt("Task title:", task.title);
    if (title === null || title.trim().length < 2) return;
    const description = window.prompt("Task description:", task.description || "");
    if (description === null) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await api.patch(`${endpoint}/${task.id}`, { title: title.trim(), description: description.trim() || null });
      setMessage("Task updated."); await load();
    } catch (err) { setError(err.response?.data?.error?.message || "Could not update task."); }
    finally { setBusy(false); }
  };

  const assignTask = async (task, assignedToId) => {
    setBusy(true); setError(""); setMessage("");
    try {
      await api.patch(`${endpoint}/${task.id}/assign`, { assignedToId: assignedToId || null });
      setMessage("Task assignment updated."); await load();
    } catch (err) { setError(err.response?.data?.error?.message || "Could not assign task."); }
    finally { setBusy(false); }
  };

  const updateStatus = async (task, status) => {
    if (task.status === status) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await api.patch(`${endpoint}/${task.id}/status`, { status });
      setMessage(`Moved "${task.title}" to ${STATUSES.find((item) => item.value === status)?.label || status}.`);
      await load();
    } catch (err) { setError(err.response?.data?.error?.message || "Could not update task status."); }
    finally { setBusy(false); }
  };

  const archiveTask = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"? It will be moved to archived tasks and can be recovered within 30 days.`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await api.delete(`${endpoint}/${task.id}`);
      setMessage("Task deleted and moved to archived tasks."); await load();
    } catch (err) { setError(err.response?.data?.error?.message || "Could not archive task."); }
    finally { setBusy(false); }
  };

  const restoreTask = async (task) => {
    setBusy(true); setError(""); setMessage("");
    try { await api.patch(`${endpoint}/${task.id}/restore`); setMessage("Task restored successfully."); await load(); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not restore task."); }
    finally { setBusy(false); }
  };

  const canChangeStatus = (task) => canManageTasks || task.assignedToId === user?.id;
  const handleDrop = (event, status) => {
    event.preventDefault();
    const taskId = event.dataTransfer.getData("text/plain");
    const task = tasks.find((item) => item.id === taskId);
    if (task && canChangeStatus(task) && !busy) updateStatus(task, status);
  };

  const renderTaskCard = (task) => (
    <article
      className="kanban-task"
      key={task.id}
      draggable={canChangeStatus(task) && !busy}
      onDragStart={(event) => event.dataTransfer.setData("text/plain", task.id)}
    >
      <div className="kanban-task-meta">
        <span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
        {task.dueDate && <span className="task-due">{new Date(task.dueDate).toLocaleDateString()}</span>}
      </div>
      <h3>{task.title}</h3>
      {task.description && <p>{task.description}</p>}
      <div className="kanban-task-footer">
        <span className="assignee-avatar" title={task.assignedTo?.name || "Unassigned"}>{task.assignedTo?.name?.charAt(0)?.toUpperCase() || "—"}</span>
        <span className="assignee-name">{task.assignedTo?.name || "Unassigned"}</span>
      </div>
      <button type="button" className="button-secondary" disabled={busy} onClick={() => setCollaborationTask(task)}>Comments & files</button>
      {canChangeStatus(task) && (
        <label className="task-status-control">Move to
          <select aria-label={`Change status for ${task.title}`} disabled={busy} value={task.status} onChange={(event) => updateStatus(task, event.target.value)}>
            {STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
          </select>
        </label>
      )}
      {canAssignTasks && (
        <label className="task-status-control">Assignee
          <select aria-label={`Assign ${task.title}`} disabled={busy} value={task.assignedToId || ""} onChange={(event) => assignTask(task, event.target.value)}>
            <option value="">Unassigned</option>
            {members.map((member) => <option key={member.userId} value={member.userId}>{member.user.name}</option>)}
          </select>
        </label>
      )}
      {canManageTasks && <div className="task-card-actions">
        {!showArchived && <button type="button" className="button-secondary" disabled={busy} onClick={() => updateTask(task)}>Edit</button>}
        {showArchived ? <button type="button" className="button-secondary" disabled={busy} onClick={() => restoreTask(task)}>Restore</button> : <button type="button" className="button-danger" disabled={busy} onClick={() => archiveTask(task)}>Delete</button>}
      </div>}
    </article>
  );

  return (
    <>
      <Navbar />
      <main className="container project-board-page">
        <div className="board-breadcrumb"><Link to={`/workspaces/${workspaceId}`}>Workspaces</Link><span>/</span><span>Project tasks</span></div>
        <div className="page-heading board-heading">
          <div><p className="eyebrow">PROJECT WORKSPACE</p><h1>Task board</h1><p className="muted">Plan, assign and move work through each stage.</p></div>
          <div className="view-switch" role="group" aria-label="Task view">
            <button type="button" className={view === "board" ? "view-switch-active" : "button-secondary"} onClick={() => setView("board")}>Board</button>
            <button type="button" className={view === "list" ? "view-switch-active" : "button-secondary"} onClick={() => setView("list")}>List</button>
          </div>
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        {message && <p className="success" role="status">{message}</p>}

        {canCreateTasks && <section className="panel create-task-panel">
          <div className="section-heading"><div><p className="eyebrow">ADD TO PROJECT</p><h2>Create a task</h2></div></div>
          <form onSubmit={createTask} className="task-form">
            <label>Task title<input required minLength={2} maxLength={160} placeholder="e.g. Prepare project proposal" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
            <label>Description<textarea maxLength={5000} rows={2} placeholder="Add useful context for your team..." value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
            <label>Priority<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></select></label>
            {canAssignTasks && <label>Assignee<select value={form.assignedToId} onChange={(event) => setForm({ ...form, assignedToId: event.target.value })}><option value="">Unassigned</option>{members.map((member) => <option key={member.userId} value={member.userId}>{member.user.name} ({member.role})</option>)}</select></label>}
            <label>Due date<input type="datetime-local" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></label>
            <button type="submit" disabled={busy}>{busy ? "Saving..." : "Create task"}</button>
          </form>
        </section>}

        <section className="board-toolbar">
          <div><h2>{showArchived ? "Archived tasks" : "Project tasks"}</h2><p className="muted">{pagination.total} total tasks · {tasks.length} currently loaded</p></div>
          <button type="button" className="button-secondary" onClick={() => { setPage(1); setShowArchived((value) => !value); }}>{showArchived ? "Show active tasks" : "Show archived tasks"}</button>
          <div className="board-filters">
            <input aria-label="Search tasks" placeholder="Search tasks..." value={filters.search} onChange={(event) => { setPage(1); setFilters({ ...filters, search: event.target.value }); }} />
            <select aria-label="Filter by status" value={filters.status} onChange={(event) => { setPage(1); setFilters({ ...filters, status: event.target.value }); }}><option value="">All statuses</option>{STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select>
            <select aria-label="Filter by priority" value={filters.priority} onChange={(event) => { setPage(1); setFilters({ ...filters, priority: event.target.value }); }}><option value="">All priorities</option><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></select>
          </div>
        </section>

        {loading ? <p className="loading">Loading project tasks...</p> : tasks.length === 0 ? (
          <div className="empty-state dashboard-empty"><h3>No tasks found</h3><p>Create a task or adjust your filters to see project work here.</p></div>
        ) : view === "board" ? (
          <div className="kanban-board">
            {STATUSES.map((status) => (
              <section className={`kanban-column kanban-${status.value.toLowerCase()}`} key={status.value} onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleDrop(event, status.value)}>
                <div className="kanban-column-heading"><div><span className="kanban-status-dot" /><h3>{status.label}</h3></div><span className="kanban-count">{groupedTasks[status.value]?.length || 0}</span></div>
                <div className="kanban-column-content">
                  {(groupedTasks[status.value] || []).length === 0 ? <p className="kanban-empty">Drop a task here</p> : groupedTasks[status.value].map(renderTaskCard)}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <section className="panel task-list-panel">
            <div className="table-wrap"><table><thead><tr><th>Task</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due date</th><th>Actions</th></tr></thead>
              <tbody>{tasks.map((task) => <tr key={task.id}>
                <td><strong>{task.title}</strong>{task.description && <small className="table-subtext">{task.description}</small>}</td>
                <td>{canChangeStatus(task) ? <select aria-label={`Change status for ${task.title}`} disabled={busy} value={task.status} onChange={(event) => updateStatus(task, event.target.value)}>{STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select> : STATUSES.find((item) => item.value === task.status)?.label}</td>
                <td><span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span></td>
                <td>{canAssignTasks ? <select aria-label={`Assign ${task.title}`} disabled={busy} value={task.assignedToId || ""} onChange={(event) => assignTask(task, event.target.value)}><option value="">Unassigned</option>{members.map((member) => <option key={member.userId} value={member.userId}>{member.user.name}</option>)}</select> : task.assignedTo?.name || "Unassigned"}</td>
                <td>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—"}</td>
                <td>{canManageTasks && <div className="action-row">{!showArchived && <button type="button" className="button-secondary" disabled={busy} onClick={() => updateTask(task)}>Edit</button>}{showArchived ? <button type="button" className="button-secondary" disabled={busy} onClick={() => restoreTask(task)}>Restore</button> : <button type="button" className="button-danger" disabled={busy} onClick={() => archiveTask(task)}>Delete</button>}</div>}</td>
              </tr>)}</tbody>
            </table></div>
          </section>
        )}

        {collaborationTask && <TaskCollaboration task={collaborationTask} members={members} onClose={() => setCollaborationTask(null)} />}

        {!loading && pagination.totalPages > 1 && <div className="pagination-controls"><button type="button" className="button-secondary" disabled={!pagination.hasPreviousPage || busy} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {pagination.page} of {pagination.totalPages} · {pagination.total} tasks</span><button type="button" className="button-secondary" disabled={!pagination.hasNextPage || busy} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
        {!loading && pagination.total > tasks.length && <p className="muted board-limit-note">Showing up to 100 tasks on this page. Use pagination to view the remaining tasks.</p>}
      </main>
    </>
  );
}
