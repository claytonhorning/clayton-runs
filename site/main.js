import { drawYear } from "./year.js";

const { today, maps } = JSON.parse(document.querySelector("#activity").textContent);
const scrollers = [...document.querySelectorAll(".scroller")];
const tip = document.querySelector(".tip");
const [amount, date] = tip.children;
let current = null; // the square the tooltip belongs to
let pinned = false;

function show(square, pin) {
  // The label reads "5.0 mi, Sat, Dec 12, 2026".
  const label = square.getAttribute("aria-label");
  const comma = label.indexOf(", ");
  amount.textContent = label.slice(0, comma);
  date.textContent = label.slice(comma + 2);
  current = square;
  pinned = pin;
  place();
}

function hide() {
  current = null;
  pinned = false;
  tip.hidden = true;
}

/** Keeps the tooltip on its square while scrolling, and out of sight while the square is. */
function place() {
  if (!current) return;
  const box = current.getBoundingClientRect();
  const middle = box.left + box.width / 2;
  const view = current.closest(".scroller").getBoundingClientRect();
  tip.hidden = middle < view.left || middle > view.right;
  tip.style.left = `clamp(5.5rem, ${middle}px, 100vw - 5.5rem)`;
  tip.style.top = `${box.top}px`;
}

/** Fades the edges that have more of the year behind them. */
function fade(scroller) {
  const left = scroller.scrollLeft;
  scroller.classList.toggle("more-before", left > 1);
  scroller.classList.toggle("more-after", left + scroller.clientWidth < scroller.scrollWidth - 1);
}

/** Puts the latest day with activity in either grid at the right edge of both. */
function toLatest() {
  const grids = scrollers.map((scroller) => [...scroller.querySelectorAll("button")]);
  const latest = Math.max(...grids.map((days) => days.findLastIndex((day) => day.dataset.level !== "0")));
  scrollers.forEach((scroller, i) => {
    const day = grids[i].at(latest); // the last one when there is no activity
    scroller.scrollLeft += day.getBoundingClientRect().right - scroller.getBoundingClientRect().right;
    fade(scroller);
  });
}

scrollers.forEach((scroller) => {
  const on = (type, handle) =>
    scroller.addEventListener(type, (event) => event.target.matches("button") && handle(event.target, event));
  // Not pointerover: that also fires when a square scrolls under a resting mouse.
  on("pointermove", (square, event) => event.pointerType === "mouse" && square !== current && show(square, false));
  on("pointerout", (square, event) => event.pointerType === "mouse" && square === current && !pinned && hide());
  on("focusin", (square) => show(square, false));
  on("focusout", () => !pinned && hide());
  on("click", (square) => {
    square.focus(); // Safari doesn't focus a clicked button
    show(square, true);
  });
  scroller.addEventListener("scroll", () => fade(scroller));
});
toLatest();
addEventListener("scroll", place, true);
addEventListener("resize", () => {
  hide();
  scrollers.forEach(fade);
});
addEventListener("pointerdown", (event) => event.target.closest(".days button") || hide());
addEventListener("keydown", (event) => event.key === "Escape" && hide());

document.querySelector("select").addEventListener("change", (event) => {
  hide();
  scrollers.forEach((scroller, i) => {
    scroller.innerHTML = drawYear(Number(event.target.value), maps[i], today);
  });
  toLatest();
});
