/* =========================================================
   Saudi Green Life - shared form helper functions
   Used by signup.js, signin.js and survey.js
   Every message goes through t() so it is shown in the chosen language.
   ========================================================= */

/* Show an error message under a field (or a group of fields). */
function showError(fieldId, message) {
    var errorBox = document.getElementById(fieldId + "-error");
    var field = document.getElementById(fieldId);

    if (errorBox) {
        errorBox.textContent = t(message);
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
    box.textContent = t(message);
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

/* Replace a finished form with a clear success screen.
   options: { title, message, actions: [{ label, href } or { label, onClick }], note, hide: [elements] }
   The form is hidden (not deleted) so it can be shown again, e.g. "Post another rating". */
function showSuccessScreen(form, options) {
    var screen = document.createElement("section");
    screen.className = "success-screen";
    screen.setAttribute("role", "status");
    screen.setAttribute("aria-live", "polite");

    var icon = document.createElement("div");
    icon.className = "success-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "\u2714";

    var title = document.createElement("h2");
    title.tabIndex = -1;
    title.textContent = t(options.title);

    var message = document.createElement("p");
    message.textContent = t(options.message);

    screen.appendChild(icon);
    screen.appendChild(title);
    screen.appendChild(message);

    if (options.note) {
        var note = document.createElement("p");
        note.className = "success-note";
        note.textContent = t(options.note);
        screen.appendChild(note);
    }

    var actions = document.createElement("div");
    actions.className = "success-actions";
    (options.actions || []).forEach(function (action, index) {
        var el;
        if (action.href) {
            el = document.createElement("a");
            el.href = action.href;
        } else {
            el = document.createElement("button");
            el.type = "button";
            el.addEventListener("click", function () { action.onClick(screen); });
        }
        el.className = "btn " + (index === 0 ? "btn-primary" : "btn-outline");
        el.textContent = t(action.label);
        actions.appendChild(el);
    });
    screen.appendChild(actions);

    form.hidden = true;
    Array.prototype.forEach.call(options.hide || [], function (el) { if (el) el.hidden = true; });
    form.parentNode.insertBefore(screen, form.nextSibling);
    screen.scrollIntoView({ block: "center", behavior: "smooth" });
    title.focus({ preventScroll: true });
    return screen;
}
