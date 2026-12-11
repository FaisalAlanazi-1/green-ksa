/* =========================================================
   Saudi Green Life - shared form helper functions
   Used by signup.js, signin.js and survey.js
   ========================================================= */

/* Show an error message under a field (or a group of fields). */
function showError(fieldId, message) {
    var errorBox = document.getElementById(fieldId + "-error");
    var field = document.getElementById(fieldId);

    if (errorBox) {
        errorBox.textContent = message;
    }
    if (field) {
        field.classList.add("invalid");
        field.classList.remove("valid");
        field.setAttribute("aria-invalid", "true");
    }
}

/* Remove the error message and mark the field as correct. */
function clearError(fieldId) {
    var errorBox = document.getElementById(fieldId + "-error");
    var field = document.getElementById(fieldId);

    if (errorBox) {
        errorBox.textContent = "";
    }
    if (field) {
        field.classList.remove("invalid");
        field.classList.add("valid");
        field.removeAttribute("aria-invalid");
    }
}

/* Remove both the error and the green "valid" styling (used after a form reset). */
function resetFieldState(fieldId) {
    clearError(fieldId);
    var field = document.getElementById(fieldId);
    if (field) {
        field.classList.remove("valid");
    }
}

/* Show the main result message of a form ("error" or "success"). */
function showFormMessage(boxId, type, message) {
    var box = document.getElementById(boxId);
    box.className = "form-message " + type;
    box.textContent = message;
}

/* Hide the main result message of a form. */
function hideFormMessage(boxId) {
    var box = document.getElementById(boxId);
    box.className = "form-message";
    box.textContent = "";
}

/* Return how many checkboxes with this name are ticked. */
function countChecked(name) {
    return document.querySelectorAll('input[name="' + name + '"]:checked').length;
}

/* Return the value of the selected radio button, or "" if none is selected. */
function getRadioValue(name) {
    var selected = document.querySelector('input[name="' + name + '"]:checked');
    return selected ? selected.value : "";
}

/* Move the keyboard focus to the first field that has an error. */
function focusFirstError(form) {
    var firstInvalid = form.querySelector('[aria-invalid="true"]');
    if (firstInvalid) {
        /* For a group (fieldset or div), focus the first input inside it. */
        if (firstInvalid.tagName === "FIELDSET" || firstInvalid.tagName === "DIV") {
            firstInvalid = firstInvalid.querySelector("input");
        }
        firstInvalid.focus();
    }
}
