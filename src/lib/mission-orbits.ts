/* Real-world orbital parameters for India's missions, used to draw ground tracks
   on the Google satellite map. Values are published mission figures. */

export type LaunchSite = { name: string; lat: number; lon: number };

export const SDSC_SHAR: LaunchSite = { name: "Satish Dhawan Space Centre, Sriharikota", lat: 13.733, lon: 80.235 };
export const KAPUSTIN_YAR: LaunchSite = { name: "Kapustin Yar, USSR", lat: 48.577, lon: 46.295 };

export type MissionOrbit = {
  site: LaunchSite;
  inclination: number; // degrees
  altitudeKm: number; // mean altitude of the parked/operational orbit
  periodMin: number; // orbital period in minutes
  /** revolutions of ground track to draw */
  revs: number;
  /** escape leg drawn beyond Earth orbit, if the mission left Earth */
  escape?: { label: string; bearing: number; note: string };
  ascentAzimuth: number; // launch azimuth in degrees from north
  notes: string;
};

export const MISSION_ORBITS: Record<string, MissionOrbit> = {
  aryabhata: {
    site: KAPUSTIN_YAR,
    inclination: 50.7,
    altitudeKm: 594,
    periodMin: 96.3,
    revs: 2.2,
    ascentAzimuth: 40,
    notes: "563 × 619 km orbit at 50.7°, launched from Kapustin Yar in April 1975.",
  },
  slv: {
    site: SDSC_SHAR,
    inclination: 44.7,
    altitudeKm: 400,
    periodMin: 92.6,
    revs: 2,
    ascentAzimuth: 105,
    notes: "Rohini RS-1: 305 × 919 km at 44.7°, India's first indigenous orbital launch.",
  },
  pslv: {
    site: SDSC_SHAR,
    inclination: 97.4,
    altitudeKm: 630,
    periodMin: 97.2,
    revs: 2.4,
    ascentAzimuth: 140,
    notes: "Sun-synchronous polar orbit at 97.4° — the classic PSLV dog-leg over the Bay of Bengal.",
  },
  gslv: {
    site: SDSC_SHAR,
    inclination: 19.4,
    altitudeKm: 500,
    periodMin: 94.6,
    revs: 2,
    ascentAzimuth: 102,
    escape: { label: "GTO → 35,786 km GEO", bearing: 100, note: "Geostationary transfer orbit raised over successive apogee burns." },
    notes: "Cryogenic upper stage injects into a 19.4° geostationary transfer orbit.",
  },
  chandrayaan: {
    site: SDSC_SHAR,
    inclination: 21.4,
    altitudeKm: 179,
    periodMin: 88.4,
    revs: 2.6,
    ascentAzimuth: 105,
    escape: { label: "Trans-lunar injection → Moon", bearing: 96, note: "Five Earth-bound raising burns, then TLI and lunar orbit insertion." },
    notes: "LVM3-M4 placed Chandrayaan-3 in a 170 × 36,500 km orbit at 21.4°.",
  },
  mangalyaan: {
    site: SDSC_SHAR,
    inclination: 19.2,
    altitudeKm: 250,
    periodMin: 89.5,
    revs: 3,
    ascentAzimuth: 103,
    escape: { label: "Trans-Mars injection → Mars", bearing: 92, note: "Six perigee burns over 25 days, then a 300-day cruise to Mars." },
    notes: "PSLV-C25 parked MOM at 250 × 23,500 km before six perigee-raising burns.",
  },
  adityal1: {
    site: SDSC_SHAR,
    inclination: 19.2,
    altitudeKm: 235,
    periodMin: 89.3,
    revs: 2.4,
    ascentAzimuth: 103,
    escape: { label: "Cruise → Sun–Earth L1", bearing: 80, note: "Trans-Lagrangian insertion, then 110 days out to a halo orbit 1.5 million km sunward." },
    notes: "PSLV-C57 injected Aditya-L1 into a 235 × 19,500 km orbit.",
  },
  gaganyaan: {
    site: SDSC_SHAR,
    inclination: 51.6,
    altitudeKm: 400,
    periodMin: 92.6,
    revs: 2,
    ascentAzimuth: 95,
    notes: "Planned crewed orbit near 400 km at 51.6°, with splashdown in the Bay of Bengal / Arabian Sea.",
  },
};

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;
const EARTH_ROT_DEG_PER_MIN = 360 / 1436.07; // sidereal day

/** Great-circle ground track of a circular orbit, corrected for Earth's rotation. */
export function groundTrack(orbit: MissionOrbit, steps = 420): { lat: number; lng: number }[] {
  const i = orbit.inclination * D2R;
  const site = orbit.site;
  const points: { lat: number; lng: number }[] = [];
  const total = orbit.revs * 2 * Math.PI;

  // Argument along the orbit is measured from the ascending node; start it so the
  // track passes over the launch site.
  const startArg = Math.asin(Math.min(1, Math.max(-1, Math.sin(site.lat * D2R) / Math.sin(i) || 0)));

  for (let s = 0; s <= steps; s++) {
    const arg = startArg + (total * s) / steps;
    const lat = Math.asin(Math.sin(i) * Math.sin(arg)) * R2D;
    let dLon = Math.atan2(Math.cos(i) * Math.sin(arg), Math.cos(arg)) * R2D;
    const dLon0 = Math.atan2(Math.cos(i) * Math.sin(startArg), Math.cos(startArg)) * R2D;
    const minutes = ((arg - startArg) / (2 * Math.PI)) * orbit.periodMin;
    dLon = dLon - dLon0 - minutes * EARTH_ROT_DEG_PER_MIN;
    let lng = site.lon + dLon;
    lng = ((((lng + 180) % 360) + 360) % 360) - 180;
    points.push({ lat, lng });
  }
  return points;
}

/** Short powered-ascent leg from the pad on the launch azimuth. */
export function ascentTrack(orbit: MissionOrbit, steps = 40): { lat: number; lng: number }[] {
  const brg = orbit.ascentAzimuth * D2R;
  const out: { lat: number; lng: number }[] = [];
  const arcMax = 0.36; // ~2300 km downrange
  for (let s = 0; s <= steps; s++) {
    const d = (arcMax * s) / steps;
    const lat1 = orbit.site.lat * D2R;
    const lon1 = orbit.site.lon * D2R;
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brg));
    const lon2 = lon1 + Math.atan2(Math.sin(brg) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
    out.push({ lat: lat2 * R2D, lng: ((((lon2 * R2D + 180) % 360) + 360) % 360) - 180 });
  }
  return out;
}
