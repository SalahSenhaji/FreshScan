// =========================================================
// FreshScan — PRODUCTS & SHELVES
// Reads catalog, inspections and alerts from FastAPI.
// This page reports inspections and pending alerts, NOT
// physical fruit counts or live camera availability.
// =========================================================

const PRODUCTS_API_BASE = 'http://127.0.0.1:8000';
let shelfRows = [];

// Makes text safe to show in HTML.
function escapeProductHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character]);
}

// FastAPI currently returns arrays. This also tolerates common
// wrapper shapes if the API contract changes in the future.
// Gets the list from an API response.
function productsApiArray(payload, endpoint) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.value)) return payload.value;
    if (payload && Array.isArray(payload.items)) return payload.items;
    if (payload && Array.isArray(payload.data)) return payload.data;
    throw new Error(`${endpoint}: expected an array of records`);
}

// Loads data from the given API address.
async function getProductsApi(endpoint) {
    const response = await fetch(`${PRODUCTS_API_BASE}${endpoint}`);
    if (!response.ok) {
        throw new Error(`${endpoint}: HTTP ${response.status}`);
    }
    return productsApiArray(await response.json(), endpoint);
}

// Checks the alerts to find the shelf condition.
function getShelfCondition(shelf) {
    if (shelf.openAlerts.some((alert) => alert.classification === 'Bad')) {
        return 'priority';
    }
    if (shelf.openAlerts.length > 0) {
        return 'attention';
    }
    return 'clear';
}

// Turns the shelf condition into text.
function getConditionText(condition) {
    if (condition === 'priority') return 'Priority Attention';
    if (condition === 'attention') return 'Attention Needed';
    return 'No Pending Alerts';
}

// Formats the inspection date for display.
function formatInspectionDate(isoDate) {
    if (!isoDate) return 'No inspection recorded';
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return 'Unknown date';
    return date.toLocaleString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

// Shows the shelf totals.
function showSummary() {
    const shelfCount = shelfRows.length;
    const needsAttention = shelfRows.filter(
        (shelf) => shelf.openAlerts.length > 0
    ).length;
    const zoneCount = shelfRows.reduce(
        (sum, shelf) => sum + shelf.zones.length, 0
    );

    document.getElementById('shelf-count').textContent = shelfCount;
    document.getElementById('attention-count').textContent = needsAttention;
    document.getElementById('camera-count').textContent = zoneCount;
}

// Builds a card for one shelf.
function makeShelfCard(shelf) {
    const condition = getShelfCondition(shelf);
    const counts = {
        Good: shelf.inspections.filter((x) => x.classification === 'Good').length,
        Medium: shelf.inspections.filter((x) => x.classification === 'Medium').length,
        Bad: shelf.inspections.filter((x) => x.classification === 'Bad').length
    };
    const products = shelf.productNames.length
        ? shelf.productNames.map(escapeProductHtml).join(', ')
        : 'No product assigned';
    const zones = shelf.zones.length
        ? shelf.zones.map((zone) => escapeProductHtml(zone.zone_code)).join(', ')
        : 'No zones registered';
    const code = escapeProductHtml(shelf.code);
    const name = escapeProductHtml(shelf.name);
    const location = escapeProductHtml(shelf.location_description || '');
    const pending = shelf.openAlerts.length;
    const badPending = shelf.openAlerts.filter(
        (alert) => alert.classification === 'Bad'
    ).length;

    // image_path is not necessarily a public image URL. Avoid showing
    // a broken or misleading image until the backend serves images.
    return `
        <div class="card">
            <div class="shelf-top">
                <h2>${name} (${code})</h2>
                <span class="condition ${condition}">${getConditionText(condition)}</span>
            </div>
            <p class="subtitle">
                <b>${products}</b> · Zones: ${zones}<br>
                Last inspection: ${formatInspectionDate(shelf.latestInspection?.inspected_at)}
            </p>
            <div class="shelf-image">📷 Camera image not available from API</div>
            <p class="subtitle">Recorded inspections (all time — not fruit quantities)</p>
            <div class="shelf-numbers">
                <div><span class="quality fresh">Good</span><b>${counts.Good}</b></div>
                <div><span class="quality reduced">Medium</span><b>${counts.Medium}</b></div>
                <div><span class="quality poor">Bad</span><b>${counts.Bad}</b></div>
            </div>
            <details>
                <summary>View shelf details</summary>
                <div class="detail-row"><span>Location</span><b>${location || 'Not specified'}</b></div>
                <div class="detail-row"><span>Recorded inspections</span><b>${shelf.inspections.length}</b></div>
                <div class="detail-row"><span>Pending alerts</span><b>${pending}</b></div>
                <div class="detail-row"><span>Registered zones</span><b>${shelf.zones.length}</b></div>
                <div class="detail-row"><span>Camera online status</span><b>Not available</b></div>
                ${badPending > 0
                    ? `<p class="warning-text">⚠️ ${badPending} pending Bad alert(s) need attention</p>`
                    : ''}
            </details>
        </div>
    `;
}

// Shows the shelves that match the filters.
function showShelves() {
    const shelfFilter = document.getElementById('shelf-filter').value;
    const conditionFilter = document.getElementById('condition-filter').value;
    const filtered = shelfRows.filter((shelf) =>
        (shelfFilter === 'all' || String(shelf.shelf_id) === shelfFilter) &&
        (conditionFilter === 'all' || getShelfCondition(shelf) === conditionFilter)
    );

    document.getElementById('shelf-list').innerHTML = filtered.length
        ? filtered.map(makeShelfCard).join('')
        : `<div class="card empty-text">${shelfRows.length
            ? 'No shelves match these filters.'
            : 'No shelves are registered in the database.'}</div>`;
}

// Fills the shelf dropdown.
function setShelfFilterOptions() {
    const select = document.getElementById('shelf-filter');
    select.innerHTML = '<option value="all">All shelves</option>';

    for (const shelf of shelfRows) {
        const option = document.createElement('option');
        option.value = String(shelf.shelf_id);
        option.textContent = `${shelf.name} (${shelf.code})`;
        select.appendChild(option);
    }
}

// Loads the products, shelves, inspections, and alerts.
async function loadProductsAndShelves() {
    try {
        const [products, shelves, zones, inspections, alerts] = await Promise.all([
            getProductsApi('/api/products'),
            getProductsApi('/api/shelves'),
            getProductsApi('/api/zones'),
            getProductsApi('/api/inspections'),
            getProductsApi('/api/alerts')
        ]);

        const productById = new Map(
            products.map((product) => [Number(product.product_id), product.name])
        );

        shelfRows = shelves.map((shelf) => {
            const shelfZones = zones.filter(
                (zone) => Number(zone.shelf_id) === Number(shelf.shelf_id)
            );
            const zoneIds = new Set(shelfZones.map((zone) => Number(zone.zone_id)));
            const shelfInspections = inspections.filter(
                (inspection) => zoneIds.has(Number(inspection.zone_id))
            );
            const openAlerts = alerts.filter(
                (alert) => zoneIds.has(Number(alert.zone_id)) && alert.status === 'Pending'
            );
            const datedInspections = shelfInspections.filter(
                (inspection) => Number.isFinite(Date.parse(inspection.inspected_at))
            );
            const latestInspection = datedInspections.reduce((latest, item) =>
                !latest || Date.parse(item.inspected_at) > Date.parse(latest.inspected_at)
                    ? item : latest, null);
            const productNames = [...new Set(
                shelfZones
                    .map((zone) => productById.get(Number(zone.product_id)))
                    .filter(Boolean)
            )];

            return {
                ...shelf,
                zones: shelfZones,
                inspections: shelfInspections,
                latestInspection,
                openAlerts,
                productNames
            };
        });

        setShelfFilterOptions();
        showSummary();
        showShelves();

        // The global header is based on the old EVENTS array; update
        // its notification indicator using the actual API alerts instead.
        document.getElementById('bell-dot').style.display =
            alerts.some((alert) => alert.status === 'Pending') ? 'block' : 'none';
    } catch (error) {
        console.error('Could not load Products & Shelves:', error);
        for (const id of ['shelf-count', 'attention-count', 'camera-count']) {
            document.getElementById(id).textContent = '—';
        }
        document.getElementById('shelf-list').innerHTML =
            '<div class="card empty-text">Could not load Products & Shelves from FastAPI. Check the browser console.</div>';
    }
}

loadProductsAndShelves();