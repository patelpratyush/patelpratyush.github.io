"use client";

function toggle() {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
  try {
    localStorage.theme = root.dataset.theme;
  } catch {
    // Storage is blocked: the choice lasts for this page only.
  }
}

export function ThemeToggle() {
  return (
    <button type="button" className="theme-toggle link py-2" onClick={toggle}>
      <span className="to-light">Light<span className="sr-only"> mode</span></span>
      <span className="to-dark">Dark<span className="sr-only"> mode</span></span>
    </button>
  );
}
