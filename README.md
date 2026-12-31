# Portofolio Miftahul Huda

Situs portofolio pribadi Miftahul Huda (Network Engineer & Sarjana Informatika), dibangun menggunakan [Astro](https://astro.build/) dan dipublikasikan ke [louvyoo.cv](https://louvyoo.cv).

## Struktur Folder

```text
.github/workflows/deploy.yml   Workflow deploy otomatis ke GitHub Pages
public/
  assets/foto.jpg              Foto profil yang sudah dioptimasi (1600×1067)
  assets/media/                Sampul/ilustrasi untuk kartu galeri
  CNAME                        Konfigurasi custom domain GitHub Pages
  favicon.svg                  Ikon situs
src/
  components/                  Bagian halaman (Hero, Tentang, Pengalaman, Pendidikan, Proyek, Footage, Galeri, Keahlian, Kontak)
  data/media.js                Daftar foto & video untuk bagian Galeri
  layouts/Layout.astro         Kerangka HTML, metadata SEO, dan navigasi
  pages/index.astro            Halaman utama
  scripts/                     Animasi, globe, partikel, logo 3D, footage, dan galeri
  styles/style.css             Gaya global dan tema navy gelap
```

## Menambah Karya Fotografi & Video

Bagian **Fotografi & Video** di beranda dibangun dari data di `src/data/media.js`.
Untuk menambah karya baru, salin salah satu entri di file tersebut lalu sesuaikan:

- **Foto** — letakkan file gambar di `public/assets/media/`, isi `foto` dengan path-nya (mis. `/assets/media/nama.jpg`), serta isi `judul`, `kategori`, `rasio`, dan `alt`.
- **Video** — isi `poster` dengan gambar sampul, lalu pilih salah satu sumber: `embed` (tautan pratinjau Google Drive) atau `video` (file `.mp4`/`.webm` di `public/assets/media/`). Untuk video tegak, gunakan `rasio: "9 / 16"`.

Kartu, saringan jenis, penampil layar penuh, dan navigasi panah akan menyesuaikan secara otomatis.

## Menjalankan Secara Lokal

Prasyarat: Node.js `>=22.23.4`.

```sh
npm install
npm run dev
```

Perintah lainnya:

- `npm run build` — membangun situs statis ke folder `dist/`
- `npm run preview` — meninjau hasil build secara lokal

## Docker

```sh
docker build -t portfolio .
docker run -p 8080:80 portfolio
```

## Deploy

Setiap push ke branch `main` otomatis membangun situs dan mempublikasikan isi `dist/` ke branch `gh-pages` melalui `.github/workflows/deploy.yml`.

## Menambahkan Tombol Unduh CV

Letakkan file CV di `public/CV-Miftahul-Huda.pdf`, lalu tambahkan kembali tautan berikut di dalam `.tombol` pada `src/components/Hero.astro`:

```html
<a class="button garis" href="/CV-Miftahul-Huda.pdf" download>Unduh CV</a>
```
