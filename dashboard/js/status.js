// =========================================================
// GENERAL STATUS PAGE (status.html)
// =========================================================

// How many rows the table shows. "Show more" adds 10.
let rowsToShow = 10;


// ---------- 1. The 4 coloured number cards ----------
// Shows the totals for each fruit condition.
function showCounts() {
  let total = EVENTS.length;
  let good = countCondition("good");
  let slight = countCondition("slight");
  let bad = countCondition("bad");

  document.getElementById("count-all").textContent = total;
  document.getElementById("count-good").textContent = good + " (" + makePercent(good, total) + "%)";
  document.getElementById("count-slight").textContent = slight + " (" + makePercent(slight, total) + "%)";
  document.getElementById("count-bad").textContent = bad + " (" + makePercent(bad, total) + "%)";
}


// ---------- 2. Filters ----------
// Returns only the events that match the filters and the search box
// Keeps the detections that match the filters.
function getFilteredEvents() {
  let shelf = document.getElementById("shelf-filter").value;
  let condition = document.getElementById("condition-filter").value;
  let status = document.getElementById("status-filter").value;
  let search = document.getElementById("search-box").value.toLowerCase();

  let result = [];
  for (let i = 0; i < EVENTS.length; i++) {
    let event = EVENTS[i];
    let employee = (event.employee || "").toLowerCase();

    let shelfOk = (shelf === "all" || event.shelf === shelf);
    let conditionOk = (condition === "all" || event.condition === condition);
    let statusOk = (status === "all" || event.status === status);
    let searchOk = (search === "" ||
                    event.shelf.toLowerCase().includes(search) ||
                    employee.includes(search));

    if (shelfOk && conditionOk && statusOk && searchOk) {
      result.push(event);
    }
  }
  return result;
}


// ---------- 3. The table ----------
// Shows the filtered detections.
function showEvents() {
  let events = getFilteredEvents();
  let rows = "";

  for (let i = 0; i < events.length && i < rowsToShow; i++) {
    let event = events[i];
    rows = rows +
      "<tr>" +
        "<td>" + event.id + "</td>" +
        "<td>" + event.product + "</td>" +
        '<td><span class="shelf-name">' + event.shelf + "</span></td>" +
        "<td>" + makeConditionBadge(event.condition) + "</td>" +
        "<td>" + makeActionText(event.condition) + "</td>" +
        "<td>" + (event.employee || "–") + "</td>" +
        "<td>" + makeStatusBadge(event.status) + "</td>" +
        "<td>" + event.detectedAt + "</td>" +
        "<td>" + (event.confirmedAt || "–") + "</td>" +
      "</tr>";
  }

  if (rows === "") {
    rows = '<tr><td colspan="9" class="empty-text">No detection events found.</td></tr>';
  }

  document.getElementById("events-table").innerHTML = rows;
  document.getElementById("event-count").textContent = events.length;

  // Only show the "Show more" button when there are more rows
  let moreButton = document.getElementById("more-button");
  if (events.length > rowsToShow) {
    moreButton.style.display = "inline-block";
  } else {
    moreButton.style.display = "none";
  }
}

// "Show more" button: show 10 more rows
// Shows more detections in the list.
function showMore() {
  rowsToShow = rowsToShow + 10;
  showEvents();
}


// ---------- 4. Export button: download the table as a CSV file ----------
// A CSV file is a simple text file that Excel can open.
// Downloads the filtered detections as a CSV file.
function exportCSV() {
  let events = getFilteredEvents();

  // First line = column names, then one line per event
  let text = "Event ID,Product,Shelf,Condition,Action,Employee,Status,Detected at,Confirmed at\n";
  for (let i = 0; i < events.length; i++) {
    let e = events[i];
    text = text + e.id + "," + e.product + "," + e.shelf + "," +
           getConditionText(e.condition) + "," + getActionText(e.condition) + "," +
           (e.employee || "") + "," + getStatusText(e.status) + "," +
           e.detectedAt + "," + (e.confirmedAt || "") + "\n";
  }

  // Make an invisible download link with the text inside and click it
  let link = document.createElement("a");
  link.href = "data:text/csv;charset=utf-8," + encodeURIComponent(text);
  link.download = "freshscan-detections.csv";
  link.click();
}


// Run when the page opens
addShelfOptions("shelf-filter");
showCounts();
showEvents();
