import { initLogo3D } from "./logo3d.js";

// Logo 3D berada di header saat halaman di atas, lalu berpindah ke bawah
// mengikuti posisi scroll seperti logo mengambang.
export function initFloatingLogo() {
  const host = document.getElementById("floating-logo");
  const canvas = document.getElementById("floating-logo-canvas");
  const jangkar = document.getElementById("brand-logo");
  if (!host || !canvas || !jangkar) return;

  initLogo3D(canvas, { interaktif: true });
  const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");

  let docked = false;
  let idFrame = 0;

  const ambang = () => Math.max(140, window.innerHeight * 0.22);

  function aturKelas(keadaan) {
    docked = keadaan;
    host.classList.toggle("docked", docked);
    host.setAttribute("aria-hidden", docked ? "false" : "true");
    host.tabIndex = docked ? 0 : -1;
  }

  function tataLetak(transisi = true) {
    const lebar = host.offsetWidth;
    const tinggi = host.offsetHeight;
    if (!lebar || !tinggi) return;

    if (!transisi) host.style.transition = "none";

    let x;
    let y;
    let skala;

    if (docked) {
      skala = 1;
      const tepi = Math.max(16, Math.min(28, window.innerWidth * 0.016));
      x = window.innerWidth - lebar - tepi;
      y = window.innerHeight - tinggi - tepi;
    } else {
      const kotak = jangkar.getBoundingClientRect();
      if (!kotak.width) {
        if (!transisi) host.style.transition = "";
        return;
      }
      skala = kotak.width / lebar;
      x = kotak.left;
      y = kotak.top + (kotak.height - tinggi * skala) / 2;
    }

    host.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${skala.toFixed(4)})`;

    if (!transisi) {
      void host.offsetWidth;
      host.style.transition = "";
    }
  }

  function perbaruiPosisi(transisi = true) {
    const harusDocked = window.scrollY > ambang();
    if (harusDocked === docked) {
      if (!transisi) tataLetak(false);
      return;
    }
    aturKelas(harusDocked);
    tataLetak(transisi);
  }

  aturKelas(window.scrollY > ambang());
  tataLetak(false);

  window.addEventListener(
    "scroll",
    () => {
      if (idFrame) return;
      idFrame = requestAnimationFrame(() => {
        idFrame = 0;
        perbaruiPosisi(true);
      });
    },
    { passive: true },
  );

  let idResize = 0;
  const padaResize = () => {
    if (idResize) cancelAnimationFrame(idResize);
    idResize = requestAnimationFrame(() => {
      idResize = 0;
      perbaruiPosisi(false);
    });
  };
  window.addEventListener("resize", padaResize);

  if ("ResizeObserver" in window) {
    const pengamat = new ResizeObserver(() => tataLetak(false));
    pengamat.observe(jangkar);
    pengamat.observe(host);
  }

  document.fonts?.ready.then(() => tataLetak(false));
  window.addEventListener("load", () => {
    perbaruiPosisi(false);
    tataLetak(false);
  });

  // Saat pengguna memilih gerak dikurangi, posisi berpindah tanpa animasi.
  kurangiGerak.addEventListener("change", () => tataLetak(false));
}
