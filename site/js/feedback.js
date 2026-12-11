/* =========================================================
   Green KSA - Ratings & Feedback
   - Everyone can read all ratings and comments (public columns only).
   - Signed-in users can post a 1-5 star rating and a comment.
   Comments are shown with textContent, so they are always plain text.
   ========================================================= */

var feedbackForm = document.getElementById("feedbackForm");
var feedbackBtn = document.getElementById("feedbackBtn");
var commentInput = document.getElementById("comment");
var commentCount = document.getElementById("comment-count");
var ratingCaption = document.getElementById("ratingCaption");
var triedToSubmit = false;
var isSending = false;

var RATING_WORDS = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Very good", 5: "Excellent" };

function starsText(rating) {
    var wrap = document.createElement("span");
    wrap.className = "stars";
    wrap.setAttribute("aria-label", t("{n} out of 5 stars", { n: rating }));
    for (var i = 1; i <= 5; i++) {
        var s = document.createElement("span");
        s.textContent = "★";
        if (i > rating) s.className = "off";
        s.setAttribute("aria-hidden", "true");
        wrap.appendChild(s);
    }
    return wrap;
}

/* ---------- Load and show all feedback ---------- */
async function loadFeedback() {
    var list = document.getElementById("feedbackList");
    if (!GK.sb) {
        list.innerHTML = '<li class="empty-state"></li>';
        list.firstChild.textContent = t("Reviews are not available right now.");
        return;
    }
    var result = await GK.sb.from("feedback")
        .select("id, display_name, rating, comment, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
    if (result.error) {
        list.innerHTML = '<li class="empty-state"></li>';
        list.firstChild.textContent = t("We could not load the reviews. Please refresh the page.");
        document.getElementById("ratingCount").textContent = t("Reviews are unavailable.");
        return;
    }

    var rows = result.data || [];
    list.textContent = "";
    if (rows.length === 0) {
        list.innerHTML = '<li class="empty-state"></li>';
        list.firstChild.textContent = t("No reviews yet. Be the first to rate Green KSA!");
    }
    rows.forEach(function (row) {
        var item = document.createElement("li");
        item.className = "feedback-item";
        item.tabIndex = -1;
        var meta = document.createElement("div");
        meta.className = "feedback-meta";
        var author = document.createElement("span");
        author.className = "feedback-author";
        author.textContent = row.display_name;
        var date = document.createElement("time");
        date.className = "feedback-date";
        date.dateTime = row.created_at;
        date.textContent = GK_I18N.formatDate(row.created_at);
        meta.appendChild(author);
        meta.appendChild(date);
        var comment = document.createElement("p");
        comment.className = "feedback-comment";
        comment.textContent = row.comment;   // plain text only
        item.appendChild(meta);
        item.appendChild(starsText(row.rating));
        item.appendChild(comment);
        list.appendChild(item);
    });

    // Summary: average and number of each rating
    var counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    var sum = 0;
    rows.forEach(function (r) { counts[r.rating]++; sum += r.rating; });
    var average = rows.length ? sum / rows.length : 0;
    document.getElementById("avgRating").textContent = rows.length ? average.toFixed(1) : "–";
    var avgStars = document.getElementById("avgStars");
    avgStars.textContent = "";
    avgStars.appendChild(starsText(Math.round(average)));
    document.getElementById("ratingCount").textContent = rows.length === 1 ? t("1 review") : t("{n} reviews", { n: rows.length });
    var bars = document.getElementById("ratingBars");
    bars.textContent = "";
    for (var star = 5; star >= 1; star--) {
        var bar = document.createElement("div");
        bar.className = "rating-bar";
        bar.innerHTML = '<span></span><div class="track"><div class="fill"></div></div><span></span>';
        bar.children[0].textContent = star + "★";
        bar.children[2].textContent = counts[star];
        bar.setAttribute("aria-label", t("{count} reviews with {star} stars", { count: counts[star], star: star }));
        bars.appendChild(bar);
        (function (fill, pct) { requestAnimationFrame(function () { fill.style.width = pct + "%"; }); })(bar.querySelector(".fill"), rows.length ? (counts[star] / rows.length) * 100 : 0);
    }
}

/* ---------- Form ---------- */
function validateRating() {
    if (!getRadioValue("rating")) { showError("rating", "Please choose a rating from 1 to 5 stars."); return false; }
    clearError("rating");
    return true;
}

function validateComment() {
    var text = commentInput.value.trim();
    if (text.length < 3) { showError("comment", "Please write a comment of at least 3 characters."); return false; }
    clearError("comment");
    return true;
}

document.querySelectorAll('input[name="rating"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
        ratingCaption.textContent = t("{n} of 5 stars - {word}", { n: radio.value, word: t(RATING_WORDS[radio.value]) });
        validateRating();
    });
});
commentInput.addEventListener("input", function () {
    commentCount.textContent = t("{n} / 500 characters", { n: commentInput.value.length });
    if (triedToSubmit) validateComment();
});
feedbackBtn.addEventListener("click", function () {
    triedToSubmit = true;
    hideFormMessage("feedbackMessage");
});

feedbackForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (isSending) return;
    var ok = [validateRating(), validateComment()].every(Boolean);
    if (!ok) {
        showFormMessage("feedbackMessage", "error", "Please add a star rating and a comment.");
        focusFirstError(feedbackForm);
        return;
    }
    isSending = true;
    GK.setBusy(feedbackBtn, true, "Posting...");
    try {
        var result = await GK.sb.from("feedback").insert({ rating: Number(getRadioValue("rating")), comment: commentInput.value.trim() });
        if (result.error) throw result.error;
        var stars = Number(getRadioValue("rating"));
        feedbackForm.reset();
        triedToSubmit = false;
        resetFieldState("comment");
        hideFormMessage("feedbackMessage");
        ratingCaption.textContent = t("No rating selected.");
        commentCount.textContent = t("{n} / 500 characters", { n: 0 });
        await loadFeedback();
        var mine = document.querySelector(".feedback-item");   // newest first = the new review
        if (mine) mine.classList.add("is-new");

        // Success: replace the form with a thank-you screen and clear next steps.
        showSuccessScreen(feedbackForm, {
            title: "Thanks for your rating!",
            message: t("Your {n}-star rating and comment are now visible to everyone on this page.", { n: stars }),
            actions: [
                { label: "See your review", onClick: function () {
                    if (mine) { mine.scrollIntoView({ block: "center", behavior: "smooth" }); mine.focus(); }
                } },
                { label: "Post another rating", onClick: function (screen) {
                    screen.remove();
                    feedbackForm.hidden = false;
                    document.getElementById("star5").focus();
                } }
            ]
        });
    } catch (error) {
        showFormMessage("feedbackMessage", "error", "We could not post your rating. Please sign in again and retry.");
    } finally {
        isSending = false;
        GK.setBusy(feedbackBtn, false);
    }
});

(async function init() {
    var current = await GK.getCurrentUser();
    if (current) {
        feedbackForm.hidden = false;
    } else {
        document.getElementById("feedbackGate").hidden = false;
    }
    loadFeedback();
})();
