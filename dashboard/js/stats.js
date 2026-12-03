// =========================================================
// FreshScan - STATISTICS & REPORTS (FastAPI integration)
// Data sources: /api/inspections, /api/alerts, /api/products,
//               /api/shelves, /api/zones
// Statistics are based on recorded inspections and alert status,
// NOT on live fruit quantities or confirmed physical actions.
// =========================================================

const STATS_API_BASE = "http://127.0.0.1:8000";
let periodDays = 7;
let statsLoaded = false;
let statsInspections = [];
let statsAlerts = [];
let statsProducts = [];
let statsShelves = [];
let statsZones = [];

// Convert timestamps to a YYYY-MM-DD date in the browser's local timezone.
// Turns a timestamp into a local date.
function statsDateKey(timestamp) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  // Adds a zero to single digits.
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Checks if the timestamp is in the chosen period.
function statsInPeriod(timestamp) {
  const date = statsDateKey(timestamp);
  return date !== null && isInPeriod(date, String(periodDays));
}

// Makes text safe to show in HTML.
function statsEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

// Looks up a product name by ID.
function statsProductName(productId) {
  const product = statsProducts.find((item) => String(item.product_id) === String(productId));
  return product ? product.name : `Product #${productId ?? "unknown"}`;
}

// Finds the shelf for an inspection.
function statsShelfForInspection(inspection) {
  const zone = statsZones.find((item) => String(item.zone_id) === String(inspection.zone_id));
  if (!zone) return null;
  return statsShelves.find((item) => String(item.shelf_id) === String(zone.shelf_id)) ?? null;
}

// Shows a loading or error message.
function statsSetLoadMessage(message, isError = false) {
  const el = document.getElementById("stats-api-status");
  if (el) {
    el.textContent = message;
    el.style.color = isError ? "#B94646" : "#655A44";
  }
}

// Clears the numbers when the data is missing.
function statsSetMissing() {
  for (const id of ["fruits-inspected", "moved-discount", "removed-sale", "completion-rate"]) {
    document.getElementById(id).textContent = "—";
  }
  document.getElementById("interventions-chart").textContent = "Statistics unavailable.";
  document.getElementById("product-list").innerHTML = '<li class="muted">Could not load data from FastAPI.</li>';
  document.getElementById("shelf-table").innerHTML = '<tr><td colspan="4">Could not load data from FastAPI.</td></tr>';
}

// Keep the report's time window explicit. Inspections are filtered by
// inspected_at; completed alerts are counted by resolved_at.
// Shows the numbers and charts for the chosen period.
function showStats() {
  if (!statsLoaded) return;

  const inspections = statsInspections.filter((inspection) => statsInPeriod(inspection.inspected_at));
  const alertsCreated = statsAlerts.filter((alert) => statsInPeriod(alert.created_at));
  const resolved = statsAlerts.filter(
    (alert) => alert.status === "Resolved" && statsInPeriod(alert.resolved_at)
  );
  const mediumResolved = resolved.filter((alert) => alert.classification === "Medium").length;
  const badResolved = resolved.filter((alert) => alert.classification === "Bad").length;
  const completedFromCreated = alertsCreated.filter((alert) => alert.status === "Resolved").length;

  // 1. Counters. Resolution of an alert does not prove a physical intervention.
  document.getElementById("fruits-inspected").textContent = inspections.length;
  document.getElementById("moved-discount").textContent = mediumResolved;
  document.getElementById("removed-sale").textContent = badResolved;
  document.getElementById("completion-rate").textContent =
    alertsCreated.length ? `${makePercent(completedFromCreated, alertsCreated.length)}%` : "N/A";

  // 2. Alert resolutions per day (grouped by resolution date, not creation date).
  const days = getLastDays(periodDays);
  const rows = days.dates.map((day) => {
    const resolvedOnDay = resolved.filter((alert) => statsDateKey(alert.resolved_at) === day);
    return [
      resolvedOnDay.filter((alert) => alert.classification === "Medium").length,
      resolvedOnDay.filter((alert) => alert.classification === "Bad").length
    ];
  });
  drawStackedChart("interventions-chart", days.labels, rows, [ORANGE, RED]);

  // 3. Percentage of inspections classified Medium or Bad, grouped by product.
  const productIds = new Set([
    ...statsProducts.map((product) => String(product.product_id)),
    ...inspections.map((inspection) => String(inspection.product_id))
  ]);
  const productRows = Array.from(productIds).sort((a, b) => statsProductName(a).localeCompare(statsProductName(b)));
  const listHtml = productRows.map((productId) => {
    const observations = inspections.filter((inspection) => String(inspection.product_id) === productId);
    const issueCount = observations.filter((inspection) => ["Medium", "Bad"].includes(inspection.classification)).length;
    const percentage = observations.length ? makePercent(issueCount, observations.length) : 0;
    const label = observations.length ? `${percentage}%` : "N/A";
    return `<li><span>${statsEscape(statsProductName(productId))}</span>` +
      `<div class="progress-bar"><div class="progress-fill" style="width:${percentage}%; background-color:${ORANGE}"></div></div>` +
      `<b>${label}</b></li>`;
  }).join("");
  document.getElementById("product-list").innerHTML =
    listHtml || '<li class="muted">No products registered or inspected.</li>';

  // 4. Shelf quality. Counts are inspection records, not individual fruits.
  const shelfRows = [];
  for (const shelf of statsShelves) {
    const shelfInspections = inspections.filter((inspection) => {
      const matchingShelf = statsShelfForInspection(inspection);
      return matchingShelf && String(matchingShelf.shelf_id) === String(shelf.shelf_id);
    });
    const shelfZones = statsZones.filter((zone) => String(zone.shelf_id) === String(shelf.shelf_id));
    const productIdsHere = new Set([
      ...shelfZones.map((zone) => zone.product_id).filter((value) => value != null),
      ...shelfInspections.map((inspection) => inspection.product_id).filter((value) => value != null)
    ]);
    const productNames = Array.from(productIdsHere).map(statsProductName).join(", ") || "—";
    shelfRows.push({
      label: `${shelf.name ?? "Shelf"} (${shelf.code ?? shelf.shelf_id})`,
      products: productNames,
      medium: shelfInspections.filter((inspection) => inspection.classification === "Medium").length,
      bad: shelfInspections.filter((inspection) => inspection.classification === "Bad").length
    });
  }
  const unknownInspections = inspections.filter((inspection) => statsShelfForInspection(inspection) === null);
  if (unknownInspections.length) {
    shelfRows.push({
      label: "Unknown shelf", products: "—",
      medium: unknownInspections.filter((inspection) => inspection.classification === "Medium").length,
      bad: unknownInspections.filter((inspection) => inspection.classification === "Bad").length
    });
  }
  const totalMedium = shelfRows.reduce((total, row) => total + row.medium, 0);
  const totalBad = shelfRows.reduce((total, row) => total + row.bad, 0);
  const tableHtml = shelfRows.map((row) =>
    `<tr><td>${statsEscape(row.label)}</td><td>${statsEscape(row.products)}</td>` +
    `<td>${row.medium}</td><td>${row.bad}</td></tr>`
  ).join("");
  document.getElementById("shelf-table").innerHTML =
    (tableHtml || '<tr><td colspan="4">No shelves or inspections available.</td></tr>') +
    `<tr class="total-row"><td colspan="2">Total</td><td>${totalMedium}</td><td>${totalBad}</td></tr>`;
}

// Changes the time period for the stats.
function setPeriod(days) {
  if (days !== 7 && days !== 30) return;
  periodDays = days;
  document.getElementById("week-button").className = days === 7 ? "on" : "";
  document.getElementById("month-button").className = days === 30 ? "on" : "";
  showStats();
}

// Formats one value for the CSV file.
function statsCsvCell(value) {
  let content = String(value ?? "");
  // Prevent spreadsheet formula injection when a CSV is opened in Excel.
  if (/^[=+\-@\t\r]/.test(content)) content = "'" + content;
  return '"' + content.replace(/"/g, '""') + '"';
}

// Downloads the stats as a CSV file.
function exportReport() {
  if (!statsLoaded) {
    statsSetLoadMessage("Load the API data before exporting a report.", true);
    return;
  }
  // CSV contains inspections in the selected period, including Good.
  const alertsByInspection = new Map(
    statsAlerts.map((alert) => [String(alert.inspection_id), alert])
  );
  const headings = [
    "Inspection ID", "Inspected at", "Product", "Shelf", "Zone ID",
    "Classification", "Confidence", "Alert ID", "Alert status",
    "Resolved by user ID", "Resolved at"
  ];
  const csvRows = statsInspections
    .filter((inspection) => statsInPeriod(inspection.inspected_at))
    .map((inspection) => {
      const alert = alertsByInspection.get(String(inspection.inspection_id));
      const shelf = statsShelfForInspection(inspection);
      return [
        inspection.inspection_id, inspection.inspected_at, statsProductName(inspection.product_id),
        shelf ? (shelf.name ?? shelf.code ?? shelf.shelf_id) : "Unknown shelf",
        inspection.zone_id, inspection.classification, inspection.confidence_score,
        alert?.alert_id, alert?.status, alert?.resolved_by_user_id, alert?.resolved_at
      ];
    });
  const csv = "\uFEFF" + [headings, ...csvRows]
    .map((row) => row.map(statsCsvCell).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `freshscan-inspections-last-${periodDays}-days.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Loads the data used on the stats page.
async function loadStatsFromApi() {
  statsSetLoadMessage("Loading statistics from FastAPI...");
  for (const id of ["fruits-inspected", "moved-discount", "removed-sale", "completion-rate"]) {
    document.getElementById(id).textContent = "…";
  }
  try {
    const endpoints = ["inspections", "alerts", "products", "shelves", "zones"];
    const responses = await Promise.all(endpoints.map((endpoint) =>
      fetch(`${STATS_API_BASE}/api/${endpoint}`)
    ));
    for (let i = 0; i < responses.length; i++) {
      if (!responses[i].ok) {
        throw new Error(`${endpoints[i]} returned HTTP ${responses[i].status}`);
      }
    }
    const payloads = await Promise.all(responses.map((response) => response.json()));
    if (!payloads.every(Array.isArray)) {
      throw new Error("Expected JSON arrays from FastAPI endpoints");
    }
    [statsInspections, statsAlerts, statsProducts, statsShelves, statsZones] = payloads;
    statsLoaded = true;
    showStats();
    const bell = document.getElementById("bell-dot");
    if (bell) bell.style.display = statsAlerts.some((alert) => alert.status === "Pending") ? "block" : "none";
    statsSetLoadMessage("Data from FastAPI. Includes development/test records.");
  } catch (error) {
    console.error("Could not load Statistics & Reports:", error);
    statsLoaded = false;
    statsSetMissing();
    statsSetLoadMessage("Could not load statistics from FastAPI. Check the backend and browser console.", true);
  }
}

loadStatsFromApi();
