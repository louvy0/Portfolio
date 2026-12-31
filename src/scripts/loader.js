const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");

export function initLoader(logo) {
  const loader = document.getElementById("page-loader");
  const akar = document.documentElement;
  if (!loader) {
    akar.classList.remove("memuat");
    akar.classList.add("siap");
    return;
  }

  const hitung = document.getElementById("loader-count");

  if (kurangiGerak.matches) {
    akar.classList.remove("memuat");
    akar.classList.add("siap");
    loader.remove();
    return;
  }

  akar.classList.add("memuat");

  const DURASI_NAIK = 1150;
  const DURASI_TUNTAS = 280;
  const DURASI_TERBANG = 1150;
  const BATAS_TUNGGU_FONT = 900;

  let nilai = 0;
  let fase = "naik";
  let mulaiTuntas = 0;
  let nilaiAwalTuntas = 0;
  let siapFont = !document.fonts;
  let selesai = false;
  let idFrame = 0;
  const mulai = performance.now();

  const tampilkan = (n) => {
    if (!hitung) return;
    const bulat = Math.max(0, Math.min(100, Math.round(n)));
    hitung.textContent = String(bulat).padStart(3, "0");
  };

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      siapFont = true;
    });
    window.setTimeout(() => {
      siapFont = true;
    }, BATAS_TUNGGU_FONT);
  }

  function bereskan() {
    if (selesai) return;
    selesai = true;
    if (idFrame) cancelAnimationFrame(idFrame);
    idFrame = 0;
    tampilkan(100);

    // Satu kanvas logo yang sama terbang dari tengah menuju tempatnya di header,
    // jadi tidak ada logo ganda yang saling menimpa saat pergantian.
    akar.classList.remove("memuat");
    akar.classList.add("siap");
    loader.classList.add("selesai");
    logo?.lepasLoader(DURASI_TERBANG);
    window.setTimeout(() => {
      loader.remove();
    }, DURASI_TERBANG + 150);
  }

  // Jaring pengaman bila animasi CSS failsafe selesai lebih dulu.
  loader.addEventListener("animationend", (e) => {
    if (e.animationName === "loader-failsafe") bereskan();
  });

  function langkah(sekarang) {
    if (selesai) return;

    if (fase === "naik") {
      const progres = Math.max(
        0,
        Math.min(1, (sekarang - mulai) / DURASI_NAIK),
      );
      const halus = 1 - Math.pow(1 - progres, 2.2);
      nilai = halus * 93;
      tampilkan(nilai);

      if (progres >= 1 && siapFont) {
        fase = "tuntas";
        mulaiTuntas = sekarang;
        nilaiAwalTuntas = nilai;
      }
    } else {
      const progres = Math.max(
        0,
        Math.min(1, (sekarang - mulaiTuntas) / DURASI_TUNTAS),
      );
      const halus = 1 - Math.pow(1 - progres, 3);
      nilai = nilaiAwalTuntas + (100 - nilaiAwalTuntas) * halus;
      tampilkan(nilai);

      if (progres >= 1) {
        bereskan();
        return;
      }
    }

    idFrame = requestAnimationFrame(langkah);
  }

  idFrame = requestAnimationFrame(langkah);

  window.addEventListener(
    "pageshow",
    (e) => {
      if (e.persisted) bereskan();
    },
    { once: true },
  );

  window.addEventListener("pagehide", () => {
    if (idFrame) cancelAnimationFrame(idFrame);
    idFrame = 0;
  });
}
