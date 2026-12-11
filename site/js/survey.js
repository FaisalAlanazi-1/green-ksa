/* =========================================================
   Green KSA - Environmental Awareness Survey
   Only signed-in users can answer. Answers are saved in the
   Supabase table "survey_responses" (each user sees only their own).
   Events: change (checkboxes, radios, dropdown), input (feedback),
           click (Submit button), submit (final validation + save)
   ========================================================= */

var surveyForm = document.getElementById("surveyForm");
var surveyBtn = document.getElementById("surveyBtn");
var feedbackInput = document.getElementById("feedback");
var feedbackCount = document.getElementById("feedback-count");
var selectionCount = document.getElementById("selectionCount");

var FEEDBACK_REQUIRED = true;   // question 5 is designated as required
var FEEDBACK_MIN_LENGTH = 10;
var triedToSubmit = false;
var isSending = false;
var submitted = false;   // the survey is replaced by the thank-you screen after saving

/* ---------- Sign-in check: show the survey or ask to sign in ---------- */
(async function showSurveyOrGate() {
    var current = await GK.getCurrentUser();
    document.getElementById("surveyLoading").hidden = true;
    if (!current) {
        document.getElementById("surveyGate").hidden = false;
        return;
    }
    document.querySelectorAll("[data-username]").forEach(function (el) { el.textContent = current.username; });
    document.getElementById("surveyWelcome").hidden = false;
    document.getElementById("surveyArea").hidden = false;
})();

function checkedValues(name) {
    return Array.prototype.map.call(document.querySelectorAll('input[name="' + name + '"]:checked'), function (b) { return b.value; });
}

function updateSelectionCount() {
    var topics = countChecked("topics");
    var practices = countChecked("practices");
    var total = topics + practices;
    selectionCount.textContent = total === 0
        ? t("No topics or practices selected yet.")
        : GK_I18N.lang === "ar"
            ? t("You selected topics: {topics}, practices: {practices}.", { topics: topics, practices: practices })
            : "You selected " + topics + (topics === 1 ? " topic" : " topics") + " and " + practices + (practices === 1 ? " practice." : " practices.");
    return total;
}

function validateSelection() {
    if (updateSelectionCount() === 0) {
        showError("selection", "Please select at least one environmental topic or sustainable practice.");
        return false;
    }
    clearError("selection");
    return true;
}

function validateRecycle() {
    if (getRadioValue("recycle") === "") { showError("recycle", "Please answer question 3: choose how often you recycle."); return false; }
    clearError("recycle");
    return true;
}

function validateAwareness() {
    if (document.getElementById("awareness").value === "") { showError("awareness", "Please answer question 4: choose an option from the list."); return false; }
    clearError("awareness");
    return true;
}

function validateFeedback() {
    var text = feedbackInput.value.trim();
    if (!FEEDBACK_REQUIRED && text === "") { clearError("feedback"); return true; }
    if (text === "") { showError("feedback", "Please write your feedback in question 5."); return false; }
    if (text.length < FEEDBACK_MIN_LENGTH) {
        showError("feedback", "Your feedback is too short - please write at least " + FEEDBACK_MIN_LENGTH + " characters.");
        return false;
    }
    clearError("feedback");
    return true;
}

/* ---------- Event listeners ---------- */
document.querySelectorAll('input[name="topics"], input[name="practices"]').forEach(function (box) {
    box.addEventListener("change", function () {           // CHANGE: topics and practices
        updateSelectionCount();
        if (triedToSubmit || countChecked("topics") + countChecked("practices") > 0) validateSelection();
    });
});
document.querySelectorAll('input[name="recycle"]').forEach(function (r) { r.addEventListener("change", validateRecycle); });
document.getElementById("awareness").addEventListener("change", validateAwareness);

feedbackInput.addEventListener("input", function () {      // INPUT: written feedback
    feedbackCount.textContent = t("{n} / 500 characters", { n: feedbackInput.value.length });
    if (triedToSubmit) validateFeedback();
});

surveyBtn.addEventListener("click", function () {          // CLICK: Submit button
    triedToSubmit = true;
    hideFormMessage("surveyMessage");
});

surveyForm.addEventListener("submit", async function (event) { // SUBMIT: validate and save
    event.preventDefault();
    if (isSending) return;

    var results = [validateSelection(), validateRecycle(), validateAwareness(), validateFeedback()];
    var errorCount = results.filter(function (ok) { return !ok; }).length;
    if (errorCount > 0) {
        showFormMessage("surveyMessage", "error", errorCount === 1
            ? "Your survey was not sent. Please complete the 1 highlighted question."
            : t("Your survey was not sent. Please complete the {n} highlighted questions.", { n: errorCount }));
        focusFirstError(surveyForm);
        return;
    }

    var current = await GK.getCurrentUser();
    if (!current) {
        showFormMessage("surveyMessage", "error", "Your session has ended. Please sign in again to send the survey.");
        return;
    }

    isSending = true;
    GK.setBusy(surveyBtn, true, "Saving your answers...");
    var answers = {
        topics: checkedValues("topics"),
        practices: checkedValues("practices"),
        recycle_frequency: getRadioValue("recycle"),
        sgi_awareness: document.getElementById("awareness").value,
        feedback: feedbackInput.value.trim()
    };

    try {
        var result = await GK.sb.from("survey_responses").insert(answers);
        if (result.error) throw result.error;

        // Success: replace the survey with a clear thank-you screen and next steps.
        var total = answers.topics.length + answers.practices.length;
        document.getElementById("surveyWelcome").hidden = true;
        submitted = true;
        showSuccessScreen(document.getElementById("surveyArea"), {
            title: t("Thank you, {name}!", { name: current.username }),
            message: t(total === 1
                ? "Your survey has been submitted and saved: 1 selection and your feedback. Together we can build a greener Saudi Arabia."
                : "Your survey has been submitted and saved: {n} selections and your feedback. Together we can build a greener Saudi Arabia.", { n: total }),
            note: "What would you like to do next?",
            actions: [
                { label: "Rate Green KSA", href: "feedback.html" },
                { label: "Explore Green Initiatives", href: "initiatives.html" },
                { label: "Back to Home", href: "index.html" }
            ]
        });
    } catch (error) {
        showFormMessage("surveyMessage", "error", "We could not save your answers. Please check your connection and try again.");
    } finally {
        if (!submitted) {
            isSending = false;
            GK.setBusy(surveyBtn, false);
        }
    }
});
