const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");
const skemaGelap = window.matchMedia("(prefers-color-scheme: dark)");

const UKURAN_SPRITE = 64;
const RADIUS_POINTER = 150;

const PALET = {
  terang: {
    utama: "31, 94, 255",
    aksen: "22, 163, 106",
    lembut: "86, 98, 122",
  },
  gelap: {
    utama: "232, 238, 249",
    aksen: "108, 149, 255",
    lembut: "154, 168, 192",
  },
};

function buatSprite(rgb, bokeh) {
  const kanvas = document.createElement("canvas");
  kanvas.width = kanvas.height = UKURAN_SPRITE;
  const ctx = kanvas.getContext("2d");
  if (!ctx) return kanvas;

  const c = UKURAN_SPRITE / 2;
  const gradasi = ctx.createRadialGradient(c, c, 0, c, c, c);
  if (bokeh) {
    gradasi.addColorStop(0, `rgba(${rgb}, 0.5)`);
    gradasi.addColorStop(0.35, `rgba(${rgb}, 0.3)`);
    gradasi.addColorStop(0.68, `rgba(${rgb}, 0.09)`);
    gradasi.addColorStop(1, `rgba(${rgb}, 0)`);
  } else {
    gradasi.addColorStop(0, `rgba(${rgb}, 1)`);
    gradasi.addColorStop(0.46, `rgba(${rgb}, 1)`);
    gradasi.addColorStop(0.72, `rgba(${rgb}, 0.55)`);
    gradasi.addColorStop(1, `rgba(${rgb}, 0)`);
  }
  ctx.fillStyle = gradasi;
  ctx.fillRect(0, 0, UKURAN_SPRITE, UKURAN_SPRITE);
  return kanvas;
}

function buatSemuaSprite() {
  const hasil = {};
  for (const [nama, warna] of Object.entries(PALET)) {
    hasil[nama] = {};
    for (const [keluarga, rgb] of Object.entries(warna)) {
      hasil[nama][keluarga] = {
        titik: buatSprite(rgb, false),
        bokeh: buatSprite(rgb, true),
      };
    }
  }
  return hasil;
}

function acak(min, maks) {
  return min + Math.random() * (maks - min);
}

function buatPartikel(lebar, tinggi) {
  const jumlah = Math.min(
    220,
    Math.max(28, Math.round((lebar * tinggi) / 8000)),
  );
  const daftar = [];

  for (let i = 0; i < jumlah; i++) {
    const undian = Math.random();
    let jenis;
    let radius;
    let alfa;

    if (undian < 0.72) {
      jenis = "kecil";
      radius = acak(0.8, 2);
      alfa = acak(0.36, 0.72);
    } else if (undian < 0.92) {
      jenis = "sedang";
      radius = acak(2, 3.8);
      alfa = acak(0.22, 0.46);
    } else {
      jenis = "bokeh";
      radius = acak(5.5, 12);
      alfa = acak(0.1, 0.22);
    }

    const warna =
      Math.random() < 0.8
        ? "utama"
        : Math.random() < 0.5
          ? "aksen"
          : "lembut";

    const kedalaman = acak(0.35, 1);
    const kecepatanDasar = (7 + kedalaman * 19) * (jenis === "bokeh" ? 0.55 : 1);

    daftar.push({
      x: Math.random() * lebar,
      y: Math.random() * tinggi,
      radius,
      jenis,
      warna,
      kedalaman,
      kecepatanX: -kecepatanDasar * acak(0.12, 0.3),
      kecepatanY: kecepatanDasar,
      ayun: acak(4, 13),
      ayunF: acak(0.25, 0.65),
      fase: Math.random() * Math.PI * 2,
      alfa,
      dorongX: 0,
      dorongY: 0,
    });
  }
  return daftar;
}

export function initParticles() {
  const kanvas = document.getElementById("particle-canvas");
  if (!kanvas) return;

  const ctx = kanvas.getContext("2d");
  if (!ctx) {
    kanvas.hidden = true;
    return;
  }

  const sprite = buatSemuaSprite();

  let lebar = 0;
  let tinggi = 0;
  let rasio = 1;
  let daftar = [];
  let idFrame = 0;
  let berjalan = false;
  let waktuTerakhir = 0;
  let waktu = 0;
  let pudar = 0;

  const pointer = {
    ada: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    terakhir: 0,
  };

  const paletAktif = () => (skemaGelap.matches ? "gelap" : "terang");

  function aturUkuran() {
    const lebarBaru = window.innerWidth;
    const tinggiBaru = window.innerHeight;
    if (lebarBaru === lebar && tinggiBaru === tinggi) return;

    lebar = lebarBaru;
    tinggi = tinggiBaru;
    rasio = Math.min(1.5, window.devicePixelRatio || 1);
    kanvas.width = Math.round(lebar * rasio);
    kanvas.height = Math.round(tinggi * rasio);
    ctx.setTransform(rasio, 0, 0, rasio, 0, 0);
    daftar = buatPartikel(lebar, tinggi);
    pudar = 0;
  }

  function gambar(sekarang) {
    if (!berjalan) return;
    idFrame = requestAnimationFrame(gambar);

    const dt = Math.min(0.05, (sekarang - waktuTerakhir) / 1000 || 0);
    waktuTerakhir = sekarang;
    waktu += dt;
    pudar = Math.min(1, pudar + dt / 1.2);

    const redamPointer = Math.exp(-dt / 0.16);
    pointer.vx *= redamPointer;
    pointer.vy *= redamPointer;

    const kecepatanPointer = Math.hypot(pointer.vx, pointer.vy);
    const pointerBerguna = pointer.ada && kecepatanPointer > 24;
    const redamDorong = Math.exp(-dt / 0.42);

    ctx.clearRect(0, 0, lebar, tinggi);
    ctx.globalAlpha = pudar;

    const setWarna = sprite[paletAktif()];

    for (const p of daftar) {
      if (pointerBerguna) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const jarak = Math.hypot(dx, dy);
        if (jarak > 0.01 && jarak < RADIUS_POINTER) {
          const kekuatan = (1 - jarak / RADIUS_POINTER) ** 2;
          const arahX = dx / jarak;
          const arahY = dy / jarak;
          const guncang = dt * 5.2 * kekuatan;
          p.dorongX += (pointer.vx * 0.55 + arahX * 46) * guncang;
          p.dorongY += (pointer.vy * 0.55 + arahY * 46) * guncang;
        }
      }

      p.dorongX *= redamDorong;
      p.dorongY *= redamDorong;

      const batasDorong = 150;
      p.dorongX = Math.max(-batasDorong, Math.min(batasDorong, p.dorongX));
      p.dorongY = Math.max(-batasDorong, Math.min(batasDorong, p.dorongY));

      p.x += (p.kecepatanX + p.dorongX) * dt;
      p.y += (p.kecepatanY + p.dorongY) * dt;

      const tepi = p.radius + 28;
      if (p.y > tinggi + tepi) {
        p.y = -tepi;
        p.x = Math.random() * lebar;
        p.dorongX = p.dorongY = 0;
      } else if (p.y < -tepi) {
        p.y = tinggi + tepi;
      }
      if (p.x > lebar + tepi) p.x = -tepi;
      else if (p.x < -tepi) p.x = lebar + tepi;

      const goyang =
        Math.sin(waktu * p.ayunF + p.fase) * p.ayun * p.kedalaman;
      const goyangY =
        Math.cos(waktu * p.ayunF * 0.7 + p.fase) *
        p.ayun *
        0.35 *
        p.kedalaman;
      const x = p.x + goyang;
      const y = p.y + goyangY;

      const keluarga = setWarna[p.warna];
      const bokeh = p.jenis === "bokeh";
      const gambarSprite = bokeh ? keluarga.bokeh : keluarga.titik;
      const ukuran = bokeh ? p.radius * 2.4 : p.radius * 4;

      ctx.globalAlpha = pudar * p.alfa;
      ctx.drawImage(
        gambarSprite,
        x - ukuran / 2,
        y - ukuran / 2,
        ukuran,
        ukuran,
      );
    }

    ctx.globalAlpha = 1;
  }

  function mulai() {
    if (berjalan || kurangiGerak.matches || document.hidden) return;
    kanvas.hidden = false;
    aturUkuran();
    berjalan = true;
    waktuTerakhir = performance.now();
    idFrame = requestAnimationFrame(gambar);
  }

  function berhenti() {
    berjalan = false;
    if (idFrame) cancelAnimationFrame(idFrame);
    idFrame = 0;
    ctx.clearRect(0, 0, lebar, tinggi);
  }

  window.addEventListener("resize", () => {
    if (kurangiGerak.matches) return;
    aturUkuran();
  });

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "touch") return;
      const sekarang = performance.now();
      if (pointer.terakhir > 0) {
        const selang = Math.max(8, sekarang - pointer.terakhir);
        const vx = ((e.clientX - pointer.x) / selang) * 1000;
        const vy = ((e.clientY - pointer.y) / selang) * 1000;
        pointer.vx = pointer.vx * 0.45 + vx * 0.55;
        pointer.vy = pointer.vy * 0.45 + vy * 0.55;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.terakhir = sekarang;
      pointer.ada = true;
    },
    { passive: true },
  );

  window.addEventListener(
    "pointerout",
    (e) => {
      if (!e.relatedTarget) pointer.ada = false;
    },
    { passive: true },
  );

  window.addEventListener("blur", () => {
    pointer.ada = false;
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) berhenti();
    else mulai();
  });

  kurangiGerak.addEventListener("change", () => {
    if (kurangiGerak.matches) berhenti();
    else mulai();
  });

  if (kurangiGerak.matches) {
    kanvas.hidden = true;
    return;
  }

  kanvas.hidden = false;
  mulai();
}
