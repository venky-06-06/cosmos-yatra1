import { createFileRoute } from "@tanstack/react-router";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import {
  CameraDolly,
  CameraFlyTo,

  CosmicDust,
  EarthGlobe,
  GalaxyCluster,
  MilkyWay,
  MissionTrajectory,
  MoonBody,
  NebulaField,
  NightSkyDome,
  OrbitLook,
  SatelliteSwarm,
  ShootingStars,
  SolarSystemScene,
  Starfield,
  WarpTunnel,
  detectQuality,
  type Quality,
} from "@/components/space/cosmos";
import {
  ActionButton,
  Astra,
  DataRows,
  DistanceTicker,
  FinalCard,
  LayerSwitcher,
  LightPollutionPanel,
  MissionSimulator,
  Panel,
  Quiz,
  StageCaption,
  StageRail,
  ZoomLadder,
} from "@/components/space/ui";
import {
  GALAXIES,
  LIGHT_POLLUTION,
  MISSIONS,
  PLANETS,
  SATELLITE_CLASSES,
  type Galaxy,
  type Mission,
  type Planet,
  type SkyObject,
  type StageId,
} from "@/lib/space-data";
import { spaceAudio } from "@/lib/space-audio";
import { LocationMap, MissionMap } from "@/components/space/google-earth";
import { reverseGeocode } from "@/lib/geocode.functions";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cosmos Yatra — A Cinematic Journey from the Universe to Your Sky" },
      {
        name: "description",
        content:
          "Fly from deep space through galaxies, the Milky Way and the Solar System down to your own night sky, with India's space missions, live-style satellite tracking and ASTRA as your guide.",
      },
      { property: "og:title", content: "Cosmos Yatra — From the Universe to Your Night Sky" },
      {
        property: "og:description",
        content:
          "An immersive planetarium-grade journey: deep space, galaxies, the Solar System, Earth, your location, your night sky and India in space.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CosmosExperience,
});

const ORDER: StageId[] = [
  "gate",
  "launch",
  "deepspace",
  "galaxies",
  "milkyway",
  "solar",
  "earthmoon",
  "earth",
  "nightsky",
  "missions",
  "zoom",
  "final",
];

const STAGE_NARRATION: Record<StageId, string> = {
  gate: "Welcome aboard. We are about to leave the Earth behind and begin a cinematic flight through the universe.",
  launch: "Ignition. The rocket engines flare, the horizon drops away, and the journey into deep space begins.",
  deepspace: "We are now in deep space, surrounded by a vast field of stars, nebulae, and the silence of the cosmos.",
  galaxies: "Here, entire galaxies spiral in motion, each one a city of billions of stars in orbit around a central core.",
  milkyway: "The Milky Way opens around us, a luminous river of stars, dust, and the structure of our own galactic home.",
  solar: "We have reached the Solar System, where planets circle the Sun in a precise cosmic dance.",
  earthmoon: "The Earth and Moon move together, a living world and its companion, locked in a gravity-driven orbit.",
  earth: "Now we descend to Earth, where oceans, weather, atmosphere, and life create a blue world unlike any other.",
  nightsky: "Above the city lights and beneath the dark sky, the stars reveal the patterns written across the night.",
  missions: "India's missions tell a powerful story of exploration, precision, engineering, and ambition in space.",
  zoom: "We are now shrinking the scale of the cosmos, moving from your horizon to the edge of the observable universe.",
  final: "This journey is complete. The universe is vast, but the human story inside it is even more remarkable.",
};

const EARTH_LAYERS = [
  { id: "earth", label: "🌍 Earth" },
  { id: "satellites", label: "🛰 Satellites" },
  { id: "nightsky", label: "🌌 Night Sky" },
  { id: "data", label: "🌡 Earth Data" },
  { id: "missions", label: "🚀 Missions" },
  { id: "light", label: "💡 Light Pollution" },
  { id: "india", label: "🇮🇳 India in Space" },
];

const FALLBACK_CITIES = [
  { city: "Bengaluru", state: "Karnataka", lat: 12.97, lon: 77.59 },
  { city: "New Delhi", state: "Delhi", lat: 28.61, lon: 77.21 },
  { city: "Mumbai", state: "Maharashtra", lat: 19.08, lon: 72.88 },
  { city: "Chennai", state: "Tamil Nadu", lat: 13.08, lon: 80.27 },
  { city: "Kolkata", state: "West Bengal", lat: 22.57, lon: 88.36 },
  { city: "Hyderabad", state: "Telangana", lat: 17.39, lon: 78.49 },
];

function CosmosExperience() {
  const [stage, setStage] = useState<StageId>("gate");
  const [quality, setQuality] = useState<Quality>("high");
  const [muted, setMuted] = useState(false);
  const [fading, setFading] = useState(false);
  const [galaxy, setGalaxy] = useState<Galaxy | null>(null);
  const [planet, setPlanet] = useState<Planet | null>(null);
  const [skyObject, setSkyObject] = useState<SkyObject | null>(null);
  const [mission, setMission] = useState<Mission>(MISSIONS[4]!);
  const [missionProgress, setMissionProgress] = useState(0);
  const [issTracking, setIssTracking] = useState(false);
  const [layer, setLayer] = useState("earth");
  const [skyMode, setSkyMode] = useState<"city" | "dark">("city");
  const [place, setPlace] = useState<{ city: string; state: string; lat: number; lon: number } | null>(null);
  const [locationDenied, setLocationDenied] = useState(false);
  const [earned, setEarned] = useState<Set<string>>(new Set());
  const [showQuiz, setShowQuiz] = useState(false);
  const [showSim, setShowSim] = useState(false);
  const [mapView, setMapView] = useState(true);
  const [shiftActivated, setShiftActivated] = useState(false);
  const lastStageRef = useRef<StageId | null>(null);

  useEffect(() => setQuality(detectQuality()), []);

  useEffect(() => {
    if (lastStageRef.current === stage) return;
    lastStageRef.current = stage;
    const message = STAGE_NARRATION[stage];
    if (message) {
      spaceAudio.travelCue(0.8);
      spaceAudio.speak(message, { interrupt: true, rate: 1, pitch: 1 });
    }
  }, [stage]);

  useEffect(() => {
    if (stage !== "missions") return;
    const missionVoice = `${mission.name}. ${mission.summary}`;
    spaceAudio.speak(missionVoice, { interrupt: true, rate: 0.9, pitch: 0.95 });
  }, [stage, mission]);

  useEffect(() => {
    if (stage !== "final") return;
    if (shiftActivated) return;
    setShiftActivated(true);
    const finalVoice = "Let's explore about the International Space Station and launch pads around the world with interactive visuals.";
    spaceAudio.speak(finalVoice, { interrupt: true, rate: 0.96, pitch: 0.98 });
    const shiftUrl = "https://bharat-beyond-orbit.lovable.app";
    window.setTimeout(() => {
      window.open(shiftUrl, "_blank", "noopener,noreferrer");
    }, 1200);
  }, [stage, shiftActivated]);


  const award = useCallback((id: string) => {
    setEarned((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);

  const go = useCallback(
    (next: StageId) => {
      setFading(true);
      spaceAudio.rumble(0.5);
      window.setTimeout(() => {
        setStage(next);
        setPlanet(null);
        setGalaxy(null);
        setSkyObject(null);
        setFading(false);
      }, 700);
    },
    [],
  );

  const advance = useCallback(() => {
    const i = ORDER.indexOf(stage);
    const next = ORDER[Math.min(ORDER.length - 1, i + 1)];
    if (next) go(next);
  }, [stage, go]);

  const enter = () => {
    spaceAudio.start();
    spaceAudio.rumble(1);
    spaceAudio.speak("Welcome aboard. We are about to leave the Earth behind and enter the universe.", {
      interrupt: true,
      rate: 0.96,
      pitch: 0.9,
    });
    setFading(true);
    window.setTimeout(() => {
      setStage("launch");
      setFading(false);
    }, 1400);
  };

  /* cinematic auto-advance */
  useEffect(() => {
    if (stage !== "launch") return;
    const t = window.setTimeout(() => go("deepspace"), 9000);
    return () => window.clearTimeout(t);
  }, [stage, go]);

  useEffect(() => {
    if (stage === "deepspace") award("cosmic");
    if (stage === "nightsky") award("sky");
    if (stage === "missions") award("bharat");
  }, [stage, award]);

  /* mission trajectory animation */
  useEffect(() => {
    if (stage !== "missions") return;
    setMissionProgress(0);
    let raf = 0;
    const t0 = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / 7000);
      setMissionProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, mission]);

  /* geolocation on Earth arrival */
  useEffect(() => {
    if (stage !== "location" || place) return;
    if (!navigator.geolocation) {
      setLocationDenied(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const nearest = FALLBACK_CITIES.reduce((best, c) =>
          Math.hypot(c.lat - latitude, c.lon - longitude) < Math.hypot(best.lat - latitude, best.lon - longitude) ? c : best,
        );
        setPlace({ city: nearest.city, state: nearest.state, lat: latitude, lon: longitude });
        /* refine with a real Google reverse geocode */
        reverseGeocode({ data: { lat: latitude, lon: longitude } })
          .then((r) => {
            if (r) setPlace({ city: r.city, state: r.state || r.country, lat: latitude, lon: longitude });
          })
          .catch(() => undefined);
      },
      () => setLocationDenied(true),
      { timeout: 8000, enableHighAccuracy: true },
    );
  }, [stage, place]);


  const issTelemetry = useIssTelemetry(issTracking);

  const contextLabel = useMemo(() => {
    if (planet) return `${planet.name}, a ${planet.type.toLowerCase()}`;
    if (galaxy) return galaxy.name;
    if (skyObject) return skyObject.name;
    if (stage === "missions") return `${mission.name}, an Indian mission`;
    return stage === "gate" ? "the entrance to the universe" : `the ${stage} stage of the journey`;
  }, [planet, galaxy, skyObject, stage, mission]);

  const starCount = quality === "low" ? 3200 : 9000;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-background">
      {/* ------------------------------------------------------------ 3D stage */}
      <div className="absolute inset-0">
        <Canvas
          key={stage}
          dpr={quality === "low" ? [1, 1.4] : [1, 2]}
          camera={{ position: [0, 6, 40], fov: 55, near: 0.1, far: 3000 }}
          gl={{ antialias: quality === "high", powerPreference: "high-performance" }}
        >
          <color attach="background" args={["#03030a"]} />
          <ambientLight intensity={0.35} />
          <Suspense fallback={null}>
            <SceneForStage
              stage={stage}
              quality={quality}
              starCount={starCount}
              skyStars={skyMode === "city" ? LIGHT_POLLUTION.city.stars : LIGHT_POLLUTION.dark.stars}
              layer={layer}
              place={place}
              mission={mission}
              missionProgress={missionProgress}
              selectedGalaxy={galaxy?.id}
              selectedPlanet={planet?.id}
              selectedSky={skyObject?.id}
              onGalaxy={(g) => {
                spaceAudio.interfacePulse(760);
                spaceAudio.speak(`${g.name} is a ${g.kind.toLowerCase()} galaxy. ${g.fact.split(".")[0]}.`, { interrupt: false, rate: 0.95 });
                setGalaxy(g);
              }}
              onPlanet={(p) => {
                spaceAudio.interfacePulse(820);
                spaceAudio.speak(`${p.name} is a ${p.type.toLowerCase()} world. ${p.fact.split(".")[0]}.`, { interrupt: false, rate: 0.95 });
                setPlanet(p);
              }}
              onSky={(o) => {
                spaceAudio.interfacePulse(900);
                spaceAudio.speak(`${o.name} is visible in the night sky. ${o.fact.split(".")[0]}.`, { interrupt: false, rate: 0.95 });
                setSkyObject(o);
              }}
              onIss={() => {
                spaceAudio.flyby();
                spaceAudio.trackingPing();
                spaceAudio.speak("Tracking the International Space Station. It is orbiting Earth at more than 400 kilometres altitude.", { interrupt: true, rate: 0.9 });
                setIssTracking(true);
                award("sat");
              }}
            />
          </Suspense>
          {quality === "high" && (
            <EffectComposer>
              <Bloom intensity={0.9} luminanceThreshold={0.18} luminanceSmoothing={0.35} mipmapBlur />
              <Vignette eskil={false} offset={0.25} darkness={0.85} />
            </EffectComposer>
          )}
        </Canvas>
      </div>

      {/* --------------------------------------------- Google satellite Earth */}
      {mapView && stage === "location" && place && (
        <LocationMap
          lat={place.lat}
          lon={place.lon}
          label={`${place.city}${place.state ? `, ${place.state}` : ""}`}
          onUnavailable={() => setMapView(false)}
        />
      )}
      {mapView && stage === "missions" && (
        <MissionMap
          mission={mission}
          progress={missionProgress}
          onSelect={(m) => {
            spaceAudio.interfacePulse(700);
            spaceAudio.speak(`${m.name}. ${m.summary.split(".")[0]}.`, { interrupt: false, rate: 0.92 });
            setMission(m);
          }}
          onUnavailable={() => setMapView(false)}
        />
      )}



      {/* ------------------------------------------------------------ overlays */}
      <div
        className={`pointer-events-none absolute inset-0 bg-background transition-opacity duration-700 ${
          fading ? "opacity-100" : "opacity-0"
        }`}
      />

      {stage === "gate" ? (
        <Gate onEnter={enter} />
      ) : (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 sm:p-6">
          {/* top bar */}
          <div className="flex items-start justify-between gap-4">
            <div className="max-w-md">
              <StageCaption stage={stage} />
            </div>
            <div className="pointer-events-auto flex items-center gap-2">
              {stage === "missions" && (
                <button
                  onClick={() => {
                    spaceAudio.blip(680);
                    setMapView((v) => !v);
                  }}
                  className="glass rounded-full px-3 py-2 font-mono text-[10px] tracking-[0.18em] uppercase"
                >
                  {mapView ? "🛰 Satellite map" : "🌐 3D globe"}
                </button>
              )}

              <button
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  spaceAudio.setVoiceEnabled(!next);
                  spaceAudio.setMuted(next);
                }}
                className="glass rounded-full px-3 py-2 font-mono text-[10px] tracking-[0.18em] uppercase"
              >
                {muted ? "🔇 Sound off" : "🔊 Sound on"}
              </button>
              <button
                onClick={() => setQuality((q) => (q === "low" ? "high" : "low"))}
                className="glass rounded-full px-3 py-2 font-mono text-[10px] tracking-[0.18em] uppercase"
              >
                {quality === "low" ? "◐ Lite" : "◉ Full"}
              </button>
            </div>
          </div>

          {/* middle: rail + contextual panels */}
          <div className="flex min-h-0 flex-1 items-center justify-between gap-4 py-4">
            <div className="pointer-events-auto">
              <StageRail stage={stage} onJump={go} />
            </div>

            <div className="pointer-events-auto flex max-h-full flex-col items-end gap-3 overflow-y-auto">
              {galaxy && (
                <Panel eyebrow={`${galaxy.kind} galaxy`} title={galaxy.name} onClose={() => setGalaxy(null)} className="w-[min(92vw,22rem)]">
                  <DataRows
                    rows={[
                      ["Diameter", galaxy.diameter],
                      ["Distance", galaxy.distance],
                      ["Stars", galaxy.stars],
                    ]}
                  />
                  <p className="mt-3 text-sm text-muted-foreground">{galaxy.fact}</p>
                </Panel>
              )}

              {planet && (
                <Panel eyebrow={planet.type} title={`${planet.glyph} ${planet.name}`} onClose={() => setPlanet(null)} className="w-[min(92vw,22rem)]">
                  <DataRows rows={Object.entries(planet.data) as [string, string][]} />
                  <p className="mt-3 text-sm text-muted-foreground">{planet.fact}</p>
                </Panel>
              )}

              {skyObject && (
                <Panel eyebrow={skyObject.type} title={skyObject.name} onClose={() => setSkyObject(null)} className="w-[min(92vw,22rem)]">
                  <DataRows
                    rows={[
                      ["Distance", skyObject.distance],
                      ["Brightness", skyObject.brightness],
                    ]}
                  />
                  <p className="mt-3 text-sm text-muted-foreground">{skyObject.fact}</p>
                </Panel>
              )}

              {issTracking && (
                <Panel eyebrow="🛰 Live-style tracking" title="International Space Station" onClose={() => setIssTracking(false)} className="w-[min(92vw,22rem)]">
                  <DataRows
                    rows={[
                      ["Latitude", issTelemetry.lat],
                      ["Longitude", issTelemetry.lon],
                      ["Altitude", issTelemetry.alt],
                      ["Velocity", issTelemetry.vel],
                      ["Timestamp", issTelemetry.time],
                    ]}
                  />
                  <p className="mt-3 text-xs text-muted-foreground">
                    Orbit path shown around the globe. Values are modelled from the ISS's 51.6° orbit — educational estimates, not a live feed.
                  </p>
                </Panel>
              )}

              {stage === "solar" && <DistanceTicker />}

              {stage === "earthmoon" && (
                <Panel eyebrow="Earth–Moon system" title="Orbital neighbourhood" className="w-[min(92vw,22rem)]">
                  <ul className="space-y-2">
                    {SATELLITE_CLASSES.map((s) => (
                      <li key={s.id} className="flex items-start gap-2">
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                        <span>
                          <span className="block text-sm">{s.label}</span>
                          <span className="block font-mono text-[9px] tracking-[0.16em] uppercase text-muted-foreground">{s.note}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs text-muted-foreground">Tap the white module to track the ISS.</p>
                </Panel>
              )}

              {stage === "earth" && layer === "data" && (
                <Panel eyebrow="🌡 Earth data" title="Planet vitals" className="w-[min(92vw,22rem)]">
                  <DataRows
                    rows={[
                      ["Mean surface temp", "≈ 15 °C"],
                      ["Atmosphere", "78% N₂, 21% O₂"],
                      ["Ocean coverage", "71% of surface"],
                      ["Rotation", "1,674 km/h at equator"],
                      ["Magnetic field", "Shields us from solar wind"],
                    ]}
                  />
                </Panel>
              )}

              {stage === "earth" && layer === "light" && <LightPollutionPanel mode={skyMode} onMode={setSkyMode} />}

              {stage === "nightsky" && (
                <>
                  <LightPollutionPanel mode={skyMode} onMode={setSkyMode} />
                </>
              )}

              {stage === "location" && (
                <Panel eyebrow="📍 You are here" title={place ? `${place.city}, ${place.state}` : "Locating you"} className="w-[min(92vw,22rem)]">
                  {place ? (
                    <>
                      <DataRows
                        rows={[
                          ["Country", "India 🇮🇳"],
                          ["State", place.state],
                          ["City", place.city],
                          ["Latitude", `${place.lat.toFixed(3)}°`],
                          ["Longitude", `${place.lon.toFixed(3)}°`],
                        ]}
                      />
                      <p className="mt-3 text-sm text-muted-foreground">
                        Polaris sits about {Math.max(0, place.lat).toFixed(0)}° above your northern horizon — your latitude, written in the sky.
                      </p>
                    </>
                  ) : locationDenied ? (
                    <>
                      <p className="text-sm text-muted-foreground">Location permission unavailable. Choose a city to continue.</p>
                      <div className="mt-3 flex flex-wrap gap-1">
                        {FALLBACK_CITIES.map((c) => (
                          <button
                            key={c.city}
                            onClick={() => {
                              spaceAudio.interfacePulse(760);
                              spaceAudio.speak(`Location set to ${c.city}.`, { interrupt: false, rate: 0.96 });
                              setPlace(c);
                            }}
                            className="rounded-full border border-border px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground hover:text-foreground"
                          >
                            {c.city}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="animate-soft-pulse text-sm text-muted-foreground">Requesting your position…</p>
                  )}
                </Panel>
              )}

              {stage === "missions" && (
                <Panel eyebrow={`${mission.year} · ${mission.vehicle}`} title={mission.name} className="w-[min(92vw,24rem)]">
                  <p className="text-sm text-muted-foreground">{mission.summary}</p>
                  <ol className="mt-3 space-y-1.5">
                    {mission.legs.map((leg, i) => {
                      const reached = missionProgress >= (i + 1) / mission.legs.length - 0.15;
                      return (
                        <li key={leg} className="flex items-center gap-2">
                          <span className={`h-1.5 w-1.5 rounded-full ${reached ? "bg-[color:var(--saffron)]" : "bg-muted-foreground/40"}`} />
                          <span className={`font-mono text-[10px] tracking-[0.16em] uppercase ${reached ? "text-foreground" : "text-muted-foreground"}`}>
                            {leg}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                  <p className="mt-3 font-mono text-[10px] tracking-[0.18em] uppercase text-primary">Status · {mission.status}</p>
                </Panel>
              )}

              {showSim && <MissionSimulator onComplete={() => award("mission")} />}
              {showQuiz && <Quiz onComplete={() => setShowQuiz(false)} />}
              {stage === "zoom" && <ZoomLadder onDone={() => go("final")} />}
            </div>
          </div>

          {/* bottom bar */}
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              {stage === "earth" && <LayerSwitcher layers={EARTH_LAYERS} active={layer} onChange={setLayer} />}
              {stage === "missions" && !mapView && (
                <div className="glass flex max-w-[min(92vw,40rem)] flex-wrap gap-1 rounded-2xl p-1">
                  {MISSIONS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        spaceAudio.interfacePulse(700);
                        spaceAudio.speak(`${m.name}. ${m.summary}`, { interrupt: true, rate: 0.9, pitch: 1 });
                        setMission(m);
                      }}
                      className={`rounded-full px-2.5 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${
                        mission.id === m.id ? "bg-[color:var(--saffron)]/25 text-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}                </div>
              )}
              {(stage === "nightsky" || stage === "missions" || stage === "earth") && (
                <>
                  <ActionButton variant="outline" onClick={() => setShowSim((v) => !v)}>
                    🚀 Simulator
                  </ActionButton>
                  <ActionButton variant="outline" onClick={() => setShowQuiz((v) => !v)}>
                    🎮 Quiz
                  </ActionButton>
                </>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <Astra context={contextLabel} />
              {stage !== "final" && stage !== "zoom" && <ActionButton onClick={advance}>Continue →</ActionButton>}
            </div>
          </div>
        </div>
      )}

      {stage === "final" && (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <FinalCard
            earned={earned}
            onRestart={() => {
              setStage("gate");
              setLayer("earth");
              setIssTracking(false);
              setShiftActivated(false);
            }}
          />
        </div>
      )}

      <a
        href={stage === "final" || shiftActivated ? "https://bharat-beyond-orbit.lovable.app" : undefined}
        target={stage === "final" || shiftActivated ? "_blank" : undefined}
        rel="noreferrer"
        aria-label="Open Bharat Beyond Orbit website"
        className={`pointer-events-auto fixed bottom-4 right-4 z-50 rounded-full border border-white/20 bg-[color:var(--card)]/85 px-4 py-2 font-mono text-[10px] tracking-[0.24em] uppercase text-foreground shadow-[0_0_20px_rgba(59,130,246,0.35)] backdrop-blur-md transition-transform duration-200 hover:scale-[1.02] ${stage === "final" || shiftActivated ? "opacity-100" : "pointer-events-none opacity-40"}`}
      >
        Shift
      </a>
    </main>
  );
}

/* ------------------------------------------------------------------ the gate */

function Gate({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
      <div className="animate-drift-up">
        <p className="label-eyebrow">Planetarium-grade web experience</p>
        <h1 className="mt-3 font-display text-4xl leading-[1.05] font-semibold sm:text-6xl">
          Cosmos Yatra
          <span className="mt-2 block text-lg font-normal text-muted-foreground sm:text-2xl">
            From the observable universe to the sky above your city
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-muted-foreground">
          One continuous flight: deep space, nebulae, galaxies, the Milky Way, the Solar System, Earth and its
          satellites, your own location, your night sky, and India&apos;s missions from Aryabhata to Gaganyaan.
        </p>
        <button
          onClick={onEnter}
          className="glass-strong mt-9 rounded-full px-8 py-4 font-mono text-xs tracking-[0.3em] uppercase glow-primary transition-transform hover:scale-[1.03]"
        >
          🚀 Enter the Universe
        </button>
        <p className="mt-4 font-mono text-[10px] tracking-[0.22em] uppercase text-muted-foreground">
          Sound on · headphones recommended
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- scenes */

function SceneForStage({
  stage,
  quality,
  starCount,
  skyStars,
  layer,
  place,
  mission,
  missionProgress,
  selectedGalaxy,
  selectedPlanet,
  selectedSky,
  onGalaxy,
  onPlanet,
  onSky,
  onIss,
}: {
  stage: StageId;
  quality: Quality;
  starCount: number;
  skyStars: number;
  layer: string;
  place: { city: string; state: string; lat: number; lon: number } | null;
  mission: Mission;
  missionProgress: number;
  selectedGalaxy?: string | undefined;
  selectedPlanet?: string | undefined;
  selectedSky?: string | undefined;
  onGalaxy: (g: Galaxy) => void;
  onPlanet: (p: Planet) => void;
  onSky: (o: SkyObject) => void;
  onIss: () => void;
}) {
  const markers = useMemo(() => {
    const base: { lat: number; lon: number; label: string; color?: string; pulse?: boolean }[] =
      stage === "location" && place ? [] : [{ lat: 22.0, lon: 79.0, label: "India 🇮🇳" }];
    if (place)
      base.push({
        lat: place.lat,
        lon: place.lon,
        label: stage === "location" ? `You are here · ${place.city}` : `📍 ${place.city}`,
        color: "#ffd166",
        pulse: stage === "location",
      });
    return base;
  }, [place, stage]);


  switch (stage) {
    case "launch":
      return (
        <>
          <WarpTunnel speed={1.4} />
          <Starfield count={starCount} radius={400} />
          <CameraDolly from={[0, 0, 30]} to={[0, 0, -10]} lookAt={[0, 0, -200]} duration={9} />
        </>
      );

    case "deepspace":
      return (
        <>
          <Starfield count={starCount * 2} radius={420} />
          <NebulaField quality={quality} />
          <CosmicDust count={quality === "low" ? 400 : 1200} />
          <ShootingStars count={quality === "low" ? 2 : 5} />
          <CameraDolly from={[0, 0, 160]} to={[0, 12, 60]} duration={10} />
        </>
      );

    case "galaxies":
      return (
        <>
          <Starfield count={starCount} radius={420} />
          <NebulaField quality={quality} />
          <GalaxyCluster onSelect={onGalaxy} {...(selectedGalaxy ? { selected: selectedGalaxy } : {})} />
          <OrbitLook radius={95} height={12} speed={0.02} />
        </>
      );

    case "milkyway":
      return (
        <>
          <Starfield count={starCount} radius={420} />
          <MilkyWay />
          <CameraDolly from={[0, 90, 120]} to={[0, 26, 46]} duration={9} />
        </>
      );

    case "solar":
      return (
        <>
          <Starfield count={starCount} radius={500} />
          <SolarSystemScene
            onSelect={onPlanet}
            quality={quality}
            {...(selectedPlanet ? { selected: selectedPlanet } : {})}
          />
          <OrbitLook radius={78} height={26} speed={0.015} />
        </>
      );

    case "earthmoon":
      return (
        <>
          <Starfield count={starCount} radius={400} />
          <directionalLight position={[12, 6, 8]} intensity={2.6} />
          <EarthGlobe markers={markers} />
          <MoonBody />
          <SatelliteSwarm onSelectIss={onIss} />
          <CameraDolly from={[0, 22, 40]} to={[2, 6, 16]} duration={8} />
        </>
      );

    case "earth":
      return (
        <>
          <Starfield count={layer === "light" || layer === "nightsky" ? starCount : starCount / 2} radius={360} />
          <directionalLight position={[10, 5, 8]} intensity={2.8} />
          <EarthGlobe markers={markers} />
          {(layer === "satellites" || layer === "india") && <SatelliteSwarm onSelectIss={onIss} />}
          {layer === "missions" && <MissionTrajectory destination={mission.destination} progress={missionProgress} />}
          <OrbitLook radius={7.5} height={1.2} speed={0.05} />
        </>
      );

    case "location": {
      const lat = ((place?.lat ?? 22) * Math.PI) / 180;
      const up = Math.sin(lat);
      const out = Math.cos(lat);
      const at: [number, number, number] = [0, up * 2.02, out * 2.02];
      return (
        <>
          <Starfield count={starCount / 2} radius={340} />
          <directionalLight position={[out * 3, up * 10 + 2.5, out * 10]} intensity={3.4} />
          <ambientLight intensity={0.8} />
          <hemisphereLight intensity={0.6} color="#cfe6ff" groundColor="#1b2a44" />
          <EarthGlobe
            markers={markers}
            spin={false}
            {...(place ? { focusLon: place.lon } : { focusLon: 79 })}
          />
          <CameraFlyTo
            from={[out * 20, up * 20 + 6, out * 20]}
            to={[out * 3.6, up * 3.6 + 0.1, out * 3.6]}
            lookFrom={[0, 0, 0]}
            lookTo={at}
            duration={7}
          />
        </>
      );
    }


    case "nightsky":
      return (
        <>
          <NightSkyDome onSelect={onSky} starCount={skyStars} {...(selectedSky ? { selected: selectedSky } : {})} />
          <OrbitLook radius={26} height={16} speed={0.012} />
        </>
      );

    case "missions":
      return (
        <>
          <Starfield count={starCount / 2} radius={360} />
          <directionalLight position={[10, 6, 8]} intensity={2.6} />
          <EarthGlobe radius={2} markers={[{ lat: 13.72, lon: 80.23, label: "Sriharikota" }]} />
          <MissionTrajectory destination={mission.destination} progress={missionProgress} />
          <OrbitLook radius={24} height={7} speed={0.02} />
        </>
      );

    case "zoom":
      return (
        <>
          <Starfield count={starCount} radius={420} />
          <NebulaField quality={quality} />
          <MilkyWay highlight={false} />
          <OrbitLook radius={120} height={30} speed={0.03} />
        </>
      );

    case "final":
      return (
        <>
          <Starfield count={starCount} radius={420} />
          <NebulaField quality={quality} />
          <ShootingStars count={3} />
          <OrbitLook radius={150} height={20} speed={0.02} />
        </>
      );

    default:
      return (
        <>
          <Starfield count={starCount} radius={420} />
          <NebulaField quality={quality} />
          <CameraDolly from={[0, 4, 70]} to={[0, 6, 44]} duration={14} />
        </>
      );
  }
}

/* --------------------------------------------------------------- ISS telemetry */

function useIssTelemetry(active: boolean) {
  const [v, setV] = useState({ lat: "—", lon: "—", alt: "408 km", vel: "27,600 km/h", time: "—" });
  const t0 = useRef(Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => {
      const t = (Date.now() - t0.current) / 1000;
      const lat = 51.6 * Math.sin(t / 14.7);
      const lon = (((t * 4.05) % 360) + 180) % 360 - 180;
      setV({
        lat: `${lat.toFixed(2)}° ${lat >= 0 ? "N" : "S"}`,
        lon: `${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? "E" : "W"}`,
        alt: `${(408 + Math.sin(t / 9) * 3).toFixed(1)} km`,
        vel: `${(27580 + Math.cos(t / 11) * 20).toFixed(0)} km/h`,
        time: new Date().toUTCString().replace("GMT", "UTC"),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [active]);
  return v;
}
