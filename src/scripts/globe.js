import {
  geoContains,
  geoDistance,
  geoGraticule,
  geoInterpolate,
  geoOrthographic,
  geoPath,
} from "d3-geo";
import { feature } from "topojson-client";
import landTopo from "world-atlas/land-110m.json";

const land = feature(landTopo, landTopo.objects.land);
const graticule = geoGraticule().step([20, 20])();

// Hub jaringan: [nama, bujur, lintang, utama]
const HUBS = [
  ["samarinda", 117.15, -0.5, true],
  ["jakarta", 106.85, -6.21, true],
  ["surabaya", 112.75, -7.26, false],
  ["makassar", 119.43, -5.14, false],
  ["medan", 98.67, 3.59, false],
  ["denpasar", 115.22, -8.65, false],
  ["jayapura", 140.72, -2.53, false],
  ["singapore", 103.82, 1.35, true],
  ["kuala-lumpur", 101.69, 3.14, false],
  ["bangkok", 100.5, 13.75, false],
  ["hanoi", 105.85, 21.03, false],
  ["ho-chi-minh", 106.63, 10.82, false],
  ["manila", 120.98, 14.6, false],
  ["hong-kong", 114.17, 22.32, true],
  ["shanghai", 121.47, 31.23, true],
  ["beijing", 116.4, 39.9, false],
  ["seoul", 126.98, 37.57, false],
  ["tokyo", 139.69, 35.68, true],
  ["osaka", 135.5, 34.69, false],
  ["taipei", 121.57, 25.03, false],
  ["sydney", 151.21, -33.87, true],
  ["melbourne", 144.96, -37.81, false],
  ["perth", 115.86, -31.95, false],
  ["auckland", 174.76, -36.85, false],
  ["mumbai", 72.88, 19.08, true],
  ["delhi", 77.21, 28.61, false],
  ["karachi", 67.01, 24.86, false],
  ["dhaka", 90.41, 23.81, false],
  ["colombo", 79.86, 6.93, false],
  ["dubai", 55.27, 25.2, true],
  ["riyadh", 46.68, 24.71, false],
  ["tehran", 51.39, 35.69, false],
  ["istanbul", 28.98, 41.01, true],
  ["moscow", 37.62, 55.76, false],
  ["cairo", 31.24, 30.04, true],
  ["nairobi", 36.82, -1.29, false],
  ["lagos", 3.38, 6.52, false],
  ["johannesburg", 28.05, -26.2, true],
  ["london", -0.13, 51.51, true],
  ["paris", 2.35, 48.86, false],
  ["frankfurt", 8.68, 50.11, true],
  ["amsterdam", 4.9, 52.37, false],
  ["madrid", -3.7, 40.42, false],
  ["stockholm", 18.07, 59.33, false],
  ["rome", 12.5, 41.9, false],
  ["new-york", -74.01, 40.71, true],
  ["chicago", -87.63, 41.88, false],
  ["dallas", -96.8, 32.78, false],
  ["los-angeles", -118.24, 34.05, false],
  ["san-francisco", -122.42, 37.77, true],
  ["seattle", -122.33, 47.61, false],
  ["toronto", -79.38, 43.65, false],
  ["mexico-city", -99.13, 19.43, true],
  ["bogota", -74.07, 4.71, false],
  ["lima", -77.04, -12.05, false],
  ["sao-paulo", -46.63, -23.55, true],
  ["buenos-aires", -58.38, -34.6, false],
  ["santiago", -70.67, -33.45, false],
  ["casablanca", -7.59, 33.57, false],
  ["addis-ababa", 38.75, 9.03, false],
].map(([name, lon, lat, major]) => ({
  name,
  lon,
  lat,
  major,
  point: [lon, lat],
}));

const hubIndex = new Map(HUBS.map((hub, i) => [hub.name, i]));

const KEY_ROUTES = [
  ["samarinda", "jakarta"],
  ["samarinda", "surabaya"],
  ["samarinda", "makassar"],
  ["samarinda", "singapore"],
  ["samarinda", "tokyo"],
  ["samarinda", "sydney"],
  ["jakarta", "singapore"],
  ["jakarta", "perth"],
  ["jakarta", "dubai"],
  ["jakarta", "tokyo"],
  ["jakarta", "frankfurt"],
  ["jakarta", "hong-kong"],
  ["surabaya", "denpasar"],
  ["makassar", "jayapura"],
  ["medan", "kuala-lumpur"],
  ["singapore", "hong-kong"],
  ["singapore", "tokyo"],
  ["singapore", "sydney"],
  ["singapore", "mumbai"],
  ["singapore", "dubai"],
  ["hong-kong", "tokyo"],
  ["hong-kong", "san-francisco"],
  ["tokyo", "san-francisco"],
  ["tokyo", "los-angeles"],
  ["tokyo", "sydney"],
  ["sydney", "auckland"],
  ["sydney", "los-angeles"],
  ["perth", "singapore"],
  ["mumbai", "dubai"],
  ["dubai", "london"],
  ["dubai", "frankfurt"],
  ["dubai", "johannesburg"],
  ["london", "new-york"],
  ["london", "frankfurt"],
  ["london", "lagos"],
  ["london", "johannesburg"],
  ["paris", "new-york"],
  ["frankfurt", "new-york"],
  ["frankfurt", "mumbai"],
  ["new-york", "chicago"],
  ["new-york", "los-angeles"],
  ["chicago", "san-francisco"],
  ["san-francisco", "tokyo"],
  ["mexico-city", "los-angeles"],
  ["mexico-city", "bogota"],
  ["bogota", "sao-paulo"],
  ["sao-paulo", "london"],
  ["sao-paulo", "buenos-aires"],
  ["buenos-aires", "santiago"],
  ["cairo", "istanbul"],
  ["cairo", "nairobi"],
  ["cairo", "johannesburg"],
  ["lagos", "nairobi"],
  ["nairobi", "mumbai"],
  ["istanbul", "frankfurt"],
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildRoutes() {
  const routes = [];
  const seen = new Set();

  function add(a, b) {
    if (a === b) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(key)) return;
    const pa = HUBS[a].point;
    const pb = HUBS[b].point;
    const distance = geoDistance(pa, pb);
    if (distance < 0.14 || distance > 2.45) return;
    seen.add(key);
    const interpolate = geoInterpolate(pa, pb);
    const steps = Math.max(20, Math.round(distance * 46));
    const coords = Array.from({ length: steps + 1 }, (_, i) =>
      interpolate(i / steps),
    );
    routes.push({ coords, distance, interpolate, steps });
  }

  for (const [from, to] of KEY_ROUTES) {
    const a = hubIndex.get(from);
    const b = hubIndex.get(to);
    if (a !== undefined && b !== undefined) add(a, b);
  }

  // Tambahan rute deterministik agar jaringan terasa padat.
  const random = mulberry32(20261231);
  for (let i = 0; i < HUBS.length; i++) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const j = Math.floor(random() * HUBS.length);
      const before = routes.length;
      add(i, j);
      if (routes.length === before) {
        // coba kandidat lain kalau jaraknya terlalu dekat/jauh
        for (let k = 0; k < 3; k++) {
          add(i, Math.floor(random() * HUBS.length));
          if (routes.length > before) break;
        }
      }
    }
  }

  return routes;
}

function buildLandMesh() {
  const random = mulberry32(987654321);
  const points = [];
  let guard = 0;
  while (points.length < 150 && guard < 30000) {
    guard++;
    const lon = random() * 360 - 180;
    const lat = (Math.asin(random() * 2 - 1) * 180) / Math.PI;
    if (Math.abs(lat) > 80) continue;
    const point = [lon, lat];
    if (geoContains(land, point)) points.push(point);
  }

  const chords = [];
  const steps = 14;
  const pushChord = (a, b) => {
    if (!a || !b) return;
    const interpolate = geoInterpolate(a, b);
    chords.push(
      Array.from({ length: steps + 1 }, (_, i) => interpolate(i / steps)),
    );
  };

  for (let i = 0; i < points.length; i++) {
    const next = points[(i + 1 + Math.floor(random() * 4)) % points.length];
    pushChord(points[i], next);
    if (i % 3 === 0) {
      const far = points[Math.floor(random() * points.length)];
      pushChord(points[i], far);
    }
  }

  return { type: "MultiLineString", coordinates: chords };
}

const routes = buildRoutes();
const routesGeo = {
  type: "MultiLineString",
  coordinates: routes.map((route) => route.coords),
};
const landMesh = buildLandMesh();

const ACTIVE_CANDIDATES = routes
  .map((route, index) => ({ route, index }))
  .filter(({ route }) => route.distance > 0.55)
  .sort((a, b) => b.route.distance - a.route.distance);
const ACTIVE_STRIDE = Math.max(1, Math.floor(ACTIVE_CANDIDATES.length / 16));
const activeRoutes = ACTIVE_CANDIDATES.filter(
  (_, position) => position % ACTIVE_STRIDE === 0,
)
  .slice(0, 16)
  .map(({ route }, order) => ({ route, order }));

const CYCLE = 12;
const GROW = 2.6;
const HOLD = 3.2;
const FADE = 1.3;

function easeInOut(x) {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function parseRgb(value, fallback) {
  const parts = String(value || "")
    .trim()
    .split(/\s+/)
    .map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return parts;
  }
  return fallback;
}

let activeInstance = null;

export function initGlobe() {
  const host = document.getElementById("hero-globe");
  const canvas = document.getElementById("globe-canvas");
  if (!host || !canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const hero = host.closest(".hero") || host;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkMode = window.matchMedia("(prefers-color-scheme: dark)");

  const projection = geoOrthographic().clipAngle(90).precision(0.35);
  const path = geoPath(projection, ctx);

  let line = [242, 237, 228];
  let accent = [108, 149, 255];
  let width = 0;
  let height = 0;
  let radius = 0;
  let dpr = 1;
  let raf = 0;
  let lastTs = 0;
  let clock = 0;
  let onScreen = true;

  const rgba = (rgb, alpha) =>
    `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;

  function readPalette() {
    const styles = getComputedStyle(hero);
    line = parseRgb(styles.getPropertyValue("--globe-line"), [232, 238, 249]);
    accent = parseRgb(styles.getPropertyValue("--globe-accent"), [
      108, 149, 255,
    ]);
  }

  function resize() {
    const rect = host.getBoundingClientRect();
    const size = Math.max(0, Math.min(rect.width, rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!size) return false;
    if (width === size && height === size && dpr === nextDpr) return false;
    width = size;
    height = size;
    radius = size * 0.452;
    dpr = nextDpr;
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    projection
      .translate([width / 2, height / 2])
      .scale(radius)
      .clipAngle(90);
    return true;
  }

  function stroke(geometry, color, lineWidth) {
    ctx.beginPath();
    path(geometry);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  function draw(t) {
    if (!width || !height) return;
    const reduced = reducedMotion.matches;
    const time = reduced ? 0 : t;

    const longitude = 112 + time * 3.4;
    const latitude = -4 + Math.sin(time * 0.18) * 1.6;
    const roll = -14;

    projection.rotate([-longitude, -latitude, -roll]);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Graticule tipis di belakang daratan.
    stroke(graticule, rgba(line, 0.07), 0.6);

    // Daratan: isi sangat tipis supaya massa benua terbaca.
    ctx.beginPath();
    path(land);
    ctx.fillStyle = rgba(line, 0.035);
    ctx.fill();

    // Rute dasar (samar) di seluruh permukaan bola.
    stroke(routesGeo, rgba(line, 0.16), 0.62);

    // Mesh jaringan padat, di-clip hanya di dalam daratan.
    ctx.save();
    ctx.beginPath();
    path(land);
    ctx.clip();
    stroke(landMesh, rgba(line, 0.24), 0.55);
    ctx.restore();

    // Garis pantai dan lingkaran bola.
    stroke(land, rgba(line, 0.82), 1.1);
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, radius, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(line, 0.72);
    ctx.lineWidth = 1.05;
    ctx.stroke();

    const center = [longitude, latitude];
    const inFront = (point) =>
      geoDistance(point, center) < Math.PI / 2 - 0.01;

    // Titik hub + cincin pulsa untuk hub utama.
    HUBS.forEach((hub, index) => {
      if (!inFront(hub.point)) return;
      const projected = projection(hub.point);
      if (!projected) return;
      const [x, y] = projected;

      if (hub.major) {
        const phase = (time * 0.32 + index * 0.137) % 1;
        const ringRadius = 3 + phase * 10;
        ctx.beginPath();
        ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(accent, (1 - phase) * 0.5);
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(x, y, hub.major ? 1.9 : 1.2, 0, Math.PI * 2);
      ctx.fillStyle = rgba(accent, hub.major ? 0.95 : 0.7);
      ctx.fill();
    });

    // Arc aktif yang tumbuh, bertahan sebentar, lalu memudar.
    activeRoutes.forEach(({ route, order }) => {
      const reducedAlpha = 0.62;
      if (reduced) {
        if (order > 6) return;
        stroke(
          { type: "LineString", coordinates: route.coords },
          rgba(accent, reducedAlpha),
          1.15,
        );
        return;
      }

      const offset = (order * 2.9 + ((order * 37) % 11) * 0.23) % CYCLE;
      const local = (((time + offset) % CYCLE) + CYCLE) % CYCLE;
      if (local > GROW + HOLD + FADE) return;

      let progress;
      let alpha;
      if (local < GROW) {
        progress = easeInOut(local / GROW);
        alpha = 1;
      } else if (local < GROW + HOLD) {
        progress = 1;
        alpha = 1 - 0.3 * ((local - GROW) / HOLD);
      } else {
        progress = 1;
        alpha = 0.7 * (1 - (local - GROW - HOLD) / FADE);
      }

      const lastIndex = Math.min(
        route.coords.length - 1,
        Math.max(1, Math.round(progress * (route.coords.length - 1))),
      );
      const partial = route.coords.slice(0, lastIndex + 1);

      ctx.save();
      ctx.shadowColor = rgba(accent, 0.75 * alpha);
      ctx.shadowBlur = 7;
      stroke(
        { type: "LineString", coordinates: partial },
        rgba(accent, alpha),
        1.28,
      );
      ctx.restore();

      if (local < GROW + 0.35) {
        const tip = route.coords[lastIndex];
        if (inFront(tip)) {
          const projectedTip = projection(tip);
          if (projectedTip) {
            ctx.save();
            ctx.shadowColor = rgba(accent, 0.9);
            ctx.shadowBlur = 9;
            ctx.beginPath();
            ctx.arc(projectedTip[0], projectedTip[1], 2.5, 0, Math.PI * 2);
            ctx.fillStyle = rgba(accent, 0.98);
            ctx.fill();
            ctx.restore();
          }
        }
      }
    });
  }

  function tick(ts) {
    raf = 0;
    if (!onScreen || document.hidden || reducedMotion.matches) {
      lastTs = 0;
      return;
    }
    if (lastTs) clock += Math.min(ts - lastTs, 100);
    lastTs = ts;
    draw(clock / 1000);
    raf = requestAnimationFrame(tick);
  }

  function play() {
    if (raf || reducedMotion.matches) return;
    lastTs = 0;
    raf = requestAnimationFrame(tick);
  }

  function pause() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    lastTs = 0;
  }

  function syncLoop() {
    if (!onScreen || document.hidden || reducedMotion.matches) {
      pause();
    } else {
      play();
    }
  }

  function redraw() {
    readPalette();
    resize();
    draw(clock / 1000);
  }

  readPalette();
  resize();
  draw(0);
  syncLoop();

  const resizeObserver = new ResizeObserver(() => {
    resize();
    draw(clock / 1000);
  });
  resizeObserver.observe(host);

  const intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      syncLoop();
    },
    { threshold: 0.05 },
  );
  intersectionObserver.observe(host);

  const onVisibility = () => syncLoop();
  document.addEventListener("visibilitychange", onVisibility);

  const onReducedChange = () => {
    if (reducedMotion.matches) {
      pause();
      draw(0);
    } else {
      syncLoop();
    }
  };
  reducedMotion.addEventListener("change", onReducedChange);
  darkMode.addEventListener("change", redraw);

  activeInstance?.dispose?.();
  activeInstance = {
    dispose() {
      pause();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onReducedChange);
      darkMode.removeEventListener("change", redraw);
    },
  };
}
