// Use Azure unless this tab has explicitly selected a loopback API.
const dashboardApiBase = (() => {
  const azure = "https://freshscanapi-fsdfbeg9ancka8ff.norwayeast-01.azurewebsites.net";
  const storageKey = "freshscan.localApiPort";
  const params = new URLSearchParams(window.location.search);
  const localPage = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  if (!localPage) return azure;

  const mode = params.get("api");
  if (mode === "azure") sessionStorage.removeItem(storageKey);
  if (mode === "local") {
    const requestedPort = params.get("apiPort") ?? "8000";
    if (/^[0-9]{1,5}$/.test(requestedPort) && +requestedPort > 0 && +requestedPort <= 65535) {
      sessionStorage.setItem(storageKey, requestedPort);
    } else {
      console.error("FreshScan: invalid apiPort; using local API port 8000.");
      sessionStorage.setItem(storageKey, "8000");
    }
  }

  const port = sessionStorage.getItem(storageKey);
  return port && /^[0-9]{1,5}$/.test(port) && +port > 0 && +port <= 65535
    ? "http://127.0.0.1:" + port : azure;
})();

// Fetch and validate one JSON array from the configured API.
async function getDashboardArray(path) {
  let response;
  try {
    response = await fetch(dashboardApiBase + path);
  } catch (error) {
    throw new Error("GET " + dashboardApiBase + path + " could not connect", { cause: error });
  }
  if (!response.ok) {
    throw new Error("GET " + path + " returned HTTP " + response.status);
  }
  const payload = await response.json().catch((error) => {
    throw new Error("GET " + path + " returned invalid JSON", { cause: error });
  });
  if (!Array.isArray(payload)) {
    throw new Error("GET " + path + " returned an unexpected response (expected an array)");
  }
  return payload;
}

// Read all pages so reports and filters don't silently omit newer records.
async function getDashboardPages(path) {
  const limit = 100;
  const records = [];
  const seen = new Set();
  const idField = path === "/api/inspections" ? "inspection_id" : "alert_id";
  for (let offset = 0; ; offset += limit) {
    const page = await getDashboardArray(path + "?limit=" + limit + "&offset=" + offset);
    const previousCount = records.length;
    for (const record of page) {
      const id = record?.[idField];
      if (id == null) throw new Error("GET " + path + " returned a record without " + idField);
      if (seen.has(id)) continue;
      seen.add(id);
      records.push(record);
    }
    if (page.length < limit) return records;
    if (records.length === previousCount) {
      throw new Error("GET " + path + " stopped advancing at offset " + offset);
    }
  }
}

// Treat API timestamps without a timezone as UTC before showing local time.
function parseDashboardDate(value) {
  if (typeof value !== "string" || !value) return new Date(NaN);
  const naiveIso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/i;
  return new Date(naiveIso.test(value) ? value + "Z" : value);
}
