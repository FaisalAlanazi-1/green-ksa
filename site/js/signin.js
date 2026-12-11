/* =========================================================
   Green KSA - Sign-in form
   1. Required fields (Assignment 2): click + submit events.
   2. Checks the username is registered; if not, asks to register first.
   3. Signs in with Supabase Auth, welcomes the user and opens the survey.
   ========================================================= */

var signinForm = document.getElementById("signinForm");
var signinBtn = document.getElementById("signinBtn");
var usernameInput = document.getElementById("username");
var passwordInput = document.getElementById("password");
var triedToSubmit = false;
var isSending = false;

function validateUsername() {
    if (usernameInput.value.trim() === "") {
        showError("username", "Username is required. Please enter your username.");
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
    box.textContent = text + " ";
    var link = document.createElement("a");
    link.href = href;
    link.textContent = linkText;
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
        showFormMessage("signinMessage", "error", "Please enter your username and password.");
        focusFirstError(signinForm);
        return;
    }
    if (!usernameOk || !passwordOk) {
        showFormMessage("signinMessage", "error", "Please enter your " + (usernameOk ? "password" : "username") + ".");
        focusFirstError(signinForm);
        return;
    }
    if (!GK.sb) {
        showFormMessage("signinMessage", "error", "The sign-in service is not available right now. Please try again later.");
        return;
    }

    var username = usernameInput.value.trim().toLowerCase();
    isSending = true;
    GK.setBusy(signinBtn, true, "Signing in...");

    try {
        // Is this a registered user?
        var check = await GK.sb.rpc("username_exists", { p_username: username });
        if (check.error) throw check.error;
        if (!check.data) {
            showError("username", "No account uses this username.");
            showMessageWithLink("error", "\"" + username + "\" is not registered. Please register first, then sign in again.", "Register now", "signup.html");
            return;
        }

        var result = await GK.sb.auth.signInWithPassword({ email: GK.usernameToEmail(username), password: passwordInput.value });
        if (result.error) {
            showError("password", "The password is not correct.");
            showFormMessage("signinMessage", "error", "The username and password do not match. Please try again.");
            passwordInput.focus();
            return;
        }

        showMessageWithLink("success", "Welcome back, " + username + "! You have signed in successfully. Opening the survey...", "Go to the survey", "survey.html");
        passwordInput.value = "";
        resetFieldState("password");
        triedToSubmit = false;
        await GK.updateNav();
        setTimeout(function () { window.location.href = "survey.html?welcome=1"; }, 1500);
    } catch (error) {
        showFormMessage("signinMessage", "error", "We could not reach the server. Check your connection and try again.");
    } finally {
        isSending = false;
        GK.setBusy(signinBtn, false);
    }
});

usernameInput.addEventListener("input", function () { if (triedToSubmit) validateUsername(); }); // INPUT
passwordInput.addEventListener("input", function () { if (triedToSubmit) validatePassword(); });
