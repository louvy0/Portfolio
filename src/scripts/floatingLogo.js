import { initLogo3D } from "./logo3d.js";

// Logo 3D berada di header saat halaman di atas, lalu meluncur ke pojok kanan
// bawah mengikuti posisi scroll dengan gerak pegas yang halus.
export function initFloatingLogo() {
  const host = document.getElementById("floating-logo");
  const canvas = document.getElementById("floating-logo-canvas");
  const jangkar = document.getElementById("brand-logo");
  if (!host || !canvas || !jangkar) return;

  initLogo3D(canvas, { interaktif: true });
  const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");

  let docked = false;
  let idAnim = 0;
  let idScroll = 0;
  let idResize = 0;
  let waktuTerakhir = 0;
  let belumDitempatkan = true;

  const keadaan = { x: -999, y: 0, s: 0.3 };
  const target = { x: -999, y: 0, s: 0.3 };
  const kecepatan = { x: 0, y: 0, s: 0 };

  const ambang = () => Math.max(140, window.innerHeight * 0.22);

  function aturKelas(keadaanDocked) {
    docked = keadaanDocked;
    host.classList.toggle("docked", docked);
    host.setAttribute("aria-hidden", docked ? "false" : "true");
    host.tabIndex = docked ? 0 : -1;
  }

  function hitungTarget() {
    const lebar = host.offsetWidth;
    const tinggi = host.offsetHeight;
    if (!lebar || !tinggi) return false;

    if (docked) {
      const layar = document.documentElement.clientWidth || window.innerWidth;
      const tepi = Math.max(16, Math.min(28, layar * 0.016));
      target.s = 1;
      target.x = layar - lebar - tepi;
      target.y = window.innerHeight - tinggi - tepi;
    } else {
      const kotak = jangkar.getBoundingClientRect();
      if (!kotak.width) return false;
      target.s = kotak.width / lebar;
      target.x = kotak.left;
      target.y = kotak.top + (kotak.height - tinggi * target.s) / 2;
    }
    return true;
  }

  function terapkan() {
    host.style.transform = `translate3d(${keadaan.x.toFixed(2)}px, ${keadaan.y.toFixed(2)}px, 0) scale(${keadaan.s.toFixed(4)})`;
  }

  function sudahTenang() {
    return (
      Math.abs(target.x - keadaan.x) < 0.05 &&
      Math.abs(target.y - keadaan.y) < 0.05 &&
      Math.abs(target.s - keadaan.s) < 0.0005 &&
      Math.abs(kecepatan.x) < 0.05 &&
      Math.abs(kecepatan.y) < 0.05 &&
      Math.abs(kecepatan.s) < 0.005
    );
  }

  function langkah(sekarang) {
    idAnim = 0;
    const dt = Math.min(0.25, Math.max(0.001, (sekarang - waktuTerakhir) / 1000));
    waktuTerakhir = sekarang;

    // Pegas dengan redaman hampir kritis: mulai dan berhenti lembut, tanpa
    // pantulan, dan arahnya bisa berubah di tengah jalan saat scroll dibalik.
    const k = 130;
    const redam = 2 * Math.sqrt(k) * 0.95;
    let sisa = dt;
    while (sisa > 0.0001) {
      const h = Math.min(sisa, 1 / 120);
      sisa -= h;

      const ax = (target.x - keadaan.x) * k - kecepatan.x * redam;
      const ay = (target.y - keadaan.y) * k - kecepatan.y * redam;
      const as = (target.s - keadaan.s) * k - kecepatan.s * redam;

      kecepatan.x += ax * h;
      kecepatan.y += ay * h;
      kecepatan.s += as * h;

      keadaan.x += kecepatan.x * h;
      keadaan.y += kecepatan.y * h;
      keadaan.s += kecepatan.s * h;
    }

    if (sudahTenang()) {
      keadaan.x = target.x;
      keadaan.y = target.y;
      keadaan.s = target.s;
      kecepatan.x = 0;
      kecepatan.y = 0;
      kecepatan.s = 0;
      terapkan();
      return;
    }

    terapkan();
    idAnim = requestAnimationFrame(langkah);
  }

  function mulaiAnimasi() {
    if (idAnim || kurangiGerak.matches) return;
    waktuTerakhir = performance.now();
    idAnim = requestAnimationFrame(langkah);
  }

  function perbarui(animasi = true) {
    const harusDocked = window.scrollY > ambang();
    if (harusDocked !== docked) aturKelas(harusDocked);
    if (!hitungTarget()) return;

    if (!animasi || kurangiGerak.matches || belumDitempatkan) {
      if (idAnim) {
        cancelAnimationFrame(idAnim);
        idAnim = 0;
      }
      keadaan.x = target.x;
      keadaan.y = target.y;
      keadaan.s = target.s;
      kecepatan.x = 0;
      kecepatan.y = 0;
      kecepatan.s = 0;
      belumDitempatkan = false;
      terapkan();
      return;
    }

    mulaiAnimasi();
  }

  aturKelas(window.scrollY > ambang());
  perbarui(false);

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

  const padaResize = () => {
    if (idResize) cancelAnimationFrame(idResize);
    idResize = requestAnimationFrame(() => {
      idResize = 0;
      perbarui(false);
    });
  };
  window.addEventListener("resize", padaResize);

  if ("ResizeObserver" in window) {
    const pengamat = new ResizeObserver(() => perbarui(false));
    pengamat.observe(jangkar);
    pengamat.observe(host);
  }

  document.fonts?.ready.then(() => perbarui(false));
  window.addEventListener("load", () => perbarui(false));

  // Saat pengguna memilih gerak dikurangi, posisi berpindah tanpa animasi.
  kurangiGerak.addEventListener("change", () => perbarui(false));
}
