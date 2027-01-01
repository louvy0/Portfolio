import { initGlobe } from "./globe.js";
import { initParticles } from "./particles.js";
import { initLoader } from "./loader.js";
import { initFloatingLogo } from "./floatingLogo.js";
import { initFootage } from "./footage.js";
import { initGaleri } from "./galeri.js";
import { initMenu } from "./menu.js";

const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");

// Panel menu layar penuh yang tersinkron dengan tombol menu di navbar.
initMenu();

// Logo monogram 3D: satu kanvas yang sama dipakai dari loading screen, header,
// lalu berpindah ke pojok kanan bawah saat halaman digulir.
const logo = initFloatingLogo();

// Loading screen sebelum halaman ditampilkan; logo terbang dari tengah ke header.
initLoader(logo);

// Globe jaringan di hero.
initGlobe();

// Partikel debu halus di latar.
initParticles();

// Footage drone yang mengecil dan menyatu dengan judul saat digulir.
initFootage();

// Galeri fotografi & video dengan penampil layar penuh.
initGaleri();

// Sesuaikan tinggi hero dengan tinggi header (yang bisa berubah saat menu membungkus).
const header = document.querySelector("header");
if (header) {
  const aturTinggiHeader = () => {
    document.documentElement.style.setProperty(
      "--header-h",
      `${header.offsetHeight}px`,
    );
  };
  aturTinggiHeader();
  window.addEventListener("resize", aturTinggiHeader);
  if ("ResizeObserver" in window) {
    new ResizeObserver(aturTinggiHeader).observe(header);
  }
}

// Teks hero memudar halus saat halaman mulai digulir.
const heroCopy = document.querySelector(".hero-copy");
const heroSection = document.querySelector(".hero");
if (heroCopy && heroSection) {
  const aturHeroCopy = () => {
    if (kurangiGerak.matches) {
      heroCopy.style.opacity = "";
      heroCopy.style.transform = "";
      heroCopy.style.pointerEvents = "";
      return;
    }
    const selesai = Math.max(1, heroSection.offsetHeight * 0.48);
    const progres = Math.min(1, Math.max(0, window.scrollY / selesai));
    const halus = progres * progres * (3 - 2 * progres);
    heroCopy.style.opacity = (1 - halus).toFixed(3);
    heroCopy.style.transform = `translateY(${(-halus * 32).toFixed(1)}px)`;
    heroCopy.style.pointerEvents = halus > 0.85 ? "none" : "";
  };
  window.addEventListener("scroll", aturHeroCopy, { passive: true });
  window.addEventListener("resize", aturHeroCopy);
  kurangiGerak.addEventListener("change", aturHeroCopy);
  aturHeroCopy();
}

// Memunculkan konten secara halus saat digulir.
if ("IntersectionObserver" in window) {
  const pengamat = new IntersectionObserver((daftar) => {
    daftar.forEach((item) => {
      if (item.isIntersecting) {
        item.target.classList.add("tampil");
        pengamat.unobserve(item.target);
      }
    });
  });
  document
    .querySelectorAll(
      "section:not(#footage) h2, section:not(#footage) article, section:not(#footage) dl, section:not(#footage) h2 + div:not(.grid), .media-kartu",
    )
    .forEach((el) => {
      el.classList.add("muncul");
      pengamat.observe(el);
    });
}

// Menandai menu sesuai bagian yang sedang dibaca.
const menu = document.querySelectorAll("nav a");
const idMenu = new Set(
  [...menu]
    .map((a) => (a.getAttribute("href") || "").split("#")[1])
    .filter(Boolean),
);
function tandaiMenu() {
  let aktif = null;
  document.querySelectorAll("section[id]").forEach((s) => {
    if (
      s.getBoundingClientRect().top < window.innerHeight * 0.4 &&
      idMenu.has(s.id)
    )
      aktif = s.id;
  });
  menu.forEach((a) =>
    a.classList.toggle(
      "aktif",
      (a.getAttribute("href") || "").split("#")[1] === aktif,
    ),
  );
}
window.addEventListener("scroll", tandaiMenu, { passive: true });
tandaiMenu();

if (!kurangiGerak.matches) {
  // Teks peran yang berganti.
  const peran = document.querySelector(".role");
  if (peran) {
    const daftarPeran = ["Network Engineer", "IT Support"];
    let urutan = 0;
    peran.textContent = daftarPeran[0];
    setInterval(() => {
      peran.classList.add("ganti");
      setTimeout(() => {
        urutan = (urutan + 1) % daftarPeran.length;
        peran.textContent = daftarPeran[urutan];
        peran.classList.remove("ganti");
      }, 350);
    }, 2800);
  }

  // Kartu proyek miring 3D mengikuti kursor (mouse saja).
  if (window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll("article").forEach((kartu) => {
      kartu.addEventListener("pointermove", (e) => {
        const k = kartu.getBoundingClientRect();
        const x = (e.clientX - k.left) / k.width - 0.5;
        const y = (e.clientY - k.top) / k.height - 0.5;
        kartu.style.transform = `perspective(800px) rotateX(${-y * 6}deg) rotateY(${x * 6}deg)`;
      });
      kartu.addEventListener("pointerleave", () => {
        kartu.style.transform = "";
      });
    });
  }
}

// Foto miring 3D mengikuti kursor (mouse saja).
const bingkai = document.querySelector(".bingkai");
if (
  bingkai &&
  !kurangiGerak.matches &&
  window.matchMedia("(hover: hover)").matches
) {
  bingkai.addEventListener("pointermove", (e) => {
    const k = bingkai.parentElement.getBoundingClientRect();
    const b = bingkai.getBoundingClientRect();
    const x = Math.max(
      -0.5,
      Math.min(0.5, (e.clientX - b.left) / b.width - 0.5),
    );
    const y = Math.max(
      -0.5,
      Math.min(0.5, (e.clientY - b.top) / Math.min(b.height, k.height) - 0.5),
    );
    bingkai.style.transform = `perspective(900px) rotateX(${-y * 14}deg) rotateY(${x * 14}deg) scale(1.03)`;
  });
  bingkai.addEventListener("pointerleave", () => {
    bingkai.style.transform = "";
  });
}
