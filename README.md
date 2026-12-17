# MSME Location Intelligence Semarang

Dashboard web interaktif untuk membantu pelaku UMKM memilih kecamatan terbaik di **Kota Semarang (16 kecamatan)** dalam membuka usaha **Food & Beverage (F&B)**—mencakup **Kedai Kopi / Kafe**, **Warung Makan / Restoran Kecil**, dan **Kedai Minuman / Jajanan**.

🌐 **Live Dashboard:** https://msmelocationintelligencesemarang.rizkaapril47-8f5.workers.dev

---

## Fitur Utama Dashboard
- **Filter Interaktif Real-Time:** Pilih jenis usaha F&B dan target segmen (*Umum*, *Mahasiswa*, *Kantoran & Industri*), serta atur bobot indikator dan ambang klasifikasi secara langsung.
- **01 · Deskriptif:** Peta SVG 16 kecamatan Kota Semarang (ramah buta warna dengan pola garis & titik), kartu KPI, panel rincian kecamatan, dan tabel peringkat.
- **02 · Diagnostik:** Dekomposisi komponen pembentuk skor per kecamatan, uji sensitivitas peringkat (200 iterasi acak), dan matriks korelasi antar variabel (`n = 16`).
- **03 · Prediktif:** Proyeksi penduduk 3 tahun ke depan (tren linear & CAGR) dengan uji mundur (**MAPE**) terhadap pembanding naif.
- **04 · Preskriptif (Kalkulator Ekspansi):** Menyaring kecamatan sesuai budget sewa tahunan dan menghitung estimasi **Payback Period** dalam 3 skenario (*Pesimis*, *Dasar*, *Optimis*).
- **05 · Data & Metode:** Transparansi sumber data, rumus skor & *payback*, serta keterbatasan analisis.
- **Aksesibilitas:** Mendukung mode terang/gelap, responsif di ponsel, dan dapat dioperasikan dengan keyboard.

---

## Sumber Data
1. **Batas 16 Kecamatan:** GADM v4.1 Level 3 (disederhanakan menjadi SVG dan dicocokkan dengan penamaan BPS).
2. **POI F&B, Aksesibilitas, Kampus, Kantor, & Proksi Daya Beli:** OpenStreetMap via Overpass API (**3.341 elemen**, `© OpenStreetMap contributors`).
3. **Penduduk, Luas, & Kepadatan:** Referensi BPS Kota Semarang Dalam Angka (2024) + asumsi deret historis 2021–2023 untuk simulasi proyeksi.
4. **Jumlah UMKM & Harga Sewa Ruko:** Referensi gambaran Si UMI Dinkop & asumsi simulasi akademik per kecamatan (`data/DATA_LOG.md`).

---

## Struktur Repositori
- `docs/`: Aplikasi web statis (`index.html`, `styles.css`, `app.js`, `data/dashboard.json`, `data/dashboard.js`).
- `scripts/`: Pipeline Python berurutan (`01_fetch_osm.py` s.d. `05_validate_and_export.py`, dan `run_all.py`).
- `data/raw/`: Data mentah GADM & OSM (tidak diedit).
- `data/manual/`: Data BPS, UMKM, sewa ruko, dan templat validasi kompetitor.
- `data/processed/`: Hasil olahan fitur, skor, diagnostik, dan proyeksi.
- `config/weights.json`: Konfigurasi nama kecamatan, bobot awal, dan parameter kalkulator.

## Menjalankan Ulang Pipeline & Preview Lokal
```bash
# Jalankan ulang seluruh pipeline & validasi
.venv/bin/python3 scripts/run_all.py

# Preview dashboard secara lokal
python3 -m http.server -d docs 8080
```
Atau buka langsung `docs/index.html` di browser.
