// =========================================================
// EMPLOYEE TASKS PAGE (tasks.html)
// "Who has to do what, and is it done?"
// A task = an observation that is not fresh.
// =========================================================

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


  // ---------- 3. Employee overview: counts, no scores ----------
  let listHtml = "";
  for (let i = 0; i < EMPLOYEES.length; i++) {
    let person = EMPLOYEES[i];

    // Collect this person's tasks
    let myTasks = [];
    for (let j = 0; j < tasks.length; j++) {
      if (tasks[j].employee === person.name) {
        myTasks.push(tasks[j]);
      }
    }
    let myPending = countStatus(myTasks, "pending");
    let myProgress = countStatus(myTasks, "in_progress");
    let myDone = countStatus(myTasks, "completed");
    let outstanding = myPending + myProgress;

    let word = " outstanding tasks";
    if (outstanding === 1) {
      word = " outstanding task";
    }

    listHtml = listHtml +
      "<li>" +
        '<span class="initials">' + person.initials + "</span>" +
        "<b>" + person.name + "</b>" +
        "<span>" + outstanding + word + '<br><small class="muted">' + myPending + " pending · " + myProgress + " in progress</small></span>" +
        "<span><b>" + myDone + " of " + myTasks.length + "</b> completed</span>" +
      "</li>";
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
        "<td><b>" + (task.employee || "Not assigned") + "</b></td>" +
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


// Run when the page opens: fill the employee dropdown, then show everything
for (let i = 0; i < EMPLOYEES.length; i++) {
  addOptions("employee-filter", [EMPLOYEES[i].name], [EMPLOYEES[i].name]);
}
showTasks();
