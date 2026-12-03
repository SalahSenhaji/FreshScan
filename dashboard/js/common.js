// =========================================================
// FreshScan – COMMON FUNCTIONS
// These small functions are used by more than one page.
// =========================================================

// Page navigation only: FastAPI must enforce access to protected data.
// Checks if the login token has time left.
function isLoggedIn() {
  try {
    const token = sessionStorage.getItem("freshscan.accessToken");
    if (!token || token.split(".").length !== 3) return false;
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return Number.isFinite(payload.exp) && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

if (!isLoggedIn()) {
  logOut();
}

// Clears the session and opens the login page.
function logOut() {
  sessionStorage.removeItem("freshscan.accessToken");
  sessionStorage.removeItem("freshscan.user");
  sessionStorage.removeItem("loggedIn");
  localStorage.removeItem("loggedIn");
  window.location.replace("login.html");
}


// The colours used in the charts
const GREEN = "#7BAF41";
const ORANGE = "#D9A13A";
const RED = "#B94646";
const GREY = "#8C8578";


// ---------- Text for the codes in data.js ----------

// "reduced_quality" -> "Reduced Quality"
// Turns a quality code into text.
function getQualityText(quality) {
  if (quality === "fresh") {
    return "Fresh";
  } else if (quality === "reduced_quality") {
    return "Reduced Quality";
  } else {
    return "Poor Quality";
  }
}

// What should happen with the fruit
// Shows what to do with the fruit.
function getActionText(quality) {
  if (quality === "fresh") {
    return "Keep";
  } else if (quality === "reduced_quality") {
    return "Discount";
  } else {
    return "Remove";
  }
}

// "in_progress" -> "In Progress"
// Turns a status code into text.
function getStatusText(status) {
  if (status === "pending") {
    return "Pending";
  } else if (status === "in_progress") {
    return "In Progress";
  } else if (status === "completed") {
    return "Completed";
  } else {
    return "No Action Required";
  }
}


// ---------- Small pieces of HTML ----------

// Quality: text with a coloured dot
// Shows the fruit quality with a colored dot.
function makeQuality(quality) {
  let color = "fresh";
  if (quality === "reduced_quality") {
    color = "reduced";
  }
  if (quality === "poor_quality") {
    color = "poor";
  }
  return '<span class="quality ' + color + '">' + getQualityText(quality) + '</span>';
}

// Action: a coloured word
// Shows the action in colored text.
function makeAction(quality) {
  let action = getActionText(quality);
  return '<span class="action ' + action.toLowerCase() + '">' + action + '</span>';
}

// Status: a label with a border (the class has the same name as the status code)
// Puts the status in a label.
function makeStatus(status) {
  return '<span class="status ' + status + '">' + getStatusText(status) + '</span>';
}

// Shelf name in a green box
// Puts the shelf name in a label.
function makeShelf(shelfId) {
  return '<span class="shelf-name">' + shelfId + '</span>';
}


// ---------- Dates ----------

// A date as "YYYY-MM-DD" for "daysAgo" days ago (0 = today)
// Gets the date for a number of days ago.
function getDateText(daysAgo) {
  let date = new Date();
  date.setDate(date.getDate() - daysAgo);

  let year = date.getFullYear();
  let month = date.getMonth() + 1;            // January is 0, so add 1
  let day = date.getDate();
  if (month < 10) {
    month = "0" + month;
  }
  if (day < 10) {
    day = "0" + day;
  }
  return year + "-" + month + "-" + day;
}

// "2026-11-30" -> "30 Nov"
// Shows a date with a short month name.
function formatDate(dateText) {
  let months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let parts = dateText.split("-");            // ["2026", "11", "30"]
  return Number(parts[2]) + " " + months[Number(parts[1]) - 1];
}

// Is this date inside the chosen period? ("today", "7", "30" or "all")
// Dates written as "YYYY-MM-DD" can be compared like normal text.
// Checks if a date is in the chosen period.
function isInPeriod(dateText, period) {
  if (period === "all") {
    return true;
  }
  if (period === "today") {
    return dateText === getDateText(0);
  }
  let firstDay = getDateText(Number(period) - 1);   // "7" = today and the 6 days before
  return dateText >= firstDay;
}

// The last "count" days, oldest first, with labels like "Tue 24" and "Today"
// Gets the dates and labels for the last few days.
function getLastDays(count) {
  let dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let dates = [];
  let labels = [];

  for (let daysAgo = count - 1; daysAgo >= 0; daysAgo--) {
    let date = new Date();
    date.setDate(date.getDate() - daysAgo);
    dates.push(getDateText(daysAgo));
    if (daysAgo === 0) {
      labels.push("Today");
    } else if (count > 7) {
      labels.push(date.getDate());              // for 30 days only the day number fits
    } else {
      labels.push(dayNames[date.getDay()] + " " + date.getDate());
    }
  }
  return { dates: dates, labels: labels };
}


// ---------- Lists and counting ----------

// A task = an observation that needs an action (not fresh)
// Gets the detections that need action.
function getTasks() {
  let tasks = [];
  for (let i = 0; i < EVENTS.length; i++) {
    if (EVENTS[i].quality !== "fresh") {
      tasks.push(EVENTS[i]);
    }
  }
  return tasks;
}

// How many items in a list have this status?
// Counts the items with this status.
function countStatus(list, status) {
  let count = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i].status === status) {
      count = count + 1;
    }
  }
  return count;
}

// How many items in a list have this quality?
// Counts the items with this quality.
function countQuality(list, quality) {
  let count = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i].quality === quality) {
      count = count + 1;
    }
  }
  return count;
}

// Percentage, for example makePercent(1, 4) = 25
// Works out the percentage.
function makePercent(part, total) {
  if (total === 0) {
    return 0;                       // you cannot divide by 0
  }
  return Math.round(part / total * 100);
}

// All different product names (from the shelves and the observations)
// Gets the product names without repeats.
function getProductNames() {
  let names = [];
  for (let i = 0; i < SHELVES.length; i++) {
    if (!names.includes(SHELVES[i].product)) {
      names.push(SHELVES[i].product);
    }
  }
  for (let i = 0; i < EVENTS.length; i++) {
    if (!names.includes(EVENTS[i].product)) {
      names.push(EVENTS[i].product);
    }
  }
  return names;
}


// ---------- Dropdowns ----------

// Add options to a dropdown. "values" and "texts" are lists of the same length.
// Adds choices to a dropdown.
function addOptions(selectId, values, texts) {
  let select = document.getElementById(selectId);
  for (let i = 0; i < values.length; i++) {
    select.innerHTML = select.innerHTML + '<option value="' + values[i] + '">' + texts[i] + '</option>';
  }
}

// Adds shelves to the dropdown.
function addShelfOptions(selectId) {
  for (let i = 0; i < SHELVES.length; i++) {
    addOptions(selectId, [SHELVES[i].id], ["Shelf " + SHELVES[i].id]);
  }
}

// Adds products to the dropdown.
function addProductOptions(selectId) {
  let names = getProductNames();
  addOptions(selectId, names, names);
}


// ---------- Charts ----------

// Donut chart: a circle with coloured parts (CSS "conic-gradient").
// values = [10, 5, 2], colors = [GREEN, ORANGE, RED]
// Draws a donut chart.
function drawDonut(elementId, values, colors) {
  let donut = document.getElementById(elementId);

  let total = 0;
  for (let i = 0; i < values.length; i++) {
    total = total + values[i];
  }
  if (total === 0) {
    donut.style.background = "#E6DAC3";     // grey circle when there is no data
    return;
  }

  // Build the text "colour start% end%, colour start% end%, ..."
  let parts = "";
  let start = 0;
  for (let i = 0; i < values.length; i++) {
    let end = start + values[i] / total * 100;
    if (parts !== "") {
      parts = parts + ", ";
    }
    parts = parts + colors[i] + " " + start + "% " + end + "%";
    start = end;
  }
  donut.style.background = "conic-gradient(" + parts + ")";
}

// Stacked bar chart: every bar has coloured parts on top of each other.
// rows = [[fresh, reduced, poor], [fresh, reduced, poor], ...] (one row per label)
// Draws a chart with stacked bars.
function drawStackedChart(elementId, labels, rows, colors) {
  // 1. Find the highest bar total
  let highest = 0;
  for (let i = 0; i < rows.length; i++) {
    let sum = 0;
    for (let j = 0; j < rows[i].length; j++) {
      sum = sum + rows[i][j];
    }
    if (sum > highest) {
      highest = sum;
    }
  }
  if (highest === 0) {
    highest = 1;                      // avoid dividing by 0
  }

  // 2. Make one column per label
  let html = "";
  for (let i = 0; i < rows.length; i++) {
    // Total of this bar
    let sum = 0;
    for (let j = 0; j < rows[i].length; j++) {
      sum = sum + rows[i][j];
    }
    let barHeight = sum / highest * 100;      // height of the whole bar

    // The coloured parts (in percent of this bar)
    let parts = "";
    for (let j = 0; j < rows[i].length; j++) {
      let height = makePercent(rows[i][j], sum);
      parts = parts + '<div style="height:' + height + '%; background-color:' + colors[j] + '"></div>';
    }

    html = html +
      '<div class="bar-column">' +
        '<span class="bar-number">' + sum + '</span>' +
        '<div class="bar-space"><div class="stack" style="height:' + barHeight + '%">' + parts + '</div></div>' +
        '<span class="bar-label">' + labels[i] + '</span>' +
      '</div>';
  }

  // 3. Put the columns on the page
  document.getElementById(elementId).innerHTML = html;
}


// ---------- Export ----------

// Download a list of observations as a CSV file (a text file that Excel can open)
// Downloads the list as a CSV file.
function downloadCSV(list, fileName) {
  let text = "Date,Time,Product,Shelf,Quality,Action,Assigned to,Status,Completed at\n";
  for (let i = 0; i < list.length; i++) {
    let e = list[i];
    text = text + e.date + "," + e.time + "," + e.product + "," + e.shelf + "," +
           getQualityText(e.quality) + "," + getActionText(e.quality) + "," +
           (e.employee || "") + "," + getStatusText(e.status) + "," + (e.completedAt || "") + "\n";
  }

  // Make an invisible download link with the text inside and click it
  let link = document.createElement("a");
  link.href = "data:text/csv;charset=utf-8," + encodeURIComponent(text);
  link.download = fileName;
  link.click();
}


// ---------- Things on every page ----------

// Open / close the sidebar on small screens
// Opens or closes the side menu.
function toggleMenu() {
  document.getElementById("sidebar").classList.toggle("open");
}

// Shows the store, signed-in user, and alert dot.
function showHeader() {
  document.getElementById("store-name").textContent = STORE_NAME;
  let profile = null;
  try {
    profile = JSON.parse(sessionStorage.getItem("freshscan.user") || "null");
  } catch {
    // Older sessions might not have a saved profile.
  }
  const name = typeof profile?.fullName === "string" ? profile.fullName.trim() : "";
  const role = typeof profile?.role === "string" ? profile.role.trim().replace(/_/g, " ") : "";
  const initials = name ? name.split(/\s+/).slice(0, 2).map(part => [...part][0]).join("").toUpperCase() : "-";

  document.getElementById("manager-name").textContent = name || "Signed-in user";
  document.getElementById("manager-initials").textContent = initials;
  document.getElementById("manager-role").textContent = role ? role[0].toUpperCase() + role.slice(1) : "";

  // Red dot when there are tasks that nobody started yet
  if (countStatus(getTasks(), "pending") > 0) {
    document.getElementById("bell-dot").style.display = "block";
  }
}

// Run on every page
showHeader();
