const tip = document.querySelector(".tip");
const [amount, date] = tip.children;
let pinned = false;

function show(square, pin) {
  // The label reads "5.0 mi, Sat, Dec 12, 2026".
  const label = square.ariaLabel;
  const comma = label.indexOf(", ");
  amount.textContent = label.slice(0, comma);
  date.textContent = label.slice(comma + 2);
  const box = square.getBoundingClientRect();
  tip.style.left = `clamp(5.5rem, ${box.left + box.width / 2}px, 100vw - 5.5rem)`;
  tip.style.top = `${box.top}px`;
  tip.hidden = false;
  pinned = pin;
}

function hide() {
  tip.hidden = true;
  pinned = false;
}

for (const days of document.querySelectorAll(".days")) {
  const on = (type, handle) =>
    days.addEventListener(type, (event) => event.target.matches("button") && handle(event.target, event));
  on("pointerover", (square, event) => event.pointerType === "mouse" && show(square, false));
  on("pointerout", (_, event) => event.pointerType === "mouse" && !pinned && hide());
  on("focusin", (square) => show(square, false));
  on("focusout", () => !pinned && hide());
  on("click", (square) => {
    square.focus(); // Safari doesn't focus a clicked button
    show(square, true);
  });
}
addEventListener("pointerdown", (event) => event.target.closest(".days button") || hide());
addEventListener("keydown", (event) => event.key === "Escape" && hide());
addEventListener("resize", hide);
addEventListener("scroll", hide, true);

// On a phone the year is wider than the screen, so start at today.
for (const scroller of document.querySelectorAll(".scroller")) scroller.scrollLeft = scroller.scrollWidth;
