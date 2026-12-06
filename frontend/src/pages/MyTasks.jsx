import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

const statusLabels = { TODO: "To do", IN_PROGRESS: "In progress", IN_REVIEW: "In review", DONE: "Done" };

export default function MyTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const workspaceResponse = await api.get("/workspaces");
        const workspaces = workspaceResponse.data.data.workspaces || [];
        const projectGroups = await Promise.all(workspaces.map(async (workspace) => {
          const projectResponse = await api.get(`/workspaces/${workspace.id}/projects`, { params: { page: 1, limit: 100, isArchived: false } });
          return (projectResponse.data.data.projects || []).map((project) => ({ workspace, project }));
        }));
        const projects = projectGroups.flat();
        const taskGroups = await Promise.all(projects.map(async ({ workspace, project }) => {
          const response = await api.get(`/workspaces/${workspace.id}/projects/${project.id}/tasks`, {
            params: { page: 1, limit: 100, assignedToId: user.id },
          });
          return (response.data.data.tasks || []).map((task) => ({ ...task, workspace, project }));
        }));
        if (active) setTasks(taskGroups.flat());
      } catch (err) {
        if (active) setError(err.response?.data?.error?.message || "Could not load your assigned tasks.");
      } finally {
        if (active) setLoading(false);
      }
    };
    if (user?.id) load();
    return () => { active = false; };
  }, [user?.id]);

  const visibleTasks = useMemo(() => filter === "ALL" ? tasks : tasks.filter((task) => task.status === filter), [tasks, filter]);
  const openCount = tasks.filter((task) => task.status !== "DONE").length;
  const doneCount = tasks.length - openCount;

  return (
    <>
      <Navbar />
      <main className="container app-content-page">
        <div className="page-heading app-page-heading">
          <div><p className="eyebrow">PERSONAL WORKSPACE</p><h1>My Tasks</h1><p className="muted">Tasks assigned to you across your workspaces.</p></div>
          <div className="my-task-summary"><span><strong>{openCount}</strong> Open</span><span><strong>{doneCount}</strong> Completed</span></div>
        </div>
        <div className="task-page-toolbar">
          <label className="sr-only" htmlFor="my-task-filter">Filter tasks</label>
          <select id="my-task-filter" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="ALL">All tasks</option><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="IN_REVIEW">In review</option><option value="DONE">Completed</option>
          </select>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {loading ? <p className="loading">Loading your tasks...</p> : visibleTasks.length === 0 ? (
          <div className="empty-state dashboard-empty"><h3>No tasks here</h3><p>Tasks assigned to you will appear here.</p><Link className="primary-link" to="/workspaces">Browse workspaces</Link></div>
        ) : (
          <div className="my-task-list">
            {visibleTasks.map((task) => (
              <article className="my-task-row" key={task.id}>
                <div className="my-task-main"><span className={`status-pill status-${task.status.toLowerCase()}`}>{statusLabels[task.status] || task.status}</span><h3>{task.title}</h3><p>{task.project.name} · {task.workspace.name}</p></div>
                <div className="my-task-meta"><span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span><span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No due date"}</span><Link to={`/workspaces/${task.workspace.id}/projects/${task.project.id}/tasks`}>Open board →</Link></div>
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
