// =========================================================
// FreshScan – DATA
// Every page reads its information from this file.
// Everything is empty / 0 until the cameras send real data.
// =========================================================

// The store and the manager shown in the header
const STORE_NAME = "Eindhoven Store";
const MANAGER = { name: "Alex Morgan", initials: "AM", role: "Store Manager" };  // example name

// The employees
const EMPLOYEES = [
  { initials: "DI", name: "Divyanshi" },
  { initials: "SE", name: "Sefa" },
  { initials: "AS", name: "Aslan" },
  { initials: "TI", name: "Tino" },
  { initials: "SA", name: "Salah" }
];

// ---------------------------------------------------------
// The words used everywhere (dashboard, employee app, database, AI):
//   quality: "fresh", "reduced_quality", "poor_quality"
//   status:  "pending", "in_progress", "completed", "no_action"
// Dates are written as "YYYY-MM-DD" (e.g. "2026-11-30"), times as "10:42".
// ---------------------------------------------------------

// The shelves that a camera is watching (none yet)
// Example of one shelf:
// { id: "A1", product: "Banana", lastDate: "2026-11-30", lastTime: "10:42",
//   fresh: 48, reduced: 14, poor: 9, cameraOnline: true, image: "" }
// "image" can later be the path of the latest camera image, e.g. "images/A1.jpg"
const SHELVES = [];

// One quality snapshot of all shelves per day (none yet)
// Example: { date: "2026-11-30", fresh: 208, reduced: 28, poor: 14 }
const QUALITY_HISTORY = [];

// Everything the camera has detected, newest first (nothing yet)
// Example of one observation:
// { id: 4721, product: "Banana", shelf: "A1", quality: "poor_quality",
//   employee: "Sefa", status: "pending", date: "2026-11-30", time: "10:42", completedAt: "" }
// The id is kept for the database, but it is not shown on the dashboard.
const EVENTS = [];
