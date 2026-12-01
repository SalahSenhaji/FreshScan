// =========================================================
// DETECTION HISTORY PAGE (history.html)
// "What did the cameras see, and what was done about it?"
// =========================================================

let view = "table";      // "table" or "timeline"
let rowsToShow = 20;     // "Show more" adds 20


// ---------- 1. Filters ----------
// Returns only the observations that match all filters and the search box
function getFilteredEvents() {
  let period = document.getElementById("date-filter").value;
  let product = document.getElementById("product-filter").value;
  let shelf = document.getElementById("shelf-filter").value;
  let quality = document.getElementById("quality-filter").value;
  let status = document.getElementById("status-filter").value;
  let search = document.getElementById("search-box").value.toLowerCase();

  let result = [];
  for (let i = 0; i < EVENTS.length; i++) {
    let e = EVENTS[i];
    let searchText = (e.product + " " + e.shelf + " " + (e.employee || "")).toLowerCase();

    let dateOk = isInPeriod(e.date, period);
    let productOk = (product === "all" || e.product === product);
    let shelfOk = (shelf === "all" || e.shelf === shelf);
    let qualityOk = (quality === "all" || e.quality === quality);
    let statusOk = (status === "all" || e.status === status);
    let searchOk = (search === "" || searchText.includes(search));

    if (dateOk && productOk && shelfOk && qualityOk && statusOk && searchOk) {
      result.push(e);
    }
  }
  return result;
}


// ---------- 2. Show the cards and the table / timeline ----------
function showHistory() {
  let list = getFilteredEvents();

  // The 4 number cards
  let fresh = countQuality(list, "fresh");
  let reduced = countQuality(list, "reduced_quality");
  let poor = countQuality(list, "poor_quality");
  document.getElementById("count-all").textContent = list.length;
  document.getElementById("count-fresh").textContent = fresh + " (" + makePercent(fresh, list.length) + "%)";
  document.getElementById("count-reduced").textContent = reduced + " (" + makePercent(reduced, list.length) + "%)";
  document.getElementById("count-poor").textContent = poor + " (" + makePercent(poor, list.length) + "%)";
  document.getElementById("history-count").textContent = "(" + list.length + ")";

  // The rows
  let html = "";
  for (let i = 0; i < list.length && i < rowsToShow; i++) {
    let e = list[i];
    let when = formatDate(e.date) + ", " + e.time;

    if (view === "table") {
      html = html +
        "<tr>" +
          "<td><b>" + when + "</b></td>" +
          "<td>" + e.product + '<br><span class="muted">Shelf ' + e.shelf + "</span></td>" +
          "<td>" + makeQuality(e.quality) + "<br>" + makeAction(e.quality) + "</td>" +
          "<td>" + (e.employee || "—") + "<br>" + makeStatus(e.status) + "</td>" +
          "<td>" + (e.completedAt || "–") + "</td>" +
        "</tr>";
    } else {
      html = html +
        "<li><b>" + when + "</b> · " + e.product + " on shelf " + e.shelf + ": " +
        makeQuality(e.quality) + " → " + makeAction(e.quality) + " · " +
        (e.employee || "no employee needed") + " " + makeStatus(e.status) + "</li>";
    }
  }

  if (view === "table") {
    if (html === "") {
      html = '<tr><td colspan="5" class="empty-text">No observations found.</td></tr>';
    }
    html = '<table class="two-lines">' +
             "<thead><tr><th>Detected at</th><th>Product / Shelf</th><th>Quality / Action</th><th>Assigned to / Status</th><th>Completed at</th></tr></thead>" +
             "<tbody>" + html + "</tbody>" +
           "</table>";
  } else {
    if (html === "") {
      html = '<li class="empty-text">No observations found.</li>';
    }
    html = '<ul class="timeline">' + html + "</ul>";
  }
  document.getElementById("history-list").innerHTML = html;

  // Only show "Show more" when there are more rows
  let moreButton = document.getElementById("more-button");
  if (list.length > rowsToShow) {
    moreButton.style.display = "inline-block";
  } else {
    moreButton.style.display = "none";
  }
}


// ---------- 3. Buttons ----------
// Table / Timeline buttons
function setView(newView) {
  view = newView;
  document.getElementById("table-button").className = "";
  document.getElementById("timeline-button").className = "";
  document.getElementById(newView + "-button").className = "on";
  showHistory();
}

function showMore() {
  rowsToShow = rowsToShow + 20;
  showHistory();
}

function exportHistory() {
  downloadCSV(getFilteredEvents(), "freshscan-detection-history.csv");
}


// Run when the page opens
addProductOptions("product-filter");
addShelfOptions("shelf-filter");
showHistory();
