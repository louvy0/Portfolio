// Footage drone: video hanya dimuat dan diputar saat bagian footage benar-benar
// terlihat di layar. Saat digulir, video membesar memenuhi layar lalu mengecil
// masuk ke sela-sela judul.
const BATAS_FULL = 0.24;
const BATAS_TURUN = 0.42;
const RADIUS_FRAME = 12;

function haluskan(nilai) {
  return nilai * nilai * (3 - 2 * nilai);
}

function campur(a, b, t) {
  return a + (b - a) * t;
}

export function initFootage() {
  const section = document.getElementById("footage");
  const stage = document.getElementById("footage-stage");
  const pin = section?.querySelector(".footage-pin");
  const frame = document.getElementById("footage-frame");
  const slot = document.getElementById("footage-slot");
  const title = document.getElementById("footage-title");
  const iframe = document.getElementById("footage-drone");
  if (!section || !stage || !pin || !frame || !slot || !title) return;

  const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");
  const header = document.querySelector("header");

  section.classList.add("aktif");

  let ukur = null;
  let idFrame = 0;
  let progresTerakhir = -1;

  function ukurUlang() {
    const kotakStage = stage.getBoundingClientRect();
    const kotakSlot = slot.getBoundingClientRect();
    // Ukuran layout pecahan dipakai agar skala penutup layar presisi di ponsel.
    const gayaFrame = getComputedStyle(frame);
    const lebar = parseFloat(gayaFrame.width) || frame.offsetWidth;
    const tinggi = parseFloat(gayaFrame.height) || frame.offsetHeight;
    if (!lebar || !tinggi || !kotakSlot.width || !kotakStage.width) return;

    // Koordinat layar penuh dihitung relatif terhadap panggung yang tetap
    // berada di tengah, lalu dipetakan ke ruang transform panggung.
    const lebarLayar = pin.clientWidth;
    const tinggiLayar = pin.clientHeight;
    const paddingAtas = parseFloat(getComputedStyle(pin).paddingTop) || 0;
    const skalaFull = Math.max(lebarLayar / lebar, tinggiLayar / tinggi);
    const kiriPanggung = (lebarLayar - stage.offsetWidth) / 2;

    // Iframe dirender pada resolusi layar penuh lalu diskalakan balik oleh
    // bingkai, jadi video tetap tajam dan kontrol tidak membesar saat fullscreen.
    if (iframe) {
      iframe.style.width = `${(lebar * skalaFull).toFixed(2)}px`;
      iframe.style.height = `${(tinggi * skalaFull).toFixed(2)}px`;
      iframe.style.transform = `scale(${(1 / skalaFull).toFixed(6)})`;
      iframe.style.transformOrigin = "0 0";
    }

    ukur = {
      lebar,
      tinggi,
      x0: (kotakStage.width - lebar) / 2,
      y0: (kotakStage.height - tinggi) / 2,
      xFull: (lebarLayar - lebar * skalaFull) / 2 - kiriPanggung,
      yFull: (tinggiLayar - tinggi * skalaFull) / 2 - paddingAtas,
      skalaFull,
      x1: kotakSlot.left - kotakStage.left,
      y1: kotakSlot.top - kotakStage.top,
      skala1: kotakSlot.width / lebar,
    };
    progresTerakhir = -1;
  }

  function terapkan(p) {
    if (!ukur) return;

    let x;
    let y;
    let skala;
    let teks = 0;
    let radiusVisual;
    let borderVisual;

    if (p <= BATAS_FULL) {
      // Fase 1: bingkai video membesar menutupi seluruh layar.
      const e = haluskan(p / BATAS_FULL);
      x = campur(ukur.x0, ukur.xFull, e);
      y = campur(ukur.y0, ukur.yFull, e);
      skala = campur(1, ukur.skalaFull, e);
      radiusVisual = campur(RADIUS_FRAME, 0, e);
      borderVisual = campur(1, 0, e);
    } else if (p <= BATAS_TURUN) {
      // Fase 2: video penuh diam sejenak mengikuti guliran.
      x = ukur.xFull;
      y = ukur.yFull;
      skala = ukur.skalaFull;
      radiusVisual = 0;
      borderVisual = 0;
    } else {
      // Fase 3: video mengecil masuk ke celah judul.
      const q = (p - BATAS_TURUN) / (1 - BATAS_TURUN);
      const e = haluskan(q);
      x = campur(ukur.xFull, ukur.x1, e);
      y = campur(ukur.yFull, ukur.y1, e);
      skala = campur(ukur.skalaFull, ukur.skala1, e);
      radiusVisual = campur(0, RADIUS_FRAME * ukur.skala1, e);
      borderVisual = campur(0, ukur.skala1, e);

      // Judul muncul perlahan bersamaan dengan video yang masuk ke celahnya.
      const t = Math.max(0, Math.min(1, (q - 0.26) / 0.52));
      teks = haluskan(t);
    }

    frame.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${skala.toFixed(4)})`;
    frame.style.borderRadius = `${(radiusVisual / skala).toFixed(2)}px`;
    frame.style.borderWidth = `${(borderVisual / skala).toFixed(3)}px`;

    section.style.setProperty("--footage-teks", teks.toFixed(4));
    section.style.setProperty(
      "--footage-shift",
      `${((1 - teks) * 18).toFixed(2)}px`,
    );
  }

  function hitungProgres() {
    if (kurangiGerak.matches) return 1;
    const kotak = section.getBoundingClientRect();
    const jarak = section.offsetHeight - pin.offsetHeight;
    if (jarak <= 0) return 1;
    const p = -kotak.top / jarak;
    return Math.max(0, Math.min(1, p));
  }

  function perbarui(paksa = false) {
    if (!ukur) return;
    const p = hitungProgres();
    if (!paksa && Math.abs(p - progresTerakhir) < 0.0005) return;
    progresTerakhir = p;
    terapkan(p);
  }

  function mintaFrame() {
    if (idFrame) return;
    idFrame = requestAnimationFrame(() => {
      idFrame = 0;
      perbarui();
    });
  }

  let idResize = 0;
  function jadwalkanUkur() {
    if (idResize) cancelAnimationFrame(idResize);
    idResize = requestAnimationFrame(() => {
      idResize = 0;
      ukurUlang();
      perbarui(true);
    });
  }

  ukurUlang();
  perbarui(true);

  window.addEventListener("scroll", mintaFrame, { passive: true });
  window.addEventListener("resize", jadwalkanUkur);
  window.addEventListener("load", jadwalkanUkur);
  document.fonts?.ready.then(jadwalkanUkur);
  kurangiGerak.addEventListener("change", () => {
    jadwalkanUkur();
  });

  if ("ResizeObserver" in window) {
    const pengamat = new ResizeObserver(jadwalkanUkur);
    pengamat.observe(stage);
    pengamat.observe(title);
    if (header) pengamat.observe(header);
  }

  // Putar video hanya saat bagian footage berada di layar. Saat pengguna
  // menggulir menjauh atau berpindah tab, iframe diarahkan ke about:blank agar
  // video benar-benar berhenti, lalu dimuat lagi ketika terlihat kembali.
  if (iframe) {
    const sumber = iframe.dataset.src || "";
    let rasio = 0;
    let tampil = false;

    const mulaiPutar = () => {
      if (!sumber || tampil) return;
      tampil = true;
      frame.dataset.video = "aktif";
      iframe.src = sumber;
    };

    const hentikanPutar = () => {
      if (!tampil) return;
      tampil = false;
      delete frame.dataset.video;
      if (iframe.getAttribute("src") !== "about:blank") {
        iframe.src = "about:blank";
      }
    };

    const perbaruiPutar = () => {
      if (document.hidden) {
        hentikanPutar();
        return;
      }
      if (!tampil && rasio >= 0.35) {
        mulaiPutar();
      } else if (tampil && rasio < 0.12) {
        hentikanPutar();
      }
    };

    if ("IntersectionObserver" in window) {
      const pengamatVideo = new IntersectionObserver(
        (daftar) => {
          const entri = daftar[daftar.length - 1];
          rasio = entri.intersectionRatio;
          perbaruiPutar();
        },
        { threshold: [0, 0.12, 0.35, 0.6] },
      );
      pengamatVideo.observe(pin);
    } else {
      const cek = () => {
        const kotak = pin.getBoundingClientRect();
        const tinggi =
          window.innerHeight || document.documentElement.clientHeight;
        const terlihat = Math.max(
          0,
          Math.min(kotak.bottom, tinggi) - Math.max(kotak.top, 0),
        );
        rasio = kotak.height > 0 ? terlihat / kotak.height : 0;
        perbaruiPutar();
      };
      window.addEventListener("scroll", cek, { passive: true });
      window.addEventListener("resize", cek);
      cek();
    }

    document.addEventListener("visibilitychange", perbaruiPutar);
  }
}
