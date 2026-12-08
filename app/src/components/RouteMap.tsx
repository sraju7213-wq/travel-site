"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type LType from "leaflet";
import "leaflet/dist/leaflet.css";
import ActivityIcon from "@/components/package/ActivityIcon";
import { resolvePlaceCoords, type LatLng } from "@/lib/geoWaypoints";
import { ACTIVITY_LABELS, cleanStopName, detectActivity, type ActivityKind } from "@/lib/itinerary";
import type { TravelPackage } from "@/types/travel";

interface RouteMapProps {
  pkg: TravelPackage;
}

interface Waypoint {
  id: string;
  name: string;
  dayLabel: string;
  kind: ActivityKind;
  description?: string;
  coords: LatLng | null;
}

type MapStyleId = "dark" | "topo" | "satellite";

const MAP_STYLES: Record<
  MapStyleId,
  { label: string; url: string; attribution: string; maxZoom: number }
> = {
  dark: {
    label: "Dark",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19,
  },
  topo: {
    label: "Terrain",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; Esri, HERE, Garmin, OpenStreetMap",
    maxZoom: 18,
  },
  satellite: {
    label: "Satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; Esri, Maxar, Earthstar Geographics",
    maxZoom: 18,
  },
};

function truncate(value: string, max = 18): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function deriveWaypoints(pkg: TravelPackage): Waypoint[] {
  const list: Waypoint[] = [];
  const itinerary = pkg.itinerary ?? [];

  itinerary.forEach((day, idx) => {
    const dayLabel = day.day ? `Day ${day.day}` : `Day ${idx + 1}`;
    const rawStops =
      day.stops && day.stops.length > 0
        ? day.stops
        : (day.title ?? "").split(/\s*(?:\/|\u2013|\u2014|\s-\s)\s*/).filter(Boolean);

    rawStops.forEach((raw, sIdx) => {
      const name = cleanStopName(raw);
      if (!name || /^trek$/i.test(name)) return;
      const prev = list[list.length - 1];
      if (prev && prev.name.toLowerCase() === name.toLowerCase()) return;
      const coords = resolvePlaceCoords(name);
      if (!coords) return;
      list.push({
        id: `wp-${idx}-${sIdx}`,
        name,
        dayLabel,
        kind: detectActivity(`${day.title ?? ""} ${day.description ?? ""}`),
        description: day.description || day.title,
        coords,
      });
    });
  });

  if (list.length === 0) {
    const regions = pkg.region ?? [];
    (regions.length > 0 ? regions : [pkg.title]).forEach((r, idx) => {
      const coords = resolvePlaceCoords(r);
      if (!coords) return;
      list.push({
        id: `region-${idx}`,
        name: r,
        dayLabel: `Point ${idx + 1}`,
        kind: "sightseeing",
        description: `Regional waypoint across ${r}`,
        coords,
      });
    });
  }

  return list;
}

export default function RouteMap({ pkg }: RouteMapProps) {
  const waypoints = useMemo(() => deriveWaypoints(pkg), [pkg]);
  const geoWaypoints = useMemo(
    () => waypoints.filter((w): w is Waypoint & { coords: LatLng } => w.coords !== null),
    [waypoints],
  );

  const [activeId, setActiveId] = useState<string>(waypoints[0]?.id ?? "");
  const [mapStyle, setMapStyle] = useState<MapStyleId>("dark");
  const [isAutoTour, setIsAutoTour] = useState(false);
  const [scrollZoom, setScrollZoom] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const tileLayerRef = useRef<LType.TileLayer | null>(null);
  const activeLegLineRef = useRef<LType.Polyline | null>(null);
  const markersRef = useRef<Map<string, LType.Marker>>(new Map());
  const hasFittedRef = useRef(false);

  const makeMarkerIcon = useCallback(
    (L: typeof LType, idx: number, total: number, isActive: boolean) => {
      const isLast = idx === total - 1;
      const bg = isActive ? "#f5f2eb" : isLast ? "#10b981" : "#d49368";
      const fg = "#0C1617";
      const border = isActive ? "#d49368" : "#f5f2eb";
      const size = isActive ? 34 : 28;
      const ring = isActive
        ? "box-shadow:0 0 0 6px rgba(212,147,104,0.32),0 8px 20px rgba(0,0,0,0.8);"
        : "box-shadow:0 4px 14px rgba(0,0,0,0.65);";
      return L.divIcon({
        className: "ks-route-marker",
        html: `<div style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:${fg};font-weight:700;font-size:${isActive ? 12 : 11}px;border:2px solid ${border};${ring}cursor:pointer;transition:transform 0.25s ease;">${idx + 1}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        popupAnchor: [0, -(size / 2)],
      });
    },
    [],
  );

  const active = waypoints.find((p) => p.id === activeId) ?? waypoints[0];
  const activeIndex = Math.max(
    0,
    waypoints.findIndex((p) => p.id === (active?.id ?? "")),
  );

  const googleMapsUrl = useMemo(() => {
    const stops = waypoints.map((p) => p.name).slice(0, 6);
    if (stops.length > 1) {
      return `https://www.google.com/maps/dir/${stops.map(encodeURIComponent).join("/")}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stops[0] ?? pkg.title)}`;
  }, [waypoints, pkg.title]);

  const legs = useMemo(() => {
    const result: Array<{ id: string; from: string; to: string; dayLabel: string; kind: ActivityKind }> = [];
    for (let i = 0; i < waypoints.length - 1; i++) {
      result.push({
        id: waypoints[i + 1].id,
        from: waypoints[i].name,
        to: waypoints[i + 1].name,
        dayLabel: waypoints[i + 1].dayLabel,
        kind: waypoints[i + 1].kind,
      });
    }
    return result;
  }, [waypoints]);

  const fitRoute = useCallback(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || geoWaypoints.length === 0) return;
    if (geoWaypoints.length === 1) {
      map.flyTo(geoWaypoints[0].coords, 9, { duration: 0.9 });
      return;
    }
    const bounds = L.latLngBounds(geoWaypoints.map((w) => w.coords));
    map.flyToBounds(bounds, { padding: [46, 46], maxZoom: 10, duration: 0.9 });
  }, [geoWaypoints]);

  const selectWaypoint = useCallback(
    (wpId: string, fly = true) => {
      setActiveId(wpId);
      const target = waypoints.find((w) => w.id === wpId);
      const map = mapRef.current;
      if (fly && map && target?.coords) {
        map.flyTo(target.coords, Math.max(map.getZoom(), 8), { duration: 0.85 });
        const marker = markersRef.current.get(wpId);
        marker?.openPopup();
      }
    },
    [waypoints],
  );

  // Initialize Leaflet map on mount (client-only)
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    const markers = markersRef.current;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !container) return;
      leafletRef.current = L;

      const initialCenter: LatLng = geoWaypoints[0]?.coords ?? [27.1767, 78.0081];
      const map = L.map(container, {
        center: initialCenter,
        zoom: 6,
        zoomControl: false,
        attributionControl: true,
        scrollWheelZoom: false,
      });
      mapRef.current = map;

      L.control.zoom({ position: "bottomright" }).addTo(map);

      const styleCfg = MAP_STYLES[mapStyle];
      tileLayerRef.current = L.tileLayer(styleCfg.url, {
        attribution: styleCfg.attribution,
        maxZoom: styleCfg.maxZoom,
      }).addTo(map);

      // Draw route polyline
      if (geoWaypoints.length > 1) {
        const latlngs = geoWaypoints.map((w) => w.coords);
        L.polyline(latlngs, {
          color: "#d49368",
          weight: 2.5,
          opacity: 0.45,
          dashArray: "6 8",
        }).addTo(map);

        L.polyline(latlngs, {
          color: "#d49368",
          weight: 3,
          opacity: 0.9,
        }).addTo(map);
      }

      // Add numbered interactive markers
      markers.clear();
      geoWaypoints.forEach((wp, idx) => {
        const icon = makeMarkerIcon(L, idx, geoWaypoints.length, wp.id === activeId);

        const marker = L.marker(wp.coords, { icon })
          .addTo(map)
          .bindPopup(
            `<div style="font-family:system-ui,sans-serif;min-width:150px;padding:2px 0;">
              <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.14em;color:#d49368;font-weight:700;">${wp.dayLabel}</div>
              <div style="font-size:13px;font-weight:700;color:#f5f2eb;margin-top:3px;">${wp.name}</div>
            </div>`,
          );

        marker.on("click", () => {
          setIsAutoTour(false);
          setActiveId(wp.id);
          map.flyTo(wp.coords, Math.max(map.getZoom(), 8), { duration: 0.75 });
        });

        markers.set(wp.id, marker);
      });

      // Handle hidden-tab -> visible-tab resize cleanly
      resizeObserver = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (!rect || rect.width === 0 || rect.height === 0) return;
        map.invalidateSize();
        if (!hasFittedRef.current && geoWaypoints.length > 0) {
          hasFittedRef.current = true;
          if (geoWaypoints.length === 1) {
            map.setView(geoWaypoints[0].coords, 9);
          } else {
            const bounds = L.latLngBounds(geoWaypoints.map((w) => w.coords));
            map.fitBounds(bounds, { padding: [46, 46], maxZoom: 10 });
          }
        }
      });
      resizeObserver.observe(container);
    })();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      markers.clear();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      hasFittedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geoWaypoints]);

  // Switch tile layer when mapStyle changes
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;
    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }
    const cfg = MAP_STYLES[mapStyle];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
  }, [mapStyle]);

  // Sync active marker icon & active leg highlight
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;

    geoWaypoints.forEach((wp, idx) => {
      const marker = markersRef.current.get(wp.id);
      if (marker) {
        marker.setIcon(makeMarkerIcon(L, idx, geoWaypoints.length, wp.id === activeId));
        marker.setZIndexOffset(wp.id === activeId ? 500 : 0);
      }
    });

    if (activeLegLineRef.current) {
      activeLegLineRef.current.remove();
      activeLegLineRef.current = null;
    }

    const activeGeoIdx = geoWaypoints.findIndex((w) => w.id === activeId);
    if (activeGeoIdx > 0) {
      activeLegLineRef.current = L.polyline(
        [geoWaypoints[activeGeoIdx - 1].coords, geoWaypoints[activeGeoIdx].coords],
        {
          color: "#f5f2eb",
          weight: 3.5,
          opacity: 0.95,
        },
      ).addTo(map);
    }
  }, [activeId, geoWaypoints, makeMarkerIcon]);

  // Toggle scrollWheelZoom
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (scrollZoom) map.scrollWheelZoom.enable();
    else map.scrollWheelZoom.disable();
  }, [scrollZoom]);

  // Auto-tour stepping
  useEffect(() => {
    if (!isAutoTour || waypoints.length <= 1) return;
    const timer = window.setInterval(() => {
      const nextIdx = (activeIndex + 1) % waypoints.length;
      selectWaypoint(waypoints[nextIdx].id, true);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [isAutoTour, activeIndex, waypoints, selectWaypoint]);

  const stepWaypoint = (delta: number) => {
    setIsAutoTour(false);
    if (waypoints.length === 0) return;
    const nextIdx = (activeIndex + delta + waypoints.length) % waypoints.length;
    selectWaypoint(waypoints[nextIdx].id, true);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-brass">
            Interactive Cartography
          </p>
          <h2 className="mt-1 font-serif text-xl font-bold text-white">
            Route Map: {waypoints.length} Waypoint{waypoints.length === 1 ? "" : "s"}
          </h2>
        </div>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-display text-[11px] font-medium uppercase tracking-[0.14em] text-brass transition hover:text-brass-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass"
        >
          <span>Open in Google Maps</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>

      {/* Interactive Map Container */}
      <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#0C1617] p-3 sm:p-4">
        {/* Controls Toolbar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {/* Layer style switcher */}
          <div className="inline-flex rounded-lg border border-white/10 bg-[#0e1620] p-0.5" role="group" aria-label="Map style">
            {(Object.keys(MAP_STYLES) as MapStyleId[]).map((styleId) => (
              <button
                key={styleId}
                type="button"
                onClick={() => setMapStyle(styleId)}
                aria-pressed={mapStyle === styleId}
                className={`rounded-md px-2.5 py-1.5 font-display text-[10px] font-semibold uppercase tracking-wider transition cursor-pointer ${
                  mapStyle === styleId
                    ? "bg-brass text-[#0C1617]"
                    : "text-white/65 hover:text-white"
                }`}
              >
                {MAP_STYLES[styleId].label}
              </button>
            ))}
          </div>

          {/* Step & Tour controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepWaypoint(-1)}
              aria-label="Previous waypoint"
              className="inline-flex min-h-[32px] items-center rounded-lg border border-white/10 bg-[#0e1620] px-2.5 font-display text-[10px] font-semibold uppercase tracking-wider text-white/80 transition hover:border-brass/50 hover:text-white cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() => setIsAutoTour((v) => !v)}
              aria-pressed={isAutoTour}
              className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 font-display text-[10px] font-semibold uppercase tracking-wider transition cursor-pointer ${
                isAutoTour
                  ? "border-brass bg-brass text-[#0C1617]"
                  : "border-white/10 bg-[#0e1620] text-brass hover:border-brass/50"
              }`}
            >
              <span>{isAutoTour ? "Pause Tour" : "Play Route"}</span>
            </button>
            <button
              type="button"
              onClick={() => stepWaypoint(1)}
              aria-label="Next waypoint"
              className="inline-flex min-h-[32px] items-center rounded-lg border border-white/10 bg-[#0e1620] px-2.5 font-display text-[10px] font-semibold uppercase tracking-wider text-white/80 transition hover:border-brass/50 hover:text-white cursor-pointer"
            >
              Next
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAutoTour(false);
                fitRoute();
              }}
              className="inline-flex min-h-[32px] items-center rounded-lg border border-white/10 bg-[#0e1620] px-2.5 font-display text-[10px] font-semibold uppercase tracking-wider text-white/70 transition hover:border-white/30 hover:text-white cursor-pointer"
            >
              Fit Route
            </button>
            <button
              type="button"
              onClick={() => setScrollZoom((v) => !v)}
              aria-pressed={scrollZoom}
              className={`hidden sm:inline-flex min-h-[32px] items-center rounded-lg border px-2.5 font-display text-[10px] font-semibold uppercase tracking-wider transition cursor-pointer ${
                scrollZoom
                  ? "border-brass/60 bg-brass/15 text-brass"
                  : "border-white/10 bg-[#0e1620] text-white/65 hover:border-white/30 hover:text-white"
              }`}
            >
              {scrollZoom ? "Scroll Zoom On" : "Scroll Zoom"}
            </button>
          </div>
        </div>

        {/* Leaflet Map */}
        <div
          className="ks-leaflet-map relative h-[300px] w-full overflow-hidden rounded-lg border border-white/10 bg-[#0e1620] sm:h-[380px] md:h-[420px]"
          data-style={mapStyle}
        >
          <div ref={mapContainerRef} className="h-full w-full z-0" />
          {active && (
            <div className="pointer-events-none absolute left-3 top-3 z-[400] max-w-[240px] rounded-lg border border-white/15 bg-[#0C1617]/85 px-3 py-2 backdrop-blur-md shadow-lg">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-brass">
                Stop {activeIndex + 1}/{waypoints.length} · {active.dayLabel}
              </p>
              <p className="mt-0.5 truncate font-serif text-sm font-medium text-white">
                {active.name}
              </p>
            </div>
          )}
        </div>

        {/* Interactive Waypoint Pills */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {waypoints.map((wp, idx) => {
            const isSelected = active?.id === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => {
                  setIsAutoTour(false);
                  selectWaypoint(wp.id, true);
                }}
                aria-pressed={isSelected}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-display text-[11px] font-medium transition cursor-pointer ${
                  isSelected
                    ? "border-brass bg-brass text-[#0C1617]"
                    : "border-white/10 bg-white/[0.03] text-white/75 hover:border-brass/40 hover:text-white"
                }`}
              >
                <span className="font-mono text-[10px] opacity-80">{idx + 1}.</span>
                <span>{wp.name}</span>
              </button>
            );
          })}
        </div>

        {/* Active waypoint detail */}
        {active && (
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-3">
            <div className="min-w-0">
              <p className="font-display text-[10px] uppercase tracking-[0.16em] text-brass">
                {active.dayLabel} · {ACTIVITY_LABELS[active.kind]}
              </p>
              <p className="mt-0.5 font-serif text-base text-white">{active.name}</p>
              {active.description && (
                <p className="mt-1 line-clamp-2 max-w-2xl font-display text-xs leading-relaxed text-white/55">
                  {active.description}
                </p>
              )}
            </div>
            <ActivityIcon kind={active.kind} className="mt-1 h-4 w-4 shrink-0 text-brass" />
          </div>
        )}

        {/* Clickable Leg table */}
        {legs.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {legs.map((leg, idx) => (
              <button
                key={`${leg.from}-${leg.to}-${idx}`}
                type="button"
                onClick={() => {
                  setIsAutoTour(false);
                  selectWaypoint(leg.id, true);
                }}
                className={`rounded-lg border p-2.5 text-left transition cursor-pointer ${
                  active?.id === leg.id
                    ? "border-brass/60 bg-brass/10"
                    : "border-white/10 bg-white/[0.02] hover:border-white/25"
                }`}
              >
                <div className="font-display text-[10px] uppercase tracking-[0.14em] text-brass">
                  Leg {idx + 1}
                </div>
                <div className="mt-0.5 truncate font-display text-xs font-medium text-white">
                  {truncate(leg.from)} → {truncate(leg.to)}
                </div>
                <div className="mt-1 truncate font-display text-[10px] text-white/60">
                  {leg.dayLabel} · {ACTIVITY_LABELS[leg.kind]}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
