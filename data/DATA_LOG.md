# Log Sumber Data — MSME Location Intelligence Semarang

Aturan proyek: setiap angka data yang tampil di dashboard harus tercatat sumbernya (nama, URL, tanggal akses, tahun data) di berkas ini. Tidak ada angka yang dikarang.

| Kode | Nama Sumber | URL | Tanggal Akses | Tahun Data | Status | Catatan |
|---|---|---|---|---|---|---|
| SRC-01 | OpenStreetMap (Overpass API) — Batas Administrasi 16 Kecamatan Kota Semarang (`admin_level=6/7`) | https://overpass-api.de/api/interpreter | - | - | Menunggu eksekusi skrip | Diambil oleh `scripts/01_fetch_osm.py` |
| SRC-02 | GADM v4.1 Indonesia Level 3 (Kecamatan) — Cadangan batas wilayah | https://geodata.ucdavis.edu/gadm/gadm4.1/json/gadm41_IDN_3.json.zip | - | - | Opsional / cadangan | Dipakai jika Overpass boundary tidak lengkap 16 kecamatan |
| SRC-03 | OpenStreetMap (Overpass API) — POI F&B, Aksesibilitas, Kampus, Perkantoran, & Proksi Daya Beli | https://overpass-api.de/api/interpreter | - | - | Menunggu eksekusi skrip | Diambil oleh `scripts/01_fetch_osm.py` (`© OpenStreetMap contributors`) |
| SRC-04 | BPS Kota Semarang — Penduduk, Luas Wilayah, & Kepadatan per Kecamatan | https://semarangkota.bps.go.id | - | - | Menunggu ekstraksi | Diambil oleh `scripts/02_fetch_bps.py` atau diisi di `data/manual/bps_kecamatan.csv` |
| SRC-05 | Portal Open Data Kota Semarang / Dinkop UMKM — Jumlah UMKM per Kecamatan | https://data.semarangkota.go.id | - | - | Perlu pemeriksaan / manual | Uji koneksi awal mengembalikan HTTP 403; isi `data/manual/umkm_kecamatan.csv` bila tidak terjangkau |
| SRC-06 | Survei Listing Sewa Ruko/Kios Publik (Manual) | `data/manual/sewa_ruko.csv` | - | - | Templat kosong | Diisi pengguna minimal 5 listing publik per kecamatan |
| SRC-07 | Validasi Sampel Kompetitor Google Maps vs OSM (Manual) | `data/manual/validasi_kompetitor.csv` | - | - | Templat kosong | Diisi pengguna untuk mengecek kelengkapan cakupan OSM |
