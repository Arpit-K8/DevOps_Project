import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";
import FlowImage from "./FlowImage.png";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000/api";

const defaultAuthForm = { name: "", email: "", password: "" };
const defaultTaskForm = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
  dueDate: "",
  category: "general",
};
const defaultFilters = {
  search: "",
  status: "all",
  priority: "all",
  category: "",
  sortBy: "updatedAt",
  sortOrder: "desc",
};
const defaultSummary = { total: 0, completed: 0, overdue: 0, byStatus: {}, byPriority: {} };

const api = axios.create({ baseURL: API_BASE });

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function formatDate(value) {
  if (!value) return "No due date";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function isOverdue(task) {
  return task.dueDate && task.status !== "done" && new Date(task.dueDate).getTime() < Date.now();
}

function App() {
  const [token, setToken] = useState(() => window.localStorage.getItem("devops-task-token") || "");
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState(defaultAuthForm);
  const [taskForm, setTaskForm] = useState(defaultTaskForm);
  const [editingTaskId, setEditingTaskId] = useState("");
  const [filters, setFilters] = useState(defaultFilters);
  const [tasks, setTasks] = useState([]);
  const [summary, setSummary] = useState(defaultSummary);
  const [message, setMessage] = useState("Sign in to manage tasks, track progress, and view analytics.");
  const [busy, setBusy] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  async function refreshData(currentToken = token, currentFilters = filters) {
    if (!currentToken) return;

    setBusy(true);
    try {
      const query = new URLSearchParams();

      if (currentFilters.search.trim()) query.set("search", currentFilters.search.trim());
      if (currentFilters.status !== "all") query.set("status", currentFilters.status);
      if (currentFilters.priority !== "all") query.set("priority", currentFilters.priority);
      if (currentFilters.category.trim()) query.set("category", currentFilters.category.trim());
      query.set("sortBy", currentFilters.sortBy);
      query.set("sortOrder", currentFilters.sortOrder);

      const [tasksResponse, summaryResponse] = await Promise.all([
        api.get(`/tasks?${query.toString()}`, { headers: authHeaders(currentToken) }),
        api.get("/tasks/summary", { headers: authHeaders(currentToken) }),
      ]);

      setTasks(tasksResponse.data);
      setSummary(summaryResponse.data);
      if (tasksResponse.data.length === 0) {
        setMessage("No tasks match the current filter set.");
      } else {
        setMessage(`Loaded ${tasksResponse.data.length} task${tasksResponse.data.length === 1 ? "" : "s"}.`);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not load tasks from the backend.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!token) {
      setUser(null);
      setTasks([]);
      setSummary(defaultSummary);
      return;
    }

    window.localStorage.setItem("devops-task-token", token);

    const loadSession = async () => {
      try {
        const meResponse = await api.get("/auth/me", { headers: authHeaders(token) });
        setUser(meResponse.data.user);
        await refreshData(token, filters);
      } catch (error) {
        logout();
        setMessage("Session expired. Please sign in again.");
      }
    };

    loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const completionRate = useMemo(() => {
    if (!summary.total) return 0;
    return Math.round((summary.completed / summary.total) * 100);
  }, [summary.completed, summary.total]);

  const statusBadges = [
    { label: "Total", value: summary.total, tone: "neutral" },
    { label: "Completed", value: summary.completed, tone: "success" },
    { label: "Overdue", value: summary.overdue, tone: "danger" },
    { label: "Progress", value: `${completionRate}%`, tone: "accent" },
  ];

  async function handleAuthSubmit(event) {
    event.preventDefault();
    setAuthBusy(true);
    setMessage("Authenticating...");

    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const payload = authMode === "login" ? { email: authForm.email, password: authForm.password } : authForm;
      const response = await api.post(endpoint, payload);

      setToken(response.data.token);
      setUser(response.data.user);
      window.localStorage.setItem("devops-task-token", response.data.token);
      setAuthForm(defaultAuthForm);
      setMessage(`Welcome, ${response.data.user.name}.`);
    } catch (error) {
      setMessage(error.response?.data?.message || "Authentication failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  function logout() {
    window.localStorage.removeItem("devops-task-token");
    setToken("");
    setUser(null);
    setTasks([]);
    setSummary(defaultSummary);
    setTaskForm(defaultTaskForm);
    setEditingTaskId("");
    setMessage("Signed out.");
  }

  function clearTaskForm() {
    setTaskForm(defaultTaskForm);
    setEditingTaskId("");
  }

  async function handleTaskSubmit(event) {
    event.preventDefault();

    if (!token) {
      setMessage("Sign in before creating tasks.");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        ...taskForm,
        dueDate: taskForm.dueDate || null,
      };

      if (editingTaskId) {
        await api.put(`/tasks/${editingTaskId}`, payload, { headers: authHeaders(token) });
        setMessage("Task updated successfully.");
      } else {
        await api.post("/tasks", payload, { headers: authHeaders(token) });
        setMessage("Task created successfully.");
      }

      clearTaskForm();
      await refreshData(token, filters);
    } catch (error) {
      setMessage(error.response?.data?.message || "Task save failed.");
    } finally {
      setBusy(false);
    }
  }

  function editTask(task) {
    setEditingTaskId(task._id);
    setTaskForm({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "todo",
      priority: task.priority || "medium",
      dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : "",
      category: task.category || "general",
    });
    setMessage(`Editing task: ${task.title}`);
  }

  async function changeTaskStatus(task, status) {
    if (!token) return;

    setBusy(true);
    try {
      await api.patch(`/tasks/${task._id}/status`, { status }, { headers: authHeaders(token) });
      setMessage(`Task status changed to ${status}.`);
      await refreshData(token, filters);
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not update task status.");
    } finally {
      setBusy(false);
    }
  }

  async function removeTask(taskId) {
    if (!token) return;

    setBusy(true);
    try {
      await api.delete(`/tasks/${taskId}`, { headers: authHeaders(token) });
      setMessage("Task removed.");
      if (editingTaskId === taskId) {
        clearTaskForm();
      }
      await refreshData(token, filters);
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not delete task.");
    } finally {
      setBusy(false);
    }
  }

  async function applyFilters(event) {
    event.preventDefault();
    await refreshData(token, filters);
  }

  async function resetFilters() {
    setFilters(defaultFilters);
    await refreshData(token, defaultFilters);
  }

  return (
    <div className="page-shell">
      <div className="bg-orb bg-orb-a" />
      <div className="bg-orb bg-orb-b" />

      <nav className="top-navbar">
        <a href="#overview" className="nav-logo" style={{ textDecoration: "none" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
          <span className="nav-title">DevOps Task Platform</span>
        </a>
        <ul className="nav-links">
          <li><a href="#overview">Overview</a></li>
          <li><a href="#dashboard">Dashboard</a></li>
          <li><a href="#tasks">Tasks</a></li>
          <li><a href="#workflow">Workflow</a></li>
        </ul>
        <div className="nav-user">
          <div className="avatar">{user ? user.name.charAt(0).toUpperCase() : "A"}</div>
          <div className="nav-user-text">
            <span>{user ? user.name : "Guest"}</span>
            <small>{user ? user.email : "Sign in required"}</small>
          </div>
          {token ? (
            <button className="ghost-btn compact-btn" onClick={logout} type="button">Logout</button>
          ) : null}
        </div>
      </nav>

      <main className="app-wrap">
        <section className="hero card" id="overview">
          <p className="eyebrow">Microservices Showcase</p>
          <h1>Development of Multi-Container Microservices Application using Docker Compose</h1>
          <p className="subtitle">
            This version moves beyond basic CRUD. It includes authenticated task ownership, rich task metadata, live filtering, dashboard analytics, and a cleaner frontend/backend split inside Docker Compose.
          </p>

          <div className="hero-metrics">
            {statusBadges.map((item) => (
              <article key={item.label} className={`metric-card tone-${item.tone}`}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </article>
            ))}
          </div>
        </section>

        <section className="dashboard-grid" id="dashboard">
          <article className="card auth-card">
            <div className="section-head">
              <div>
                <p className="eyebrow">Authentication</p>
                <h2>{token ? "Current Session" : authMode === "login" ? "Welcome Back" : "Create Account"}</h2>
              </div>
              <div className="mode-switch">
                <button type="button" className={authMode === "login" ? "switch-btn active" : "switch-btn"} onClick={() => setAuthMode("login")}>Login</button>
                <button type="button" className={authMode === "register" ? "switch-btn active" : "switch-btn"} onClick={() => setAuthMode("register")}>Register</button>
              </div>
            </div>

            {token ? (
              <div className="session-panel">
                <p className="hint">You are signed in as <strong>{user?.name}</strong>. Tasks are stored per user account.</p>
                <div className="token-pill">JWT session active</div>
              </div>
            ) : (
              <form className="stack-form" onSubmit={handleAuthSubmit}>
                {authMode === "register" ? (
                  <input className="item-input" placeholder="Full name" value={authForm.name} onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })} />
                ) : null}
                <input className="item-input" type="email" placeholder="Email" value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} />
                <input className="item-input" type="password" placeholder="Password" value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} />
                <button className="add-btn" type="submit" disabled={authBusy}>{authBusy ? "Processing..." : authMode === "login" ? "Login" : "Register"}</button>
              </form>
            )}
          </article>

          <article className="card">
            <div className="section-head">
              <div>
                <p className="eyebrow">Analytics</p>
                <h2>Task Dashboard</h2>
              </div>
              <span className="tracker-badge">{busy ? "Syncing" : "Live"}</span>
            </div>

            <div className="summary-grid">
              <div className="summary-card"><span>Total</span><strong>{summary.total}</strong></div>
              <div className="summary-card"><span>Completed</span><strong>{summary.completed}</strong></div>
              <div className="summary-card"><span>Overdue</span><strong>{summary.overdue}</strong></div>
              <div className="summary-card"><span>Completion</span><strong>{completionRate}%</strong></div>
            </div>

            <div className="status-bars">
              {Object.entries(summary.byStatus).map(([key, value]) => (
                <div key={key} className="bar-row">
                  <span>{key}</span>
                  <div className="bar-track"><div className="bar-fill" style={{ width: summary.total ? `${(value / summary.total) * 100}%` : "0%" }} /></div>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="card" id="workflow">
          <div className="section-head">
            <div>
              <p className="eyebrow">Deployment Workflow</p>
              <h2>Docker Compose + CI/CD Flow</h2>
            </div>
            <span className="mini-note">Frontend, backend, MongoDB, and Mongo Express</span>
          </div>
          <img src={FlowImage} alt="CI/CD Flow Diagram" className="flow-image" />
          <p className="hint">
            The app now demonstrates not just containerization, but also user login, task ownership, analytics, API security, and a database inspection tool for the container stack.
          </p>
        </section>

        <section className="card" id="tasks">
          <div className="section-head">
            <div>
              <p className="eyebrow">Task Management</p>
              <h2>{editingTaskId ? "Edit Task" : "Create Task"}</h2>
            </div>
            <span className={`tracker-badge ${tasks.some(isOverdue) ? "warning" : ""}`}>{busy ? "Working" : "Ready"}</span>
          </div>

          <form className="task-form" onSubmit={handleTaskSubmit}>
            <input className="item-input" placeholder="Task title" value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} />
            <textarea className="item-input task-textarea" placeholder="Task description" value={taskForm.description} onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })} />

            <div className="form-grid">
              <select className="item-input" value={taskForm.status} onChange={(event) => setTaskForm({ ...taskForm, status: event.target.value })}>
                <option value="todo">Todo</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
              <select className="item-input" value={taskForm.priority} onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
              <input className="item-input" type="date" value={taskForm.dueDate} onChange={(event) => setTaskForm({ ...taskForm, dueDate: event.target.value })} />
              <input className="item-input" placeholder="Category" value={taskForm.category} onChange={(event) => setTaskForm({ ...taskForm, category: event.target.value })} />
            </div>

            <div className="button-row">
              <button className="add-btn" type="submit" disabled={busy || !token}>{editingTaskId ? "Update Task" : "Add Task"}</button>
              {editingTaskId ? <button className="clear-btn" type="button" onClick={clearTaskForm}>Cancel Edit</button> : null}
            </div>
          </form>

          <div className="filter-panel">
            <div className="section-head compact-head">
              <div>
                <p className="eyebrow">Search + Filter</p>
                <h3>Control the dataset</h3>
              </div>
              <button className="clear-btn" type="button" onClick={resetFilters} disabled={busy}>Reset Filters</button>
            </div>

            <form className="filter-grid" onSubmit={applyFilters}>
              <input className="item-input" placeholder="Search title, description, or category" value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
              <select className="item-input" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
                <option value="all">All Status</option>
                <option value="todo">Todo</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
              <select className="item-input" value={filters.priority} onChange={(event) => setFilters({ ...filters, priority: event.target.value })}>
                <option value="all">All Priority</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
              <input className="item-input" placeholder="Category filter" value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })} />
              <select className="item-input" value={filters.sortBy} onChange={(event) => setFilters({ ...filters, sortBy: event.target.value })}>
                <option value="updatedAt">Updated At</option>
                <option value="dueDate">Due Date</option>
                <option value="priority">Priority</option>
                <option value="createdAt">Created At</option>
                <option value="title">Title</option>
              </select>
              <select className="item-input" value={filters.sortOrder} onChange={(event) => setFilters({ ...filters, sortOrder: event.target.value })}>
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
              <button className="search-btn full-width" type="submit" disabled={busy || !token}>Apply Filters</button>
            </form>
          </div>

          <p className={`status ${message.includes("failed") || message.includes("Could not") || message.includes("expired") ? "error" : "ok"}`}>{message}</p>

          <div className="task-list">
            {tasks.map((task) => (
              <article key={task._id} className={`task-card priority-${task.priority} status-${task.status}`}>
                <div className="task-card-top">
                  <div>
                    <h3>{task.title}</h3>
                    <p>{task.description || "No description provided."}</p>
                  </div>
                  <div className="task-actions">
                    <button type="button" className="ghost-btn compact-btn" onClick={() => editTask(task)}>Edit</button>
                    <button type="button" className="delete-btn compact-btn" onClick={() => removeTask(task._id)}>Delete</button>
                  </div>
                </div>

                <div className="task-meta">
                  <span className="meta-pill">{task.status}</span>
                  <span className="meta-pill">{task.priority}</span>
                  <span className="meta-pill">{task.category || "general"}</span>
                  <span className={`meta-pill ${isOverdue(task) ? "meta-danger" : ""}`}>{formatDate(task.dueDate)}</span>
                </div>

                <div className="task-footer">
                  <span>Updated {formatDate(task.updatedAt)}</span>
                  <div className="inline-actions">
                    <button type="button" className="switch-btn" onClick={() => changeTaskStatus(task, "todo")}>Todo</button>
                    <button type="button" className="switch-btn" onClick={() => changeTaskStatus(task, "in-progress")}>In Progress</button>
                    <button type="button" className="switch-btn" onClick={() => changeTaskStatus(task, "done")}>Done</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="section-head">
            <div>
              <p className="eyebrow">Architecture</p>
              <h2>Why this is stronger</h2>
            </div>
          </div>
          <div className="architecture-grid">
            <article className="service-card">
              <h3>Frontend</h3>
              <p>Authenticated dashboard, task form, filtering, sorting, and direct task state updates.</p>
            </article>
            <article className="service-card">
              <h3>Backend</h3>
              <p>JWT authentication, ownership-based task storage, analytics, rate limiting, and health checks.</p>
            </article>
            <article className="service-card">
              <h3>Database</h3>
              <p>MongoDB stores users and tasks, while Mongo Express provides visibility into the container data layer.</p>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;