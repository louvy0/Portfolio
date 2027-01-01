import { initLogo3D } from "./logo3d.js";

// Satu kanvas logo 3D dipakai untuk seluruh perjalanan: tengah loading screen,
// header, lalu pojok kanan bawah. Perpindahan memakai lintasan melengkung dengan
// easing lembut agar tidak ada lompatan atau crossfade yang terlihat.
const DURASI_PINDAH = 900;
const AMBANG_BAWAH = 0.18;
const AMBANG_JEDA = 34;

function batasi(nilai, min, maks) {
  return Math.max(min, Math.min(maks, nilai));
}

// Samakan kurva gerak logo dengan transisi CSS navbar.
function buatEasing(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampelX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampelY = (t) => ((ay * t + by) * t + cy) * t;
  const turunanX = (t) => (3 * ax * t + 2 * bx) * t + cx;

  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const selisih = sampelX(t) - x;
      if (Math.abs(selisih) < 1e-5) break;
      const miring = turunanX(t);
      if (Math.abs(miring) < 1e-6) break;
      t -= selisih / miring;
    }
    return sampelY(batasi(t, 0, 1));
  };
}

const easingHalus = buatEasing(0.22, 1, 0.36, 1);

export function initFloatingLogo() {
  const host = document.getElementById("floating-logo");
  const canvas = document.getElementById("floating-logo-canvas");
  const jangkar = document.getElementById("brand-logo");
  const jangkarLoader = document.getElementById("loader-logo-anchor");
  const header = document.querySelector("header");
  if (!host || !canvas || !jangkar) return null;

  initLogo3D(canvas, { interaktif: true });
  const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");

  let mode = "header"; // "loader" | "header" | "dock"
  let siapTampil = false;
  let idAnim = 0;
  let idScroll = 0;
  let idResize = 0;

  // Keadaan yang sedang digambar di layar.
  const keadaan = { x: -999, y: 0, s: 0.3 };
  // Lintasan aktif: dari keadaan awal menuju target mode.
  let anim = null;

  function ukuranDasar() {
    // Ukuran layout host tetap (tidak terpengaruh transform), jadi kanvas selalu
    // dirender pada resolusi yang sama dan hanya diskalakan secara visual.
    return { w: host.offsetWidth || 230, h: host.offsetHeight || 170 };
  }

  function ambang() {
    return Math.max(140, window.innerHeight * AMBANG_BAWAH);
  }

  function targetMode(m) {
    const { w, h } = ukuranDasar();

    if (m === "loader") {
      const kotak = jangkarLoader?.getBoundingClientRect();
      if (kotak && kotak.width > 0 && kotak.height > 0) {
        const s = kotak.width / w;
        return {
          x: kotak.left + (kotak.width - w * s) / 2,
          y: kotak.top + (kotak.height - h * s) / 2,
          s,
        };
      }
      const lebar = batasi(window.innerWidth * 0.18, 150, 230);
      const s = lebar / w;
      return {
        x: window.innerWidth / 2 - (w * s) / 2,
        y: window.innerHeight / 2 - (h * s) / 2,
        s,
      };
    }

    if (m === "dock") {
      const layar = document.documentElement.clientWidth || window.innerWidth;
      const tepi = Math.max(16, Math.min(28, layar * 0.016));
      const lebar = batasi(layar * 0.09, 104, 148);
      const s = lebar / w;
      return {
        x: layar - w * s - tepi,
        y: window.innerHeight - h * s - tepi,
        s,
      };
    }

    const kotak = jangkar.getBoundingClientRect();
    if (!kotak.width || !kotak.height) return null;
    const s = kotak.width / w;
    return {
      x: kotak.left + (kotak.width - w * s) / 2,
      y: kotak.top + (kotak.height - h * s) / 2,
      s,
    };
  }

  function terapkan(pos = keadaan) {
    host.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0) scale(${pos.s.toFixed(4)})`;
  }

  function posisiPada(sekarang) {
    if (!anim) return { ...keadaan };
    const t = batasi((sekarang - anim.mulai) / anim.durasi, 0, 1);
    const e = easingHalus(t);

    const dx = anim.ke.x - anim.dari.x;
    const dy = anim.ke.y - anim.dari.y;
    const panjang = Math.hypot(dx, dy) || 1;
    // Sedikit lengkung ke sisi kiri arah gerak supaya lintasannya terasa
    // mengambang, bukan garis lurus kaku.
    const nx = -dy / panjang;
    const ny = dx / panjang;
    const lengkung = anim.lengkung * Math.sin(Math.PI * e) * panjang;

    return {
      x: anim.dari.x + dx * e + nx * lengkung,
      y: anim.dari.y + dy * e + ny * lengkung,
      s:
        anim.dari.s +
        (anim.ke.s - anim.dari.s) * e +
        Math.sin(Math.PI * e) * anim.angkat,
    };
  }

  function langkah(sekarang) {
    idAnim = 0;
    if (!anim) return;

    const t = batasi((sekarang - anim.mulai) / anim.durasi, 0, 1);
    const pos = posisiPada(sekarang);
    keadaan.x = pos.x;
    keadaan.y = pos.y;
    keadaan.s = pos.s;
    terapkan();

    if (t >= 1) {
      keadaan.x = anim.ke.x;
      keadaan.y = anim.ke.y;
      keadaan.s = anim.ke.s;
      anim = null;
      terapkan();
      return;
    }

    idAnim = requestAnimationFrame(langkah);
  }

  // Saat kembali ke header, ukur dulu posisi akhir placeholder logo pada state
  // atas. Pengukuran dilakukan tanpa transisi agar target tidak tertukar dengan
  // posisi pil yang sedang mengecil.
  function targetHeader() {
    if (!header || !header.classList.contains("logo-lepas")) {
      return targetMode("header");
    }
    header.classList.add("nav-ukur");
    header.classList.remove("logo-lepas");
    const target = targetMode("header");
    header.classList.add("logo-lepas");
    void header.offsetWidth;
    header.classList.remove("nav-ukur");
    return target;
  }

  function aturMode(m, { animasi = true, durasi = DURASI_PINDAH } = {}) {
    if (!m) return;
    const target = m === "header" ? targetHeader() : targetMode(m);
    if (!target) return;

    mode = m;
    const harusDocked = m === "dock";
    host.classList.toggle("docked", harusDocked);
    host.setAttribute("aria-hidden", harusDocked ? "false" : "true");
    host.tabIndex = harusDocked ? 0 : -1;
    if (header) header.classList.toggle("logo-lepas", harusDocked);

    if (!animasi || kurangiGerak.matches || !siapTampil) {
      if (idAnim) cancelAnimationFrame(idAnim);
      idAnim = 0;
      anim = null;
      keadaan.x = target.x;
      keadaan.y = target.y;
      keadaan.s = target.s;
      terapkan();
      return;
    }

    const sekarang = performance.now();
    const dari = anim ? posisiPada(sekarang) : { ...keadaan };
    const jarak = Math.hypot(target.x - dari.x, target.y - dari.y);
    if (jarak < 0.5 && Math.abs(target.s - dari.s) < 0.0005) {
      keadaan.x = target.x;
      keadaan.y = target.y;
      keadaan.s = target.s;
      anim = null;
      terapkan();
      return;
    }

    anim = {
      dari,
      ke: target,
      mulai: sekarang,
      durasi,
      lengkung: jarak > 80 ? 0.06 : 0,
      // Sedikit angkatan skala di tengah lintasan supaya logo terasa mengambang
      // dan tidak mengecil/membesar secara kaku.
      angkat: 0.08 * Math.max(dari.s, target.s),
    };
    if (!idAnim) idAnim = requestAnimationFrame(langkah);
  }

  function perbarui(animasi = true) {
    if (header) {
      header.classList.toggle("tergulir", window.scrollY > 8);
    }
    if (mode === "loader") return;

    // Hysteresis di sekitar ambang supaya pil tidak berkedip saat scroll
    // berhenti tepat di batas atau memantul sedikit.
    const batas = ambang();
    const ingin =
      mode === "dock"
        ? window.scrollY > batas - AMBANG_JEDA
          ? "dock"
          : "header"
        : window.scrollY > batas + AMBANG_JEDA
          ? "dock"
          : "header";
    if (ingin !== mode) aturMode(ingin, { animasi });
  }

  function lepasLoader(durasi = DURASI_PINDAH) {
    if (mode !== "loader") return;
    if (header) {
      header.classList.toggle("tergulir", window.scrollY > 8);
    }
    const tujuan = window.scrollY > ambang() ? "dock" : "header";
    aturMode(tujuan, { animasi: true, durasi });
  }

  // Tentukan posisi awal sebelum logo ditampilkan.
  const loaderAktif =
    !kurangiGerak.matches &&
    document.documentElement.classList.contains("memuat") &&
    !!jangkarLoader;
  aturMode(
    loaderAktif
      ? "loader"
      : window.scrollY > ambang()
        ? "dock"
        : "header",
    { animasi: false },
  );
  if (header) {
    header.classList.toggle("tergulir", window.scrollY > 8);
  }
  siapTampil = true;
  requestAnimationFrame(() => host.classList.add("tampil"));

  window.addEventListener(
    "scroll",
    () => {
      if (idScroll) return;
      idScroll = requestAnimationFrame(() => {
        idScroll = 0;
        perbarui(true);
      });
    },
    { passive: true },
  );

  window.addEventListener("resize", () => {
    if (idResize) cancelAnimationFrame(idResize);
    idResize = requestAnimationFrame(() => {
      idResize = 0;
      aturMode(mode, { animasi: false });
    });
  });

  if ("ResizeObserver" in window) {
    const pengamat = new ResizeObserver(() => {
      if (mode === "header" && !anim) {
        aturMode("header", { animasi: false });
      }
    });
    pengamat.observe(jangkar);
  }

  document.fonts?.ready.then(() => {
    if (mode !== "loader" && !anim) {
      aturMode(mode, { animasi: false });
    }
  });
  window.addEventListener("load", () => {
    if (mode !== "loader" && !anim) {
      aturMode(mode, { animasi: false });
    }
  });

  kurangiGerak.addEventListener("change", () => {
    aturMode(mode, { animasi: false });
  });

  return {
    lepasLoader,
    perbarui,
  };
}
