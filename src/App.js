import React, { useState, useEffect } from "react";
import { GraduationCap } from "lucide-react";

export default function App() {
  const [role, setRole] = useState(null);
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [page, setPage] = useState("login");
  const [selectedRegisterRole, setSelectedRegisterRole] = useState(null);

  useEffect(() => {
    const savedUsers = JSON.parse(localStorage.getItem("users")) || [];
    const savedAssignments = JSON.parse(localStorage.getItem("assignments")) || [];
    const savedSession = JSON.parse(localStorage.getItem("session"));
    setUsers(savedUsers);
    setAssignments(savedAssignments);
    if (savedSession) {
      setUser(savedSession);
      setRole(savedSession.role);
      setPage("dashboard");
    }
  }, []);

  const handleRegister = (newUser) => {
    const updatedUsers = [...users, newUser];
    setUsers(updatedUsers);
    localStorage.setItem("users", JSON.stringify(updatedUsers));

    // If a student registers, add them to any existing assignments that target "all" behaviour
    if (newUser.role === "student") {
      setAssignments((prev) => {
        const updated = prev.map((a) => {
          const mode = a.assignMode || (a.assignToAll ? "all" : "selected");
          if (mode === "all" || mode === "all_plus_selected") {
            if ((a.excludeStudents || []).includes(newUser.collegeId)) return a;
            const assignedTo = Array.from(new Set([...(a.assignedTo || []), newUser.collegeId]));
            return { ...a, assignedTo };
          } else if (mode === "all_except") {
            if ((a.excludeStudents || []).includes(newUser.collegeId)) return a;
            const assignedTo = Array.from(new Set([...(a.assignedTo || []), newUser.collegeId]));
            return { ...a, assignedTo };
          }
          return a;
        });
        localStorage.setItem("assignments", JSON.stringify(updated));
        return updated;
      });
    }

    alert("Registration successful! Please login.");
    setPage("login");
    setSelectedRegisterRole(null);
  };

  const handleLogin = (credentials) => {
    const found = users.find(
      (u) => u.collegeId === credentials.collegeId && u.password === credentials.password
    );
    if (found) {
      setUser(found);
      setRole(found.role);
      localStorage.setItem("session", JSON.stringify(found));
      setPage("dashboard");
    } else {
      alert("Invalid credentials!");
    }
  };

  const handleLogout = () => {
    setUser(null);
    setRole(null);
    localStorage.removeItem("session");
    setPage("login");
  };

  const handleCreateAssignment = (newAssignment) => {
    const mode = newAssignment.assignMode || (newAssignment.assignToAll ? "all" : "selected");
    const allStudentIds = users.filter((u) => u.role === "student").map((s) => s.collegeId);

    let assignedTo = [];
    if (mode === "all") {
      assignedTo = allStudentIds;
    } else if (mode === "all_plus_selected") {
      assignedTo = Array.from(new Set([...(allStudentIds || []), ...(newAssignment.selectedStudents || [])]));
    } else if (mode === "all_except") {
      const exclude = newAssignment.excludeStudents || [];
      assignedTo = (allStudentIds || []).filter((id) => !exclude.includes(id));
    } else {
      assignedTo = newAssignment.selectedStudents || [];
    }

    const assignment = {
      ...newAssignment,
      id: Date.now().toString(),
      createdBy: user.collegeId,
      assignedTo,
      submissions: {},
      status: "not_started",
      assignMode: mode,
      excludeStudents: newAssignment.excludeStudents || [],
    };

    const updatedAssignments = [...assignments, assignment];
    setAssignments(updatedAssignments);
    localStorage.setItem("assignments", JSON.stringify(updatedAssignments));
  };

  const handleConfirmSubmission = (assignmentId) => {
    setAssignments((prev) => {
      const updated = prev.map((a) => {
        if (a.id === assignmentId) {
          return {
            ...a,
            submissions: {
              ...(a.submissions || {}),
              [user.collegeId]: { submitted: true, date: new Date().toISOString().split("T")[0] },
            },
          };
        }
        return a;
      });
      localStorage.setItem("assignments", JSON.stringify(updated));
      return updated;
    });
  };

  const handleDeleteAssignment = (assignmentId) => {
    if (!confirm("Delete this assignment? This cannot be undone.")) return;
    setAssignments((prev) => {
      const updated = prev.filter((a) => a.id !== assignmentId);
      localStorage.setItem("assignments", JSON.stringify(updated));
      return updated;
    });
  };

  const handleUpdateAssignment = (updatedAssignment) => {
    setAssignments((prev) => {
      const updated = prev.map((a) => (a.id === updatedAssignment.id ? { ...a, ...updatedAssignment } : a));
      localStorage.setItem("assignments", JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center p-4">
      {page === "register" && !selectedRegisterRole && (
        <div className="bg-white p-8 rounded-2xl shadow-lg w-full max-w-md text-center">
          <h2 className="text-2xl font-bold text-blue-600 mb-6">Register As</h2>
          <div className="flex flex-col gap-4">
            <button onClick={() => setSelectedRegisterRole("student")} className="bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">Student</button>
            <button onClick={() => setSelectedRegisterRole("admin")} className="bg-green-600 text-white py-2 rounded hover:bg-green-700 transition">Admin</button>
            <button onClick={() => setPage("login")} className="text-gray-600 text-sm underline mt-2">Back to Login</button>
          </div>
        </div>
      )}

      {page === "register" && selectedRegisterRole && (
        <RegisterForm onRegister={handleRegister} onBack={() => setSelectedRegisterRole(null)} role={selectedRegisterRole} />
      )}

      {page === "login" && <LoginForm onLogin={handleLogin} onSwitch={() => setPage("register")} />}

      {page === "dashboard" && user && (
        <Dashboard
          user={user}
          role={role}
          users={users}
          assignments={assignments}
          onCreateAssignment={handleCreateAssignment}
          onConfirmSubmission={handleConfirmSubmission}
          onLogout={handleLogout}
          onDeleteAssignment={handleDeleteAssignment}
          onUpdateAssignment={handleUpdateAssignment}
        />
      )}
    </div>
  );
}

function RegisterForm({ onRegister, onBack, role }) {
  const [form, setForm] = useState({ name: "", collegeId: "", password: "" });
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name || !form.collegeId || !form.password) {
      alert("Please fill all fields");
      return;
    }
    onRegister({ ...form, role });
  };
  return (
    <div className="bg-white p-6 rounded-2xl shadow-lg w-full max-w-md">
      <h2 className="text-2xl font-bold text-center mb-6 text-blue-600">{role === "student" ? "Student Registration" : "Admin Registration"}</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="text" placeholder="Full Name" className="w-full border p-2 rounded" onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input type="text" placeholder="College ID" className="w-full border p-2 rounded" onChange={(e) => setForm({ ...form, collegeId: e.target.value })} />
        <input type="password" placeholder="Password" className="w-full border p-2 rounded" onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition">Register as {role === "student" ? "Student" : "Admin"}</button>
      </form>
      <p className="text-center mt-3 text-sm">
        <button className="text-gray-600 underline" onClick={onBack}>⬅ Back</button>
      </p>
    </div>
  );
}

function LoginForm({ onLogin, onSwitch }) {
  const [form, setForm] = useState({ collegeId: "", password: "" });
  const handleSubmit = (e) => { e.preventDefault(); onLogin(form); };
  return (
    <div className="bg-white p-6 rounded-2xl shadow-lg w-full max-w-md">
      <h2 className="text-2xl font-bold text-center mb-6 text-green-600">Login</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="text" placeholder="College ID" className="w-full border p-2 rounded" onChange={(e) => setForm({ ...form, collegeId: e.target.value })} />
        <input type="password" placeholder="Password" className="w-full border p-2 rounded" onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button type="submit" className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700 transition">Login</button>
      </form>
      <p className="text-center mt-3 text-sm">Don't have an account? <button className="text-blue-600 font-medium" onClick={onSwitch}>Register</button></p>
    </div>
  );
}

function RoleSelection({ onSelectRole }) {
  return (
    <div className="flex flex-col items-center justify-center bg-gray-50 p-8 rounded-2xl shadow-lg max-w-4xl w-full">
      <h1 className="text-3xl font-semibold text-gray-800 flex items-center gap-2 mb-2"><GraduationCap size={32} className="text-blue-600" />Assignment Hub</h1>
      <p className="text-gray-500 mb-8">Manage assignments and track student progress</p>
      <div className="flex flex-col sm:flex-row gap-6">
        <div onClick={() => onSelectRole("student")} className="cursor-pointer bg-white shadow-md rounded-2xl border border-gray-200 hover:shadow-lg transition-all duration-300 p-6 w-72 text-center">
          <div className="text-4xl mb-3">🎓</div>
          <h2 className="text-xl font-semibold mb-2">Student</h2>
        </div>
        <div onClick={() => onSelectRole("admin")} className="cursor-pointer bg-white shadow-md rounded-2xl border border-gray-200 hover:shadow-lg transition-all duration-300 p-6 w-72 text-center">
          <div className="text-4xl mb-3">🧑‍💼</div>
          <h2 className="text-xl font-semibold mb-2">Admin</h2>
        </div>
      </div>
    </div>
  );
}

function Dashboard({ user, role, users, assignments, onCreateAssignment, onConfirmSubmission, onLogout, onDeleteAssignment, onUpdateAssignment }) {
  return (
    <div className="w-full min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center p-4 bg-white shadow-sm mb-6">
          <h2 className="text-xl font-semibold text-gray-800">Welcome, {user.name}</h2>
          <button onClick={onLogout} className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition">Logout</button>
        </div>
        {role === "student" ? (
          <StudentDashboard user={user} assignments={assignments} onConfirmSubmission={onConfirmSubmission} />
        ) : (
          <AdminDashboard user={user} users={users} assignments={assignments} onCreateAssignment={onCreateAssignment} onDeleteAssignment={onDeleteAssignment} onUpdateAssignment={onUpdateAssignment} />
        )}
      </div>
    </div>
  );
}

function StudentDashboard({ user, assignments, onConfirmSubmission }) {
  const [filter, setFilter] = React.useState("all");
  const [activeAssign, setActiveAssign] = React.useState(null);
  const [showStep1, setShowStep1] = React.useState(false);
  const [showFinal, setShowFinal] = React.useState(false);

  const myAssignments = React.useMemo(() => assignments.filter((a) => {
    const isAssigned = a.assignToAll || (a.assignedTo || []).includes(user.collegeId);
    return isAssigned;
  }), [assignments, user.collegeId]);

  const todayISO = React.useMemo(() => {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  }, []);

  const getIsSubmitted = (a) => Boolean(a.submissions?.[user.collegeId]?.submitted) || a.status === "submitted";

  const counts = React.useMemo(() => {
    const total = myAssignments.length;
    const submitted = myAssignments.filter((a) => getIsSubmitted(a)).length;
    const overdue = myAssignments.filter((a) => { if (getIsSubmitted(a)) return false; if (a.status === "overdue") return true; return a.dueDate && a.dueDate < todayISO; }).length;
    const pending = total - submitted - overdue;
    return { total, submitted, pending, overdue };
  }, [myAssignments, todayISO]);

  function openSubmitFlow(assignment) { setActiveAssign(assignment); setShowStep1(true); setShowFinal(false); }
  function closeAllModals() { setShowStep1(false); setShowFinal(false); setActiveAssign(null); }
  function step1Confirm() { setShowStep1(false); setShowFinal(true); }
  function finalConfirm() { if (!activeAssign) return; onConfirmSubmission(activeAssign.id); setTimeout(() => { closeAllModals(); }, 120); }

  const filtered = React.useMemo(() => {
    if (filter === "all") return myAssignments;
    if (filter === "not_started") return myAssignments.filter((a) => !getIsSubmitted(a) && (a.status === "not_started" || a.status === undefined));
    if (filter === "in_progress") return myAssignments.filter((a) => a.status === "in_progress");
    if (filter === "submitted") return myAssignments.filter((a) => getIsSubmitted(a));
    if (filter === "overdue") return myAssignments.filter((a) => !getIsSubmitted(a) && (a.status === "overdue" || (a.dueDate && a.dueDate < todayISO)));
    return myAssignments;
  }, [filter, myAssignments, todayISO]);

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Assignment Hub</h1>
          <p className="text-sm text-gray-500">Your assignments</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-600">{user.role?.toUpperCase()}</div>
          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-medium">{user.name?.[0]?.toUpperCase() || "U"}</div>
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard title="Total Assignments" value={counts.total} />
        <StatCard title="Submitted" value={counts.submitted} accent="green" />
        <StatCard title="Pending" value={counts.pending} accent="yellow" />
        <StatCard title="Overdue" value={counts.overdue} accent="red" />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Your Assignments</h2>
            <div className="flex items-center gap-3">
              <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded p-2 border bg-white">
                <option value="all">All Assignments</option>
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="submitted">Submitted</option>
                <option value="overdue">Overdue</option>
              </select>
              <div className="text-sm text-gray-500">{counts.total} total</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((a) => {
              const isSubmitted = getIsSubmitted(a);
              return (
                <div key={a.id} className="bg-white rounded-2xl p-5 shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold">{a.title}</h3>
                      <div className="text-xs text-gray-500">Due {formatDate(a.dueDate)}</div>
                    </div>
                    <StatusBadge status={isSubmitted ? "submitted" : a.status || "not_started"} />
                  </div>
                  <p className="text-sm text-gray-600 mb-4">{a.description}</p>
                  <div className="flex gap-3">
                    <button onClick={() => window.open(a.driveLink || a.link || "#", "_blank")} className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm">Open Assignment Link</button>
                    {!isSubmitted ? (
                      <button onClick={() => openSubmitFlow(a)} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm">Submit Assignment</button>
                    ) : (
                      <div className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm">Submitted</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="bg-white rounded-2xl p-5 shadow h-fit">
          <div className="flex items-center justify-between mb-4"><h3 className="font-semibold">Summary</h3></div>
          <div className="space-y-3">
            <div className="text-sm"><div className="text-xs text-gray-500">Total</div><div className="font-medium">{counts.total}</div></div>
            <div className="text-sm"><div className="text-xs text-gray-500">Submitted</div><div className="font-medium">{counts.submitted}</div></div>
            <div className="text-sm"><div className="text-xs text-gray-500">Pending</div><div className="font-medium">{counts.pending}</div></div>
            <div className="text-sm"><div className="text-xs text-gray-500">Overdue</div><div className="font-medium">{counts.overdue}</div></div>
          </div>
        </aside>
      </div>

      {showStep1 && activeAssign && (
        <Modal onClose={closeAllModals}>
          <div className="max-w-md w-full">
            <div className="flex justify-between items-start mb-2"><h3 className="text-lg font-semibold">Confirm Submission</h3></div>
            <p className="text-sm text-gray-600 mb-4">You are about to submit the assignment: <strong>{activeAssign.title}</strong></p>
            <div className="mb-5 bg-gray-50 p-3 rounded"><p className="font-medium text-sm mb-2">Before you proceed:</p>
              <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1"><li>Have you completed all requirements?</li><li>Have you uploaded your work to the Drive link?</li><li>Have you reviewed your submission?</li></ul>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={closeAllModals} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100">Cancel</button>
              <button onClick={step1Confirm} className="px-4 py-2 rounded-lg bg-blue-600 text-white">Yes, I have submitted</button>
            </div>
          </div>
        </Modal>
      )}

      {showFinal && activeAssign && (
        <Modal onClose={closeAllModals}>
          <div className="max-w-sm w-full">
            <div className="flex justify-between items-start mb-2"><h3 className="text-lg font-semibold">Final Confirmation</h3></div>
            <p className="text-sm text-gray-700 mb-4">Are you absolutely sure you want to mark this assignment as submitted? This action will be recorded.</p>
            <div className="mb-4 bg-gray-50 p-3 rounded text-sm text-gray-600">You can verify your submission status in your dashboard after confirming.</div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowFinal(false)} className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100">Go Back</button>
              <button onClick={finalConfirm} className="px-4 py-2 rounded-lg bg-blue-600 text-white">Confirm Submission</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function StatCard({ title, value, accent }) {
  const colors = { green: "text-green-600", yellow: "text-yellow-500", red: "text-red-600" };
  return (
    <div className="bg-white rounded-2xl p-4 shadow flex items-center gap-4">
      <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M9 2H15V4H19V20H5V4H9V2Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </div>
      <div><div className="text-sm text-gray-500">{title}</div><div className={`text-xl font-semibold ${colors[accent] || ""}`}>{value}</div></div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = { not_started: { text: "Not Started", cls: "bg-gray-200 text-gray-700" }, in_progress: { text: "In Progress", cls: "bg-yellow-100 text-yellow-800" }, submitted: { text: "Submitted", cls: "bg-green-100 text-green-800" }, overdue: { text: "Overdue", cls: "bg-red-100 text-red-800" } };
  const item = map[status] || map.not_started;
  return <div className={`px-3 py-1 rounded-full text-xs font-medium ${item.cls}`}>{item.text}</div>;
}

function Modal({ children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl p-6 w-full">{children}</div>
    </div>
  );
}

function AdminDashboard({ user, users, assignments, onCreateAssignment, onDeleteAssignment, onUpdateAssignment }) {
  const students = (users || []).filter((u) => u.role === "student");
  const myAssignments = (assignments || []).filter((a) => String(a.createdBy) === String(user.collegeId));

  const [form, setForm] = useState({ title: "", dueDate: "", driveLink: "", description: "", assignMode: "selected", selectedStudents: [], excludeStudents: [] });

  const handleStudentSelect = (id) => { setForm((p) => { const exists = p.selectedStudents.includes(id); return { ...p, selectedStudents: exists ? p.selectedStudents.filter((s) => s !== id) : [...p.selectedStudents, id] }; }); };
  const handleExcludeSelect = (id) => { setForm((p) => { const exists = p.excludeStudents.includes(id); return { ...p, excludeStudents: exists ? p.excludeStudents.filter((s) => s !== id) : [...p.excludeStudents, id] }; }); };

  const submitCreate = (e) => {
    e.preventDefault();
    if (!form.title || !form.dueDate || !form.driveLink) { alert("Please fill required fields."); return; }
    if (form.assignMode === "selected" && form.selectedStudents.length === 0) { alert("Please select at least one student or choose a different assign mode."); return; }

    const newA = {
      title: form.title,
      dueDate: form.dueDate,
      driveLink: form.driveLink,
      description: form.description,
      assignMode: form.assignMode,
      selectedStudents: form.selectedStudents,
      excludeStudents: form.excludeStudents,
    };

    onCreateAssignment(newA);
    setForm({ title: "", dueDate: "", driveLink: "", description: "", assignMode: "selected", selectedStudents: [], excludeStudents: [] });
  };

  const completionPercent = (assignment) => {
    const assigned = assignment.assignedTo || [];
    if (assigned.length === 0) return 0;
    const done = assigned.reduce((acc, sid) => acc + (assignment.submissions?.[sid]?.submitted ? 1 : 0), 0);
    return Math.round((done / assigned.length) * 100);
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-semibold">Admin Dashboard</h1><p className="text-sm text-gray-500">Manage assignments and track student progress</p></div></div>

      <form onSubmit={submitCreate} className="bg-white rounded-2xl p-4 shadow space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} placeholder="Title" className="border p-2 rounded" />
          <input value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} type="date" className="border p-2 rounded" />
          <input value={form.driveLink} onChange={(e) => setForm((p) => ({ ...p, driveLink: e.target.value }))} placeholder="Google Drive Link" className="border p-2 rounded md:col-span-2" />
          <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="Description" className="border p-2 rounded md:col-span-2" />

          <div className="md:col-span-2 p-2 border rounded space-y-2">
            <div className="text-sm font-medium mb-1">Assign mode</div>
            <label className="flex items-center gap-2"><input type="radio" name="mode" checked={form.assignMode === "selected"} onChange={() => setForm((p) => ({ ...p, assignMode: "selected" }))} /> <span className="text-sm">Selected students only</span></label>
            <label className="flex items-center gap-2"><input type="radio" name="mode" checked={form.assignMode === "all"} onChange={() => setForm((p) => ({ ...p, assignMode: "all" }))} /> <span className="text-sm">All current & future students</span></label>
            <label className="flex items-center gap-2"><input type="radio" name="mode" checked={form.assignMode === "all_plus_selected"} onChange={() => setForm((p) => ({ ...p, assignMode: "all_plus_selected" }))} /> <span className="text-sm">All + also ensure these additional IDs (union)</span></label>
            <label className="flex items-center gap-2"><input type="radio" name="mode" checked={form.assignMode === "all_except"} onChange={() => setForm((p) => ({ ...p, assignMode: "all_except" }))} /> <span className="text-sm">All except selected (exclude list)</span></label>
          </div>

          <div className="md:col-span-2 border rounded p-2 max-h-40 overflow-auto">
            {form.assignMode === "all_except" ? (
              <>
                <div className="text-xs text-gray-500 mb-2">Select students to <strong>exclude</strong> from "All"</div>
                {students.map((s) => (
                  <label key={s.collegeId} className="flex items-center gap-2"><input type="checkbox" checked={form.excludeStudents.includes(s.collegeId)} onChange={() => handleExcludeSelect(s.collegeId)} /> <span className="text-sm">{s.name} ({s.collegeId})</span></label>
                ))}
              </>
            ) : (
              <>
                <div className="text-xs text-gray-500 mb-2">Select students to assign (if using Selected or All+Selected)</div>
                {students.map((s) => (
                  <label key={s.collegeId} className="flex items-center gap-2"><input type="checkbox" checked={form.selectedStudents.includes(s.collegeId)} onChange={() => handleStudentSelect(s.collegeId)} /> <span className="text-sm">{s.name} ({s.collegeId})</span></label>
                ))}
              </>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-3"><button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">Create Assignment</button></div>
      </form>

      <div className="space-y-4">
        {myAssignments.length === 0 && <div className="bg-white p-6 rounded-2xl shadow text-center text-gray-500">No assignments yet</div>}
        {myAssignments.map((a) => (
          <div key={a.id} className="bg-white p-4 rounded-2xl shadow">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold">{a.title}</h3>
                <div className="text-xs text-gray-500">Due {a.dueDate}</div>
                <a className="text-blue-600 text-sm block mt-2" href={a.driveLink} target="_blank" rel="noreferrer">Open Drive Link</a>
              </div>
              <div className="text-right"><div className="text-sm text-gray-500">Completion</div><div className="text-lg font-semibold">{completionPercent(a)}%</div></div>
            </div>

            <div className="mt-4 space-y-2">
              {(a.assignedTo || []).map((sid) => {
                const sUser = students.find((x) => x.collegeId === sid) || users.find((x) => x.collegeId === sid);
                const done = Boolean(a.submissions?.[sid]?.submitted);
                return (
                  <div key={sid} className="flex items-center gap-3"><div className="w-40 text-sm">{sUser ? `${sUser.name}` : sid}</div><div className="flex-1 h-3 bg-gray-200 rounded overflow-hidden"><div className={`h-full ${done ? "bg-green-500" : "bg-gray-300"}`} style={{ width: done ? "100%" : "6%" }} /></div><div className="w-20 text-xs text-right">{done ? "Submitted" : "Not submitted"}</div></div>
                );
              })}
            </div>

            <div className="mt-4 flex justify-end gap-2"><button onClick={() => { if (confirm("Delete assignment?")) onDeleteAssignment(a.id); }} className="text-red-600 text-sm">Delete</button><button onClick={() => { const updatedTitle = prompt("Edit title", a.title); if (updatedTitle !== null) onUpdateAssignment({ ...a, title: updatedTitle }); }} className="text-sm">Edit</button></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
