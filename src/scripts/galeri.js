import { media } from "../data/media.js";

// Galeri visual: filter jenis karya, penampil layar penuh untuk foto,
// dan pemutar video (embed Google Drive atau berkas video lokal).
export function initGaleri() {
  const section = document.getElementById("galeri");
  const grid = document.getElementById("galeri-grid");
  const dialog = document.getElementById("galeri-dialog");
  const wadah = document.getElementById("media-dialog-media");
  if (!section || !grid || !dialog || !wadah) return;

  const kartu = [...grid.querySelectorAll(".media-kartu")];
  const tombolFilter = [...section.querySelectorAll(".galeri-filter__tombol")];
  const btnTutup = dialog.querySelector("[data-tutup]");
  const btnSebelum = dialog.querySelector("[data-sebelumnya]");
  const btnBerikut = dialog.querySelector("[data-berikutnya]");
  const elKategori = document.getElementById("media-dialog-kategori");
  const elJudul = document.getElementById("media-dialog-judul");
  const elDeskripsi = document.getElementById("media-dialog-deskripsi");
  const elTahun = document.getElementById("media-dialog-tahun");
  const elLokasi = document.getElementById("media-dialog-lokasi");
  const elFormat = document.getElementById("media-dialog-format");
  const elHitung = document.getElementById("media-dialog-hitung");

  let indeksAktif = -1;
  let pemicu = null;

  function daftarTampil() {
    return kartu
      .filter((item) => !item.hidden)
      .map((item) => Number(item.dataset.index));
  }

  function perbaruiNavigasi() {
    const daftar = daftarTampil();
    const posisi = daftar.indexOf(indeksAktif);
    if (elHitung) {
      elHitung.textContent =
        posisi >= 0 ? `${posisi + 1} / ${daftar.length}` : "";
    }
    const banyak = daftar.length > 1;
    if (btnSebelum) btnSebelum.disabled = !banyak;
    if (btnBerikut) btnBerikut.disabled = !banyak;
  }

  function isiMedia(item) {
    wadah.replaceChildren();
    wadah.dataset.jenis = item.jenis;
    wadah.style.removeProperty("width");
    wadah.style.removeProperty("aspect-ratio");

    if (item.jenis === "foto") {
      if (!item.foto) return;
      const gambar = document.createElement("img");
      gambar.src = item.foto;
      gambar.alt = item.alt ?? item.judul;
      gambar.decoding = "async";
      gambar.draggable = false;
      wadah.append(gambar);
      return;
    }

    // Pertahankan rasio asli video (termasuk video tegak) dan batasi
    // ukurannya agar panel tetap muat di layar tanpa terpotong.
    const [rw, rh] = String(item.rasio || "16 / 9")
      .split("/")
      .map((n) => Number(n.trim()));
    const rasio = rw > 0 && rh > 0 ? rw / rh : 16 / 9;
    const lebarPanel = Math.min(
      1060,
      window.innerWidth -
        2 * Math.min(40, Math.max(12, window.innerWidth * 0.03)),
    );
    const tinggiMaks = Math.min(window.innerHeight * 0.62, 640);
    wadah.style.aspectRatio = String(rasio);
    wadah.style.width = `${Math.round(Math.min(lebarPanel, tinggiMaks * rasio))}px`;

    if (item.video) {
      const video = document.createElement("video");
      video.src = item.video;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.preload = "metadata";
      if (item.poster) video.poster = item.poster;
      wadah.append(video);
      return;
    }

    if (item.embed) {
      const alamat = new URL(item.embed, window.location.href);
      alamat.searchParams.set("autoplay", "1");
      alamat.searchParams.set("mute", "1");
      const bingkai = document.createElement("iframe");
      bingkai.src = alamat.toString();
      bingkai.title = `${item.judul} — video`;
      bingkai.allow = "autoplay; fullscreen; encrypted-media";
      bingkai.allowFullscreen = true;
      bingkai.loading = "eager";
      wadah.append(bingkai);
    }
  }

  function tampilkanMedia(indeks) {
    const item = media[indeks];
    if (!item) return;
    indeksAktif = indeks;

    if (elKategori) elKategori.textContent = item.kategori;
    if (elJudul) elJudul.textContent = item.judul;
    if (elDeskripsi) elDeskripsi.textContent = item.deskripsi ?? "";
    if (elTahun) elTahun.textContent = item.tahun ?? "—";
    if (elLokasi) elLokasi.textContent = item.lokasi ?? "—";
    if (elFormat) {
      elFormat.textContent =
        item.format ?? (item.jenis === "video" ? "Video" : "Foto");
    }

    isiMedia(item);
    perbaruiNavigasi();
  }

  function buka(indeks, asal) {
    if (asal) pemicu = asal;
    tampilkanMedia(indeks);
    if (!dialog.open) {
      document.documentElement.classList.add("dialog-terbuka");
      dialog.showModal();
    }
    btnTutup?.focus({ preventScroll: true });
  }

  function pindah(arah) {
    const daftar = daftarTampil();
    if (!daftar.length) return;
    let posisi = daftar.indexOf(indeksAktif);
    if (posisi < 0) posisi = 0;
    const berikutnya = (posisi + arah + daftar.length) % daftar.length;
    tampilkanMedia(daftar[berikutnya]);
  }

  function aturFilter(nilai) {
    tombolFilter.forEach((tombol) => {
      const aktif = tombol.dataset.filter === nilai;
      tombol.classList.toggle("aktif", aktif);
      tombol.setAttribute("aria-pressed", String(aktif));
    });
    grid.dataset.filter = nilai;
    kartu.forEach((item) => {
      item.hidden = !(nilai === "semua" || item.dataset.jenis === nilai);
    });
    if (dialog.open) {
      const daftar = daftarTampil();
      if (daftar.includes(indeksAktif)) {
        perbaruiNavigasi();
      } else if (daftar.length) {
        tampilkanMedia(daftar[0]);
      } else {
        dialog.close();
      }
    }
  }

  grid.addEventListener("click", (event) => {
    const tombol = event.target.closest("[data-media-index]");
    if (!tombol) return;
    buka(Number(tombol.dataset.mediaIndex), tombol);
  });

  tombolFilter.forEach((tombol) => {
    tombol.addEventListener("click", () => aturFilter(tombol.dataset.filter));
  });

  btnTutup?.addEventListener("click", () => dialog.close());
  btnSebelum?.addEventListener("click", () => pindah(-1));
  btnBerikut?.addEventListener("click", () => pindah(1));

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      pindah(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      pindah(1);
    }
  });

  dialog.addEventListener("close", () => {
    wadah.replaceChildren();
    document.documentElement.classList.remove("dialog-terbuka");
    indeksAktif = -1;
    const kembali = pemicu;
    pemicu = null;
    kembali?.focus({ preventScroll: true });
  });
}
