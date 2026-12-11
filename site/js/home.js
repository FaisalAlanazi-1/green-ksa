/* Green KSA - home page: show the live average rating from Supabase. */
(async function showRatingSummary() {
    var avgEl = document.querySelector("[data-home-average]");
    var countEl = document.querySelector("[data-home-count]");
    if (!GK.sb || !avgEl) return;
    var result = await GK.sb.from("feedback").select("rating").limit(1000);
    if (result.error || !result.data) return;
    var rows = result.data;
    countEl.textContent = rows.length;
    if (rows.length) {
        var sum = rows.reduce(function (total, r) { return total + r.rating; }, 0);
        avgEl.textContent = (sum / rows.length).toFixed(1) + " ★";
    } else {
        avgEl.textContent = t("New");
    }
})();
