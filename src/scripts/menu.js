// Panel menu layar penuh. Status buka/tutup disinkronkan dengan tombol pil,
// tombol tutup di panel, tautan navigasi, Escape, dan focus trap.
export function initMenu() {
  const panel = document.getElementById("menu-panel");
  const tombol = document.getElementById("tombol-menu");
  const tombolTutup = document.getElementById("tutup-menu");
  const akar = document.documentElement;
  if (!panel || !tombol) return;

  const latar = Array.from(
    document.querySelectorAll("header, main, footer, #floating-logo"),
  );
  let terbuka = false;
  let fokusAwal = null;
  let idFokus = 0;

  function daftarFokus() {
    return Array.from(
      panel.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter(
      (el) =>
        el instanceof HTMLElement &&
        el.getClientRects().length > 0 &&
        getComputedStyle(el).visibility !== "hidden",
    );
  }

  function aturLatar(aktif) {
    latar.forEach((el) => {
      if (aktif) el.setAttribute("inert", "");
      else el.removeAttribute("inert");
    });
  }

  function fokuskan(el) {
    if (el instanceof HTMLElement) el.focus({ preventScroll: true });
  }

  function buka() {
    if (terbuka) return;
    terbuka = true;
    fokusAwal =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : tombol;

    panel.removeAttribute("inert");
    panel.setAttribute("aria-hidden", "false");
    tombol.setAttribute("aria-expanded", "true");
    tombol.setAttribute("aria-label", "Tutup menu");
    akar.classList.add("menu-terbuka");
    aturLatar(true);

    if (idFokus) cancelAnimationFrame(idFokus);
    idFokus = requestAnimationFrame(() => {
      idFokus = 0;
      const tujuan = tombolTutup || daftarFokus()[0] || panel;
      fokuskan(tujuan);
    });
  }

  function tutup({ kembalikanFokus = true } = {}) {
    if (!terbuka) return;
    terbuka = false;
    if (idFokus) cancelAnimationFrame(idFokus);
    idFokus = 0;

    if (
      !kembalikanFokus &&
      document.activeElement instanceof HTMLElement &&
      panel.contains(document.activeElement)
    ) {
      document.activeElement.blur();
    }

    akar.classList.remove("menu-terbuka");
    panel.setAttribute("inert", "");
    panel.setAttribute("aria-hidden", "true");
    tombol.setAttribute("aria-expanded", "false");
    tombol.setAttribute("aria-label", "Buka menu");
    aturLatar(false);

    if (kembalikanFokus) {
      const tujuan =
        fokusAwal instanceof HTMLElement && fokusAwal.isConnected
          ? fokusAwal
          : tombol;
      fokuskan(tujuan);
    }
    fokusAwal = null;
  }

  tombol.addEventListener("click", () => {
    if (terbuka) tutup();
    else buka();
  });

  tombolTutup?.addEventListener("click", () => tutup());

  panel.addEventListener("click", (e) => {
    if (!(e.target instanceof Element)) return;
    const tautan = e.target.closest("a[href]");
    if (tautan && panel.contains(tautan)) {
      tutup({ kembalikanFokus: false });
    }
  });

  document.addEventListener("keydown", (e) => {
    if (!terbuka) return;

    if (e.key === "Escape") {
      e.preventDefault();
      tutup();
      return;
    }

    if (e.key !== "Tab") return;

    const daftar = daftarFokus();
    if (!daftar.length) {
      e.preventDefault();
      return;
    }

    const aktif = document.activeElement;
    const indeks = daftar.indexOf(aktif);

    if (indeks === -1) {
      e.preventDefault();
      fokuskan(e.shiftKey ? daftar[daftar.length - 1] : daftar[0]);
      return;
    }

    if (e.shiftKey && indeks === 0) {
      e.preventDefault();
      fokuskan(daftar[daftar.length - 1]);
    } else if (!e.shiftKey && indeks === daftar.length - 1) {
      e.preventDefault();
      fokuskan(daftar[0]);
    }
  });

  window.addEventListener("pagehide", () => {
    if (terbuka) tutup({ kembalikanFokus: false });
  });
}
