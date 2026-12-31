// Footage drone memutar otomatis di tengah layar, lalu mengecil masuk ke
// sela-sela judul saat halaman digulir ke bawah.
export function initFootage() {
  const section = document.getElementById("footage");
  const stage = document.getElementById("footage-stage");
  const pin = section?.querySelector(".footage-pin");
  const frame = document.getElementById("footage-frame");
  const slot = document.getElementById("footage-slot");
  const title = document.getElementById("footage-title");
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
    const atas = header ? header.offsetHeight : 0;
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
}
