/* =========================================================
   Green KSA - English / Arabic language support
   - The pages are written in English. When Arabic is chosen, this file
     swaps every text, label, placeholder and image description for its
     Arabic version from js/lang-ar.js, and switches the page to
     right-to-left (dir="rtl").
   - The choice is saved in the browser (localStorage "gk-lang") and can
     also be set with ?lang=ar or ?lang=en in the address.
   - Scripts use GK_I18N.t("English text", { name: value }) for the
     messages they show, so form errors and success screens are translated too.
   This file must load before app.js and the page scripts.
   ========================================================= */
window.GK_I18N = (function () {
    var AR = window.GK_AR || {};
    var lang = document.documentElement.lang === "ar" ? "ar" : "en";

    // Inline elements that may sit inside a translated sentence.
    var INLINE = { A: 1, STRONG: 1, EM: 1, B: 1, I: 1, SPAN: 1, BR: 1, ABBR: 1, CODE: 1, SMALL: 1, TIME: 1, KBD: 1, BDI: 1 };
    var SKIP = { SCRIPT: 1, STYLE: 1, SVG: 1, svg: 1, NOSCRIPT: 1, TEXTAREA: 1 };
    var ATTRS = ["placeholder", "aria-label", "alt", "title"];

    function norm(s) { return String(s).replace(/\s+/g, " ").trim(); }

    /* Translate one message. Unknown text is returned unchanged (English). */
    function t(text, vars) {
        var out = lang === "ar" && Object.prototype.hasOwnProperty.call(AR, text) ? AR[text] : text;
        if (vars) {
            Object.keys(vars).forEach(function (k) {
                // In Arabic, isolate names and numbers so "!" and "." stay in the right place.
                var value = lang === "ar" ? "\u2068" + vars[k] + "\u2069" : vars[k];
                out = out.split("{" + k + "}").join(value);
            });
        }
        return out;
    }

    /* A "sentence" element: has its own text and only inline children. */
    function isSentence(el) {
        var hasText = false, hasChild = false;
        for (var n = el.firstChild; n; n = n.nextSibling) {
            if (n.nodeType === 3 && n.nodeValue.trim()) hasText = true;
            else if (n.nodeType === 1) {
                if (!INLINE[n.tagName]) return false;
                hasChild = true;
            }
        }
        return hasText && hasChild;
    }

    function translateAttrs(el, found) {
        ATTRS.forEach(function (a) {
            var v = el.getAttribute(a);
            if (v && v.trim()) {
                if (found) found.push(norm(v));
                else if (AR[norm(v)]) el.setAttribute(a, AR[norm(v)]);
            }
        });
    }

    /* Walk the page. With "found" it only collects the English texts (used to build the dictionary). */
    function walk(el, found) {
        if (SKIP[el.tagName] || el.hasAttribute("data-i18n-skip")) return;
        translateAttrs(el, found);
        if (isSentence(el)) {
            var key = norm(el.innerHTML);
            if (found) found.push(key);
            else if (AR[key]) { el.innerHTML = AR[key]; return; }
        }
        for (var n = el.firstChild; n; n = n.nextSibling) {
            if (n.nodeType === 1) walk(n, found);
            else if (n.nodeType === 3 && n.nodeValue.trim()) {
                var text = norm(n.nodeValue);
                if (found) { if (!isSentence(el)) found.push(text); }
                else if (AR[text]) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), AR[text]);
            }
        }
    }

    function translatePage(root) {
        if (lang !== "ar") return;
        walk(root || document.body);
        document.title = t(document.title);
        var desc = document.querySelector('meta[name="description"]');
        if (desc) desc.setAttribute("content", t(desc.getAttribute("content")));
    }

    function collect(doc) {
        doc = doc || document;
        var found = [doc.title, doc.querySelector('meta[name="description"]').getAttribute("content")];
        walk(doc.body, found);
        return found.filter(function (s, i) { return s && found.indexOf(s) === i && /[A-Za-z]/.test(s); });
    }

    function setLanguage(next) {
        try { localStorage.setItem("gk-lang", next); } catch (e) { /* private mode: only this page */ }
        var url = new URL(window.location.href);
        url.searchParams.delete("lang");
        if (next === "ar") url.searchParams.set("lang", "ar");
        window.location.href = url.toString();
    }

    /* The language button in the header: shows the OTHER language. */
    function setupSwitch() {
        document.querySelectorAll("[data-lang-switch]").forEach(function (button) {
            var other = lang === "ar" ? "en" : "ar";
            button.textContent = other === "ar" ? "العربية" : "English";
            button.setAttribute("lang", other);
            button.setAttribute("aria-label", other === "ar" ? "اعرض الموقع باللغة العربية" : "View the website in English");
            button.addEventListener("click", function () { setLanguage(other); });
        });
    }

    /* Keep the language when moving between pages of the site. */
    function keepLanguageInLinks() {
        if (lang !== "ar") return;
        document.addEventListener("click", function (event) {
            var a = event.target.closest && event.target.closest("a[href]");
            if (!a) return;
            var href = a.getAttribute("href");
            if (!/^[a-z]+\.html/.test(href) || /[?&]lang=/.test(href)) return;
            var parts = href.split("#");
            a.setAttribute("href", parts[0] + (parts[0].indexOf("?") === -1 ? "?" : "&") + "lang=ar" + (parts[1] ? "#" + parts[1] : ""));
        }, true);
    }

    /* Dates in the right language (Gregorian calendar in both). */
    function formatDate(value) {
        return new Date(value).toLocaleDateString(lang === "ar" ? "ar-SA-u-ca-gregory-nu-latn" : "en-GB",
            { day: "numeric", month: "short", year: "numeric" });
    }

    window.t = t;   // short name used by the other scripts
    translatePage();
    setupSwitch();
    keepLanguageInLinks();
    document.documentElement.classList.remove("i18n-pending");

    return { lang: lang, t: t, translate: translatePage, collect: collect, setLanguage: setLanguage, formatDate: formatDate };
})();
