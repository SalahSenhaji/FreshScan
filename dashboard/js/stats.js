// =========================================================
// STATISTICS & REPORTS PAGE (stats.html)
// "What happened over time, and is the team improving?"
// =========================================================

let periodDays = 7;      // 7 or 30


// Tasks (not fresh) inside the chosen period
function getPeriodTasks() {
  let allTasks = getTasks();
  let result = [];
  for (let i = 0; i < allTasks.length; i++) {
    if (isInPeriod(allTasks[i].date, String(periodDays))) {
      result.push(allTasks[i]);
    }
  }
  return result;
}

// How many completed tasks with this quality? (shelf "all" = every shelf)
function countDone(list, quality, shelfId) {
  let count = 0;
  for (let i = 0; i < list.length; i++) {
    let rightShelf = (shelfId === "all" || list[i].shelf === shelfId);
    if (list[i].status === "completed" && list[i].quality === quality && rightShelf) {
      count = count + 1;
    }
  }
  return count;
}


function showStats() {
  let tasks = getPeriodTasks();
  let completed = countStatus(tasks, "completed");

  // ---------- 1. Number cards ----------
  document.getElementById("fruits-inspected").textContent = completed;
  document.getElementById("moved-discount").textContent = countDone(tasks, "reduced_quality", "all");
  document.getElementById("removed-sale").textContent = countDone(tasks, "poor_quality", "all");
  document.getElementById("completion-rate").textContent = makePercent(completed, tasks.length) + "%";


  // ---------- 2. Interventions per day (completed discounts and removals) ----------
  let days = getLastDays(periodDays);
  let rows = [];
  for (let i = 0; i < days.dates.length; i++) {
    let dayTasks = [];
    for (let j = 0; j < tasks.length; j++) {
      if (tasks[j].date === days.dates[i]) {
        dayTasks.push(tasks[j]);
      }
    }
    rows.push([countDone(dayTasks, "reduced_quality", "all"), countDone(dayTasks, "poor_quality", "all")]);
  }
  drawStackedChart("interventions-chart", days.labels, rows, [ORANGE, RED]);


  // ---------- 3. Quality issues by product ----------
  let products = getProductNames();
  let listHtml = "";
  for (let i = 0; i < products.length; i++) {
    let seen = 0;
    let issues = 0;
    for (let j = 0; j < EVENTS.length; j++) {
      let e = EVENTS[j];
      if (e.product === products[i] && isInPeriod(e.date, String(periodDays))) {
        seen = seen + 1;
        if (e.quality !== "fresh") {
          issues = issues + 1;
        }
      }
    }
    let percent = makePercent(issues, seen);
    listHtml = listHtml +
      "<li><span>" + products[i] + "</span>" +
      '<div class="progress-bar"><div class="progress-fill" style="width:' + percent + '%; background-color:' + ORANGE + '"></div></div>' +
      "<b>" + percent + "%</b></li>";
  }
  if (listHtml === "") {
    listHtml = '<li class="muted">No products observed yet.</li>';
  }
  document.getElementById("product-list").innerHTML = listHtml;


  // ---------- 4. Shelf performance ----------
  let tableHtml = "";
  let totalDiscounted = 0;
  let totalRemoved = 0;
  for (let i = 0; i < SHELVES.length; i++) {
    let shelf = SHELVES[i];
    let discounted = countDone(tasks, "reduced_quality", shelf.id);
    let removed = countDone(tasks, "poor_quality", shelf.id);
    totalDiscounted = totalDiscounted + discounted;
    totalRemoved = totalRemoved + removed;
    tableHtml = tableHtml +
      "<tr><td>" + makeShelf(shelf.id) + "</td><td>" + shelf.product + "</td><td>" + discounted + "</td><td>" + removed + "</td></tr>";
  }
  tableHtml = tableHtml +
    '<tr class="total-row"><td colspan="2">Total</td><td>' + totalDiscounted + "</td><td>" + totalRemoved + "</td></tr>";
  document.getElementById("shelf-table").innerHTML = tableHtml;
}


// ---------- Buttons ----------
// "Last 7 days" / "Last 30 days"
function setPeriod(days) {
  periodDays = days;
  if (days === 7) {
    document.getElementById("week-button").className = "on";
    document.getElementById("month-button").className = "";
  } else {
    document.getElementById("week-button").className = "";
    document.getElementById("month-button").className = "on";
  }
  showStats();
}

function exportReport() {
  downloadCSV(getPeriodTasks(), "freshscan-report-last-" + periodDays + "-days.csv");
}


// Run when the page opens
showStats();
