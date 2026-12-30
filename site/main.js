import { goalOf, levelsOf } from "./goals.js";
import { daysOf, monthsOf } from "./month.js";
import { FIRST, LAST, placeOf, START } from "./places.js";
import { isDark, setUpTheme } from "./theme.js";

const data = JSON.parse(document.querySelector("#activity").textContent);
const [run, build] = data.maps;
// The page may be a few days old, so the calendar decides which month it is.
const clock = new Date();
const today = [data.today, [clock.getFullYear(), clock.getMonth() + 1, clock.getDate()].map((part) => String(part).padStart(2, "0")).join("-")].sort()[1];
const thisMonth = today.slice(0, 7);
// The places that are ready can be seen before their month starts.
const months = monthsOf(START, [thisMonth, LAST].sort()[1]);

const [earlier, later] = document.querySelectorAll("nav button");
const meters = [...document.querySelectorAll(".meter")];
const tip = document.querySelector(".tip");
const [amount, date] = tip.children;
const canvas = document.querySelector("canvas");
let pinned = false;
let month, days, goal, miles;
let scene; // once it has loaded

/** Shows the tooltip above a point, and brightens what those days added. */
function show(title, name, { x, y }, pin, marks) {
  amount.textContent = title;
  date.textContent = name;
  tip.hidden = false;
  tip.style.left = `clamp(6.5rem, ${x}px, 100vw - 6.5rem)`;
  tip.style.top = `max(5rem, ${y}px)`;
  pinned = pin;
  scene?.mark(marks);
}

function hide() {
  if (tip.hidden) return;
  tip.hidden = true;
  pinned = false;
  canvas.style.cursor = "";
  scene?.mark([]);
}

// In the scene: whatever is pointed at tells the day that added it.
function point(event, pin) {
  const found = scene?.pick(event.clientX, event.clientY);
  const day = found && days.filter((day) => day[found.kind])[found.step - 1];
  if (!found) return hide();
  canvas.style.cursor = "pointer";
  const [title, name] = day ? [found.kind === "run" ? `${day.run} run` : day.build, day.name]
    : found.kind === "build" ? [`Contribution day ${found.step}`, "will build this piece"]
    : [`${Number((goal.miles - miles).toFixed(1))} mi to go`, "Every mile raises the mountains"];
  show(title, name, { x: event.clientX, y: event.clientY - 6 }, pin, [found]);
}
let next = 0;
canvas.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || pinned) return;
  cancelAnimationFrame(next);
  next = requestAnimationFrame(() => point(event, false));
});
canvas.addEventListener("pointerleave", () => {
  cancelAnimationFrame(next);
  if (!pinned) hide();
});
canvas.addEventListener("click", (event) => point(event, true));

// The meters: pointing at one lights up its part of the scene, and each day tells what it added.
const kindOf = (meter) => meter.dataset.kind;
/** The steps of one kind up to a day, or for the whole month. */
const stepsOf = (kind, until = days.length) =>
  days.slice(0, until).filter((day) => day[kind]).map((_, i) => ({ kind, step: i + 1 }));

function showDay(meter, button) {
  const kind = kindOf(meter), at = [...button.parentElement.children].filter((day) => day.matches("button")).indexOf(button), day = days[at];
  const { left, width, top } = button.getBoundingClientRect();
  const nothing = !day.past ? "Still to come" : kind === "run" ? "No run" : "No contributions";
  show(day[kind] || nothing, day.name, { x: left + width / 2, y: top + 4 }, true, day[kind] ? stepsOf(kind, at + 1).slice(-1) : []);
}

for (const meter of meters) {
  const list = meter.querySelector(".days");
  const whole = (event) => {
    if (event.pointerType !== "mouse") return;
    hide();
    scene?.mark(stepsOf(kindOf(meter)));
  };
  meter.addEventListener("pointerenter", whole);
  list.addEventListener("pointerleave", whole);
  meter.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    hide();
    scene?.mark([]);
  });
  for (const type of ["pointerover", "focusin", "click"]) list.addEventListener(type, (event) => event.target.matches("button") && showDay(meter, event.target));
  list.addEventListener("focusout", hide);
}
addEventListener("pointerdown", (event) => event.target === canvas || event.target.closest(".days") || hide());
addEventListener("keydown", (event) => event.key === "Escape" && hide());
addEventListener("resize", hide);

function showMonth(next) {
  hide();
  month = next;
  days = daysOf(month, run, build, data.today);
  const { id, name } = placeOf(month);
  const count = (kind) => days.filter((day) => day[kind]).length;
  document.querySelector("h2").textContent = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  document.querySelector(".place").textContent = name;
  // This month says so. A month that hasn't started says when it will, and is grey until then.
  const coming = month > thisMonth, when = document.querySelector(".when");
  document.body.classList.toggle("coming", coming);
  when.hidden = month < thisMonth;
  when.textContent = coming ? `Starts ${days[0].name.split(", ")[1]}` : "This month";
  goal = goalOf(month);
  const runs = days.filter((day) => day.run).map((day) => parseFloat(day.run));
  miles = runs.reduce((sum, run) => sum + run, 0);
  const first = new Date(`${month}-01T00:00:00Z`).getUTCDay();
  for (const meter of meters) {
    const kind = kindOf(meter);
    const [done, all, unit] = kind === "run" ? [Number(miles.toFixed(1)), goal.miles, "miles run"] : [count("build"), goal.days, "days contributed"];
    meter.querySelector(".count").textContent = coming ? `Goal: ${all} ${unit.split(" ")[0]}` : `${done}/${all} ${unit}`;
    meter.querySelector(".bar i").style.width = `${Math.min(100, (100 * done) / all)}%`;
    meter.querySelector(".days").innerHTML = "<span></span>".repeat(first) + days
      .map((day, i) => `<button type="button"${day.past ? "" : ' class="ahead"'}${month === thisMonth && i + 1 === Number(today.slice(8)) ? ' aria-current="date"' : ""} data-level="${day.levels[kind]}" aria-label="${day.name}: ${day[kind] || (day.past ? "nothing" : "still to come")}"${day[kind] ? "" : ' tabindex="-1"'}></button>`)
      .join("");
  }
  earlier.disabled = month === months[0];
  later.disabled = month === months.at(-1);
  scene?.show(id, { days: count("build"), runs: runs.length, levels: levelsOf(runs, goal.miles), goalDays: goal.days, plan: month >= thisMonth && month >= FIRST });
}

/** Moves by months. The address follows, so copying it shares the month being shown. Months to come have no page yet. */
function turn(by) {
  showMonth(months[months.indexOf(month) + by]);
  history.replaceState(null, "", month <= data.today.slice(0, 7) ? `/${month}` : "/");
}
earlier.addEventListener("click", () => turn(-1));
later.addEventListener("click", () => turn(1));
const asked = location.pathname.slice(1, 8);
showMonth(months.includes(asked) ? asked : thisMonth);

// The message box. Enter sends, Shift and Enter starts a new line.
const form = document.querySelector(".message"), text = form.querySelector("textarea");
form.addEventListener("focusin", (event) => event.target.closest(".copy") || form.classList.add("open")); // on a phone, name and email show from here on
text.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  form.requestSubmit();
});
let sending = false;
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (sending || !text.value.trim()) return;
  sending = true;
  clearTimeout(back);
  tell("Sending…");
  try {
    const { ok, status } = await fetch("/message", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    if (ok) text.value = "";
    tell(ok ? "Sent. Thanks for reaching out!" : status === 429 ? "That’s a lot of messages. Try again in a minute." : "That didn’t send. Please email me at the address above.");
  } catch {
    tell("That didn’t send. Check your connection and try again.");
  }
  sending = false;
});

const copy = form.querySelector(".copy"), note = form.querySelector("p"), ask = note.innerHTML;
const tell = (words) => {
  note.textContent = words;
  note.className = "told";
};
let back = 0;
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copy.textContent.trim());
    copy.classList.add("done");
    tell("Email address copied.");
  } catch {
    getSelection().selectAllChildren(copy.firstElementChild); // copying is blocked, so leave it ready to copy by hand
    tell("Selected. Press Ctrl+C or ⌘C to copy it.");
  }
  clearTimeout(back);
  back = setTimeout(() => {
    copy.classList.remove("done");
    note.innerHTML = ask;
    note.className = "";
  }, 2500);
});

// "About me" and "Use this for your site" are pop-ups with their own addresses, /#about and /#use, so they can be linked to and Back closes them.
const popups = document.querySelectorAll("dialog");
const use = document.querySelector("#use"), take = use.querySelector(".take"), prompt = use.querySelector("pre");
const showPopup = () => {
  hide();
  for (const popup of popups) {
    if (location.hash !== `#${popup.id}`) popup.close();
    else if (!popup.open) popup.showModal();
  }
};
addEventListener("hashchange", showPopup);
for (const popup of popups) {
  popup.addEventListener("close", () => location.hash === `#${popup.id}` && history.replaceState(null, "", location.pathname));
  popup.addEventListener("click", (event) => (event.target === popup || event.target.closest(".close")) && popup.close());
}
take.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(prompt.textContent);
    take.textContent = "Copied";
  } catch {
    getSelection().selectAllChildren(prompt);
    take.textContent = "Selected. Press Ctrl+C or ⌘C to copy it";
  }
  setTimeout(() => (take.textContent = "Copy the prompt"), 2500);
});
showPopup();

const orb = document.querySelector(".orb");
setUpTheme(orb, (dark) => {
  hide();
  scene?.setDark(dark);
});

// Without 3D, the heatmaps are the page.
import("./scene.js")
  .then(({ start }) => {
    scene = start(canvas, { header: document.querySelector("header"), button: orb, isDark: isDark() });
    showMonth(month);
    document.body.classList.add("ready");
  })
  .catch((error) => {
    scene = undefined;
    document.body.classList.add("flat");
    console.warn("The scene could not start:", error);
  });
