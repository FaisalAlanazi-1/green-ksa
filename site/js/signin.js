/* =========================================================
   Green KSA - Sign-in form
   1. Required fields (Assignment 2): click + submit events.
   2. The "login" Edge Function finds the account by username or email.
      If there is no account, the user is asked to register first.
   3. On success the session is saved, a welcome screen is shown and the
      survey page opens automatically.
   ========================================================= */

var signinForm = document.getElementById("signinForm");
var signinBtn = document.getElementById("signinBtn");
var usernameInput = document.getElementById("username");   // username or email
var passwordInput = document.getElementById("password");
var triedToSubmit = false;
var isSending = false;
var redirecting = false;

/* Coming from Sign Up? Show "Account created" and fill in the username. */
(function showRegisteredNotice() {
    var params = new URLSearchParams(window.location.search);
    var registered = params.get("registered");
    if (!registered) return;
    document.getElementById("registeredName").textContent = "\u201C" + registered + "\u201D";
    var notice = document.getElementById("registeredNotice");
    notice.hidden = false;
    usernameInput.value = registered;
    passwordInput.focus();
})();

function validateUsername() {
    var value = usernameInput.value.trim();
    if (value === "") {
        showError("username", "Username or email is required. Please enter one of them.");
        return false;
    }
    if (value.indexOf("@") !== -1 && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        showError("username", "This email address is not complete, for example name@example.com.");
        return false;
    }
    clearError("username");
    return true;
}

function validatePassword() {
    if (passwordInput.value === "") {
        showError("password", "Password is required. Please enter your password.");
        return false;
    }
    clearError("password");
    return true;
}

/* Message with a link, built safely with textContent. */
function showMessageWithLink(type, text, linkText, href) {
    var box = document.getElementById("signinMessage");
    box.className = "form-message " + type;
    box.textContent = t(text) + " ";
    var link = document.createElement("a");
    link.href = href;
    link.textContent = t(linkText);
    box.appendChild(link);
}

signinBtn.addEventListener("click", function () {   // CLICK: start the validation
    triedToSubmit = true;
    hideFormMessage("signinMessage");
    validateUsername();
    validatePassword();
});

signinForm.addEventListener("submit", async function (event) { // SUBMIT: check, then sign in
    event.preventDefault();
    if (isSending) return;

    var usernameOk = validateUsername();
    var passwordOk = validatePassword();
    if (!usernameOk && !passwordOk) {
        showFormMessage("signinMessage", "error", "Please enter your username (or email) and your password.");
        focusFirstError(signinForm);
        return;
    }
    if (!usernameOk || !passwordOk) {
        showFormMessage("signinMessage", "error", usernameOk ? "Please enter your password." : "Please enter your username or email.");
        focusFirstError(signinForm);
        return;
    }
    if (!GK.sb) {
        showFormMessage("signinMessage", "error", "The sign-in service is not available right now. Please try again later.");
        return;
    }

    isSending = true;
    GK.setBusy(signinBtn, true, "Signing in...");

    try {
        var result = await GK.callFunction("login", {
            identifier: usernameInput.value.trim().toLowerCase(),
            password: passwordInput.value
        });

        if (result.data && result.data.notRegistered) {
            showError("username", "No account uses this username or email.");
            showMessageWithLink("error", "You are not registered yet. Please register first, then sign in again.", "Register now", "signup.html");
            return;
        }
        if (result.data && result.data.wrongPassword) {
            showError("password", "The password is not correct.");
            showFormMessage("signinMessage", "error", "The password does not match this account. Please try again.");
            passwordInput.focus();
            return;
        }
        if (!result.ok || !result.data.ok) {
            showFormMessage("signinMessage", "error", (result.data && result.data.error) || "We could not sign you in. Please try again.");
            return;
        }

        // Save the session in the browser (Supabase Auth keeps it signed in).
        var saved = await GK.sb.auth.setSession({
            access_token: result.data.access_token,
            refresh_token: result.data.refresh_token
        });
        if (saved.error) throw saved.error;

        redirecting = true;
        var username = result.data.username;
        await GK.updateNav();
        document.getElementById("registeredNotice").hidden = true;
        showSuccessScreen(signinForm, {
            title: t("Welcome back, {name}!", { name: username }),
            message: "You have signed in successfully. Opening the Environmental Awareness Survey...",
            actions: [{ label: "Go to the survey now", href: "survey.html?welcome=1" }],
            hide: document.querySelectorAll(".form-container > h2, .form-container > .required-note, .form-footer-link")
        });
        setTimeout(function () { window.location.href = "survey.html?welcome=1"; }, 1600);
    } catch (error) {
        showFormMessage("signinMessage", "error", "We could not reach the server. Check your connection and try again.");
    } finally {
        if (!redirecting) {
            isSending = false;
            GK.setBusy(signinBtn, false);
        }
    }
});

usernameInput.addEventListener("input", function () { if (triedToSubmit) validateUsername(); }); // INPUT
passwordInput.addEventListener("input", function () { if (triedToSubmit) validatePassword(); });
