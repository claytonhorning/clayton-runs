"use client";

import { useEffect, useRef, useState } from "react";
import type { Day } from "../lib/activity.ts";

type Tip = { day: Day; x: number; y: number; pinned: boolean };
type Show = (day: Day, square: Element, pinned: boolean) => void;

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
const fullDate = (date: string) => format(date, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

export function Heatmaps({ maps }: { maps: { name: string; days: Day[] }[] }) {
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    const close = () => setTip(null);
    window.addEventListener("scroll", close, { capture: true, signal });
    window.addEventListener("resize", close, { signal });
    window.addEventListener("keydown", (event) => event.key === "Escape" && close(), { signal });
    window.addEventListener("pointerdown", (event) => (event.target as Element).closest(".day") || close(), { signal });
    return () => listeners.abort();
  }, []);

  const show: Show = (day, square, pinned) => {
    const box = square.getBoundingClientRect();
    setTip({ day, x: box.left + box.width / 2, y: box.top, pinned });
  };

  return (
    <main>
      {maps.map(({ name, days }) => (
        <section key={name} className={name.toLowerCase()} aria-labelledby={name}>
          <h2 id={name}>{name}</h2>
          <Year days={days} show={show} hide={() => setTip((now) => (now?.pinned ? now : null))} />
        </section>
      ))}
      {tip && (
        <div className="tip" aria-hidden="true" style={{ left: `clamp(5.5rem, ${tip.x}px, 100vw - 5.5rem)`, top: tip.y }}>
          <strong>{tip.day.amount}</strong>
          {fullDate(tip.day.date)}
        </div>
      )}
    </main>
  );
}

function Year({ days, show, hide }: { days: Day[]; show: Show; hide: () => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  // On a phone the year is wider than the screen, so start at today.
  useEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth });
  }, []);

  // A month is named above the first week that starts in it. The oldest, partial month is left unnamed.
  const months = days.flatMap(({ date }, i) =>
    i >= 7 && i % 7 === 0 && date.slice(0, 7) !== days[i - 7].date.slice(0, 7) ? [{ date, column: i / 7 + 1 }] : [],
  );

  return (
    <div className="scroller" ref={scroller}>
      <div className="year" style={{ gridTemplateColumns: `repeat(${Math.ceil(days.length / 7)}, minmax(0, 1fr))` }}>
        {months.map(({ date, column }) => (
          <span key={date} className="month" aria-hidden="true" style={{ gridColumn: column }}>
            {format(date, { month: "short" })}
          </span>
        ))}
        {days.map((day, i) => (
          <button
            key={day.date}
            type="button"
            className="day"
            data-level={day.level}
            aria-label={`${day.amount}, ${fullDate(day.date)}`}
            tabIndex={day.level ? 0 : -1}
            style={{ gridColumn: Math.floor(i / 7) + 1, gridRow: (i % 7) + 2 }}
            onPointerEnter={(event) => event.pointerType === "mouse" && show(day, event.currentTarget, false)}
            onPointerLeave={(event) => event.pointerType === "mouse" && hide()}
            onFocus={(event) => show(day, event.currentTarget, false)}
            onBlur={hide}
            onClick={(event) => show(day, event.currentTarget, true)}
          />
        ))}
      </div>
    </div>
  );
}
