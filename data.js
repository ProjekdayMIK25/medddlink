/* =========================================================
   DATA SIMULASI MEDILINK
   Ubah angka/teks di file ini untuk memperbarui isi website.
   Data harian/bulanan 2024–2026 dibangkitkan otomatis di js/sim.js.
   ========================================================= */

const USERS = [
  { email: "admin@medilink.id", password: "pmik2026", nama: "Admin" }
];

/* ---------- Katalog dokumen rekam medis ----------
   Daftar dokumen pada tiap pasien disusun oleh docsFor() di app.js sesuai
   layanan, jenis kasus, dan tindakan (mis. operasi → laporan operasi + laporan anestesi).
   unit = unit yang bertanggung jawab mengisi (tujuan tombol pengingat). */
const DOK = {
  consent:    { grp:"Dokumen Dasar",        ico:"✍️", nama:"General Consent (Persetujuan Umum)", unit:"Admisi / Pendaftaran" },
  asesmen:    { grp:"Dokumen Dasar",        ico:"🩺", nama:"Asesmen Awal & Anamnesis", unit:"Dokter Poli / DPJP" },
  resumeJalan:{ grp:"Dokumen Dasar",        ico:"📝", nama:"Resume Medis Rawat Jalan", unit:"DPJP" },
  rmk:        { grp:"Dokumen Rawat Inap",   ico:"🛏️", nama:"Ringkasan Masuk & Keluar", unit:"Perawat Ruangan" },
  cppt:       { grp:"Dokumen Rawat Inap",   ico:"📈", nama:"Catatan Perkembangan Terintegrasi (CPPT)", unit:"DPJP & Perawat" },
  perintah:   { grp:"Dokumen Rawat Inap",   ico:"📋", nama:"Perintah Dokter", unit:"DPJP" },
  askep:      { grp:"Dokumen Rawat Inap",   ico:"💉", nama:"Asuhan Keperawatan", unit:"Perawat Ruangan" },
  resumePulang:{grp:"Dokumen Rawat Inap",   ico:"📝", nama:"Resume Medis Pulang", unit:"DPJP" },
  ic_op:      { grp:"Dokumen Operasi",      ico:"✍️", nama:"Informed Consent Operasi/Tindakan", unit:"DPJP Operator" },
  who:        { grp:"Dokumen Operasi",      ico:"✅", nama:"Checklist Keselamatan Operasi (WHO)", unit:"Kamar Operasi" },
  lap_an:     { grp:"Dokumen Operasi",      ico:"😴", nama:"Laporan Anestesi", unit:"Dokter Anestesi" },
  lap_op:     { grp:"Dokumen Operasi",      ico:"🔪", nama:"Laporan Operasi", unit:"DPJP Operator" },
  pasca_op:   { grp:"Dokumen Operasi",      ico:"🛌", nama:"Catatan Pasca-Operasi", unit:"Perawat Ruang Pemulihan" },
  anc:        { grp:"Dokumen Kebidanan",    ico:"🤰", nama:"Catatan Antenatal (ANC)", unit:"Bidan Poli KIA" },
  partograf:  { grp:"Dokumen Kebidanan",    ico:"📉", nama:"Partograf", unit:"Bidan Ruang Bersalin" },
  persalinan: { grp:"Dokumen Kebidanan",    ico:"👶", nama:"Catatan Persalinan", unit:"Bidan Ruang Bersalin" },
  nifas:      { grp:"Dokumen Kebidanan",    ico:"🍼", nama:"Catatan Nifas", unit:"Bidan Ruang Nifas" },
  apgar:      { grp:"Dokumen Perinatal",    ico:"👶", nama:"Skor APGAR", unit:"Perinatologi / Dokter Anak" },
  idbayi:     { grp:"Dokumen Perinatal",    ico:"🏷️", nama:"Identitas Bayi (Gelang Ibu–Bayi)", unit:"Perinatologi" },
  resusitasi: { grp:"Dokumen Perinatal",    ico:"🫁", nama:"Catatan Resusitasi Neonatus", unit:"Perinatologi" },
  surveilans: { grp:"Dokumen Kelainan Kongenital", ico:"🧬", nama:"Formulir Surveilans Kelainan Kongenital (ICD-10 Q)", unit:"Koder / Rekam Medis" },
  edukasi:    { grp:"Dokumen Kelainan Kongenital", ico:"📚", nama:"Lembar Edukasi Keluarga", unit:"Dokter Anak / Perawat" },
  rujukan:    { grp:"Dokumen Kelainan Kongenital", ico:"🚑", nama:"Surat Rujukan Lanjutan", unit:"DPJP" }
};

const POLI = ["Poli Umum","Poli KIA","Poli Obgyn","Poli Penyakit Dalam","Poli Anak","Poli Urologi","Poli Bedah","Perinatologi (Rawat Inap)","Ruang Bersalin (Rawat Inap)","Bangsal Umum (Rawat Inap)"];
const JENIS_KASUS = ["Umum","Kebidanan","Perinatal","Kelainan Kongenital","Bedah"];

/* Kecamatan + titik tengah perkiraan (Kota Yogyakarta, sesuai peta di desain) */
const KECAMATAN = [
  { nama:"Tegalrejo",    lat:-7.7815, lng:110.3545 },
  { nama:"Jetis",        lat:-7.7775, lng:110.3660 },
  { nama:"Gondokusuman", lat:-7.7835, lng:110.3855 },
  { nama:"Danurejan",    lat:-7.7890, lng:110.3725 },
  { nama:"Gedongtengen", lat:-7.7910, lng:110.3600 },
  { nama:"Ngampilan",    lat:-7.7980, lng:110.3555 },
  { nama:"Wirobrajan",   lat:-7.8010, lng:110.3465 },
  { nama:"Gondomanan",   lat:-7.8010, lng:110.3700 },
  { nama:"Pakualaman",   lat:-7.7990, lng:110.3780 },
  { nama:"Kraton",       lat:-7.8100, lng:110.3640 },
  { nama:"Mantrijeron",  lat:-7.8180, lng:110.3580 },
  { nama:"Mergangsan",   lat:-7.8110, lng:110.3760 },
  { nama:"Umbulharjo",   lat:-7.8150, lng:110.3920 },
  { nama:"Kotagede",     lat:-7.8260, lng:110.3980 }
];

/* Pola dasar sebaran pasien per kecamatan (akumulasi 3 bulan). Sebaran per bulan dibangkitkan dari pola ini di sim.js. */
const SEBARAN = {
  semua: { Tegalrejo:62, Jetis:48, Gondokusuman:55, Danurejan:31, Gedongtengen:70, Ngampilan:29, Wirobrajan:38, Gondomanan:66, Pakualaman:18, Kraton:41, Mantrijeron:35, Mergangsan:44, Umbulharjo:58, Kotagede:22 },
  keb:   { Tegalrejo:14, Jetis:9,  Gondokusuman:11, Danurejan:6, Gedongtengen:21, Ngampilan:7, Wirobrajan:8, Gondomanan:18, Pakualaman:3, Kraton:10, Mantrijeron:7, Mergangsan:9, Umbulharjo:12, Kotagede:4 },
  isk:   { Tegalrejo:9,  Jetis:7,  Gondokusuman:6, Danurejan:3, Gedongtengen:16, Ngampilan:4, Wirobrajan:3, Gondomanan:14, Pakualaman:2, Kraton:3, Mantrijeron:2, Mergangsan:3, Umbulharjo:4, Kotagede:1 },
  dbd:   { Tegalrejo:6,  Jetis:4,  Gondokusuman:8, Danurejan:2, Gedongtengen:5, Ngampilan:3, Wirobrajan:7, Gondomanan:4, Pakualaman:1, Kraton:3, Mantrijeron:9, Mergangsan:6, Umbulharjo:11, Kotagede:5 }
};

/* Pasien & kunjungan (mengikuti desain RME).
   missing = daftar kunci dokumen (lihat DOK) yang belum terisi; isiJam = jam sejak pelayanan sampai RM selesai diisi. */
const PATIENTS = [
  { rm:"216128", nama:"Rita Saputri", umurPanjang:"21 Tahun 2 Bulan 5 Hari", jk:"Perempuan", poli:"Poli Umum", kasus:"Umum", layanan:"Rawat jalan",
    tgl:"2026-10-30", jam:"08:40", idKunj:"KJG-2026-02531", dokter:"dr. Andi Pratama", bayar:"BPJS", kec:"Gedongtengen", kunjungan:"Lama",
    anamnesis:"Demam 2 hari, nyeri tenggorokan, batuk ringan. Tidak sesak.",
    fisik:{ "Suhu":"38,1°C","Tekanan Darah":"110/70","Nadi":"92/menit","Berat Badan":"52 kg","Kesadaran":"Compos mentis","Tinggi Badan":"158 cm" },
    icd10:[["Acute pharyngitis, unspecified","J02.9"]], icd9:[], terapi:[["Paracetamol","500 mg, 3x1"],["Amoksisilin","500 mg, 3x1"]],
    missing:["consent","resumeJalan"], isiJam:30 },
  { rm:"216123", nama:"By.Ny. Supri Sari", umurPanjang:"0 Tahun 0 Bulan 28 Hari", jk:"Perempuan", poli:"Poli KIA", kasus:"Perinatal", layanan:"Rawat jalan",
    tgl:"2026-10-30", jam:"09:10", idKunj:"KJG-2026-02533", dokter:"dr. Deandra Cesa, Sp.A", bayar:"BPJS", kec:"Gondomanan", kunjungan:"Lama",
    anamnesis:"Kontrol bayi usia 28 hari, riwayat BBLR 2.300 g, minum ASI kuat.",
    fisik:{ "Suhu":"36,7°C","Lingkar Kepala":"34 cm","Nadi":"138/menit","Berat Badan":"3.050 gr","Kesadaran":"Aktif","Panjang Badan":"49 cm" },
    icd10:[["Other low birth weight","P07.1"]], icd9:[], terapi:[["Vitamin K (riwayat)","–"]],
    missing:["resumeJalan","apgar","resusitasi"], isiJam:52 },
  { rm:"216124", nama:"Rina Handayani", umurPanjang:"26 Tahun 7 Bulan 1 Hari", jk:"Perempuan", poli:"Poli Penyakit Dalam", kasus:"Umum", layanan:"Rawat jalan",
    tgl:"2026-10-30", jam:"10:05", idKunj:"KJG-2026-02536", dokter:"dr. Wahyu Hidayat, Sp.PD", bayar:"Umum", kec:"Tegalrejo", kunjungan:"Baru",
    anamnesis:"Nyeri ulu hati 1 minggu, mual, makan tidak teratur.",
    fisik:{ "Suhu":"36,6°C","Tekanan Darah":"120/80","Nadi":"84/menit","Berat Badan":"55 kg","Kesadaran":"Compos mentis","Tinggi Badan":"160 cm" },
    icd10:[["Dyspepsia","K30"]], icd9:[], terapi:[["Omeprazole","20 mg, 1x1"],["Antasida","3x1 C"]],
    missing:["consent","resumeJalan"], isiJam:20 },
  { rm:"216125", nama:"Gibran Putra Prabowo", umurPanjang:"0 Tahun 9 Bulan 0 Hari", jk:"Laki-laki", poli:"Poli KIA", kasus:"Umum", layanan:"Rawat jalan",
    tgl:"2026-10-30", jam:"10:00", idKunj:"KJG-2026-025879", dokter:"dr. Deandra Cesa, Sp.A", bayar:"Umum", kec:"Jetis", kunjungan:"Lama",
    anamnesis:"An. laki-laki usia 9 bulan dibawa ibunya untuk imunisasi rutin MR dosis 1. Saat ini anak dalam keadaan sehat. Tidak demam, tidak batuk/pilek, tidak diare, tidak ada ruam. Makan dan minum baik, mendapat ASI dan MPASI sesuai usia. BAB dan BAK normal.",
    fisik:{ "Suhu":"36,8°C","Lingkar Kepala":"34 cm","Nadi":"140/menit","Berat Badan":"3100 gr","Kesadaran":"Aktif, tangis kuat","Tinggi Badan":"49 cm" },
    icd10:[["Need for immunization against measles and rubella","Z27.8"]], icd9:[["Imunisasi Rubella","99.47"],["Imunisasi Campak","99.45"]], terapi:[["Vaksin MR","0,5 mL subkutan"]],
    missing:[], isiJam:6 },
  { rm:"198342", nama:"Ayu Permata", umurPanjang:"27 Tahun 3 Bulan 24 Hari", jk:"Perempuan", poli:"Poli Obgyn", kasus:"Kebidanan", layanan:"Rawat jalan",
    tgl:"2026-10-30", jam:"09:50", idKunj:"KJG-2026-02547", dokter:"dr. Ratna Dewi, Sp.OG", bayar:"BPJS", kec:"Gedongtengen", kunjungan:"Baru",
    anamnesis:"Kontrol rutin kehamilan pertama, tidak ada keluhan.",
    fisik:{ "Suhu":"36,8°C","Tekanan Darah":"118/76","Nadi":"84/menit","Berat Badan":"65 kg","Kesadaran":"Alerts/Sadar baik","Tinggi Badan":"163 cm" },
    icd10:[["Supervision of normal first pregnancy","Z34.0"]], icd9:[["Diagnostic ultrasound of gravid uterus","88.78"]], terapi:[["Asam Folat","500 mg, 3x1"]],
    missing:[], isiJam:4 },
  { rm:"123866", nama:"Tri Lestari", umurPanjang:"49 Tahun 1 Bulan 10 Hari", jk:"Perempuan", poli:"Poli Umum", kasus:"Umum", layanan:"Rawat jalan",
    tgl:"2026-11-01", jam:"08:15", idKunj:"KJG-2026-02581", dokter:"dr. Andi Pratama", bayar:"BPJS", kec:"Umbulharjo", kunjungan:"Lama",
    anamnesis:"Kontrol hipertensi, pusing kadang-kadang, obat rutin diminum.",
    fisik:{ "Suhu":"36,5°C","Tekanan Darah":"150/90","Nadi":"80/menit","Berat Badan":"68 kg","Kesadaran":"Compos mentis","Tinggi Badan":"155 cm" },
    icd10:[["Essential (primary) hypertension","I10"]], icd9:[], terapi:[["Amlodipin","10 mg, 1x1"]],
    missing:[], isiJam:10 },
  { rm:"216129", nama:"Joko Budi", umurPanjang:"42 Tahun 5 Bulan 24 Hari", jk:"Laki-laki", poli:"Poli Urologi", kasus:"Umum", layanan:"Rawat jalan",
    tgl:"2026-11-02", jam:"09:50", idKunj:"KJG-2026-02567", dokter:"dr. Wati Maryati, Sp.U", bayar:"BPJS", kec:"Gondomanan", kunjungan:"Baru",
    anamnesis:"Nyeri pinggang kanan sejak 3 hari, hilang timbul (kolik), menjalar ke perut bawah dan lipat paha kanan. Mual (+), hematuria (+), anyang-anyangan (+), demam (-), muntah (-). Kurang minum air putih (+). Riwayat keluhan serupa (-), HT (-), DM (-).",
    fisik:{ "Suhu":"36,8°C","Tekanan Darah":"130/85","Nadi":"92/menit","Berat Badan":"72 kg","Kesadaran":"Compos mentis","Tinggi Badan":"168 cm" },
    icd10:[["Calculus of kidney","N20.0"]], icd9:[["Diagnostic ultrasound of urinary system","88.75"]], terapi:[["Natrium Diklofenak","50 mg, 2x1"],["Tamsulosin","0,4 mg, 1x1 (malam)"],["Omeprazole","20 mg, 1x1"]],
    missing:[], isiJam:12 },
  { rm:"215760", nama:"Rina Kusuma", umurPanjang:"27 Tahun 9 Bulan 2 Hari", jk:"Perempuan", poli:"Ruang Bersalin (Rawat Inap)", kasus:"Kebidanan", layanan:"Rawat inap",
    tgl:"2026-12-12", jam:"02:30", idKunj:"KJG-2026-02720", dokter:"dr. Ratna Dewi, Sp.OG", bayar:"BPJS", kec:"Tegalrejo", kunjungan:"Lama",
    anamnesis:"G2P1A0 hamil 39 minggu, kenceng-kenceng teratur sejak 6 jam, keluar lendir darah.",
    fisik:{ "Suhu":"36,9°C","Tekanan Darah":"120/80","Nadi":"88/menit","Berat Badan":"70 kg","Kesadaran":"Compos mentis","DJJ":"142/menit" },
    icd10:[["Single spontaneous delivery","O80"]], icd9:[["Other manually assisted delivery","73.59"]], terapi:[["Oksitosin","10 IU IM"],["Asam Mefenamat","500 mg, 3x1"]],
    missing:["partograf","resumePulang","nifas"], isiJam:60 },
  { rm:"216126", nama:"Tiara Ningsih", umurPanjang:"26 Tahun 0 Bulan 12 Hari", jk:"Perempuan", poli:"Poli KIA", kasus:"Kebidanan", layanan:"Rawat jalan",
    tgl:"2026-12-15", jam:"10:20", idKunj:"KJG-2026-02751", dokter:"Bidan Sri Wahyuni, S.Tr.Keb", bayar:"BPJS", kec:"Kraton", kunjungan:"Lama",
    anamnesis:"ANC trimester II, usia kehamilan 22 minggu, tidak ada keluhan.",
    fisik:{ "Suhu":"36,6°C","Tekanan Darah":"110/70","Nadi":"82/menit","Berat Badan":"58 kg","Kesadaran":"Compos mentis","TFU":"21 cm" },
    icd10:[["Supervision of other normal pregnancy","Z34.8"]], icd9:[], terapi:[["Tablet Fe","60 mg, 1x1"]],
    missing:[], isiJam:8 },
  { rm:"216127", nama:"By.Ny. Nur Lestari", umurPanjang:"0 Tahun 0 Bulan 8 Hari", jk:"Laki-laki", poli:"Poli KIA", kasus:"Kelainan Kongenital", layanan:"Rawat jalan",
    tgl:"2026-12-20", jam:"09:00", idKunj:"KJG-2026-02788", dokter:"dr. Deandra Cesa, Sp.A", bayar:"BPJS", kec:"Mergangsan", kunjungan:"Baru",
    anamnesis:"Kontrol bayi 8 hari, terdengar bising jantung saat pemeriksaan neonatus, minum kuat.",
    fisik:{ "Suhu":"36,7°C","Lingkar Kepala":"33 cm","Nadi":"148/menit","Berat Badan":"2.900 gr","Kesadaran":"Aktif","Panjang Badan":"48 cm" },
    icd10:[["Ventricular septal defect","Q21.0"]], icd9:[["Diagnostic ultrasound of heart","88.72"]], terapi:[],
    missing:[], isiJam:14 },
  /* pasien dengan tindakan operasi: dokumen laporan operasi, laporan anestesi, dst. ikut muncul */
  { rm:"216130", nama:"Bambang Wijaya", umurPanjang:"38 Tahun 4 Bulan 2 Hari", jk:"Laki-laki", poli:"Bangsal Umum (Rawat Inap)", kasus:"Bedah", layanan:"Rawat inap", operasi:true,
    tgl:"2026-11-18", jam:"14:20", idKunj:"KJG-2026-02690", dokter:"dr. Hendra Saputra, Sp.B", bayar:"BPJS", kec:"Danurejan", kunjungan:"Baru",
    anamnesis:"Nyeri perut kanan bawah 2 hari, mual muntah, demam. Nyeri tekan McBurney (+).",
    fisik:{ "Suhu":"38,2°C","Tekanan Darah":"120/80","Nadi":"98/menit","Berat Badan":"66 kg","Kesadaran":"Compos mentis","Tinggi Badan":"170 cm" },
    icd10:[["Acute appendicitis, unspecified","K35.8"]], icd9:[["Appendectomy","47.09"]], terapi:[["Ceftriaxone","1 g IV, 2x1"],["Ketorolac","30 mg IV, 3x1"]],
    missing:["lap_an","lap_op"], isiJam:70 },
  { rm:"216131", nama:"Dewi Anggraini", umurPanjang:"29 Tahun 6 Bulan 8 Hari", jk:"Perempuan", poli:"Ruang Bersalin (Rawat Inap)", kasus:"Kebidanan", layanan:"Rawat inap", operasi:true,
    tgl:"2026-12-05", jam:"06:40", idKunj:"KJG-2026-02735", dokter:"dr. Ratna Dewi, Sp.OG", bayar:"BPJS", kec:"Mantrijeron", kunjungan:"Lama",
    anamnesis:"G1P0A0 hamil 40 minggu, ketuban pecah dini, tidak ada kemajuan persalinan. Direncanakan seksio sesarea.",
    fisik:{ "Suhu":"37,0°C","Tekanan Darah":"130/80","Nadi":"92/menit","Berat Badan":"72 kg","Kesadaran":"Compos mentis","DJJ":"148/menit" },
    icd10:[["Encounter for cesarean delivery without indication","O82"]], icd9:[["Low cervical cesarean section","74.1"]], terapi:[["Cefazolin","2 g IV pre-operasi"],["Oksitosin","20 IU drip"]],
    missing:["lap_an","nifas"], isiJam:55 }
];

/* Data sensus rawat inap yang sudah ditetapkan per bulan (sisanya dibangkitkan di sim.js). Oktober 2026 = nilai awal kalkulator. */
const RI_OVERRIDE = {
  "2026-05": { hp:4650, d:820, ld:4420, mati:26, mati48:15 },
  "2026-06": { hp:4580, d:800, ld:4290, mati:25, mati48:14 },
  "2026-07": { hp:4890, d:850, ld:4520, mati:27, mati48:15 },
  "2026-08": { hp:5050, d:890, ld:4650, mati:28, mati48:16 },
  "2026-09": { hp:5020, d:910, ld:4640, mati:29, mati48:16 },
  "2026-10": { hp:5347, d:968, ld:4937, mati:30, mati48:17 }
};

/* Insiden & risiko */
const IKP = [["KTC",11,"Kondisi berpotensi cedera"],["KNC",7,"Nyaris cedera, belum sampai ke pasien"],["KPC",5,"Kejadian potensial cedera"],["KTD",3,"Mengakibatkan cedera pada pasien"],["Sentinel",0,"Kematian/cedera berat tak terduga"]];
const RISKS = [
  { kode:"R-01", risiko:"Partograf tidak terisi → partus lama terlambat dideteksi", unit:"Ruang Bersalin", k:4, d:5, kendali:"Partograf elektronik wajib sebelum serah terima shift", pj:"Kepala Ruang VK" },
  { kode:"R-02", risiko:"Identitas bayi tidak lengkap → salah identifikasi", unit:"Perinatologi", k:3, d:5, kendali:"Gelang identitas ibu–bayi, verifikasi 2 identitas", pj:"Kepala Ruang Perinatologi" },
  { kode:"R-03", risiko:"Informed consent SC tidak ditandatangani", unit:"Ruang Bersalin", k:3, d:4, kendali:"Ceklis pra-operasi terkunci di sistem", pj:"DPJP Obgyn" },
  { kode:"R-04", risiko:"Kode bab Q tidak dicatat → data surveilans kongenital hilang", unit:"Rekam Medis", k:4, d:3, kendali:"Validasi koding mingguan oleh koder", pj:"Koordinator Koding" },
  { kode:"R-05", risiko:"Instruksi obat lisan tanpa read-back", unit:"Semua unit", k:2, d:4, kendali:"Formulir TBaK (tulis, baca kembali, konfirmasi)", pj:"Komite Keperawatan" },
  { kode:"R-06", risiko:"Resume medis >24 jam → klaim BPJS tertunda", unit:"Semua unit", k:4, d:2, kendali:"Notifikasi otomatis ke DPJP H+1", pj:"Kepala Instalasi RM" }
];

/* ---------- Audit Digital: cek list analisis kuantitatif (mengikuti file spreadsheet Ck_List) ----------
   L = Lengkap, TL = Tidak Lengkap, Tdk = Tidak ada. Bagian D memakai B = Benar, TB = Tidak Benar. */
const AUDIT_KASUS = ["Bedah","Kebidanan","Perinatal","Kelainan Kongenital","Umum"];
const AUDIT_TEMPLATE = {
  A: { judul:"A. IDENTIFIKASI", kolom:["L","TL","Tdk"], umum:["Nomor RM","Nama","Jenis Kelamin","Tgl.Lahir","Umur"], khusus:{} },
  B: { judul:"B. LAPORAN PENTING", kolom:["L","TL","Tdk"], umum:["Diagnosis Awal/sementara","Diagnosis Utama","Keadaan Keluar","Tgl.Masuk","Tgl. Keluar"],
       khusus:{ Bedah:["Jenis Opersi","Laporan Operasi","Laporan Anestesi","Informed Consent"], Kebidanan:["Jenis Persalinan","Partograf","Catatan Nifas","Informed Consent"],
                Perinatal:["Skor APGAR","Berat & Panjang Lahir","Catatan Resusitasi","Identitas Bayi"], "Kelainan Kongenital":["Kode ICD-10 Bab Q","Deskripsi Kelainan","Edukasi Keluarga","Rujukan Lanjutan"], Umum:["Informed Consent"] } },
  C: { judul:"C. AUTENTIKASI ( Tanda tangan dan nama terang )", kolom:["L","TL","Tdk"], umum:["Ringkasan masuk dan Keluar","Resume","Perintah dokter","Asuhan/Catatan Keperawatan","Informed Consent"],
       khusus:{ Bedah:["Laporan Anestesi","Laporan Operasi"], Kebidanan:["Partograf","Catatan Nifas"], Perinatal:["Skor APGAR"], "Kelainan Kongenital":["Formulir Surveilans"], Umum:[] } },
  D: { judul:"D. PENDOKUMENTASIAN YANG BENAR", kolom:["B","TB"], umum:["Nama Pasien","Diagnosis","Pembetulan Kesalahan"], khusus:{} }
};
/* Angka contoh kasus Bedah = isi file spreadsheet asli (Ck_List). Kasus lain dibangkitkan di app.js. */
const AUDIT_BEDAH = {
  A: [[42,1,1],[41,0,2],[24,0,15],[37,3,4],[1,0,40]],
  B: [[1,0,0],[1,0,0],[1,0,0],[1,0,0],[1,0,0],[0,1,0],[0,0,0],[0,0,0],[1,0,0]],
  C: [[1,0,0],[1,0,0],[1,0,0],[3,5,0],[1,0,0],[0,0,0],[0,0,0]],
  D: [[31,2],[9,1],[9,5]]
};
const AUDIT_REKOMENDASI = [
  "Dilakukan pelatihan kepada tenaga kesehatan terkait kelengkapan pengisian data rekam medis khususnya identitas pasien",
  "Petugas melakukan verifikasi tanggal lahir pasien berdasarkan kartu identitas untuk mengurangi kesalahan",
  "Penerapan RME dengan menerapkan kolom wajib diisi, sehingga sistem tidak bisa menyimpan data jika kolom penting kosong",
  "Kepala instalasi rekam medis menetapkan petugas khusus di bagian rekam medis yang bertugas dalam monitoring dan evaluasi rekam medis, sehingga pemantauan berkala dapat dilakukan secara lebih efektif"
];

/* SKM – Surat Keterangan Medis */
const SKM_JENIS = {
  "Surat Keterangan Sehat":       { kode:"SKS", butuh:"Hasil pemeriksaan fisik" },
  "Surat Keterangan Sakit":       { kode:"SKT", butuh:"Diagnosis & lama istirahat" },
  "Surat Keterangan Lahir":       { kode:"SKL", butuh:"Partograf, identitas bayi, berat & panjang lahir" },
  "Surat Keterangan Kematian":    { kode:"SKK", butuh:"Sebab kematian (ICD-10)" },
  "Resume Medis untuk Asuransi":  { kode:"RMA", butuh:"Resume medis lengkap" },
  "Surat Keterangan Rujukan":     { kode:"SKR", butuh:"Diagnosis & alasan rujukan" }
};
const SKM_STATUS = ["Diajukan","Diverifikasi","Ditandatangani","Diserahkan"];
const SKM_LIST = [
  { no:"SKS/001/RM/XI/2026", tgl:"2026-11-03", rm:"216124", jenis:"Surat Keterangan Sehat", keperluan:"Melamar pekerjaan", istirahat:0, status:"Diserahkan", pemohon:"Pasien sendiri" },
  { no:"SKT/002/RM/XI/2026", tgl:"2026-11-04", rm:"216128", jenis:"Surat Keterangan Sakit", keperluan:"Izin kuliah", istirahat:3, status:"Ditandatangani", pemohon:"Pasien sendiri" },
  { no:"SKL/003/RM/XII/2026", tgl:"2026-12-13", rm:"215760", jenis:"Surat Keterangan Lahir", keperluan:"Pengurusan akta kelahiran", istirahat:0, status:"Diajukan", pemohon:"Suami pasien" },
  { no:"RMA/004/RM/XI/2026", tgl:"2026-11-05", rm:"216129", jenis:"Resume Medis untuk Asuransi", keperluan:"Klaim asuransi swasta", istirahat:0, status:"Diverifikasi", pemohon:"Pasien sendiri" },
  { no:"SKR/005/RM/XII/2026", tgl:"2026-12-21", rm:"216127", jenis:"Surat Keterangan Rujukan", keperluan:"Rujukan ke RS jantung anak", istirahat:0, status:"Diajukan", pemohon:"Ibu pasien" }
];
const RS_NAMA = "RSUD MEDILINK";
const RS_ALAMAT = "Jl. Kesehatan No. 1, Kota Yogyakarta · Telp. (0274) 000000";
