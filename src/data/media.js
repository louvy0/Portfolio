// Daftar karya untuk bagian "Fotografi & Video".
//
// Cara menambah karya baru: salin salah satu objek di bawah, lalu ubah isinya.
// Kolom wajib:
//   jenis   : "foto" atau "video"
//   judul   : nama karya yang tampil di kartu dan penampil
//   kategori: label kecil di atas judul, mis. "Fotografi", "Video Udara"
//   rasio   : bentuk media, mis. "16 / 9", "4 / 5", "1 / 1", "9 / 16"
//
// Khusus foto:
//   foto    : path gambar di folder public/, mis. "/assets/media/nama.jpg"
//   alt     : deskripsi singkat gambar untuk pembaca layar
//   posisi  : opsional, titik fokus crop kartu, mis. "50% 34%"
//
// Khusus video (pilih salah satu):
//   embed   : tautan pratinjau Google Drive
//             (https://drive.google.com/file/d/ID/preview)
//   video   : file .mp4/.webm di folder public/, mis. "/assets/media/nama.mp4"
//   poster  : gambar sampul kartu video, mis. "/assets/media/sampul.svg"
//
// Kolom opsional: tahun, lokasi, deskripsi, format.
const VIDEO_DRONE =
  "https://drive.google.com/file/d/107svqBRLmhrp7hQpECHsa0QIkPmI7N8S/preview";

export const media = [
  {
    jenis: "video",
    judul: "Footage Drone",
    kategori: "Video Udara",
    deskripsi:
      "Rekaman udara panorama pedesaan dengan sawah, diambil untuk dokumentasi kegiatan lapangan.",
    tahun: "2025",
    lokasi: "Samarinda",
    rasio: "16 / 9",
    format: "Video · 16:9",
    poster: "/assets/media/footage-drone.svg",
    embed: VIDEO_DRONE,
  },
  {
    jenis: "foto",
    judul: "Potret Diri",
    kategori: "Fotografi",
    deskripsi:
      "Eksperimen pencahayaan rendah dan bayangan untuk potret diri di ruang dalam.",
    tahun: "2025",
    lokasi: "Samarinda",
    rasio: "4 / 5",
    format: "Foto · 3:2",
    foto: "/assets/foto.jpg",
    alt: "Potret diri Miftahul Huda dengan pencahayaan rendah",
    posisi: "50% 34%",
  },
];
