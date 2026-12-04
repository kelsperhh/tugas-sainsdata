# Log Sumber Data — MSME Location Intelligence Semarang

Aturan proyek: setiap angka data yang tampil di dashboard tercatat sumber atau status asumsinya di berkas ini.

| Kode | Nama Sumber | URL / Berkas | Tanggal Akses | Tahun Data | Status | Catatan |
|---|---|---|---|---|---|---|
| SRC-01 | GADM v4.1 Indonesia Level 3 (Kecamatan) — 16 Poligon Kota Semarang | https://geodata.ucdavis.edu/gadm/gadm4.1/json/gadm41_IDN_3.json.zip | 2026-12-04 | v4.1 | Data nyata (`data/raw/semarang_16_kecamatan.geojson`) | 16 poligon kecamatan dicocokkan dengan penamaan BPS |
| SRC-02 | OpenStreetMap (Overpass API) — POI F&B, Aksesibilitas, Kampus, Perkantoran, & Proksi Daya Beli | https://overpass-api.de/api/interpreter | 2026-12-04 | 2026 (live) | Data nyata (`data/raw/osm_pois_raw.json`) | 3.341 elemen OSM (`© OpenStreetMap contributors`) |
| SRC-03 | BPS Kota Semarang — Penduduk, Luas Wilayah, & Kepadatan per Kecamatan | https://semarangkota.bps.go.id (`data/manual/bps_kecamatan.csv`) | 2026-12-04 | 2021–2024 | Data referensi 2024 + **asumsi simulasi** 2021–2023 | Tahun 2024 merujuk publikasi Kota Semarang Dalam Angka; deret 2021–2023 diasumsikan untuk simulasi proyeksi akademik |
| SRC-04 | Dinas Koperasi & Usaha Mikro Kota Semarang — Jumlah UMKM per Kecamatan | https://semarangkota.go.id (`data/manual/umkm_kecamatan.csv`) | 2026-12-04 | 2024 (asumsi) | Referensi Si UMI + **asumsi simulasi** 4 kecamatan | Diisi untuk keperluan simulasi akademik |
| SRC-05 | Estimasi Harga Sewa Ruko/Kios per Kecamatan | `data/manual/sewa_ruko.csv` | 2026-12-04 | 2026 (asumsi) | **Asumsi simulasi akademik** (5 listing/kecamatan) | Nilai perkiraan untuk mengaktifkan kalkulator payback; dapat diganti survei listing asli |
| SRC-06 | Validasi Sampel Kompetitor Google Maps vs OSM (Manual) | `data/manual/validasi_kompetitor.csv` | - | - | Templat kosong | Opsional untuk pengecekan manual cakupan OSM |
