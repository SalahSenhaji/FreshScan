// =========================================================
// OVERVIEW PAGE (index.html) - FastAPI integration
// Sources: GET /api/inspections and GET /api/alerts
// =========================================================

const OVERVIEW_API_BASE = "http://127.0.0.1:8000";
const OVERVIEW_QUALITY = {
    Good: "fresh",
    Medium: "reduced_quality",
    Bad: "poor_quality"
};

let overviewInspections = [];
let overviewAlerts = [];
let overviewInspectionsById = new Map();
let overviewProductNames = new Map();

// Formats a date for the overview.
function overviewLocalDate(date) {
    // Adds a zero to single digits.
    const pad = (value) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Makes text safe to show in HTML.
function overviewEscape(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Updates the labels to match the numbers shown.
function overviewSetHonestLabels() {
    // The API records inspections, not the current number of visible fruits.
    const cards = document.querySelectorAll(".cards-4 .number-card");
    cards[0].querySelector(".label").textContent = "Inspections recorded";
    cards[0].querySelector(".note").textContent = "Recorded classifications (all time)";
    cards[1].querySelector(".label").textContent = "Quality issues detected";
    cards[1].querySelector(".note").textContent = "Medium + Bad inspections (all time)";
    cards[2].querySelector(".note").textContent = "Pending alerts";
    cards[3].querySelector(".note").textContent = "Alerts resolved today";

    const chartTitles = document.querySelectorAll(".cards-2 .card h2");
    chartTitles[0].textContent = "Inspections by quality (all time)";
    chartTitles[1].textContent = "Inspection quality over time (last 7 days)";
    document.getElementById("donut-total").nextElementSibling.textContent = "Inspections";
    document.querySelector(".chart-legend .muted").textContent =
        "Daily inspection counts · not shelf inventory";
    document.querySelector(".filter-hint").textContent =
        "Figures are based on recorded inspections and alerts, not live fruit counts";
}

// Fills the product dropdown.
function overviewFillProductFilter() {
    const filter = document.getElementById("fruit-filter");
    filter.replaceChildren(new Option("All fruits", "all"));

    const productIds = [...new Set(overviewInspections.map(
        (inspection) => String(inspection.product_id)
    ))].sort((a, b) => Number(a) - Number(b));

    for (const id of productIds) {
        const name = overviewProductNames.get(id) || `Product #${id}`;
        filter.add(new Option(name, id));
    }
}

// Called by the Fruit dropdown in index.html.
// Shows the overview numbers and recent alerts.
function showOverview() {
    const selectedProduct = document.getElementById("fruit-filter").value;
    const inspections = overviewInspections.filter((inspection) =>
        selectedProduct === "all" || String(inspection.product_id) === selectedProduct
    );
    const alerts = overviewAlerts.filter((alert) => {
        if (selectedProduct === "all") return true;
        const inspection = overviewInspectionsById.get(Number(alert.inspection_id));
        return inspection && String(inspection.product_id) === selectedProduct;
    });

    const qualityCounts = { Good: 0, Medium: 0, Bad: 0 };
    for (const inspection of inspections) {
        if (Object.hasOwn(qualityCounts, inspection.classification)) {
            qualityCounts[inspection.classification] += 1;
        }
    }

    const fresh = qualityCounts.Good;
    const reduced = qualityCounts.Medium;
    const poor = qualityCounts.Bad;
    const total = fresh + reduced + poor;

    document.getElementById("fruits-monitored").textContent = total;
    document.getElementById("needs-attention").textContent = reduced + poor;
    drawDonut("quality-donut", [fresh, reduced, poor], [GREEN, ORANGE, RED]);
    document.getElementById("donut-total").textContent = total;
    document.getElementById("fresh-text").textContent = `${fresh} · ${makePercent(fresh, total)}%`;
    document.getElementById("reduced-text").textContent = `${reduced} · ${makePercent(reduced, total)}%`;
    document.getElementById("poor-text").textContent = `${poor} · ${makePercent(poor, total)}%`;

    const open = alerts.filter((alert) => alert.status === "Pending").length;
    const today = getDateText(0);
    const completedToday = alerts.filter((alert) =>
        alert.status === "Resolved" && alert.resolved_at &&
        overviewLocalDate(new Date(alert.resolved_at)) === today
    ).length;
    document.getElementById("open-tasks").textContent = open;
    document.getElementById("completed-today").textContent = completedToday;

    // Historical inspection counts, not daily shelf inventory snapshots.
    const lastDays = getLastDays(7);
    const countsByDay = new Map(lastDays.dates.map((day) => [day, [0, 0, 0]]));
    for (const inspection of inspections) {
        const timestamp = new Date(inspection.inspected_at);
        if (Number.isNaN(timestamp.getTime())) continue;
        const row = countsByDay.get(overviewLocalDate(timestamp));
        if (!row) continue;
        if (inspection.classification === "Good") row[0] += 1;
        if (inspection.classification === "Medium") row[1] += 1;
        if (inspection.classification === "Bad") row[2] += 1;
    }
    drawStackedChart(
        "quality-chart", lastDays.labels,
        lastDays.dates.map((day) => countsByDay.get(day)),
        [GREEN, ORANGE, RED]
    );

    // Display newest alerts by actual creation timestamp.
    const recent = [...alerts]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 5);
    const rows = recent.map((alert) => {
        const created = new Date(alert.created_at);
        const dateText = Number.isNaN(created.getTime()) ? "Unknown" :
            `${formatDate(overviewLocalDate(created))}, ` +
            `${String(created.getHours()).padStart(2, "0")}:` +
            `${String(created.getMinutes()).padStart(2, "0")}`;
        const quality = OVERVIEW_QUALITY[alert.classification];
        const status = alert.status === "Resolved" ? "completed" : "pending";
        return `<tr>
            <td>${overviewEscape(dateText)}</td>
            <td>${makeShelf(overviewEscape(`Zone ${alert.zone_code}`))}</td>
            <td>${overviewEscape(alert.product_name)}</td>
            <td>${quality ? makeQuality(quality) : overviewEscape(alert.classification)}</td>
            <td>${quality ? makeAction(quality) : "—"}</td>
            <td>${makeStatus(status)}</td>
        </tr>`;
    });
    document.getElementById("alerts-table").innerHTML = rows.join("") ||
        '<tr><td colspan="6" class="empty-text">No quality alerts yet.</td></tr>';
}

// Loads the data for the overview.
async function loadOverview() {
    try {
        const [inspectionsResponse, alertsResponse] = await Promise.all([
            fetch(`${OVERVIEW_API_BASE}/api/inspections`),
            fetch(`${OVERVIEW_API_BASE}/api/alerts`)
        ]);
        if (!inspectionsResponse.ok || !alertsResponse.ok) {
            throw new Error(`API status: inspections=${inspectionsResponse.status}, alerts=${alertsResponse.status}`);
        }

        const inspections = await inspectionsResponse.json();
        const alerts = await alertsResponse.json();
        if (!Array.isArray(inspections) || !Array.isArray(alerts)) {
            throw new Error("Expected arrays from /api/inspections and /api/alerts");
        }

        overviewInspections = inspections;
        overviewAlerts = alerts;
        overviewInspectionsById = new Map(
            inspections.map((inspection) => [Number(inspection.inspection_id), inspection])
        );

        // The alert response supplies a name for inspections which generated alerts.
        // For other product IDs, display their identifier without inventing a name.
        overviewProductNames = new Map();
        for (const alert of alerts) {
            const inspection = overviewInspectionsById.get(Number(alert.inspection_id));
            if (inspection && alert.product_name) {
                overviewProductNames.set(String(inspection.product_id), alert.product_name);
            }
        }

        // Reuse the common notification-bell logic on this page.
        EVENTS.splice(0, EVENTS.length, ...alerts.map((alert) => ({
            quality: OVERVIEW_QUALITY[alert.classification] || "poor_quality",
            status: alert.status === "Resolved" ? "completed" : "pending",
            product: alert.product_name || "Unknown product",
            shelf: `Zone ${alert.zone_code}`
        })));

        overviewFillProductFilter();
        showOverview();
        showHeader();
    } catch (error) {
        console.error("Could not load FreshScan Overview:", error);
        for (const id of ["fruits-monitored", "needs-attention", "open-tasks", "completed-today"]) {
            document.getElementById(id).textContent = "—";
        }
        document.getElementById("alerts-table").innerHTML =
            '<tr><td colspan="6" class="empty-text">Could not load data from FastAPI. Check the browser console.</td></tr>';
    }
}

overviewSetHonestLabels();
loadOverview();