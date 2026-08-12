import { useEffect, useRef, useState } from "react";
import { loadGoogleMaps, MAPS_BROWSER_KEY, onMapsAuthFailure } from "@/lib/google-maps-loader";
import { MISSIONS, type Mission } from "@/lib/space-data";
import { MISSION_ORBITS, ascentTrack, groundTrack } from "@/lib/mission-orbits";

const MAP_STYLE_DARK = [
  { elementType: "labels.text.fill", stylers: [{ color: "#f2f4f8" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#000000" }, { weight: 3 }] },
  { featureType: "administrative", elementType: "geometry.stroke", stylers: [{ color: "#ffd166" }, { weight: 0.6 }] },
];

function useMaps(onUnavailable?: () => void) {
  const [maps, setMaps] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => onMapsAuthFailure(() => onUnavailable?.()), [onUnavailable]);
  useEffect(() => {
    let alive = true;
    if (!MAPS_BROWSER_KEY) {
      setError("Google satellite imagery is unavailable in this preview.");
      onUnavailable?.();
      return;
    }
    loadGoogleMaps()
      .then((m) => alive && setMaps(m))
      .catch((e) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : "Google Maps failed to load");
        onUnavailable?.();
      });
    return () => {
      alive = false;
    };
  }, []);
  return { maps, error };
}

/* --------------------------------------------------------- exact location map */

export function LocationMap({
  lat,
  lon,
  label,
  onUnavailable,
}: {
  lat: number;
  lon: number;
  label: string;
  onUnavailable?: (() => void) | undefined;
}) {
  const { maps, error } = useMaps(onUnavailable);
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    if (!maps || !host.current) return;

    const map = new maps.Map(host.current, {
      center: { lat: 22, lng: 79 },
      zoom: 4,
      mapTypeId: "hybrid",
      tilt: 0,
      disableDefaultUI: true,
      gestureHandling: "greedy",
      zoomControl: true,
      styles: MAP_STYLE_DARK,
      backgroundColor: "#03030a",
    });
    mapRef.current = map;

    const marker = new maps.Marker({
      position: { lat, lng: lon },
      map,
      title: label,
      icon: {
        path: maps.SymbolPath.CIRCLE,
        scale: 8,
        fillColor: "#ffd166",
        fillOpacity: 1,
        strokeColor: "#ffffff",
        strokeWeight: 2,
      },
    });
    const halo = new maps.Circle({
      map,
      center: { lat, lng: lon },
      radius: 900,
      strokeColor: "#ffd166",
      strokeOpacity: 0.8,
      strokeWeight: 1.5,
      fillColor: "#ffd166",
      fillOpacity: 0.14,
    });
    const info = new maps.InfoWindow({ content: `<strong>YOU ARE HERE</strong><br/>${label}` });
    info.open({ anchor: marker, map });

    /* cinematic descent: India → state → city → you */
    const legs: { zoom: number; delay: number }[] = [
      { zoom: 5, delay: 700 },
      { zoom: 8, delay: 2000 },
      { zoom: 12, delay: 3400 },
      { zoom: 16, delay: 4800 },
      { zoom: 18, delay: 6200 },
    ];
    const timers = legs.map((leg) =>
      window.setTimeout(() => {
        map.panTo({ lat, lng: lon });
        map.setZoom(leg.zoom);
        if (leg.zoom >= 16) map.setTilt(45);
      }, leg.delay),
    );

    return () => {
      timers.forEach(window.clearTimeout);
      info.close();
      halo.setMap(null);
      marker.setMap(null);
      mapRef.current = null;
    };
  }, [maps, lat, lon, label]);

  return (
    <MapShell error={error} ready={!!maps} hostRef={host} onUnavailable={onUnavailable}>
      <div className="glass absolute bottom-24 left-4 rounded-2xl px-3 py-2 font-mono text-[10px] tracking-[0.18em] uppercase">
        Google satellite imagery · {lat.toFixed(4)}°, {lon.toFixed(4)}°
      </div>
    </MapShell>
  );
}

/* ------------------------------------------------------ mission ground tracks */

export function MissionMap({
  mission,
  progress,
  onSelect,
  onUnavailable,
}: {
  mission: Mission;
  progress: number;
  onSelect: (m: Mission) => void;
  onUnavailable?: (() => void) | undefined;
}) {
  const { maps, error } = useMaps(onUnavailable);
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const craftRef = useRef<any>(null);
  const trackRef = useRef<{ lat: number; lng: number }[]>([]);
  const overlays = useRef<any[]>([]);

  useEffect(() => {
    if (!maps || !host.current) return;
    const map = new maps.Map(host.current, {
      center: { lat: 14, lng: 80 },
      zoom: 3,
      mapTypeId: "satellite",
      disableDefaultUI: true,
      gestureHandling: "greedy",
      zoomControl: true,
      backgroundColor: "#03030a",
      styles: MAP_STYLE_DARK,
    });
    mapRef.current = map;
    return () => {
      mapRef.current = null;
    };
  }, [maps]);

  useEffect(() => {
    const map = mapRef.current;
    if (!maps || !map) return;

    overlays.current.forEach((o) => o.setMap(null));
    overlays.current = [];

    const orbit = MISSION_ORBITS[mission.id];
    if (!orbit) return;

    const ascent = ascentTrack(orbit);
    const track = groundTrack(orbit);
    trackRef.current = track;

    const pad = new maps.Marker({
      position: { lat: orbit.site.lat, lng: orbit.site.lon },
      map,
      title: orbit.site.name,
      icon: { path: maps.SymbolPath.BACKWARD_CLOSED_ARROW, scale: 5, fillColor: "#ff7a45", fillOpacity: 1, strokeColor: "#fff", strokeWeight: 1 },
    });
    overlays.current.push(pad);

    const ascentLine = new maps.Polyline({
      map,
      path: ascent,
      strokeColor: "#ff7a45",
      strokeOpacity: 0.95,
      strokeWeight: 3,
    });
    overlays.current.push(ascentLine);

    /* split the ground track at the dateline so it doesn't wrap across the map */
    let segment: { lat: number; lng: number }[] = [];
    const segments: { lat: number; lng: number }[][] = [];
    track.forEach((p, i) => {
      const prev = track[i - 1];
      if (prev && Math.abs(p.lng - prev.lng) > 180) {
        segments.push(segment);
        segment = [];
      }
      segment.push(p);
    });
    segments.push(segment);
    segments.forEach((seg) => {
      if (seg.length < 2) return;
      const line = new maps.Polyline({
        map,
        path: seg,
        strokeColor: "#8fd0ff",
        strokeOpacity: 0.85,
        strokeWeight: 2,
        icons: [{ icon: { path: "M 0,-1 0,1", strokeOpacity: 0.6, scale: 2 }, offset: "0", repeat: "16px" }],
      });
      overlays.current.push(line);
    });

    if (orbit.escape) {
      const brg = (orbit.escape.bearing * Math.PI) / 180;
      const start = track[Math.floor(track.length * 0.55)] ?? { lat: orbit.site.lat, lng: orbit.site.lon };
      const escapePath = Array.from({ length: 30 }, (_, s) => {
        const d = (0.9 * s) / 29;
        const lat1 = (start.lat * Math.PI) / 180;
        const lon1 = (start.lng * Math.PI) / 180;
        const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brg));
        const lon2 = lon1 + Math.atan2(Math.sin(brg) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
        return { lat: (lat2 * 180) / Math.PI, lng: ((((((lon2 * 180) / Math.PI) + 180) % 360) + 360) % 360) - 180 };
      });
      const esc = new maps.Polyline({
        map,
        path: escapePath,
        strokeColor: "#ffd166",
        strokeOpacity: 0.9,
        strokeWeight: 2.5,
        icons: [{ icon: { path: maps.SymbolPath.FORWARD_OPEN_ARROW, scale: 2.4 }, offset: "100%" }],
      });
      overlays.current.push(esc);
      const escEnd = escapePath[escapePath.length - 1]!;
      const escMarker = new maps.Marker({
        position: escEnd,
        map,
        label: { text: orbit.escape.label, color: "#ffd166", fontSize: "11px" },
        icon: { path: maps.SymbolPath.CIRCLE, scale: 3, fillColor: "#ffd166", fillOpacity: 1, strokeWeight: 0 },
      });
      overlays.current.push(escMarker);
    }

    const craft = new maps.Marker({
      position: ascent[0]!,
      map,
      zIndex: 99,
      icon: { path: maps.SymbolPath.CIRCLE, scale: 6, fillColor: "#ffffff", fillOpacity: 1, strokeColor: "#8fd0ff", strokeWeight: 3 },
    });
    craftRef.current = craft;
    overlays.current.push(craft);

    const bounds = new maps.LatLngBounds();
    ascent.forEach((p) => bounds.extend(p));
    track.slice(0, 120).forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, 60);
  }, [maps, mission]);

  useEffect(() => {
    const craft = craftRef.current;
    const track = trackRef.current;
    if (!craft || track.length === 0) return;
    const i = Math.min(track.length - 1, Math.floor(progress * (track.length - 1)));
    craft.setPosition(track[i]!);
  }, [progress]);

  const orbit = MISSION_ORBITS[mission.id];

  return (
    <MapShell error={error} ready={!!maps} hostRef={host} onUnavailable={onUnavailable}>
      <div className="glass absolute top-28 left-4 max-w-[min(88vw,22rem)] rounded-2xl p-3">
        <p className="label-eyebrow">Ground track · Google satellite</p>
        <p className="mt-1 font-display text-base">{mission.name}</p>
        {orbit && (
          <p className="mt-1 font-mono text-[10px] leading-relaxed tracking-[0.14em] uppercase text-muted-foreground">
            {orbit.site.name} · {orbit.inclination}° inclination · {orbit.altitudeKm} km · {orbit.periodMin} min period
          </p>
        )}
        {orbit && <p className="mt-2 text-xs text-muted-foreground">{orbit.notes}</p>}
        {orbit?.escape && <p className="mt-1 text-xs text-[color:var(--saffron)]">{orbit.escape.note}</p>}
      </div>
      <div className="glass absolute bottom-24 left-4 flex max-w-[min(92vw,44rem)] flex-wrap gap-1 rounded-2xl p-1">
        {MISSIONS.map((m) => (
          <button
            key={m.id}
            onClick={() => onSelect(m)}
            className={`rounded-full px-2.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${
              mission.id === m.id ? "bg-[color:var(--saffron)]/25 text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {m.name}
          </button>
        ))}
      </div>
    </MapShell>
  );
}

/* ------------------------------------------------------------------- shell */

function MapShell({
  error,
  ready,
  hostRef,
  onUnavailable,
  children,
}: {
  error: string | null;
  ready: boolean;
  hostRef: React.RefObject<HTMLDivElement | null>;
  onUnavailable?: (() => void) | undefined;
  children?: React.ReactNode;
}) {
  /* Google renders its own error card (e.g. key not allowed on this domain)
     instead of always calling gm_authFailure — watch for it and fall back. */
  useEffect(() => {
    if (!ready) return;
    const id = window.setTimeout(() => {
      if (hostRef.current?.querySelector(".gm-err-container")) onUnavailable?.();
    }, 2500);
    return () => window.clearTimeout(id);
  }, [ready, hostRef, onUnavailable]);

  return (
    <div className="pointer-events-auto absolute inset-0">
      <div ref={hostRef} className="h-full w-full" />
      {!ready && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/80">
          <p className="animate-soft-pulse font-mono text-[11px] tracking-[0.24em] uppercase text-muted-foreground">
            Loading satellite imagery…
          </p>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/85 p-6 text-center">
          <p className="max-w-sm text-sm text-muted-foreground">{error}</p>
        </div>
      )}
      {ready && children}
    </div>
  );
}
