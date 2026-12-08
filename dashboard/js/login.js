// =========================================================
// LOGIN PAGE (login.html)
// NOTE: this is a prototype. The username and password are
// checked in the browser, so this is NOT real security.
// A real version checks the login on a server (backend).
// =========================================================

// The demo account
const DEMO_USERNAME = "manager";
const DEMO_PASSWORD = "freshscan";


function logIn() {
  let username = document.getElementById("username").value.trim();
  let password = document.getElementById("password").value;
  let message = document.getElementById("login-message");

  // 1. Are both fields filled in?
  if (username === "" || password === "") {
    message.textContent = "Please fill in your email or employee ID and your password.";
    return;
  }

  // 2. Are they correct?
  if (username.toLowerCase() !== DEMO_USERNAME || password !== DEMO_PASSWORD) {
    message.textContent = "The login details are not correct. Please try again.";
    return;
  }

  // 3. Correct: remember that the manager is logged in and open the dashboard.
  //    "Remember me" keeps you logged in after closing the browser (localStorage).
  //    Without it, you are logged out when you close the browser (sessionStorage).
  if (document.getElementById("remember").checked) {
    localStorage.setItem("loggedIn", "yes");
  } else {
    sessionStorage.setItem("loggedIn", "yes");
  }
  window.location.href = "index.html";
}


function forgotPassword() {
  let message = document.getElementById("login-message");
  message.textContent = "Please ask your store administrator to reset your password.";
}


// Pressing Enter in the password box also logs in
document.getElementById("password").addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    logIn();
  }
});
