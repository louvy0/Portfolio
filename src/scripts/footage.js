// Footage drone: video hanya dimuat dan diputar saat bagian footage benar-benar
// terlihat di layar, lalu mengecil masuk ke sela-sela judul saat digulir.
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
    const lebar = frame.offsetWidth;
    const tinggi = frame.offsetHeight;
    if (!lebar || !tinggi || !kotakSlot.width || !kotakStage.width) return;

    ukur = {
      lebar,
      x0: (kotakStage.width - lebar) / 2,
      y0: (kotakStage.height - tinggi) / 2,
      x1: kotakSlot.left - kotakStage.left,
      y1: kotakSlot.top - kotakStage.top,
      skala1: kotakSlot.width / lebar,
    };
    progresTerakhir = -1;
  }

  function terapkan(p) {
    if (!ukur) return;
    const halus = p * p * (3 - 2 * p);
    const x = ukur.x0 + (ukur.x1 - ukur.x0) * halus;
    const y = ukur.y0 + (ukur.y1 - ukur.y0) * halus;
    const skala = 1 + (ukur.skala1 - 1) * halus;
    frame.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${skala.toFixed(4)})`;

    // Judul muncul perlahan bersamaan dengan video yang masuk ke celahnya.
    const t = Math.max(0, Math.min(1, (p - 0.26) / 0.52));
    const teks = t * t * (3 - 2 * t);
    section.style.setProperty("--footage-teks", teks.toFixed(4));
    section.style.setProperty(
      "--footage-shift",
      `${((1 - teks) * 18).toFixed(2)}px`,
    );
  }

  function hitungProgres() {
    if (kurangiGerak.matches) return 1;
    const kotak = section.getBoundingClientRect();
    const atas = header ? header.getBoundingClientRect().bottom : 0;
    const jarak = section.offsetHeight - pin.offsetHeight;
    if (jarak <= 0) return 1;
    const p = (atas - kotak.top) / jarak;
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
