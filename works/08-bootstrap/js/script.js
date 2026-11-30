/* Цифровая наука 2026 — small helpers for standard Bootstrap components.
   No business logic: forms are validated in the browser and nothing is sent. */
(() => {
  "use strict";

  /* ---------- Bootstrap form validation (pattern from the Bootstrap docs) ---------- */
  function setupForm(form, onSuccess) {
    if (!form) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        event.stopPropagation();
        form.classList.add("was-validated");
        form.querySelector(":invalid")?.focus();
        return;
      }
      onSuccess(new FormData(form));
      form.reset();
      form.classList.remove("was-validated");
    });
  }

  // registration
  const regOk = document.getElementById("regOk");
  setupForm(document.getElementById("regForm"), (data) => {
    const name = String(data.get("name")).trim().split(/\s+/)[0];
    const master = data.get("master") ? " Место на мастер-классе 16 декабря закреплено за вами." : "";
    document.getElementById("regOkText").innerHTML =
      `<strong>${escapeHtml(name)}, заявка принята.</strong><br>` +
      `Секция: ${escapeHtml(data.get("section"))}. Формат: ${escapeHtml(data.get("format"))}.` +
      `${master} Письмо с подтверждением придёт на ${escapeHtml(data.get("email"))}.`;
    regOk.classList.remove("d-none");
    regOk.focus();
  });

  // subscription
  const subOk = document.getElementById("subscribeOk");
  setupForm(document.getElementById("subscribeForm"), () => {
    subOk.textContent = "Готово, вы подписаны на новости конференции.";
    subOk.classList.remove("d-none");
  });

  /* ---------- "Перейти к регистрации" in the terms modal ---------- */
  const termsModal = document.getElementById("termsModal");
  let goToForm = false;
  document.getElementById("termsAccept")?.addEventListener("click", () => { goToForm = true; });
  termsModal?.addEventListener("hidden.bs.modal", () => {
    if (!goToForm) return;
    goToForm = false;
    document.getElementById("register").scrollIntoView({ behavior: "smooth" });
    // Bootstrap returns focus to the link that opened the modal; move it to the form afterwards
    setTimeout(() => document.getElementById("regName").focus({ preventScroll: true }), 0);
  });

  /* ---------- close the mobile menu after choosing a section ---------- */
  const nav = document.getElementById("mainNav");
  nav.querySelectorAll(".nav-link:not(.dropdown-toggle), .dropdown-item[href^='#']:not([data-bs-toggle]), .btn").forEach((link) => {
    link.addEventListener("click", () => {
      if (nav.classList.contains("show")) bootstrap.Collapse.getOrCreateInstance(nav).hide();
    });
  });

  /* ---------- days left until the conference ---------- */
  const daysLeft = document.getElementById("daysLeft");
  const start = new Date(2026, 11, 15);            // 15 December 2026
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.round((start - today) / 86400000);
  if (daysLeft) {
    if (days > 0) daysLeft.textContent = `${days} ${plural(days, ["день", "дня", "дней"])}`;
    else daysLeft.closest("h2").textContent = days > -3 ? "Конференция идёт прямо сейчас" : "Конференция 2026 года завершилась";
  }

  /* ---------- helpers ---------- */
  function plural(n, forms) {
    const a = n % 100, b = n % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b === 1) return forms[0];
    if (b > 1 && b < 5) return forms[1];
    return forms[2];
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
})();
