# Log Sumber Data — MSME Location Intelligence Semarang

Aturan proyek: setiap angka data yang tampil di dashboard harus tercatat sumbernya (nama, URL, tanggal akses, tahun data) di berkas ini. Tidak ada angka yang dikarang.

| Kode | Nama Sumber | URL | Tanggal Akses | Tahun Data | Status | Catatan |
|---|---|---|---|---|---|---|
| SRC-01 | GADM v4.1 Indonesia Level 3 (Kecamatan) — 16 Poligon Kota Semarang | https://geodata.ucdavis.edu/gadm/gadm4.1/json/gadm41_IDN_3.json.zip | 2026-12-04 | v4.1 | Terunduh (`data/raw/semarang_16_kecamatan.geojson`) | 16 poligon kecamatan dicocokkan dengan penamaan BPS |
| SRC-02 | OpenStreetMap (Overpass API) — POI F&B, Aksesibilitas, Kampus, Perkantoran, & Proksi Daya Beli | https://overpass-api.de/api/interpreter | 2026-12-04 | 2026 (live) | Terunduh (`data/raw/osm_pois_raw.json`) | 3.341 elemen OSM (`© OpenStreetMap contributors`) |
| SRC-03 | BPS Kota Semarang — Penduduk, Luas Wilayah, & Kepadatan per Kecamatan | https://semarangkota.bps.go.id | 2026-12-04 | - | Menunggu pengisian manual | Situs SPA membutuhkan API key (`BPS_API_KEY`) atau unduhan tabel manual ke `data/manual/bps_kecamatan.csv` |
| SRC-04 | Portal Open Data Kota Semarang / Dinkop UMKM — Jumlah UMKM per Kecamatan | https://data.semarangkota.go.id | 2026-12-04 | - | Menunggu pengisian manual | Portal mengembalikan HTTP 403 ke skrip; isi `data/manual/umkm_kecamatan.csv` secara manual |
| SRC-05 | Survei Listing Sewa Ruko/Kios Publik (Manual) | `data/manual/sewa_ruko.csv` | - | - | Templat kosong | Diisi minimal 5 listing publik per kecamatan |
| SRC-06 | Validasi Sampel Kompetitor Google Maps vs OSM (Manual) | `data/manual/validasi_kompetitor.csv` | - | - | Templat kosong | Diisi untuk mengecek kelengkapan cakupan OSM |
