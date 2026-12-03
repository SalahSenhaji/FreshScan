// =========================================================
// DETECTION HISTORY PAGE (history.html)
// "What did the cameras see, and what was done about it?"
// =========================================================

let view = "table";      // "table" or "timeline"
let rowsToShow = 20;     // "Show more" adds 20


// ---------- 1. Filters ----------
// Returns only the observations that match all filters and the search box
// Keeps the detections that match the filters.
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
// Shows the detection history.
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
        // Inspections without a linked alert must not be labelled "No Action Required".
        let statusLabel = e.status === "unlinked"
            ? '<span class="status">No linked alert</span>'
            : makeStatus(e.status);

        if (view === "table") {
            html = html +
                "<tr>" +
                    "<td><b>" + when + "</b></td>" +
                    "<td>" + escapeHistoryText(e.product) + '<br><span class="muted">' + escapeHistoryText(e.shelf) + "</span></td>" +
                    "<td>" + makeQuality(e.quality) + "<br>" + makeAction(e.quality) + "</td>" +
                    "<td>" + escapeHistoryText(e.employee || "—") + "<br>" + statusLabel + "</td>" +
                    "<td>" + escapeHistoryText(e.completedAt || "–") + "</td>" +
                "</tr>";
        } else {
            html = html +
                "<li><b>" + when + "</b> · " + escapeHistoryText(e.product) + " at " + escapeHistoryText(e.shelf) + ": " +
                makeQuality(e.quality) + " → " + makeAction(e.quality) + " · " +
                escapeHistoryText(e.employee || "—") + " " + statusLabel + "</li>";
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
// Switches the way history is shown.
function setView(newView) {
    view = newView;
    document.getElementById("table-button").className = "";
    document.getElementById("timeline-button").className = "";
    document.getElementById(newView + "-button").className = "on";
    showHistory();
}

// Shows more detections.
function showMore() {
    rowsToShow = rowsToShow + 20;
    showHistory();
}

// Downloads the history as a CSV file.
function exportHistory() {
    downloadCSV(getFilteredEvents(), "freshscan-detection-history.csv");
}


// A small escape helper because the dashboard uses innerHTML to draw its table.
// Makes text safe to show in HTML.
function escapeHistoryText(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

// Convert the inspection's timestamp into the browser's local date and time.
// Turns an inspection time into a local date.
function localInspectionDate(isoDate) {
    const date = new Date(isoDate);
    // Adds a zero to single digits.
    const pad = (number) => String(number).padStart(2, "0");
    return {
        date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
        time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
        timestamp: date.getTime()
    };
}

// Detection History shows ALL inspections. Alert status is looked up separately.
// Loads inspections and alerts from the API.
async function loadDetectionHistory() {
    const apiBase = "http://127.0.0.1:8000";

    try {
        const [inspectionResponse, alertResponse] = await Promise.all([
            fetch(`${apiBase}/api/inspections`),
            fetch(`${apiBase}/api/alerts`)
        ]);

        if (!inspectionResponse.ok || !alertResponse.ok) {
            throw new Error(`API response: inspections=${inspectionResponse.status}, alerts=${alertResponse.status}`);
        }

        const inspections = await inspectionResponse.json();
        const alerts = await alertResponse.json();
        if (!Array.isArray(inspections) || !Array.isArray(alerts)) {
            throw new Error("Unexpected API response format: expected arrays");
        }

        const alertsByInspection = new Map(
            alerts.map((alert) => [Number(alert.inspection_id), alert])
        );
        const qualityMap = {
            Good: "fresh",
            Medium: "reduced_quality",
            Bad: "poor_quality"
        };

        const apiEvents = inspections.map((inspection) => {
            const alert = alertsByInspection.get(Number(inspection.inspection_id));
            const when = localInspectionDate(inspection.inspected_at);
            const quality = qualityMap[inspection.classification];

            return {
                id: inspection.inspection_id,
                // If a related alert exists, the API provides the actual name/zone code.
                // Otherwise do not invent them; display the available identifiers.
                product: alert?.product_name || `Product #${inspection.product_id}`,
                shelf: alert?.zone_code ? `Zone ${alert.zone_code}` : `Zone ${inspection.zone_id}`,
                quality: quality || "unknown",
                employee: alert?.resolved_by_user_id != null
                    ? `Resolved by employee #${alert.resolved_by_user_id}`
                    : "",
                status: alert
                    ? (alert.status === "Resolved" ? "completed" : "pending")
                    : (inspection.classification === "Good" ? "no_action" : "unlinked"),
                date: when.date,
                time: when.time,
                completedAt: alert?.resolved_at
                    ? new Date(alert.resolved_at).toLocaleString()
                    : "",
                timestamp: when.timestamp
            };
        }).sort((a, b) => b.timestamp - a.timestamp);

        // EVENTS is const in data.js: update the array without reassigning it.
        EVENTS.splice(0, EVENTS.length, ...apiEvents);

        // Build filters only after the API data has arrived.
        addProductOptions("product-filter");
        const shelfNames = [...new Set(EVENTS.map((event) => event.shelf))];
        addOptions("shelf-filter", shelfNames, shelfNames);

        showHistory();
        showHeader(); // Refresh the notification bell after loading real alerts.
    } catch (error) {
        console.error("Could not load detection history:", error);
        document.getElementById("history-list").textContent =
            "Could not load detections from FastAPI. Check the backend connection and browser console.";
    }
}

// Run when the page opens.
loadDetectionHistory();
