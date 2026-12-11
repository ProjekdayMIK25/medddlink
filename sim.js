/* =========================================================
   SIMULASI DATA HARIAN & BULANAN (1 Jan 2024 – 31 Des 2026)
   Dibangkitkan deterministik (angka acak bersemai), jadi hasilnya selalu sama
   setiap halaman dibuka. Ganti dengan data asli bila sudah tersedia.
   ========================================================= */

const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
const BULAN_PENDEK = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

const SIM_MIN = "2024-01-01", SIM_MAX = "2026-12-31";
const DAY_MS = 864e5, T0 = Date.UTC(2024, 0, 1);
const iso = ms => new Date(ms).toISOString().slice(0, 10);
const isoToIdx = s => Math.round((Date.parse(s + "T00:00:00Z") - T0) / DAY_MS);
const idxToIso = i => iso(T0 + i * DAY_MS);
const SIM_N = isoToIdx(SIM_MAX) + 1;
const monthAbs = s => +s.slice(0, 4) * 12 + (+s.slice(5, 7) - 1);          // indeks bulan absolut
const monthStartIso = a => `${Math.floor(a / 12)}-${String(a % 12 + 1).padStart(2, "0")}-01`;
const monthEndIso = a => iso(Date.UTC(Math.floor(a / 12), a % 12 + 1, 0));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function mulberry(seed) {
  let a = seed | 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/* bagi bilangan bulat `total` sesuai bobot (metode sisa terbesar) agar jumlahnya persis */
function distribute(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0), raw = weights.map(w => total * w / sum), out = raw.map(Math.floor);
  const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0, rest = total - out.reduce((a, b) => a + b, 0); k < rest; k++) out[order[k % order.length][1]]++;
  return out;
}

/* ---------- konstanta rumah sakit ---------- */
const TT_TOTAL = 220;
const POLI_RJ = 7;   // 7 unit pertama pada POLI = rawat jalan, 3 terakhir = rawat inap
const KELAS_BED = [ { k:"VVIP", cap:6, r:.62 }, { k:"VIP", cap:14, r:.80 }, { k:"I", cap:30, r:.96 }, { k:"II", cap:50, r:1.02 }, { k:"III", cap:120, r:1.03 } ];
const BASE_POLI = [95, 38, 30, 52, 34, 14, 20];                       // kunjungan rawat jalan per hari kerja (pertengahan 2026)
const BARU_POLI = [.35, .25, .30, .20, .30, .40, .45, .90, .50, .45];  // proporsi pasien baru per unit
const DIS = [  // 16 diagnosis: [nama, rata-rata kasus per hari]
  ["Infeksi saluran pernapasan akut (J06.9)", 5.6], ["Hipertensi esensial (I10)", 4.8], ["Diabetes melitus tipe 2 (E11)", 3.9], ["Dispepsia (K30)", 3.5],
  ["Infeksi saluran kemih (N39.0)", 3.1], ["Gastroenteritis (A09)", 2.8], ["Demam berdarah (A91)", 2.3], ["Faringitis akut (J02.9)", 2.1],
  ["Persalinan spontan (O80)", 1.9], ["Asma (J45)", 1.7], ["Batu ginjal (N20.0)", 1.4], ["Anemia (D64.9)", 1.3],
  ["BBLR (P07.1)", 1.0], ["Apendisitis akut (K35)", .9], ["Ikterus neonatorum (P59)", .8], ["Preeklamsia (O14)", .7]
];
const MATI_IBU = [3, 11, 19, 26, 31];   // indeks bulan (0 = Jan 2024) dengan 1 kematian ibu

/* ---------- statistik rawat inap per bulan (36 bulan) ---------- */
const MONTH_STATS = [];
for (let i = 0; i < 36; i++) {
  const y = 2024 + Math.floor(i / 12), m = i % 12, key = `${y}-${String(m + 1).padStart(2, "0")}`;
  const hari = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), r = mulberry(7000 + i), ov = RI_OVERRIDE[key];
  let hp, d, ld, mati, mati48;
  if (ov) ({ hp, d, ld, mati, mati48 } = ov);
  else {
    const bor = i >= 35 ? 79.1 : i >= 34 ? 77.4 : 57 + .36 * i + 2.2 * Math.sin(2 * Math.PI * m / 12 + 1) + (r() - .5) * 2.4;
    hp = Math.round(bor / 100 * TT_TOTAL * hari);
    d = Math.round(hp / (5.5 + (r() - .5) * .4));
    ld = Math.round(hp * (.925 + (r() - .5) * .03));
    mati = Math.round(d * (.031 + (r() - .5) * .006));
    mati48 = Math.round(mati * (.55 + (r() - .5) * .1));
  }
  const kh = Math.round(d * .17 + (r() - .5) * 8);
  MONTH_STATS.push({ key, y, m, i, hari, hp, d, ld, mati, mati48, kh, matiIbu: MATI_IBU.includes(i) ? 1 : 0, matiBayi: Math.max(0, Math.round(kh * (.012 + (r() - .5) * .012))) });
}

/* ---------- data harian ---------- */
function bedSplit(occ, r) {
  const out = distribute(occ, KELAS_BED.map(c => c.cap * c.r * (.92 + .16 * r())));
  let over = 0;
  out.forEach((v, i) => { if (v > KELAS_BED[i].cap) { over += v - KELAS_BED[i].cap; out[i] = KELAS_BED[i].cap; } });
  for (let i = 4; i >= 0 && over > 0; i--) { const add = Math.min(KELAS_BED[i].cap - out[i], over); out[i] += add; over -= add; }
  return out;
}
const DAYS = new Array(SIM_N);
MONTH_STATS.forEach(ms => {
  const first = isoToIdx(`${ms.key}-01`), r = mulberry(31000 + ms.i), idxs = Array.from({ length: ms.hari }, (_, k) => first + k);
  const dows = idxs.map(di => new Date(T0 + di * DAY_MS).getUTCDay());
  const adm = distribute(ms.d, dows.map(w => (w === 0 ? .75 : w === 6 ? .9 : 1.05) * (.85 + .3 * r())));
  const occ = distribute(ms.hp, dows.map(w => (w === 0 || w === 6 ? .96 : 1) * (.95 + .1 * r())));
  idxs.forEach((di, k) => {
    const dow = dows[k], growth = .82 + .0055 * di / 30.4, wk = dow === 0 ? .12 : dow === 6 ? .55 : 1;
    const poli = new Array(10).fill(0), baru = new Array(10).fill(0);
    for (let p = 0; p < POLI_RJ; p++) poli[p] = Math.round(BASE_POLI[p] * growth * wk * (.88 + .24 * r()));
    distribute(adm[k], [.24 * (.8 + .4 * r()), .20 * (.8 + .4 * r()), .56 * (.8 + .4 * r())]).forEach((v, j) => poli[POLI_RJ + j] = v);
    for (let p = 0; p < 10; p++) baru[p] = Math.min(poli[p], Math.round(poli[p] * BARU_POLI[p] * (.85 + .3 * r())));
    const total = poli.reduce((a, b) => a + b, 0);
    const bpjs = Math.round(total * (.66 + (r() - .5) * .06)), asur = Math.round(total * (.10 + (r() - .5) * .03));
    const load = total / 315, m = ms.m;
    const pen = DIS.map(([, mean], j) => {
      const seas = j === 6 ? 1 + .9 * Math.cos(2 * Math.PI * (m - 1.5) / 12) : j === 0 || j === 7 ? 1 + .25 * Math.cos(2 * Math.PI * (m - 1) / 12) : 1;
      return Math.max(0, Math.round(mean * load * seas * (.55 + .9 * r())));
    });
    DAYS[di] = { di, iso: idxToIso(di), dow, poli, baru, bayar: [bpjs, total - bpjs - asur, asur], pen,
      puas: { n: Math.round(total * .12), s: +clamp(80 + .17 * di / 30.4 + (r() - .5) * 5, 70, 98).toFixed(1) }, bed: bedSplit(occ[k], r) };
  });
});

/* ---------- agregasi ---------- */
function sumDays(i0, i1, fn) { let s = 0; for (let di = i0; di <= i1; di++) s += fn(DAYS[di]); return s; }
function sumArr(i0, i1, key, len) { const out = new Array(len).fill(0); for (let di = i0; di <= i1; di++) DAYS[di][key].forEach((v, j) => out[j] += v); return out; }
const visitsAll = d => d.poli.reduce((a, b) => a + b, 0);
const visitsRJ = d => { let s = 0; for (let p = 0; p < POLI_RJ; p++) s += d.poli[p]; return s; };
const visitsRI = d => visitsAll(d) - visitsRJ(d);

/* rentang {start,end} (ISO) → deret bucket harian/bulanan */
function makeBuckets(range, mode) {
  const i0 = isoToIdx(range.start), i1 = isoToIdx(range.end);
  if (mode === "day") return Array.from({ length: i1 - i0 + 1 }, (_, k) => { const s = idxToIso(i0 + k); return { i0: i0 + k, i1: i0 + k, label: `${s.slice(8)} ${BULAN_PENDEK[+s.slice(5, 7) - 1]}`, full: s }; });
  const out = [];
  for (let a = monthAbs(range.start); a <= monthAbs(range.end); a++) {
    const s = monthStartIso(a), e = monthEndIso(a);
    out.push({ i0: isoToIdx(s), i1: isoToIdx(e), label: `${BULAN_PENDEK[a % 12]} ${Math.floor(a / 12)}`, full: s });
  }
  return out;
}
const rangeIdx = range => [isoToIdx(range.start), isoToIdx(range.end)];

/* ---------- kelengkapan & ketepatan pengisian RM ---------- */
const KASUS_MUTU = ["Kebidanan","Perinatal","Kelainan Kongenital","Bedah","Anak","Penyakit Dalam","Saraf"];
const BOBOT_KASUS = { Kebidanan:.14, Perinatal:.10, "Kelainan Kongenital":.05, Bedah:.20, Anak:.18, "Penyakit Dalam":.28, Saraf:.05 };
const LENGKAP_KASUS = { Kebidanan:66, Perinatal:71, "Kelainan Kongenital":59, Bedah:82, Anak:84, "Penyakit Dalam":86, Saraf:90 };   // % lengkap ≤24 jam, Okt 2026
const TEPAT_KASUS   = { Kebidanan:76, Perinatal:78, "Kelainan Kongenital":70, Bedah:85, Anak:88, "Penyakit Dalam":90, Saraf:93 };   // % tepat waktu pengisian, Okt 2026
const LENGKAP_POLI = [88, 82, 79, 86, 84, 87, 82, 71, 58, 80];
const TEPAT_POLI   = [92, 88, 84, 90, 89, 91, 86, 78, 70, 85];
const I_OKT26 = isoToIdx("2026-10-15");
/* ketidaklengkapan makin kecil seiring waktu (perbaikan bertahap) */
const perbaikan = (base, selisihBulan) => 100 - clamp((100 - base) * Math.max(.15, 1 + .03 * selisihBulan), 0, 65);
const pctPoli = (tabel, p, di, salt) => +clamp(perbaikan(tabel[p], (I_OKT26 - di) / 30.4) + (mulberry(p * 7919 + di * 31 + salt)() - .5) * 5, 20, 100).toFixed(1);
const lengkapPoli = (p, di) => pctPoli(LENGKAP_POLI, p, di, 11);
const tepatPoli = (p, di) => pctPoli(TEPAT_POLI, p, di, 29);
function pctKasus(tabel, kasus, mAbs, salt) {
  const sel = monthAbs("2026-10-01") - mAbs;
  const f = k => perbaikan(tabel[k], sel) + (mulberry(mAbs * 131 + k.length * 17 + salt)() - .5) * 3;
  if (kasus === "Semua") return +clamp(KASUS_MUTU.reduce((s, k) => s + BOBOT_KASUS[k] * f(k), 0), 20, 100).toFixed(1);
  return +clamp(f(kasus), 20, 100).toFixed(1);
}
const lengkapKasus = (kasus, mAbs) => pctKasus(LENGKAP_KASUS, kasus, mAbs, 3);
const tepatKasus = (kasus, mAbs) => pctKasus(TEPAT_KASUS, kasus, mAbs, 5);

/* ---------- sebaran pasien per kecamatan per bulan ---------- */
function sebaranBulan(kat, mAbs) {
  const m = mAbs % 12, out = {};
  const musim = kat === "dbd" ? 1 + .9 * Math.cos(2 * Math.PI * (m - 1.5) / 12) : 1 + .12 * Math.sin(2 * Math.PI * m / 12);
  KECAMATAN.forEach((k, j) => {
    const r = mulberry(mAbs * 977 + j * 53 + kat.length * 11)();
    out[k.nama] = Math.max(0, Math.round(SEBARAN[kat][k.nama] / 3 * musim * (.75 + .5 * r)));
  });
  return out;
}
