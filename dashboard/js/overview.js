// =========================================================
// OVERVIEW PAGE (index.html)
// "What is happening in the store right now?"
// =========================================================

function showOverview() {
  let fruit = document.getElementById("fruit-filter").value;

  // ---------- 1. Fruit quality from the latest shelf observations ----------
  let fresh = 0;
  let reduced = 0;
  let poor = 0;
  for (let i = 0; i < SHELVES.length; i++) {
    let shelf = SHELVES[i];
    if (fruit === "all" || shelf.product === fruit) {
      fresh = fresh + shelf.fresh;
      reduced = reduced + shelf.reduced;
      poor = poor + shelf.poor;
    }
  }
  let monitored = fresh + reduced + poor;

  document.getElementById("fruits-monitored").textContent = monitored;
  document.getElementById("needs-attention").textContent = reduced + poor;

  // Donut chart + legend
  drawDonut("quality-donut", [fresh, reduced, poor], [GREEN, ORANGE, RED]);
  document.getElementById("donut-total").textContent = monitored;
  document.getElementById("fresh-text").textContent = fresh + " · " + makePercent(fresh, monitored) + "%";
  document.getElementById("reduced-text").textContent = reduced + " · " + makePercent(reduced, monitored) + "%";
  document.getElementById("poor-text").textContent = poor + " · " + makePercent(poor, monitored) + "%";


  // ---------- 2. Tasks for the whole store ----------
  let tasks = getTasks();
  let openTasks = countStatus(tasks, "pending") + countStatus(tasks, "in_progress");

  let completedToday = 0;
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].status === "completed" && tasks[i].date === getDateText(0)) {
      completedToday = completedToday + 1;
    }
  }
  document.getElementById("open-tasks").textContent = openTasks;
  document.getElementById("completed-today").textContent = completedToday;


  // ---------- 3. Fruit quality over the last 7 days ----------
  let days = getLastDays(7);
  let rows = [];
  for (let i = 0; i < days.dates.length; i++) {
    let row = [0, 0, 0];                       // no snapshot = 0
    for (let j = 0; j < QUALITY_HISTORY.length; j++) {
      if (QUALITY_HISTORY[j].date === days.dates[i]) {
        row = [QUALITY_HISTORY[j].fresh, QUALITY_HISTORY[j].reduced, QUALITY_HISTORY[j].poor];
      }
    }
    rows.push(row);
  }
  drawStackedChart("quality-chart", days.labels, rows, [GREEN, ORANGE, RED]);


  // ---------- 4. Recent quality alerts (the 5 newest tasks) ----------
  let html = "";
  let shown = 0;
  for (let i = 0; i < tasks.length; i++) {
    let task = tasks[i];
    if (shown === 5) {
      break;                                   // stop after 5 rows
    }
    if (fruit !== "all" && task.product !== fruit) {
      continue;                                // skip other fruits
    }
    html = html +
      "<tr>" +
        "<td>" + formatDate(task.date) + ", " + task.time + "</td>" +
        "<td>" + makeShelf(task.shelf) + "</td>" +
        "<td>" + task.product + "</td>" +
        "<td>" + makeQuality(task.quality) + "</td>" +
        "<td>" + makeAction(task.quality) + "</td>" +
        "<td>" + makeStatus(task.status) + "</td>" +
      "</tr>";
    shown = shown + 1;
  }
  if (html === "") {
    html = '<tr><td colspan="6" class="empty-text">No quality alerts yet.</td></tr>';
  }
  document.getElementById("alerts-table").innerHTML = html;
}


// Run when the page opens
addProductOptions("fruit-filter");
showOverview();
