import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  LogOut,
  Plus,
  Shield,
  Users,
  AlertTriangle
} from 'lucide-react';
import { api } from './api.js';

const emptyTask = {
  title: '',
  description: '',
  project: '',
  assignedTo: '',
  priority: 'Medium',
  status: 'Todo',
  dueDate: ''
};

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = mode === 'signup' ? form : { email: form.email, password: form.password };
      const data = await api(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(payload) });
      localStorage.setItem('token', data.token);
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <div className="brand-mark">
          <FolderKanban size={30} />
        </div>
        <h1>Team Task Manager</h1>
        <p>Projects, assignments, and progress tracking for focused delivery teams.</p>
        <form onSubmit={submit} className="stack">
          {mode === 'signup' && (
            <label>
              Name
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              minLength="6"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="primary" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account'}
          </button>
        </form>
        <button className="link-button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
          {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Login'}
        </button>
      </section>
    </main>
  );
}

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <article className={`stat ${tone || ''}`}>
      <Icon size={22} />
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [projectForm, setProjectForm] = useState({ name: '', description: '', members: [] });
  const [taskForm, setTaskForm] = useState(emptyTask);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const selectedProject = useMemo(
    () => projects.find((project) => project._id === taskForm.project),
    [projects, taskForm.project]
  );
  const assignees = selectedProject?.members?.length ? selectedProject.members : users;

  async function loadAll() {
    setError('');
    try {
      const [dashboardData, usersData, projectsData, tasksData] = await Promise.all([
        api('/dashboard'),
        api('/users'),
        api('/projects'),
        api('/tasks')
      ]);
      setDashboard(dashboardData);
      setUsers(usersData);
      setProjects(projectsData);
      setTasks(tasksData);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    async function boot() {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const me = await api('/auth/me');
        setUser(me);
      } catch {
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    }
    boot();
  }, []);

  useEffect(() => {
    if (user) loadAll();
  }, [user]);

  async function createProject(event) {
    event.preventDefault();
    setNotice('');
    try {
      await api('/projects', { method: 'POST', body: JSON.stringify(projectForm) });
      setProjectForm({ name: '', description: '', members: [] });
      setNotice('Project created');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function createTask(event) {
    event.preventDefault();
    setNotice('');
    try {
      await api('/tasks', { method: 'POST', body: JSON.stringify(taskForm) });
      setTaskForm(emptyTask);
      setNotice('Task created');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateTask(task, status) {
    try {
      await api(`/tasks/${task._id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function updateRole(id, role) {
    try {
      await api(`/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    setUser(null);
  }

  if (loading) return <div className="loading">Loading workspace...</div>;
  if (!user) return <AuthScreen onAuth={setUser} />;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="logo-row">
          <FolderKanban size={28} />
          <div>
            <strong>TaskFlow</strong>
            <span>{user.role}</span>
          </div>
        </div>
        <nav>
          {[
            ['dashboard', ClipboardList, 'Dashboard'],
            ['projects', FolderKanban, 'Projects'],
            ['tasks', CheckCircle2, 'Tasks'],
            ['team', Users, 'Team']
          ].map(([key, Icon, label]) => (
            <button key={key} className={view === key ? 'active' : ''} onClick={() => setView(key)}>
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>
        <button className="logout" onClick={logout}>
          <LogOut size={18} />
          Logout
        </button>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <h1>{view[0].toUpperCase() + view.slice(1)}</h1>
            <p>Welcome back, {user.name}</p>
          </div>
          <span className="role-pill">
            <Shield size={16} />
            {user.role}
          </span>
        </header>

        {error && <div className="alert">{error}</div>}
        {notice && <div className="success">{notice}</div>}

        {view === 'dashboard' && dashboard && (
          <>
            <section className="stats-grid">
              <StatCard icon={FolderKanban} label="Projects" value={dashboard.totalProjects} />
              <StatCard icon={ClipboardList} label="Tasks" value={dashboard.totalTasks} />
              <StatCard icon={CheckCircle2} label="Done" value={dashboard.status.done} tone="green" />
              <StatCard icon={AlertTriangle} label="Overdue" value={dashboard.overdue} tone="red" />
            </section>
            <section className="panel">
              <h2>Recent activity</h2>
              <div className="task-list">
                {dashboard.recentTasks.map((task) => (
                  <article className="task-row" key={task._id}>
                    <div>
                      <strong>{task.title}</strong>
                      <span>{task.project?.name} / {task.assignedTo?.name}</span>
                    </div>
                    <StatusBadge status={task.status} />
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {view === 'projects' && (
          <section className="two-column">
            <form className="panel stack" onSubmit={createProject}>
              <h2>Create project</h2>
              <label>
                Name
                <input value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} required />
              </label>
              <label>
                Description
                <textarea value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
              </label>
              <label>
                Team members
                <select
                  multiple
                  value={projectForm.members}
                  onChange={(e) =>
                    setProjectForm({ ...projectForm, members: [...e.target.selectedOptions].map((option) => option.value) })
                  }
                >
                  {users.map((member) => (
                    <option key={member._id} value={member._id}>{member.name}</option>
                  ))}
                </select>
              </label>
              <button className="primary"><Plus size={18} />Create project</button>
            </form>
            <section className="panel">
              <h2>Projects</h2>
              <div className="cards">
                {projects.map((project) => (
                  <article className="item-card" key={project._id}>
                    <strong>{project.name}</strong>
                    <p>{project.description || 'No description'}</p>
                    <span>{project.members?.length || 0} members</span>
                  </article>
                ))}
              </div>
            </section>
          </section>
        )}

        {view === 'tasks' && (
          <section className="two-column wide-left">
            <section className="panel">
              <h2>Tasks</h2>
              <div className="task-list">
                {tasks.map((task) => (
                  <article className="task-row" key={task._id}>
                    <div>
                      <strong>{task.title}</strong>
                      <span>{task.project?.name} / {task.assignedTo?.name} / due {new Date(task.dueDate).toLocaleDateString()}</span>
                    </div>
                    <select value={task.status} onChange={(e) => updateTask(task, e.target.value)}>
                      <option>Todo</option>
                      <option>In Progress</option>
                      <option>Done</option>
                    </select>
                  </article>
                ))}
              </div>
            </section>
            <form className="panel stack" onSubmit={createTask}>
              <h2>Create task</h2>
              <label>
                Title
                <input value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
              </label>
              <label>
                Project
                <select value={taskForm.project} onChange={(e) => setTaskForm({ ...taskForm, project: e.target.value, assignedTo: '' })} required>
                  <option value="">Select project</option>
                  {projects.map((project) => <option key={project._id} value={project._id}>{project.name}</option>)}
                </select>
              </label>
              <label>
                Assignee
                <select value={taskForm.assignedTo} onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })} required>
                  <option value="">Select member</option>
                  {assignees.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}
                </select>
              </label>
              <label>
                Due date
                <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} required />
              </label>
              <label>
                Priority
                <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </label>
              <label>
                Description
                <textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
              </label>
              <button className="primary"><Plus size={18} />Create task</button>
            </form>
          </section>
        )}

        {view === 'team' && (
          <section className="panel">
            <h2>Team access</h2>
            <div className="task-list">
              {users.map((member) => (
                <article className="task-row" key={member._id}>
                  <div>
                    <strong>{member.name}</strong>
                    <span>{member.email}</span>
                  </div>
                  {user.role === 'Admin' ? (
                    <select value={member.role} onChange={(e) => updateRole(member._id, e.target.value)}>
                      <option>Admin</option>
                      <option>Member</option>
                    </select>
                  ) : (
                    <StatusBadge status={member.role} />
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function StatusBadge({ status }) {
  return <span className={`status ${status.toLowerCase().replaceAll(' ', '-')}`}>{status}</span>;
}

export default App;
