import { initGlobe } from "./globe.js";
import { initParticles } from "./particles.js";
import { initLoader } from "./loader.js";
import { initLogo3D } from "./logo3d.js";

const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");

// Loading screen sebelum halaman ditampilkan.
initLoader();

// Globe jaringan di hero.
initGlobe();

// Partikel debu halus di latar.
initParticles();

// Logo monogram 3D di header.
initLogo3D(document.getElementById("brand-logo"));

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
      "section h2, section article, section dl, section h2 + div:not(.grid)",
    )
    .forEach((el) => {
      el.classList.add("muncul");
      pengamat.observe(el);
    });
}

// Memutar footage drone saat terlihat dan menghentikannya saat digulir pergi.
const footageDrone = document.getElementById("footage-drone");
if (footageDrone && "IntersectionObserver" in window) {
  const previewSrc = footageDrone.src;
  const autoplaySrc = new URL(previewSrc);
  autoplaySrc.searchParams.set("autoplay", "1");
  autoplaySrc.searchParams.set("mute", "1");
  let sedangDiputar = false;

  const pengamatFootage = new IntersectionObserver(([item]) => {
    if (item.isIntersecting === sedangDiputar) return;
    sedangDiputar = item.isIntersecting;
    footageDrone.src = sedangDiputar ? autoplaySrc.toString() : previewSrc;
  }, { threshold: 0.5 });
  pengamatFootage.observe(footageDrone);
}

// Menandai menu sesuai bagian yang sedang dibaca.
const menu = document.querySelectorAll("nav a");
function tandaiMenu() {
  let aktif = "";
  document.querySelectorAll("section").forEach((s) => {
    if (s.getBoundingClientRect().top < window.innerHeight * 0.4)
      aktif = "#" + s.id;
  });
  menu.forEach((a) =>
    a.classList.toggle("aktif", a.getAttribute("href") === aktif),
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
