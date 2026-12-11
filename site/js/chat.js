/* =========================================================
   Green KSA - "Ask Green KSA" chat panel
   Sends the question to the "ask-green-ksa" Edge Function and shows the
   answer with links to the pages it came from. Everything is added with
   textContent, so answers can never inject HTML. If the service is down,
   only the chat shows an error - the rest of the site keeps working.
   In Arabic mode the question is sent with lang "ar" and answered in Arabic.
   ========================================================= */
(function () {
    var MAX_LENGTH = 300;
    var EXAMPLES = [
        t("Which initiatives on this website are about water conservation?"),
        t("What does the Desert Horizon do?"),
        t("How can I save energy at home?")
    ];
    var ALLOWED_PAGES = ["index.html", "initiatives.html", "survey.html", "signup.html", "signin.html", "feedback.html", "about.html"];

    var launcher = document.createElement("button");
    launcher.type = "button";
    launcher.className = "chat-launcher";
    launcher.setAttribute("aria-expanded", "false");
    launcher.setAttribute("aria-controls", "chatPanel");
    launcher.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><span class="label"></span>';
    launcher.querySelector(".label").textContent = t("Ask Green KSA");
    launcher.setAttribute("aria-label", t("Ask Green KSA - open the website assistant"));

    var panel = document.createElement("section");
    panel.className = "chat-panel";
    panel.id = "chatPanel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-labelledby", "chatTitle");
    panel.innerHTML =
        '<div class="chat-header">' +
        '  <div><h2 id="chatTitle">' + t("Ask Green KSA") + '</h2><p>' + t("Answers from this website only") + '</p></div>' +
        '  <button type="button" class="chat-close" aria-label="' + t("Close Ask Green KSA") + '">&times;</button>' +
        '</div>' +
        '<p class="chat-scope">' + t("I answer questions about Green KSA pages: green tips, the Green Horizons, Vision 2030, the survey, ratings and the team. I link to the page each answer comes from.") + '</p>' +
        '<div class="chat-log" id="chatLog" role="log" aria-live="polite" aria-relevant="additions"></div>' +
        '<div class="chat-examples" id="chatExamples"><p>' + t("Try asking:") + '</p></div>' +
        '<form class="chat-form" id="chatForm" novalidate>' +
        '  <label class="visually-hidden" for="chatInput">' + t("Your question about Green KSA") + '</label>' +
        '  <input class="field" id="chatInput" type="text" maxlength="' + MAX_LENGTH + '" autocomplete="off" placeholder="' + t("Ask about this website...") + '">' +
        '  <button class="btn btn-primary" type="submit" id="chatSend">' + t("Send") + '</button>' +
        '</form>' +
        '<p class="chat-count" id="chatCount">0 / ' + MAX_LENGTH + '</p>';

    document.body.appendChild(launcher);
    document.body.appendChild(panel);

    var log = panel.querySelector("#chatLog");
    var form = panel.querySelector("#chatForm");
    var input = panel.querySelector("#chatInput");
    var sendBtn = panel.querySelector("#chatSend");
    var count = panel.querySelector("#chatCount");
    var examples = panel.querySelector("#chatExamples");
    var busy = false;

    EXAMPLES.forEach(function (q) {
        var chip = document.createElement("button");
        chip.type = "button";
        chip.className = "chip chip-light";
        chip.textContent = q;
        chip.addEventListener("click", function () { ask(q); });
        examples.appendChild(chip);
    });

    function addMessage(kind, text) {
        var msg = document.createElement("div");
        msg.className = "msg msg-" + kind;
        msg.textContent = text;
        log.appendChild(msg);
        log.scrollTop = log.scrollHeight;
        return msg;
    }

    /* Only links to our own pages are shown (the server also guarantees this). */
    function safePageLink(url) {
        var page = String(url).split("#")[0];
        return ALLOWED_PAGES.indexOf(page) !== -1 && /^[a-z]+\.html(#[a-z0-9-]+)?$/.test(url);
    }

    function addSources(msg, sources) {
        var valid = (sources || []).filter(function (s) { return s && safePageLink(s.url); });
        if (!valid.length) return;
        var box = document.createElement("div");
        box.className = "msg-sources";
        var label = document.createElement("span");
        label.textContent = valid.length === 1 ? t("Source:") : t("Sources:");
        box.appendChild(label);
        valid.forEach(function (s) {
            var a = document.createElement("a");
            a.href = s.url;
            a.textContent = s.title + (GK_I18N.lang === "ar" ? " ←" : " →");
            box.appendChild(a);
        });
        msg.appendChild(box);
    }

    function openPanel() {
        panel.classList.add("open");
        launcher.setAttribute("aria-expanded", "true");
        if (!log.children.length) addMessage("bot", t("Hi! Ask me anything about the Green KSA website."));
        setTimeout(function () { input.focus(); }, 50);
    }

    function closePanel() {
        panel.classList.remove("open");
        launcher.setAttribute("aria-expanded", "false");
        launcher.focus();
    }

    async function ask(question) {
        question = (question || "").trim();
        if (busy) return;
        openPanel();
        if (!question) {
            addMessage("error", t("Please type a question first."));
            return;
        }
        if (question.length > MAX_LENGTH) {
            addMessage("error", t("Please keep your question under {n} characters.", { n: MAX_LENGTH }));
            return;
        }
        examples.hidden = true;
        addMessage("user", question);
        input.value = "";
        count.textContent = "0 / " + MAX_LENGTH;

        busy = true;
        sendBtn.disabled = true;
        var typing = document.createElement("div");
        typing.className = "msg msg-bot";
        typing.setAttribute("aria-label", t("Ask Green KSA is typing"));
        typing.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
        log.appendChild(typing);
        log.scrollTop = log.scrollHeight;

        try {
            if (!window.GREEN_KSA_CONFIG || !window.GREEN_KSA_CONFIG.supabaseUrl) throw new Error("not configured");
            var result = await GK.callFunction("ask-green-ksa", { message: question, lang: GK_I18N.lang });
            typing.remove();
            if (!result.ok) {
                addMessage("error", t((result.data && result.data.error) || "Ask Green KSA is unavailable right now. Please try again later."));
                return;
            }
            var data = result.data;
            var msg = addMessage(data.type === "answer" ? "bot" : "bot msg-refuse", data.answer);
            addSources(msg, data.sources);
        } catch (error) {
            typing.remove();
            addMessage("error", t("Ask Green KSA is unavailable right now. The rest of the website still works - please try again later."));
        } finally {
            busy = false;
            sendBtn.disabled = false;
            input.focus();
        }
    }

    launcher.addEventListener("click", function () {
        if (panel.classList.contains("open")) closePanel(); else openPanel();
    });
    panel.querySelector(".chat-close").addEventListener("click", closePanel);
    panel.addEventListener("keydown", function (event) { if (event.key === "Escape") closePanel(); });
    input.addEventListener("input", function () { count.textContent = input.value.length + " / " + MAX_LENGTH; });
    form.addEventListener("submit", function (event) {
        event.preventDefault();
        ask(input.value);
    });

    /* Buttons anywhere on the page: data-open-chat opens the panel, data-ask asks a question. */
    document.querySelectorAll("[data-open-chat]").forEach(function (b) { b.addEventListener("click", openPanel); });
    document.querySelectorAll("[data-ask]").forEach(function (b) {
        b.addEventListener("click", function () { ask(t(b.getAttribute("data-ask"))); });
    });
})();
