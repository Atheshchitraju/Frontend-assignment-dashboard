import React, { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "assignment_hub_data_v1";

const initialAssignments = [
  {
    id: "a1",
    title: "React: Fundamentals Project",
    dueDate: "2025-10-31",
    status: "not_started",
    description:
      "Build a to-do list application using React hooks and component composition. Include add, delete, and toggle functionality.",
    assignedTo: [],
  },
  {
    id: "a2",
    title: "CSS Grid Layout Challenge",
    dueDate: "2025-11-06",
    status: "not_started",
    description:
      "Create a responsive photo gallery using CSS Grid. Must work on mobile, tablet, and desktop screens.",
    assignedTo: [],
  },
];

function formatDate(dstr) {
  const d = new Date(dstr + "T00:00:00");
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function todayISO() {
  const t = new Date();
  const yyyy = t.getFullYear();
  const mm = String(t.getMonth() + 1).padStart(2, "0");
  const dd = String(t.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function AssignmentHub({ user, assignments: externalAssignments, onConfirmSubmission }) {
  const [localAssignments, setLocalAssignments] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.error(e);
    }
    return initialAssignments;
  });
  const [filter, setFilter] = useState("all");
  const assignments = externalAssignments && externalAssignments.length ? externalAssignments : localAssignments;

  useEffect(() => {
    const now = todayISO();
    setLocalAssignments((prev) =>
      prev.map((a) => {
        if (a.status === "submitted") return a;
        if (a.dueDate < now) return { ...a, status: "overdue" };
        return a;
      })
    );
  }, []);

  useEffect(() => {
    if (!externalAssignments || externalAssignments.length === 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localAssignments));
    }
  }, [localAssignments, externalAssignments]);

  const counts = useMemo(() => {
    const total = assignments.length;
    const submitted = assignments.filter((a) => a.status === "submitted").length;
    const overdue = assignments.filter((a) => a.status === "overdue").length;
    const pending = total - submitted - overdue;
    return { total, submitted, pending, overdue };
  }, [assignments]);

  function changeStatus(id, newStatus) {
    if (externalAssignments && externalAssignments.length) {
      if (onConfirmSubmission && newStatus === "submitted") {
        onConfirmSubmission(id);
      }
      return;
    }
    setLocalAssignments((prev) => prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a)));
  }

  function handleSubmit(id) {
    changeStatus(id, "submitted");
  }

  function handleStart(id) {
    changeStatus(id, "in_progress");
  }

  function handleOpenLink(a) {
    if (a.driveLink) {
      window.open(a.driveLink, "_blank");
      return;
    }
    alert(`Open: ${a.title}`);
  }

  function filteredAssignments() {
    const list = assignments.filter((a) => {
      if (user && a.assignedTo && a.assignedTo.length > 0) {
        return a.assignedTo.includes(user.collegeId);
      }
      return true;
    });

    if (filter === "all") return list;
    return list.filter((a) => a.status === filter);
  }

  return (
    <div className="space-y-6 p-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Assignment Hub</h1>
          <p className="text-sm text-gray-500">Your assignments</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-500">{user ? user.name : "Student"}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <SummaryCard title="Total Assignments" value={counts.total} />
        <SummaryCard title="Submitted" value={counts.submitted} color="green" />
        <SummaryCard title="Pending" value={counts.pending} color="yellow" />
        <SummaryCard title="Overdue" value={counts.overdue} color="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Your Assignments</h2>
            <div className="text-sm text-gray-500">{counts.total} total</div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAssignments().map((a) => (
              <div key={a.id} className="bg-white rounded-2xl p-5 shadow">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold">{a.title}</h3>
                    <div className="text-xs text-gray-500">Due {formatDate(a.dueDate)}</div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>

                <p className="text-sm text-gray-600 mb-4">{a.description}</p>

                <div className="flex gap-3">
                  <button onClick={() => handleOpenLink(a)} className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm">
                    Open Assignment Link
                  </button>

                  {a.status !== "submitted" ? (
                    <>
                      {a.status === "not_started" && (
                        <button onClick={() => handleStart(a.id)} className="px-4 py-2 rounded-lg bg-yellow-500 text-white text-sm">
                          Start Assignment
                        </button>
                      )}

                      <button onClick={() => handleSubmit(a.id)} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm">
                        Submit Assignment
                      </button>
                    </>
                  ) : (
                    <div className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm">Submitted</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="bg-white rounded-2xl p-5 shadow h-fit">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Filters</h3>
          </div>

          <div className="mb-4">
            <label className="block text-xs text-gray-500 mb-2">View</label>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="w-full rounded-md p-2 border border-gray-300 bg-white">
              <option value="all">All Assignments</option>
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="submitted">Submitted</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>

          <div className="space-y-3 text-sm text-gray-700">
            <div>
              <div className="text-xs text-gray-500">Total</div>
              <div className="font-medium">{counts.total}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Submitted</div>
              <div className="font-medium">{counts.submitted}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Pending</div>
              <div className="font-medium">{counts.pending}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500">Overdue</div>
              <div className="font-medium">{counts.overdue}</div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* small helper components */

function SummaryCard({ title, value, color }) {
  const colorMap = {
    green: "text-green-600",
    yellow: "text-yellow-500",
    red: "text-red-500",
  };
  return (
    <div className="bg-white rounded-2xl p-4 shadow flex items-center gap-4">
      <div>
        <div className="text-sm text-gray-500">{title}</div>
        <div className={`text-2xl font-semibold ${color ? colorMap[color] : ""}`}>{value}</div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    not_started: { text: "Not Started", cls: "bg-gray-200 text-gray-700" },
    in_progress: { text: "In Progress", cls: "bg-yellow-100 text-yellow-800" },
    submitted: { text: "Submitted", cls: "bg-green-100 text-green-800" },
    overdue: { text: "Overdue", cls: "bg-red-100 text-red-800" },
  };
  const item = map[status] || map.not_started;
  return <div className={`px-3 py-1 rounded-full text-xs font-medium ${item.cls}`}>{item.text}</div>;
}