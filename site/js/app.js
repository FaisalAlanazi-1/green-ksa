/* =========================================================
   Green KSA - shared code for every page
   - creates the Supabase client (window.GK.sb)
   - shows the signed-in username in the menu and handles Sign Out
   - mobile menu toggle and section reveal animation
   ========================================================= */

window.GK = (function () {
    var config = window.GREEN_KSA_CONFIG || {};
    var sb = null;

    /* The Supabase library is loaded from a CDN. If it fails to load, the
       static pages still work and the forms show a clear message. */
    if (window.supabase && config.supabaseUrl && config.supabaseKey) {
        sb = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
    }

    /* Usernames are turned into an internal login e-mail for Supabase Auth.
       Visitors never see or type an e-mail address. */
    var EMAIL_DOMAIN = "users.green-ksa.example.com";

    function usernameToEmail(username) {
        return username.trim().toLowerCase() + "@" + EMAIL_DOMAIN;
    }

    function functionUrl(name) {
        return config.supabaseUrl + "/functions/v1/" + name;
    }

    /* Call one of our Edge Functions with a JSON body. */
    async function callFunction(name, body) {
        var response = await fetch(functionUrl(name), {
            method: "POST",
            headers: { "Content-Type": "application/json", "apikey": config.supabaseKey },
            body: JSON.stringify(body || {})
        });
        var data = {};
        try { data = await response.json(); } catch (e) { data = {}; }
        return { ok: response.ok, status: response.status, data: data };
    }

    /* Return { user, username } for the signed-in visitor, or null. */
    async function getCurrentUser() {
        if (!sb) return null;
        var result = await sb.auth.getSession();
        var session = result.data && result.data.session;
        if (!session) return null;
        var meta = session.user.user_metadata || {};
        return { user: session.user, username: meta.username || session.user.email.split("@")[0] };
    }

    /* Show the right menu items for guests and signed-in users. */
    async function updateNav() {
        var current = await getCurrentUser();
        document.querySelectorAll("[data-auth]").forEach(function (item) {
            var forUser = item.getAttribute("data-auth") === "user";
            item.hidden = current ? !forUser : forUser;
        });
        if (current) {
            document.querySelectorAll("[data-username]").forEach(function (el) {
                el.textContent = current.username;
            });
        }
        return current;
    }

    function setupSignOut() {
        document.querySelectorAll("[data-signout]").forEach(function (button) {
            button.addEventListener("click", async function () {
                if (sb) await sb.auth.signOut();
                window.location.href = "index.html";
            });
        });
    }

    function setupMenu() {
        var toggle = document.querySelector(".nav-toggle");
        var nav = document.getElementById("main-nav");
        if (!toggle || !nav) return;
        toggle.addEventListener("click", function () {
            var open = nav.classList.toggle("open");
            toggle.setAttribute("aria-expanded", open ? "true" : "false");
            toggle.textContent = open ? "Close" : "Menu";
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && nav.classList.contains("open")) {
                nav.classList.remove("open");
                toggle.setAttribute("aria-expanded", "false");
                toggle.textContent = "Menu";
                toggle.focus();
            }
        });
    }

    /* Fade sections in as they scroll into view (skipped if reduced motion is on). */
    function setupReveal() {
        var items = document.querySelectorAll(".reveal");
        var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce || !("IntersectionObserver" in window)) {
            items.forEach(function (el) { el.classList.add("in-view"); });
            return;
        }
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in-view");
                    observer.unobserve(entry.target);
                }
            });
        }, { rootMargin: "0px 0px -40px 0px", threshold: 0.08 });
        items.forEach(function (el) { observer.observe(el); });
    }

    /* Put a submit button into a loading state and back. */
    function setBusy(button, busy, busyText) {
        if (!button) return;
        if (busy) {
            button.dataset.label = button.textContent;
            button.disabled = true;
            button.innerHTML = '<span class="spinner" aria-hidden="true"></span> ' + busyText;
        } else {
            button.disabled = false;
            button.textContent = button.dataset.label || button.textContent;
        }
    }

    setupMenu();
    setupSignOut();
    setupReveal();
    var ready = updateNav();
    if (sb) {
        sb.auth.onAuthStateChange(function () { updateNav(); });
    }

    return {
        sb: sb,
        ready: ready,
        usernameToEmail: usernameToEmail,
        callFunction: callFunction,
        getCurrentUser: getCurrentUser,
        updateNav: updateNav,
        setBusy: setBusy
    };
})();
