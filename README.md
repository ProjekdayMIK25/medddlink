# MEDILINK – versi HTML

Website sistem informasi rekam medis (HTML + CSS + JavaScript murni, tanpa instalasi).

## Cara menjalankan di VS Code
1. Ekstrak `medilink.zip`, lalu di VS Code pilih **File → Open Folder…** dan buka folder `medilink`.
2. Pasang extension **Live Server** (Ritwick Dey).
3. Klik kanan `index.html` lalu pilih **Open with Live Server**.
4. Login dengan email `admin@medilink.id` dan password `pmik2026`.

Grafik (Chart.js), peta (Leaflet + OpenStreetMap), dan font memerlukan koneksi internet.

## Struktur folder
```
medilink/
├── index.html      ← semua halaman
├── css/style.css   ← warna & tampilan (variabel warna di :root)
├── js/data.js      ← data: pasien, dokumen RM, audit (Ck_List), risiko, SKM
├── js/sim.js       ← data simulasi harian/bulanan 2024–2026 (ganti dengan data asli bila ada)
├── js/picker.js    ← filter tanggal/bulan model slicer "Date"
├── js/app.js       ← login, navigasi, RME
├── js/laporan.js   ← Laporan (12 grafik), Kelengkapan & Ketepatan RM, Peta, Statistik Pelayanan
├── js/mutu.js      ← Audit Digital, Insiden & Register Risiko
├── js/boot.js      ← start aplikasi
└── assets/
```

## Gambar
- `assets/bg-hospital.jpg`: foto latar gedung rumah sakit.
- `assets/logo.png`: logo MEDILINK.
Untuk mengganti, timpa file dengan nama yang sama.

## Halaman & fitur
| Menu | Isi |
|---|---|
| Login | email + password |
| Pendaftaran RJ/RI, SKM, Farmasi | dikunci (tidak bisa dibuka) |
| RME | filter tanggal model slicer; umur dalam tahun; detail dengan menu dokumen sesuai kasus (operasi → laporan operasi, laporan anestesi, dst.); ceklis dokumen + tombol pengingat per unit (abu-abu bila sudah terceklis) |
| RME → Kelengkapan RM | grafik berkas tidak lengkap per poli (harian), tren bulanan per jenis kasus, berkas lengkap per poli harian |
| RME → Ketepatan Waktu RM | ketepatan waktu pengisian RM per poli (harian), tren bulanan per jenis kasus, tabel per pasien |
| Laporan | 12 grafik, masing-masing bisa difilter harian/bulanan |
| Laporan → Peta Sebaran Pasien | filter kategori + bulan |
| Laporan → Statistik Pelayanan | BOR, LOS, TOI, BTO, NDR, GDR, MMR, IMR + filter bulan + grafik tiap indikator + diagram Barber-Johnson per tahun |
| Mutu & Akreditasi | kartu navigasi ke Audit Digital dan Insiden & Register Risiko |
| Audit Digital | cek list analisis kuantitatif per kasus (L/TL/Tdk), visualisasi, audit RM baru, cetak, ekspor Excel |
| Insiden & Register Risiko | grafik IKP, matriks 5×5, register risiko, cetak, ekspor Excel |

Catatan: data tersimpan di memori browser selama halaman terbuka. Kalau halaman di-refresh, data kembali ke isi awal `data.js`. Semua data adalah simulasi.
