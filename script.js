let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let editIndex = null;


/* ================= TOAST ================= */

function showToast(message, type) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = "toast " + type + " show";
    setTimeout(() => {
        toast.className = "toast " + type;
    }, 2500);
}


/* ================= MODAL ================= */

const modal = document.getElementById("taskModal");
const openBtn = document.getElementById("openModalBtn");
const closeBtn = document.querySelector(".close");

function openModal() {
    if (modal) modal.style.display = "flex";
}

function closeModal() {
    if (modal) modal.style.display = "none";
}

if (openBtn) openBtn.onclick = openModal;
if (closeBtn) closeBtn.onclick = closeModal;

window.onclick = (e) => {
    if (e.target === modal) closeModal();
};


/* ================= ADD / UPDATE TASK ================= */

const form = document.getElementById("taskForm");

if (form) {
    form.addEventListener("submit", function (e) {
        e.preventDefault();

        const name = document.getElementById("taskName").value;
        const subject = document.getElementById("subject").value;
        const dueDate = document.getElementById("dueDate").value;
        const priority = document.getElementById("priority").value;
        const status = document.getElementById("status").value;
        const category = document.querySelector('input[name="category"]:checked').value.toLowerCase();
        const progress = parseInt(document.getElementById("progress").value) || 0;
        const description = document.getElementById("description").value;

        const task = {
            name,
            subject,
            dueDate,
            priority,
            status,
            category,
            progress: status === "Completed" ? 100 : progress,
            description,
            createdAt: Date.now()
        };

        if (editIndex !== null) {
            task.createdAt = tasks[editIndex].createdAt;
            tasks[editIndex] = task;
            editIndex = null;
            showToast("Task updated!", "edit");
        } else {
            tasks.push(task);
            showToast("Task saved!", "success");
        }

        localStorage.setItem("tasks", JSON.stringify(tasks));
        form.reset();
        closeModal();
        renderTasks();
        renderDashboard();
    });
}


/* ================= BADGE HELPERS ================= */

function getPriorityBadge(priority) {
    const cls = "badge-" + priority.toLowerCase();
    return `<span class="badge ${cls}">${priority}</span>`;
}

function getStatusBadge(status) {
    const map = {
        "Completed":  "badge-completed",
        "In Progress": "badge-inprogress",
        "Pending":    "badge-pending"
    };
    const cls = map[status] || "badge-pending";
    return `<span class="badge ${cls}">${status}</span>`;
}


/* ================= FILTER & SORT ================= */

function getFilteredTasks(categoryType) {

    let filtered = tasks.filter(task => task.category === categoryType);

    const searchName = document.getElementById("searchTask")?.value.toLowerCase() || "";
    const searchSubject = document.getElementById("searchSubject")?.value.toLowerCase() || "";
    const priorityFilter = document.getElementById("filterPriority")?.value || "";
    const statusFilter = document.getElementById("filterStatus")?.value || "";
    const sortType = document.getElementById("sortTasks")?.value || "";

    if (searchName) {
        filtered = filtered.filter(t => t.name.toLowerCase().includes(searchName));
    }

    if (searchSubject) {
        filtered = filtered.filter(t => t.subject.toLowerCase().includes(searchSubject));
    }

    if (priorityFilter) {
        filtered = filtered.filter(t => t.priority === priorityFilter);
    }

    if (statusFilter) {
        filtered = filtered.filter(t => t.status === statusFilter);
    }

    if (sortType === "dueAsc") {
        filtered.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    }

    if (sortType === "dueDesc") {
        filtered.sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate));
    }

    if (sortType === "priority") {
        const order = { High: 1, Medium: 2, Low: 3 };
        filtered.sort((a, b) => order[a.priority] - order[b.priority]);
    }

    if (sortType === "progress") {
        filtered.sort((a, b) => b.progress - a.progress);
    }

    if (sortType === "newest") {
        filtered.sort((a, b) => b.createdAt - a.createdAt);
    }

    if (sortType === "az") {
        filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    return filtered;
}


/* ================= RENDER TASKS ================= */

function renderTasks() {

    const tbody = document.querySelector("#taskTableBody tbody");
    if (!tbody) return;

    tbody.innerHTML = "";

    let categoryType = "academic";
    if (window.location.pathname.includes("extracurricular")) {
        categoryType = "extra";
    }

    const filteredTasks = getFilteredTasks(categoryType);

    if (filteredTasks.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state">No tasks found. Add one above!</div></td></tr>`;
        return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    filteredTasks.forEach(task => {

        const tr = document.createElement("tr");
        const dueDateObj = new Date(task.dueDate);
        const daysDiff = Math.ceil((dueDateObj - today) / (1000 * 60 * 60 * 24));
        const isOverdue = dueDateObj < today && task.status !== "Completed";

        if (task.status === "Completed") {
            tr.classList.add("completed-row");
        } else if (isOverdue) {
            tr.classList.add("overdue-row");
        } else if (daysDiff <= 3) {
            tr.classList.add("duesoon-row");
        }

        const statusCell = isOverdue
            ? `<span class="badge badge-overdue">Overdue</span>`
            : getStatusBadge(task.status);

        tr.innerHTML = `
            <td>${task.name}</td>
            <td>${task.subject}</td>
            <td>${task.dueDate}</td>
            <td>${getPriorityBadge(task.priority)}</td>
            <td>${statusCell}</td>
            <td>
                <div class="progress-container">
                    <div class="progress-bar" style="width:${task.progress}%"></div>
                </div>
            </td>
            <td>${task.description || "—"}</td>
            <td>${new Date(task.createdAt).toLocaleDateString()}</td>
            <td>
                <button class="edit-btn" onclick="editTask(${task.createdAt})">Edit</button>
                <button class="delete-btn" onclick="deleteTask(${task.createdAt})">Delete</button>
            </td>
        `;

        tbody.appendChild(tr);
    });
}


/* ================= EDIT ================= */

function editTask(createdAt) {

    const task = tasks.find(t => t.createdAt === createdAt);
    if (!task) return;

    document.getElementById("taskName").value = task.name;
    document.getElementById("subject").value = task.subject;
    document.getElementById("dueDate").value = task.dueDate;
    document.getElementById("priority").value = task.priority;
    document.getElementById("status").value = task.status;
    document.getElementById("progress").value = task.progress;
    document.getElementById("description").value = task.description;

    document.querySelector(`input[name="category"][value="${task.category}"]`).checked = true;

    editIndex = tasks.findIndex(t => t.createdAt === createdAt);
    openModal();
}


/* ================= DELETE ================= */

function deleteTask(createdAt) {

    if (!confirm("Delete this task?")) return;

    tasks = tasks.filter(t => t.createdAt !== createdAt);
    localStorage.setItem("tasks", JSON.stringify(tasks));

    showToast("Task deleted.", "delete");
    renderTasks();
    renderDashboard();
}


/* ================= DASHBOARD ================= */

function renderDashboard() {

    const table = document.querySelector("#dashboardTable tbody");
    if (!table) return;

    table.innerHTML = "";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingTasks = tasks
        .filter(task => task.status !== "Completed")
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .slice(0, 5);

    if (upcomingTasks.length === 0) {
        table.innerHTML = `<tr><td colspan="7"><div class="empty-state">No upcoming tasks!</div></td></tr>`;
    } else {
        upcomingTasks.forEach(task => {

            const row = document.createElement("tr");
            const isOverdue = new Date(task.dueDate) < today && task.status !== "Completed";

            const statusCell = isOverdue
                ? `<span class="badge badge-overdue">Overdue</span>`
                : getStatusBadge(task.status);

            row.innerHTML = `
                <td>${task.name}</td>
                <td>${task.category}</td>
                <td>${task.dueDate}</td>
                <td>${getPriorityBadge(task.priority)}</td>
                <td>${statusCell}</td>
                <td>${task.progress}%</td>
                <td>
                    <button class="delete-btn" onclick="deleteTask(${task.createdAt})">Delete</button>
                </td>
            `;

            table.appendChild(row);
        });
    }

    updateDashboardStats();
}


/* ================= DASHBOARD STATS ================= */

function updateDashboardStats() {

    const today = new Date().toISOString().split("T")[0];

    if (document.getElementById("totalTasks")) {
        document.getElementById("totalTasks").textContent = tasks.length;
    }

    if (document.getElementById("academicCount")) {
        document.getElementById("academicCount").textContent =
            tasks.filter(t => t.category === "academic").length;
    }

    if (document.getElementById("extraCount")) {
        document.getElementById("extraCount").textContent =
            tasks.filter(t => t.category === "extra").length;
    }

    if (document.getElementById("completedCount")) {
        document.getElementById("completedCount").textContent =
            tasks.filter(t => t.status === "Completed").length;
    }

    if (document.getElementById("overdueCount")) {
        document.getElementById("overdueCount").textContent =
            tasks.filter(t => t.dueDate < today && t.status !== "Completed").length;
    }
}


/* ================= EVENTS ================= */

document.addEventListener("DOMContentLoaded", () => {

    renderTasks();
    renderDashboard();

    document.querySelectorAll("#searchTask, #searchSubject, #filterPriority, #filterStatus, #sortTasks")
        .forEach(el => {
            el.addEventListener("input", renderTasks);
            el.addEventListener("change", renderTasks);
        });

    const clearBtn = document.getElementById("clearFilters");
    if (clearBtn) {
        clearBtn.addEventListener("click", () => {
            document.getElementById("searchTask").value = "";
            document.getElementById("searchSubject").value = "";
            document.getElementById("filterPriority").value = "";
            document.getElementById("filterStatus").value = "";
            document.getElementById("sortTasks").value = "";
            renderTasks();
        });
    }
});