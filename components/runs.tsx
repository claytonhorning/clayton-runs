"use client";

import { useState } from "react";
import { day, duration, miles, pace } from "../lib/format.ts";
import type { RunLog } from "../lib/runs.ts";
import { RunMap } from "./run-map.tsx";

export function Runs({ runs, sample }: RunLog) {
  const [selected, setSelected] = useState(() => runs.find((run) => run.route.length)?.id ?? null);

  function pickFromMap(id: number) {
    setSelected(id);
    document.getElementById(`run-${id}`)?.scrollIntoView({ block: "nearest" });
  }

  return (
    <main>
      <RunMap runs={runs} selected={selected} onSelect={pickFromMap} />
      <ol aria-label="Runs">
        {runs.map((run) => (
          <li key={run.id} id={`run-${run.id}`}>
            <button aria-pressed={run.id === selected} disabled={!run.route.length} onClick={() => setSelected(run.id)}>
              <span className="distance">{miles(run.meters)}<small> mi</small></span>
              <span className="date">{day(run.date)}</span>
              <span className="time">{duration(run.seconds)}</span>
              <span className="pace">{pace(run.seconds, run.meters)} /mi</span>
            </button>
          </li>
        ))}
      </ol>
      {sample && <span className="sample">Sample</span>}
    </main>
  );
}
