# Portofolio Miftahul Huda

Situs portofolio pribadi Miftahul Huda (Network Engineer & Sarjana Informatika), dibangun menggunakan [Astro](https://astro.build/) dan dipublikasikan ke [louvyoo.cv](https://louvyoo.cv).

## Struktur Folder

```text
.github/workflows/deploy.yml   Workflow deploy otomatis ke GitHub Pages
public/
  assets/foto.jpg              Foto profil yang sudah dioptimasi (1600×1067)
  CNAME                        Konfigurasi custom domain GitHub Pages
  favicon.svg                  Ikon situs
src/
  components/                  Bagian halaman (Hero, Tentang, Pengalaman, Pendidikan, Proyek, Keahlian, Kontak)
  layouts/Layout.astro         Kerangka HTML, metadata SEO, dan navigasi
  pages/index.astro            Halaman utama
  scripts/main.js              Animasi topologi, scroll reveal, nav aktif, dan efek 3D
  styles/style.css             Gaya global dan tema terang/gelap otomatis
```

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
