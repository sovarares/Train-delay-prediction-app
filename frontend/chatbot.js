/* Widget conversațional conectat la /api/chat */

(function initChatbot() {
  const toggleBtn = document.getElementById("chatbotToggle");
  const closeBtn = document.getElementById("chatbotClose");
  const box = document.getElementById("chatbotBox");
  const messagesEl = document.getElementById("chatbotMessages");
  const suggestionsEl = document.getElementById("chatbotSuggestions");
  const form = document.getElementById("chatbotForm");
  const input = document.getElementById("chatbotInput");
  const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
  let initialized = false;
  let sending = false;

  function escapeHtml(text) {
    return String(text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function formatBotText(text) {
    return escapeHtml(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }

  function appendMessage(role, text) {
    const div = document.createElement("div");
    div.className = `chat-msg ${role}`;
    div.innerHTML = role === "bot" ? formatBotText(text) : escapeHtml(text);
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderSuggestions(list) {
    suggestionsEl.innerHTML = "";
    (list || []).forEach(q => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.textContent = q;
      btn.addEventListener("click", () => sendChat(q));
      suggestionsEl.appendChild(btn);
    });
  }

  async function sendChat(msg) {
    const clean = (msg || "").trim();
    if (!clean || sending) return;
    sending = true;
    if (submitBtn) submitBtn.disabled = true;
    appendMessage("user", clean);
    input.value = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean }),
      });
      const data = await res.json();
      appendMessage("bot", data.reply || "Nu am putut procesa cererea.");
      renderSuggestions(data.suggestions || []);
    } catch (err) {
      appendMessage("bot", "Eroare de conexiune la serverul API.");
    } finally {
      sending = false;
      if (submitBtn) submitBtn.disabled = false;
      input.focus();
    }
  }

  function openChat() {
    box.classList.remove("hidden");
    if (!initialized) {
      initialized = true;
      appendMessage(
        "bot",
        "Salut! Întreabă-mă despre un tren (ex. **IR 1661**), o rută (ex. **București Brașov**) sau despre acuratețea modelului ML."
      );
      renderSuggestions([
        "Cât întârzie IR 1661?",
        "Trenuri București Brașov",
        "Cât de precis e modelul ML?",
        "Cum setez o alertă?",
      ]);
    }
    input.focus();
  }

  function closeChat() {
    box.classList.add("hidden");
  }

  toggleBtn.addEventListener("click", () => {
    if (box.classList.contains("hidden")) openChat();
    else closeChat();
  });
  closeBtn.addEventListener("click", closeChat);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !box.classList.contains("hidden")) {
      closeChat();
    }
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    sendChat(input.value);
  });

  window.askRailAssistant = function askRailAssistant(question) {
    openChat();
    if (question && question.trim()) {
      sendChat(question.trim());
    }
  };
})();
