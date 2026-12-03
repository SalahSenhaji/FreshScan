// =========================================================
// EMPLOYEES PAGE (employees.html)
// A "task" is an event that needs action (not "good").
// =========================================================

// ---------- 1. Make a list of all tasks ----------
let tasks = [];
for (let i = 0; i < EVENTS.length; i++) {
  if (EVENTS[i].condition !== "good") {
    tasks.push(EVENTS[i]);
  }
}

// Count tasks with a certain status
// Counts the tasks with this status.
function countTasks(status) {
  let count = 0;
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].status === status) {
      count = count + 1;
    }
  }
  return count;
}

let pendingTasks = countTasks("pending");
let progressTasks = countTasks("progress");
let completedTasks = countTasks("completed");


// ---------- 2. The 5 number cards ----------
document.getElementById("employee-count").textContent = EMPLOYEES.length;
document.getElementById("active-count").textContent = pendingTasks + progressTasks;
document.getElementById("pending-count").textContent = pendingTasks;
document.getElementById("progress-count").textContent = progressTasks;
document.getElementById("completed-count").textContent = completedTasks;


// ---------- 3. Employee list with progress bars ----------
let listHtml = "";
for (let i = 0; i < EMPLOYEES.length; i++) {
  let person = EMPLOYEES[i];

  // Count this person's tasks and how many are done
  let myTasks = 0;
  let myDone = 0;
  for (let j = 0; j < tasks.length; j++) {
    if (tasks[j].employee === person.name) {
      myTasks = myTasks + 1;
      if (tasks[j].status === "completed") {
        myDone = myDone + 1;
      }
    }
  }
  let percent = makePercent(myDone, myTasks);

  // "1 task" but "2 tasks"
  let taskWord = " tasks";
  if (myTasks === 1) {
    taskWord = " task";
  }

  // Colour for the availability text
  let color = "green-text";
  if (person.availability === "busy") {
    color = "orange-text";
  }
  if (person.availability === "unavailable") {
    color = "red-text";
  }

  listHtml = listHtml +
    "<li>" +
      '<span class="initials">' + person.initials + "</span>" +
      "<b>" + person.name + "</b>" +
      '<span class="' + color + '">' + person.availability + "</span>" +
      "<span>" + myTasks + taskWord + "</span>" +
      "<div>" + percent + '%<div class="progress-bar"><div class="progress-fill" style="width:' + percent + '%"></div></div></div>' +
    "</li>";
}
document.getElementById("employee-list").innerHTML = listHtml;


// ---------- 4. Donut chart of the tasks ----------
drawDonut("task-donut", completedTasks, progressTasks, pendingTasks);
document.getElementById("task-total").textContent = tasks.length;
document.getElementById("legend-completed").textContent = completedTasks;
document.getElementById("legend-progress").textContent = progressTasks;
document.getElementById("legend-pending").textContent = pendingTasks;


// ---------- 5. Task table with an employee filter ----------
// Fill the dropdown with employee names
let filter = document.getElementById("employee-filter");
for (let i = 0; i < EMPLOYEES.length; i++) {
  filter.innerHTML = filter.innerHTML + '<option value="' + EMPLOYEES[i].name + '">' + EMPLOYEES[i].name + "</option>";
}

// Shows the employee tasks on screen.
function showTasks() {
  let chosen = document.getElementById("employee-filter").value;
  let rows = "";

  for (let i = 0; i < tasks.length; i++) {
    let task = tasks[i];
    if (chosen !== "all" && task.employee !== chosen) {
      continue;                     // skip tasks of other employees
    }
    rows = rows +
      "<tr>" +
        "<td><b>" + task.id + "</b></td>" +
        "<td>" + (task.employee || "–") + "</td>" +
        '<td><span class="shelf-name">' + task.shelf + "</span></td>" +
        "<td>" + makeConditionBadge(task.condition) + "</td>" +
        "<td>" + makeActionText(task.condition) + "</td>" +
        "<td>" + makeStatusBadge(task.status) + "</td>" +
        "<td>" + task.detectedAt + "</td>" +
        "<td>" + (task.confirmedAt || "–") + "</td>" +
      "</tr>";
  }

  if (rows === "") {
    rows = '<tr><td colspan="8" class="empty-text">No tasks yet.</td></tr>';
  }
  document.getElementById("tasks-table").innerHTML = rows;
}

showTasks();
