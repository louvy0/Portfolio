const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");

// Monogram "MH" sebagai poligon 2D (sumbu y ke atas), lalu diekstrusi.
const POLI_M = [
  [0, 0],
  [0.34, 0],
  [0.34, 0.82],
  [0.5, 0.45],
  [0.66, 0.82],
  [0.66, 0],
  [1, 0],
  [1, 1.3],
  [0.72, 1.3],
  [0.5, 0.85],
  [0.28, 1.3],
  [0, 1.3],
];

const POLI_H = [
  [0, 0],
  [0.28, 0],
  [0.28, 0.51],
  [0.72, 0.51],
  [0.72, 0],
  [1, 0],
  [1, 1.3],
  [0.72, 1.3],
  [0.72, 0.79],
  [0.28, 0.79],
  [0.28, 1.3],
  [0, 1.3],
];

const KEDALAMAN = 0.36;
const FOKUS = 4.2;
const YAW_DASAR = -0.4;
const PITCH_DASAR = 0.14;
const KECEPATAN_PUTAR = 0.55;

// Palet disamakan dengan tema navy loading screen.
const PALET = {
  depanA: [128, 168, 255],
  depanB: [64, 208, 146],
  sampingA: [36, 82, 205],
  sampingB: [14, 126, 88],
  kilau: "rgba(255, 255, 255, 0.72)",
};

const LAMPU = (() => {
  const v = { x: -0.35, y: 0.65, z: 0.68 };
  const panjang = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / panjang, y: v.y / panjang, z: v.z / panjang };
})();

function buatWajah() {
  const daftar = [];

  const tambahPoli = (poli, offsetX) => {
    let titik = poli.map(([x, y]) => ({ x: x + offsetX, y: y - 0.65 }));

    let luas = 0;
    for (let i = 0; i < titik.length; i++) {
      const a = titik[i];
      const b = titik[(i + 1) % titik.length];
      luas += a.x * b.y - b.x * a.y;
    }
    if (luas < 0) titik = [...titik].reverse();

    const zDepan = KEDALAMAN / 2;
    const zBelakang = -KEDALAMAN / 2;

    daftar.push({
      jenis: "depan",
      normal: { x: 0, y: 0, z: 1 },
      titik: titik.map((p) => ({ ...p, z: zDepan })),
    });
    daftar.push({
      jenis: "belakang",
      normal: { x: 0, y: 0, z: -1 },
      titik: [...titik].reverse().map((p) => ({ ...p, z: zBelakang })),
    });

    for (let i = 0; i < titik.length; i++) {
      const a = titik[i];
      const b = titik[(i + 1) % titik.length];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const panjang = Math.hypot(dx, dy) || 1;
      const nx = dy / panjang;
      const ny = -dx / panjang;
      daftar.push({
        jenis: "samping",
        normal: { x: nx, y: ny, z: 0 },
        nxAsli: nx,
        titik: [
          { x: a.x, y: a.y, z: zDepan },
          { x: b.x, y: b.y, z: zDepan },
          { x: b.x, y: b.y, z: zBelakang },
          { x: a.x, y: a.y, z: zBelakang },
        ],
      });
    }
  };

  tambahPoli(POLI_M, -1.08);
  tambahPoli(POLI_H, 0.08);
  return daftar;
}

const WAJAH = buatWajah();

function rotasi(x, y, z, cosY, sinY, cosX, sinX) {
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;
  return { x: x1, y: y2, z: z2 };
}

function warnai(warna, faktor) {
  return [
    Math.min(255, Math.max(0, Math.round(warna[0] * faktor))),
    Math.min(255, Math.max(0, Math.round(warna[1] * faktor))),
    Math.min(255, Math.max(0, Math.round(warna[2] * faktor))),
  ];
}

function campurWarna(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function keRgb(warna) {
  return `rgb(${warna[0]}, ${warna[1]}, ${warna[2]})`;
}

export function initLogo3D(canvas, { interaktif = true } = {}) {
  if (!canvas) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  let lebar = 0;
  let tinggi = 0;
  let dpr = 1;
  let idFrame = 0;
  let berjalan = false;
  let hancur = false;
  let waktuTerakhir = 0;
  let waktu = 0;

  let yaw = YAW_DASAR;
  let pitch = PITCH_DASAR;
  let pointerYaw = 0;
  let pointerPitch = 0;

  function aturUkuran() {
    // Ukuran layout (bukan hasil transform) agar kanvas tetap tajam saat diperkecil/diperbesar.
    const lebarBaru = canvas.clientWidth;
    const tinggiBaru = canvas.clientHeight;
    if (!lebarBaru || !tinggiBaru) return false;
    const dprBaru = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(lebarBaru * dprBaru));
    const h = Math.max(1, Math.round(tinggiBaru * dprBaru));

    const berubah =
      lebarBaru !== lebar || tinggiBaru !== tinggi || dprBaru !== dpr;
    lebar = lebarBaru;
    tinggi = tinggiBaru;
    dpr = dprBaru;

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return berubah;
  }

  function render() {
    if (!lebar || !tinggi) return;

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosX = Math.cos(pitch);
    const sinX = Math.sin(pitch);
    const pal = PALET;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, lebar, tinggi);
    ctx.lineJoin = "round";

    const cx = lebar / 2;
    const cy = tinggi / 2;
    const skala = Math.min(lebar / 2.65, tinggi / 1.72);

    const siap = [];

    for (const f of WAJAH) {
      const n = rotasi(
        f.normal.x,
        f.normal.y,
        f.normal.z,
        cosY,
        sinY,
        cosX,
        sinX,
      );

      let cxr = 0;
      let cyr = 0;
      let czr = 0;
      let zTotal = 0;
      const proyeksi = [];

      for (const p of f.titik) {
        const r = rotasi(p.x, p.y, p.z, cosY, sinY, cosX, sinX);
        cxr += r.x;
        cyr += r.y;
        czr += r.z;
        zTotal += r.z;
        const perspektif = FOKUS / (FOKUS - r.z);
        proyeksi.push({
          x: cx + r.x * skala * perspektif,
          y: cy - r.y * skala * perspektif,
        });
      }

      const jumlah = f.titik.length;
      cxr /= jumlah;
      cyr /= jumlah;
      czr /= jumlah;

      // Uji hadap kamera dari titik pusat wajah.
      const keKameraX = -cxr;
      const keKameraY = -cyr;
      const keKameraZ = FOKUS - czr;
      const hadap =
        n.x * keKameraX + n.y * keKameraY + n.z * keKameraZ;
      if (hadap <= 0) continue;

      const terang = Math.max(
        0,
        n.x * LAMPU.x + n.y * LAMPU.y + n.z * LAMPU.z,
      );

      siap.push({
        f,
        proyeksi,
        terang,
        z: zTotal / jumlah,
      });
    }

    siap.sort((a, b) => a.z - b.z);

    for (const item of siap) {
      const f = item.f;
      ctx.beginPath();
      for (let i = 0; i < item.proyeksi.length; i++) {
        const p = item.proyeksi[i];
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();

      if (f.jenis === "depan") {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const p of item.proyeksi) {
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        }
        const gradasi = ctx.createLinearGradient(minX, minY, maxX, maxY);
        const kilau = 0.9 + 0.2 * item.terang;
        gradasi.addColorStop(
          0,
          keRgb(warnai(pal.depanA, 1.16 * kilau)),
        );
        gradasi.addColorStop(0.52, keRgb(warnai(pal.depanA, 0.96 * kilau)));
        gradasi.addColorStop(1, keRgb(warnai(pal.depanB, 0.94 * kilau)));
        ctx.fillStyle = gradasi;
        ctx.fill();
        ctx.strokeStyle = gradasi;
        ctx.lineWidth = 0.6;
        ctx.stroke();

        ctx.strokeStyle = pal.kilau;
        ctx.lineWidth = 0.55;
        ctx.stroke();
      } else if (f.jenis === "samping") {
        const campur = f.nxAsli * 0.5 + 0.5;
        const warna = campurWarna(pal.sampingA, pal.sampingB, campur);
        const faktor = 0.56 + 0.7 * item.terang;
        ctx.fillStyle = keRgb(warnai(warna, faktor));
        ctx.fill();
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      } else {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const p of item.proyeksi) {
          if (p.x < minX) minX = p.x;
          if (p.x > maxX) maxX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.y > maxY) maxY = p.y;
        }
        const gradasi = ctx.createLinearGradient(minX, minY, maxX, maxY);
        const kilau = 0.82 + 0.22 * item.terang;
        gradasi.addColorStop(
          0,
          keRgb(warnai(pal.sampingA, 0.72 * kilau)),
        );
        gradasi.addColorStop(1, keRgb(warnai(pal.sampingB, 0.78 * kilau)));
        ctx.fillStyle = gradasi;
        ctx.fill();
        ctx.strokeStyle = gradasi;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }
  }

  function gambar(sekarang) {
    if (!berjalan) return;
    idFrame = requestAnimationFrame(gambar);

    const dt = Math.min(
      0.05,
      Math.max(0, (sekarang - waktuTerakhir) / 1000) || 0,
    );
    waktuTerakhir = sekarang;
    waktu += dt;

    // Logo berputar sendiri terus-menerus, dengan sedikit anggukan halus.
    const idlePitch = Math.sin(waktu * 1.05 + 0.8) * 0.06;
    const targetYaw =
      YAW_DASAR + waktu * KECEPATAN_PUTAR + (interaktif ? pointerYaw : 0);
    const targetPitch =
      PITCH_DASAR + idlePitch + (interaktif ? pointerPitch : 0);

    const halus = 1 - Math.exp(-dt * 6);
    yaw += (targetYaw - yaw) * halus;
    pitch += (targetPitch - pitch) * halus;

    render();
  }

  function gambarDiam() {
    yaw = YAW_DASAR;
    pitch = PITCH_DASAR;
    render();
  }

  function mulai() {
    if (hancur || berjalan || kurangiGerak.matches || document.hidden) return;
    aturUkuran();
    berjalan = true;
    waktuTerakhir = performance.now();
    idFrame = requestAnimationFrame(gambar);
  }

  function berhenti() {
    berjalan = false;
    if (idFrame) cancelAnimationFrame(idFrame);
    idFrame = 0;
  }

  function padaUbahGerak() {
    if (kurangiGerak.matches) {
      berhenti();
      gambarDiam();
    } else {
      mulai();
    }
  }

  function padaUbahVisibilitas() {
    if (document.hidden) berhenti();
    else if (!kurangiGerak.matches) mulai();
  }

  function padaPointer(e) {
    if (e.pointerType === "touch" || !lebar) return;
    const kotak = canvas.getBoundingClientRect();
    if (!kotak.width) return;
    const pusatX = kotak.left + kotak.width / 2;
    const pusatY = kotak.top + kotak.height / 2;
    const nx = Math.max(
      -1,
      Math.min(
        1,
        (e.clientX - pusatX) / Math.max(260, window.innerWidth * 0.28),
      ),
    );
    const ny = Math.max(
      -1,
      Math.min(
        1,
        (e.clientY - pusatY) / Math.max(220, window.innerHeight * 0.3),
      ),
    );
    pointerYaw = nx * 0.5;
    pointerPitch = ny * 0.35;
  }

  function padaKeluarPointer(e) {
    if (!e.relatedTarget) {
      pointerYaw = 0;
      pointerPitch = 0;
    }
  }

  function padaBlur() {
    pointerYaw = 0;
    pointerPitch = 0;
  }

  let pengamat = null;
  let padaResize = null;

  if ("ResizeObserver" in window) {
    pengamat = new ResizeObserver(() => {
      const berubah = aturUkuran();
      if ((berubah || !berjalan) && lebar && tinggi) render();
    });
    pengamat.observe(canvas);
  } else {
    padaResize = () => {
      if (aturUkuran() && lebar && tinggi) render();
    };
    window.addEventListener("resize", padaResize);
  }

  kurangiGerak.addEventListener("change", padaUbahGerak);
  document.addEventListener("visibilitychange", padaUbahVisibilitas);

  if (interaktif) {
    window.addEventListener("pointermove", padaPointer, { passive: true });
    window.addEventListener("pointerout", padaKeluarPointer, {
      passive: true,
    });
    window.addEventListener("blur", padaBlur);
  }

  aturUkuran();
  render();

  if (!kurangiGerak.matches) mulai();

  return {
    hancurkan() {
      if (hancur) return;
      hancur = true;
      berhenti();
      if (pengamat) pengamat.disconnect();
      if (padaResize) window.removeEventListener("resize", padaResize);
      kurangiGerak.removeEventListener("change", padaUbahGerak);
      document.removeEventListener("visibilitychange", padaUbahVisibilitas);
      if (interaktif) {
        window.removeEventListener("pointermove", padaPointer);
        window.removeEventListener("pointerout", padaKeluarPointer);
        window.removeEventListener("blur", padaBlur);
      }
    },
  };
}
