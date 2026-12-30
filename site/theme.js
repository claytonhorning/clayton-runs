// Day or night: what the visitor chose by clicking the sun or moon, or else what their device uses.
const STORED = "theme", USED = "theme-used";
const device = matchMedia("(prefers-color-scheme: dark)");
const root = document.documentElement;

const read = (name) => {
  try {
    return localStorage.getItem(name);
  } catch {} // storage can be blocked
};
const write = (name, value) => {
  try {
    if (value) localStorage.setItem(name, value);
    else localStorage.removeItem(name);
  } catch {}
};

let chosen = read(STORED);
export const isDark = () => (chosen ? chosen === "dark" : device.matches);

/** Keeps `button` and the page on the right side of day and night. `changed(isDark)` redraws the scene. */
export function setUpTheme(button, changed) {
  root.classList.toggle("theme-used", Boolean(read(USED)));
  const apply = () => {
    root.style.colorScheme = chosen ?? "";
    button.setAttribute("aria-label", isDark() ? "Switch to day" : "Switch to night");
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.content = isDark() ? "#060b16" : "#6fb0ea";
    changed(isDark());
  };
  button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    // Choosing what the device already uses goes back to following it.
    chosen = (next === "dark") === device.matches ? null : next;
    write(STORED, chosen);
    write(USED, "yes");
    root.classList.add("theme-used"); // they found it, so the hint can stop
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(apply);
    else apply();
  });
  device.addEventListener("change", apply);
  apply();
}
