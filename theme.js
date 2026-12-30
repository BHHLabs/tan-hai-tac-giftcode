"use strict";
(() => {
  const key = "bhh-giftcode-theme";
  const root = document.documentElement;
  let theme = "light";
  try { if (localStorage.getItem(key) === "dark") theme = "dark"; } catch {}
  function apply(next) {
    root.dataset.theme = next;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === "dark" ? "#142b3b" : "#ffffff";
    const button = document.getElementById("theme-toggle");
    if (button) {
      const label = next === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
      button.setAttribute("aria-label", label);
      button.setAttribute("aria-pressed", String(next === "dark"));
      button.title = label;
    }
  }
  apply(theme);
  document.addEventListener("DOMContentLoaded", () => {
    apply(theme);
    const button = document.getElementById("theme-toggle");
    if (button) button.addEventListener("click", () => {
      theme = theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, theme); } catch {}
      apply(theme);
    });
  });
  window.addEventListener("storage", event => {
    if (event.key === key) {
      theme = event.newValue === "dark" ? "dark" : "light";
      apply(theme);
    }
  });
})();
