// =========================================================
// SETTINGS PAGE (settings.html)
// The choices are saved in the browser (localStorage),
// so they are still there after closing the page.
// =========================================================

// Show the saved choices when the page opens
// Reads the saved notification choices.
function loadSettings() {
  document.getElementById("push-setting").checked = (localStorage.getItem("push") === "yes");
  document.getElementById("email-setting").checked = (localStorage.getItem("email") === "yes");
}

// Save the choices every time something changes
// Saves the notification choices in this browser.
function saveSettings() {
  if (document.getElementById("push-setting").checked) {
    localStorage.setItem("push", "yes");
  } else {
    localStorage.setItem("push", "no");
  }

  if (document.getElementById("email-setting").checked) {
    localStorage.setItem("email", "yes");
  } else {
    localStorage.setItem("email", "no");
  }

  document.getElementById("saved-text").textContent = "Settings saved ✓";
}

loadSettings();
