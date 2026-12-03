let pending = false;
const form = document.getElementById("login-form");
const employeeIdInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const message = document.getElementById("login-message");
const submit = form.querySelector('button[type="submit"]');

// Gets the address of the login API.
function getLoginUrl() {
  if (["localhost", "127.0.0.1"].includes(window.location.hostname)) {
    return "http://127.0.0.1:8000/api/auth/login";
  }
  return "/api/auth/login";
}

// Sends the login form and starts a session if it works.
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (pending) return;
  const rawId = employeeIdInput.value.trim();
  const employeeId = Number(rawId);
  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(employeeId) || employeeId < 1 || !passwordInput.value) {
    message.textContent = "Enter your numeric employee ID and password.";
    return;
  }
  pending = true;
  submit.disabled = true;
  message.textContent = "";
  try {
    const response = await fetch(getLoginUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employee_id: employeeId, password: passwordInput.value }),
    });
    if (!response.ok) {
      message.textContent = response.status === 401
        ? "Invalid employee ID or password."
        : "Login is unavailable. Please try again.";
      return;
    }
    const { access_token: token, user } = await response.json();
    if (typeof token !== "string" || token.split(".").length !== 3) {
      message.textContent = "Login is unavailable. Please try again.";
      return;
    }
    sessionStorage.setItem("freshscan.user", JSON.stringify({
      fullName: typeof user?.full_name === "string" ? user.full_name.trim() : "",
      role: typeof user?.role === "string" ? user.role.trim() : ""
    }));
    sessionStorage.setItem("freshscan.accessToken", token);
    window.location.replace("index.html");
  } catch {
    message.textContent = "Could not complete login. Check your connection and try again.";
  } finally {
    pending = false;
    submit.disabled = false;
  }
});

// Shows how to reset a forgotten password.
document.getElementById("forgot-password").addEventListener("click", (event) => {
  event.preventDefault();
  message.textContent = "Please ask your store administrator to reset your password.";
});
