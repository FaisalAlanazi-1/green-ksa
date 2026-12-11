/* =========================================================
   Green KSA - Sign-up form
   Browser checks (Assignment 1 & 2 rules) + server checks in the
   "register" Edge Function, which also verifies the CAPTCHA.
   Events: input (password, re-enter password, live re-check),
           change (radio buttons, checkboxes, dropdown),
           click (Sign Up and New code buttons), submit (final validation)
   ========================================================= */

var signupForm = document.getElementById("signupForm");
var signupBtn = document.getElementById("signupBtn");
var passwordInput = document.getElementById("password");
var confirmInput = document.getElementById("confirmPassword");
var captchaInput = document.getElementById("captchaInput");
var captchaImage = document.getElementById("captchaImage");
var newCaptchaBtn = document.getElementById("newCaptchaBtn");

var captchaId = "";        // id of the challenge issued by the server
var triedToSubmit = false;
var isSending = false;
var redirecting = false;   // true once the account is created and Sign In is opening

/* ---------- CAPTCHA (created and checked on the server) ---------- */
async function loadCaptcha() {
    captchaId = "";
    captchaInput.value = "";
    captchaImage.textContent = t("Loading code...");
    try {
        var result = await GK.callFunction("captcha");
        if (!result.ok || !result.data.svg) throw new Error("captcha");
        captchaId = result.data.id;
        var img = document.createElement("img");
        img.alt = t("CAPTCHA code: six letters and numbers");
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(result.data.svg);
        captchaImage.textContent = "";
        captchaImage.appendChild(img);
    } catch (error) {
        captchaImage.textContent = t("Could not load the code.");
        showError("captchaInput", "The CAPTCHA could not be loaded. Check your connection and press \"New code\".");
    }
}

function validateCaptcha() {
    var answer = captchaInput.value.trim();
    if (answer === "") {
        showError("captchaInput", "Please type the CAPTCHA code.");
        return false;
    }
    if (!/^[a-zA-Z0-9]{6}$/.test(answer)) {
        showError("captchaInput", "The CAPTCHA code has exactly 6 letters and numbers.");
        return false;
    }
    if (!captchaId) {
        showError("captchaInput", "The CAPTCHA is not loaded yet. Press \"New code\".");
        return false;
    }
    clearError("captchaInput");
    return true;
}

/* ---------- Password rules ---------- */
function setRule(ruleId, passed) {
    document.getElementById(ruleId).classList.toggle("passed", passed);
}

function validatePassword() {
    var password = passwordInput.value;
    var hasLength = password.length >= 8;
    var hasNumber = /[0-9]/.test(password);
    var hasUpper = /[A-Z]/.test(password);
    setRule("rule-length", hasLength);
    setRule("rule-number", hasNumber);
    setRule("rule-upper", hasUpper);

    if (password === "") { showError("password", "Please enter a password."); return false; }
    if (!hasLength) { showError("password", t("Password is too short: {n} of 8 characters.", { n: password.length })); return false; }
    if (!hasNumber) { showError("password", "Password must contain at least one number."); return false; }
    if (!hasUpper) { showError("password", "Password must contain at least one uppercase letter."); return false; }
    clearError("password");
    return true;
}

function validateConfirmPassword() {
    if (confirmInput.value === "") { showError("confirmPassword", "Please re-enter your password."); return false; }
    if (confirmInput.value !== passwordInput.value) { showError("confirmPassword", "Passwords do not match."); return false; }
    clearError("confirmPassword");
    return true;
}

/* ---------- Other required fields ---------- */
function validateText(fieldId, label) {
    if (document.getElementById(fieldId).value.trim() === "") {
        showError(fieldId, "Please enter your " + label + ".");
        return false;
    }
    clearError(fieldId);
    return true;
}

function validateName() {
    if (!validateText("name", "full name")) return false;
    if (document.getElementById("name").value.trim().length < 3) {
        showError("name", "Name must be at least 3 characters long.");
        return false;
    }
    clearError("name");
    return true;
}

function validateDob() {
    var value = document.getElementById("dob").value;
    if (value === "") { showError("dob", "Please select your date of birth."); return false; }
    if (new Date(value) >= new Date()) { showError("dob", "Date of birth must be in the past."); return false; }
    clearError("dob");
    return true;
}

function validateGender() {
    if (getRadioValue("gender") === "") { showError("gender", "Please select your gender."); return false; }
    clearError("gender");
    return true;
}

function validateLevel() {
    if (document.getElementById("level").value === "") { showError("level", "Please choose your academic level from the list."); return false; }
    clearError("level");
    return true;
}

function validateInterests() {
    if (countChecked("interests") === 0) { showError("interests", "Please choose at least one environmental interest."); return false; }
    clearError("interests");
    return true;
}

function validateEmail() {
    var value = document.getElementById("email").value.trim();
    if (value === "") { showError("email", "Please enter your email address."); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        showError("email", "Please enter a valid email address, for example name@example.com.");
        return false;
    }
    clearError("email");
    return true;
}

function validateUsername() {
    if (!validateText("username", "username")) return false;
    var value = document.getElementById("username").value.trim();
    if (!/^[a-zA-Z0-9_.]{3,20}$/.test(value)) {
        showError("username", "Use 3-20 letters, numbers, dots or underscores (no spaces).");
        return false;
    }
    clearError("username");
    return true;
}

function validateSignupForm() {
    var results = [
        validateName(), validateDob(), validateGender(), validateLevel(),
        validateText("college", "college"), validateText("city", "home city"),
        validateInterests(), validateEmail(), validateUsername(), validatePassword(),
        validateConfirmPassword(), validateCaptcha()
    ];
    return results.filter(function (ok) { return !ok; }).length;
}

/* ---------- Event listeners ---------- */
passwordInput.addEventListener("input", function () {           // INPUT: password rules while typing
    validatePassword();
    if (confirmInput.value !== "") validateConfirmPassword();
});
confirmInput.addEventListener("input", validateConfirmPassword); // INPUT: passwords match

var liveChecks = {
    name: validateName,
    dob: validateDob,
    college: function () { return validateText("college", "college"); },
    city: function () { return validateText("city", "home city"); },
    email: validateEmail,
    username: validateUsername,
    captchaInput: function () { if (captchaInput.value.trim() !== "") clearError("captchaInput"); }
};
Object.keys(liveChecks).forEach(function (fieldId) {
    document.getElementById(fieldId).addEventListener("input", function () {
        if (triedToSubmit) liveChecks[fieldId]();
    });
});

document.getElementById("level").addEventListener("change", validateLevel);            // CHANGE
document.getElementById("dob").addEventListener("change", function () { if (triedToSubmit) validateDob(); });
document.querySelectorAll('input[name="gender"]').forEach(function (r) { r.addEventListener("change", validateGender); });
document.querySelectorAll('input[name="interests"]').forEach(function (b) { b.addEventListener("change", validateInterests); });

newCaptchaBtn.addEventListener("click", function () {         // CLICK: new CAPTCHA
    loadCaptcha();
    captchaInput.focus();
});

signupBtn.addEventListener("click", function () {             // CLICK: Sign Up button
    triedToSubmit = true;
    hideFormMessage("signupMessage");
});

signupForm.addEventListener("submit", async function (event) { // SUBMIT: validate, then register
    event.preventDefault();
    if (isSending) return; // one result per submission

    var errorCount = validateSignupForm();
    if (errorCount > 0) {
        showFormMessage("signupMessage", "error",
            errorCount === 1 ? "Please fix the 1 highlighted field and try again."
                : t("Please fix the {n} highlighted fields and try again.", { n: errorCount }));
        focusFirstError(signupForm);
        return;
    }
    if (!GK.sb) {
        showFormMessage("signupMessage", "error", "The account service is not available right now. Please try again later.");
        return;
    }

    isSending = true;
    GK.setBusy(signupBtn, true, "Creating your account...");

    var interests = Array.prototype.map.call(document.querySelectorAll('input[name="interests"]:checked'), function (b) { return b.value; });
    var payload = {
        fullName: document.getElementById("name").value.trim(),
        dob: document.getElementById("dob").value,
        gender: getRadioValue("gender"),
        level: document.getElementById("level").value,
        college: document.getElementById("college").value.trim(),
        city: document.getElementById("city").value.trim(),
        interests: interests,
        email: document.getElementById("email").value.trim().toLowerCase(),
        username: document.getElementById("username").value.trim().toLowerCase(),
        password: passwordInput.value,
        confirmPassword: confirmInput.value,
        captchaId: captchaId,
        captchaAnswer: captchaInput.value.trim().toUpperCase()
    };

    try {
        var result = await GK.callFunction("register", payload);
        if (result.ok && result.data.ok) {
            // Success: go straight to the next step (Sign In) with the username filled in.
            redirecting = true;
            GK.setBusy(signupBtn, false);
            GK.setBusy(signupBtn, true, "Account created - opening Sign In...");
            window.location.href = "signin.html?registered=" + encodeURIComponent(result.data.username);
            return;
        } else {
            var fields = result.data.fields || {};
            Object.keys(fields).forEach(function (fieldId) { showError(fieldId, fields[fieldId]); });
            showFormMessage("signupMessage", "error", result.data.error || "We could not create your account. Please try again.");
            if (result.data.newCaptcha) await loadCaptcha();
            if (fields.captchaInput) showError("captchaInput", fields.captchaInput);
            focusFirstError(signupForm);
        }
    } catch (error) {
        showFormMessage("signupMessage", "error", "We could not reach the server. Check your connection and try again.");
    } finally {
        if (!redirecting) {
            isSending = false;
            GK.setBusy(signupBtn, false);
        }
    }
});

loadCaptcha(); // a new random CAPTCHA every time the page loads
