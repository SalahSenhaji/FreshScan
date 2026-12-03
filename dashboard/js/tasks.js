// =========================================================
// EMPLOYEE TASKS PAGE (tasks.html)
// "Who has to do what, and is it done?"
// A task = an observation that is not fresh.
// =========================================================

// Shows the tasks on screen.
function showTasks() {
  let period = document.getElementById("date-filter").value;
  let employeeFilter = document.getElementById("employee-filter").value;
  let statusFilter = document.getElementById("status-filter").value;

  // ---------- 1. All tasks in the chosen period ----------
  let allTasks = getTasks();
  let tasks = [];
  for (let i = 0; i < allTasks.length; i++) {
    if (isInPeriod(allTasks[i].date, period)) {
      tasks.push(allTasks[i]);
    }
  }

  let pending = countStatus(tasks, "pending");
  let progress = countStatus(tasks, "in_progress");
  let completed = countStatus(tasks, "completed");


  // ---------- 2. Number cards + donut ----------
  document.getElementById("tasks-created").textContent = tasks.length;
  document.getElementById("tasks-pending").textContent = pending;
  document.getElementById("tasks-progress").textContent = progress;
  document.getElementById("tasks-completed").textContent = completed;

  drawDonut("task-donut", [completed, progress, pending], [GREEN, GREY, ORANGE]);
  document.getElementById("task-total").textContent = tasks.length;
  document.getElementById("legend-completed").textContent = completed;
  document.getElementById("legend-progress").textContent = progress;
  document.getElementById("legend-pending").textContent = pending;


  // ---------- 3. Resolution overview (not employee assignments) ----------
  // The backend records who resolved an alert but does not assign tasks.
  const resolverCounts = new Map();
  for (const task of tasks) {
    if (task.status === "completed" && task.resolverId != null) {
      const id = task.resolverId;
      resolverCounts.set(id, (resolverCounts.get(id) || 0) + 1);
    }
  }

  let listHtml = "";
  for (const [id, count] of resolverCounts) {
    listHtml +=
      '<li><span class="initials">ID</span>' +
      '<b>Employee #' + id + '</b>' +
      '<span>' + count + ' resolved</span></li>';
  }

  const unassignedCount = tasks.filter((task) => task.status === "pending").length;
  if (unassignedCount > 0) {
    listHtml +=
      '<li><span class="initials">?</span><b>Not assigned</b>' +
      '<span>' + unassignedCount + ' pending</span></li>';
  }
  if (!listHtml) {
    listHtml = '<li class="muted">No resolution records for this period.</li>';
  }
  document.getElementById("employee-list").innerHTML = listHtml;


  // ---------- 4. Task table (with the employee and status filters) ----------
  let rows = "";
  for (let i = 0; i < tasks.length; i++) {
    let task = tasks[i];
    if (employeeFilter !== "all" && task.employee !== employeeFilter) {
      continue;
    }
    if (statusFilter !== "all" && task.status !== statusFilter) {
      continue;
    }
    rows = rows +
      "<tr>" +
        "<td><b>" + task.employee + "</b></td>" +
        "<td>" + makeShelf(task.shelf) + "</td>" +
        "<td>" + task.product + "</td>" +
        "<td>" + makeAction(task.quality) + "</td>" +
        "<td>" + makeStatus(task.status) + "</td>" +
        "<td>" + formatDate(task.date) + ", " + task.time + "</td>" +
        "<td>" + (task.completedAt || "–") + "</td>" +
      "</tr>";
  }
  if (rows === "") {
    rows = '<tr><td colspan="7" class="empty-text">No tasks found.</td></tr>';
  }
  document.getElementById("tasks-table").innerHTML = rows;
}


// ---------- Fetch actual alerts from FastAPI ----------
// Makes text safe to show in HTML.
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

// Loads the employee tasks from the API.
async function loadEmployeeTasks() {
  const apiBase = "http://127.0.0.1:8000";
  const table = document.getElementById("tasks-table");
  table.innerHTML = '<tr><td colspan="7">Loading alerts...</td></tr>';

  try {
    const response = await fetch(`${apiBase}/api/alerts`);
    if (!response.ok) {
      throw new Error(`GET /api/alerts returned HTTP ${response.status}`);
    }

    const alerts = await response.json();
    if (!Array.isArray(alerts)) {
      throw new Error("Expected an array of alerts from FastAPI");
    }

    const qualityMap = { Bad: "poor_quality", Medium: "reduced_quality" };
    // Adds a zero to single digits.
    const pad = (number) => String(number).padStart(2, "0");

    const apiTasks = alerts.map((alert) => {
      const date = new Date(alert.created_at);
      if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid date for alert ${alert.alert_id}`);
      }
      if (!qualityMap[alert.classification]) {
        throw new Error(`Unsupported classification for alert ${alert.alert_id}`);
      }
      if (alert.status !== "Pending" && alert.status !== "Resolved") {
        throw new Error(`Unsupported status for alert ${alert.alert_id}`);
      }

      const resolved = alert.status === "Resolved";
      const resolverId = resolved && alert.resolved_by_user_id != null
        ? Number(alert.resolved_by_user_id)
        : null;
      const employee = resolved
        ? (resolverId != null ? `Employee #${resolverId}` : "Resolver not recorded")
        : "Not assigned";

      return {
        id: alert.alert_id,
        product: escapeHtml(alert.product_name),
        shelf: escapeHtml(`Zone ${alert.zone_code}`),
        quality: qualityMap[alert.classification],
        resolverId,
        employee,
        status: resolved ? "completed" : "pending",
        date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
        time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
        completedAt: alert.resolved_at
          ? escapeHtml(new Date(alert.resolved_at).toLocaleString())
          : ""
      };
    });

    // data.js defines EVENTS as const; replace its elements, not the array itself.
    EVENTS.splice(0, EVENTS.length, ...apiTasks);

    // Employee dropdown: only values the API actually knows.
    const employees = [...new Set(apiTasks.map((task) => task.employee))].sort();
    const employeeSelect = document.getElementById("employee-filter");
    employeeSelect.innerHTML = '<option value="all">All employees</option>';
    addOptions("employee-filter", employees, employees);

    // Make the labels match the actual backend data model.
    document.querySelector("#employee-list").closest(".card")
      .querySelector("h2").textContent = "Resolution overview";
    const headings = table.closest("table").querySelectorAll("thead th");
    headings[0].textContent = "Resolver / assignment";
    headings[5].textContent = "Created at";

    showTasks();
    showHeader();
  } catch (error) {
    console.error("Could not load employee tasks:", error);
    table.innerHTML =
      '<tr><td colspan="7" class="empty-text">Could not load alerts from FastAPI. Check the browser console.</td></tr>';
  }
}

loadEmployeeTasks();