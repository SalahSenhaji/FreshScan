// =========================================================
// PRODUCTS & SHELVES PAGE (products.html)
// "Where are the fruits that need attention?"
// =========================================================

// The condition of a shelf, worked out from its latest observation
function getShelfCondition(shelf) {
  if (!shelf.cameraOnline) {
    return "offline";
  } else if (shelf.poor > 0) {
    return "priority";
  } else if (shelf.reduced > 0) {
    return "attention";
  } else {
    return "clear";
  }
}

function getConditionText(condition) {
  if (condition === "offline") {
    return "Offline";
  } else if (condition === "priority") {
    return "Priority Attention";
  } else if (condition === "attention") {
    return "Attention Needed";
  } else {
    return "Clear";
  }
}

// How many open tasks (pending or in progress) does this shelf have?
function countOpenTasks(shelfId) {
  let tasks = getTasks();
  let count = 0;
  for (let i = 0; i < tasks.length; i++) {
    let open = (tasks[i].status === "pending" || tasks[i].status === "in_progress");
    if (tasks[i].shelf === shelfId && open) {
      count = count + 1;
    }
  }
  return count;
}


// ---------- 1. The 3 number cards ----------
function showSummary() {
  let needAttention = 0;
  let online = 0;
  for (let i = 0; i < SHELVES.length; i++) {
    let condition = getShelfCondition(SHELVES[i]);
    if (condition === "attention" || condition === "priority") {
      needAttention = needAttention + 1;
    }
    if (SHELVES[i].cameraOnline) {
      online = online + 1;
    }
  }
  document.getElementById("shelf-count").textContent = SHELVES.length;
  document.getElementById("attention-count").textContent = needAttention;
  document.getElementById("camera-count").textContent = online + "/" + SHELVES.length;
}


// ---------- 2. One shelf card ----------
function makeShelfCard(shelf) {
  let condition = getShelfCondition(shelf);
  let visible = shelf.fresh + shelf.reduced + shelf.poor;

  // The latest camera image, or a placeholder when there is no image yet
  let image = '<div class="shelf-image">📷 Latest shelf image</div>';
  if (shelf.image) {
    image = '<img class="shelf-photo" src="' + shelf.image + '" alt="Latest image of shelf ' + shelf.id + '">';
  }

  let cameraText = '<b class="green-text">● Online</b>';
  if (!shelf.cameraOnline) {
    cameraText = '<b class="red-text">● Offline</b>';
  }

  let warning = "";
  if (shelf.poor > 0) {
    warning = '<p class="warning-text">⚠️ ' + shelf.poor + ' fruits need priority inspection</p>';
  }

  return (
    '<div class="card">' +
      '<div class="shelf-top"><h2>Shelf ' + shelf.id + '</h2>' +
        '<span class="condition ' + condition + '">' + getConditionText(condition) + '</span></div>' +
      '<p class="subtitle"><b>' + shelf.product + '</b> · Last checked: ' + formatDate(shelf.lastDate) + ', ' + shelf.lastTime + '</p>' +
      image +
      '<div class="shelf-numbers">' +
        '<div><span class="quality fresh">Fresh</span><b>' + shelf.fresh + '</b></div>' +
        '<div><span class="quality reduced">Reduced</span><b>' + shelf.reduced + '</b></div>' +
        '<div><span class="quality poor">Poor</span><b>' + shelf.poor + '</b></div>' +
      '</div>' +
      // <details> opens and closes by itself – no JavaScript needed
      '<details>' +
        '<summary>View shelf details</summary>' +
        '<div class="detail-row"><span>Visible fruits</span><b>' + visible + '</b></div>' +
        '<div class="detail-row"><span>Fruits requiring inspection</span><b>' + (shelf.reduced + shelf.poor) + '</b></div>' +
        '<div class="detail-row"><span>Camera status</span>' + cameraText + '</div>' +
        '<div class="detail-row"><span>Open tasks for this shelf</span><b>' + countOpenTasks(shelf.id) + '</b></div>' +
        warning +
      '</details>' +
    '</div>'
  );
}


// ---------- 3. Show the shelves that match the filters ----------
function showShelves() {
  let shelfFilter = document.getElementById("shelf-filter").value;
  let conditionFilter = document.getElementById("condition-filter").value;

  let html = "";
  for (let i = 0; i < SHELVES.length; i++) {
    let shelf = SHELVES[i];
    let shelfOk = (shelfFilter === "all" || shelf.id === shelfFilter);
    let conditionOk = (conditionFilter === "all" || getShelfCondition(shelf) === conditionFilter);
    if (shelfOk && conditionOk) {
      html = html + makeShelfCard(shelf);
    }
  }

  if (html === "") {
    if (SHELVES.length === 0) {
      html = '<div class="card empty-text">No shelves are being monitored yet. Shelves appear here once a camera is installed.</div>';
    } else {
      html = '<div class="card empty-text">No shelves match these filters.</div>';
    }
  }
  document.getElementById("shelf-list").innerHTML = html;
}


// Run when the page opens
addShelfOptions("shelf-filter");
showSummary();
showShelves();
