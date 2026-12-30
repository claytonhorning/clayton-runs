"use client";

import type { ExpressionSpecification, Map as MapLibre } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { MappedRun } from "../lib/runs.ts";

// MapLibre can't find its own worker file once the site is bundled.
const workerUrl = new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href;
const styleFor = (dark: boolean) => `https://tiles.openfreemap.org/styles/${dark ? "dark" : "positron"}`;

type Props = { runs: MappedRun[]; selected: number | null; onSelect: (id: number) => void };

export function RunMap({ runs, selected, onSelect }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibre | null>(null);
  const latest = useRef({ selected, onSelect });
  latest.current = { selected, onSelect };

  useEffect(() => {
    let stopped = false;
    let created: MapLibre | undefined;
    const darkMode = matchMedia("(prefers-color-scheme: dark)");
    const restyle = () => created?.setStyle(styleFor(darkMode.matches), { diff: false });

    import("maplibre-gl").then(({ Map, AttributionControl, setWorkerUrl }) => {
      if (stopped || !container.current) return;
      setWorkerUrl(workerUrl);
      const first = runs.find((run) => run.id === latest.current.selected);
      created = new Map({
        container: container.current,
        style: styleFor(darkMode.matches),
        attributionControl: false,
        ...(first ? { bounds: boundsOf(first), fitBoundsOptions: { padding: 48 } } : { center: [-98, 39], zoom: 3 }),
      });
      created.addControl(new AttributionControl({ compact: true, customAttribution: "Runs from Garmin" }));
      const instance = created;
      // Start with the credits folded into their (i) button.
      instance.once("load", () => {
        const credits = instance.getContainer().querySelector(".maplibregl-ctrl-attrib");
        credits?.classList.remove("maplibregl-compact-show");
        credits?.removeAttribute("open");
      });
      // Runs again after every theme change, since a new style drops our layers.
      instance.on("style.load", () => {
        const color = darkMode.matches ? "#6d99ff" : "#2456e6"; // --track in globals.css
        instance.addSource("runs", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: runs
              .filter((run) => run.route.length)
              .map((run) => ({
                type: "Feature",
                properties: { id: run.id },
                geometry: { type: "MultiLineString", coordinates: run.route },
              })),
          },
        });
        const line = { "line-cap": "round", "line-join": "round" } as const;
        instance.addLayer({ id: "all", type: "line", source: "runs", layout: line, paint: { "line-color": color, "line-width": 2, "line-opacity": 0.3 } });
        instance.addLayer({ id: "selected", type: "line", source: "runs", layout: line, filter: only(latest.current.selected), paint: { "line-color": color, "line-width": 4 } });
        // Wide and invisible, so thin lines are easy to tap.
        instance.addLayer({ id: "hit", type: "line", source: "runs", paint: { "line-color": color, "line-width": 18, "line-opacity": 0 } });
      });
      instance.on("click", "hit", (event) => {
        const id = event.features?.[0]?.properties.id;
        if (typeof id === "number") latest.current.onSelect(id);
      });
      instance.on("mouseenter", "hit", () => (instance.getCanvas().style.cursor = "pointer"));
      instance.on("mouseleave", "hit", () => (instance.getCanvas().style.cursor = ""));
      darkMode.addEventListener("change", restyle);
      setMap(instance);
    });

    return () => {
      stopped = true;
      darkMode.removeEventListener("change", restyle);
      created?.remove();
      setMap(null);
    };
  }, [runs]);

  useEffect(() => {
    const run = runs.find((run) => run.id === selected);
    if (!map || !run?.route.length) return;
    if (map.getLayer("selected")) map.setFilter("selected", only(selected));
    const fit = (duration: number) => map.fitBounds(boundsOf(run), { padding: 48, duration });
    fit(matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700);
    const refit = () => fit(0); // the window was resized or the phone turned
    map.on("resize", refit);
    return () => void map.off("resize", refit);
  }, [map, runs, selected]);

  return <div ref={container} className="map" role="region" aria-label="Map of runs" />;
}

const only = (id: number | null): ExpressionSpecification => ["==", ["get", "id"], id ?? -1];

function boundsOf(run: MappedRun): [number, number, number, number] {
  const points = run.route.flat();
  const lons = points.map((point) => point[0]);
  const lats = points.map((point) => point[1]);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}
