# Tes Buta Warna - Ishihara Digital

Tes buta warna online berbasis piring Ishihara yang di generate secara prosedural menggunakan Canvas API. Gratis, cepat, dan tidak memerlukan backend.

## [LINK LIVE KLIK DISINI OM](https://agusadhitama.github.io/color-vision-test/)

## Fitur
- 20 piring Ishihara yang di generate otomatis (bukan gambar statis)
- Deteksi 3 tipe: Protan (merah), Deutan (hijau), Tritan (biru-kuning)
- Hasil breakdown per tipe dengan visualisasi
- Mode aksesibilitas (teks alternatif untuk setiap piring)
- Share hasil via clipboard
- Navigasi keyboard (tombol 1–4 untuk memilih, Enter untuk lanjut)
- Responsive mobile friendly
- Zero dependency, zero backend

## Struktur
```
color-vision-test/
├── index.html   struktur & layout
├── style.css    dark theme design system
├── quiz.js      plate generator + quiz engine
└── README.md
```

## Tech Stack
- HTML5 Canvas API (Ishihara plate generator)
- CSS custom properties + animasi murni CSS
- Vanilla JavaScript ES6+
- Google Fonts: Syne + DM Mono

---

Dibuat oleh **Agus Satria Adhitama**  
*"You don't need a framework to build something that matters."*
