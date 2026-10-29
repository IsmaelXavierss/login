// Add a form with id="login-form", fields named "email" and "password",
// and an element with id="login-message". POST /api/login must be implemented
// by your server; authentication should never be handled only in the browser.
const form = document.querySelector("#login-form");
const message = document.querySelector("#login-message");

form?.addEventListener("submit", async (event) => {
	event.preventDefault();
	if (!message) return;

	const data = new FormData(form);
	const email = String(data.get("email") || "").trim();
	const password = String(data.get("password") || "");

	if (!email || !password) {
		message.textContent = "Enter your email and password.";
		return;
	}

	message.textContent = "Signing in…";
	try {
		const response = await fetch("/api/login", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			credentials: "same-origin",
			body: JSON.stringify({ email, password }),
		});
		const result = await response.json();

		if (!response.ok) {
			message.textContent = result.message || "Invalid email or password.";
			return;
		}

		message.textContent = "Login successful.";
		if (typeof result.redirect === "string" && result.redirect.startsWith("/")) {
			window.location.assign(result.redirect);
		}
	} catch {
		message.textContent = "Unable to sign in. Please try again.";
	}
});
