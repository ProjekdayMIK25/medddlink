/* =========================================================
   KARTU GRAFIK dengan filter (dipakai Laporan, Kelengkapan RM, Ketepatan RM)
   + LAPORAN, KELENGKAPAN/KETEPATAN RM, PETA SEBARAN, STATISTIK PELAYANAN
   ========================================================= */
const SHORT_POLI = POLI.map(n => n.replace(" (Rawat Inap)", ""));
const DEF_DAY = { start: "2026-11-01", end: "2026-11-30" };
const DEF_AGG = { day: DEF_DAY, month: { start: "2026-10-01", end: "2026-12-31" } };     // grafik persentase / agregat
const DEF_TREN = { day: DEF_DAY, month: { start: "2026-01-01", end: "2026-12-31" } };   // grafik tren
const pieTip = { callbacks: { label: c => { const t = c.dataset.data.reduce((a, b) => a + b, 0); return `${c.label}: ${fmtN(c.raw)} (${num((t ? Math.round(c.raw / t * 1000) / 10 : 0).toFixed(1))}%)`; } } };
const pieOpts = { plugins: { legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } }, tooltip: pieTip } };
const axisX = (mode, extra = "") => ({ display: true, text: (mode === "day" ? "Harian" : "Bulanan") + extra });
const xTicks = { autoSkip: true, maxTicksLimit: 12, maxRotation: 0 };

/* ---------- pabrik kartu grafik ---------- */
function buildCard(host, cfg) {
  const el = document.createElement("div");
  el.className = "card ccard" + (cfg.wide ? " wide" : "");
  el.innerHTML = `<div class="cc-head"><h4>${esc(cfg.title)}</h4>
      ${cfg.modes.length > 1 ? `<div class="seg" role="group" aria-label="Mode tampilan"><button type="button" data-m="day">Harian</button><button type="button" data-m="month">Bulanan</button></div>`
                             : `<span class="cc-tag">${cfg.modes[0] === "day" ? "Harian" : "Bulanan"}</span>`}</div>
    ${cfg.extra ? `<div class="cc-extra">${cfg.extra}</div>` : ""}
    <div class="cc-pick"></div>
    <div class="cbox ${cfg.size || ""}"><canvas id="ch-${cfg.id}" role="img" aria-label="${esc(cfg.title)}"></canvas></div>`;
  host.appendChild(el);
  const st = { mode: cfg.modes[0], ranges: { day: cfg.def.day && { ...cfg.def.day }, month: cfg.def.month && { ...cfg.def.month } } };
  const cur = () => st.ranges[st.mode];
  const pk = RangePicker($(".cc-pick", el), { mode: st.mode, min: SIM_MIN, max: SIM_MAX, start: cur().start, end: cur().end,
    onChange: r => { st.ranges[st.mode] = { start: r.start, end: r.end }; refresh(); } });
  const refresh = () => cfg.render({ cid: "ch-" + cfg.id, mode: st.mode, range: cur(), el });
  $$(".seg button", el).forEach(b => {
    b.classList.toggle("on", b.dataset.m === st.mode);
    b.onclick = () => { st.mode = b.dataset.m; $$(".seg button", el).forEach(x => x.classList.toggle("on", x === b)); pk.set(st.mode, cur().start, cur().end); refresh(); };
  });
  $$("[data-cc]", el).forEach(i => i.addEventListener("input", refresh));
  return { refresh, el, st };
}
function buildAll(host, list, store) { host.innerHTML = ""; list.forEach(c => store.push(buildCard(host, c))); }

/* =========================================================
   LAPORAN – 12 grafik
   ========================================================= */
const trendCfg = (id, title, color, fn) => ({ id, title, modes: ["day", "month"], def: DEF_TREN, render({ cid, mode, range }) {
  const bs = makeBuckets(range, mode);
  makeChart(cid, { type: "line", data: { labels: bs.map(b => b.label), datasets: [{ label: title, data: bs.map(b => sumDays(b.i0, b.i1, fn)), borderColor: color, backgroundColor: color + "30", fill: true, tension: .25, borderWidth: 2, pointRadius: bs.length > 45 ? 0 : 3 }] },
    options: { interaction: { mode: "index", intersect: false }, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 }, title: { display: true, text: "Jumlah pasien" } }, x: { ticks: xTicks, title: axisX(mode) } } } });
} });
const pieCfg = (id, title, labels, getVals, colors) => ({ id, title, modes: ["day", "month"], def: DEF_AGG, size: "pie", render({ cid, range }) {
  const [i0, i1] = rangeIdx(range);
  makeChart(cid, { type: "doughnut", data: { labels, datasets: [{ data: getVals(i0, i1), backgroundColor: colors || PALET, borderColor: "#fff", borderWidth: 2 }] }, options: pieOpts });
} });

const LAP_LIST = [
  trendCfg("tren-all", "Tren Kunjungan Pasien Keseluruhan", "#5b8def", visitsAll),
  trendCfg("tren-ri", "Tren Kunjungan Pasien Rawat Inap", "#b48cf2", visitsRI),
  trendCfg("tren-rj", "Tren Kunjungan Pasien Rawat Jalan", "#f27b8e", visitsRJ),
  pieCfg("poli", "Persentase Kunjungan Poli", SHORT_POLI, (a, b) => sumArr(a, b, "poli", 10)),
  { id: "top10", title: "10 Besar Penyakit", modes: ["day", "month"], def: DEF_AGG, render({ cid, range }) {
    const [i0, i1] = rangeIdx(range), top = sumArr(i0, i1, "pen", DIS.length).map((v, j) => [DIS[j][0], v]).sort((a, b) => b[1] - a[1]).slice(0, 10);
    makeChart(cid, { type: "bar", data: { labels: top.map(x => x[0]), datasets: [{ label: "Jumlah kasus", data: top.map(x => x[1]), backgroundColor: "#9c4a6a", borderRadius: 4 }] },
      options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { ticks: { font: { size: 9 } }, grid: { display: false } } } } });
  } },
  pieCfg("baru-lama", "Persentase Pasien Baru dan Lama", ["Pasien baru", "Pasien lama"], (a, b) => { const bar = sumDays(a, b, d => d.baru.reduce((x, y) => x + y, 0)), tot = sumDays(a, b, visitsAll); return [bar, tot - bar]; }, ["#f27b8e", "#5b8def"]),
  { id: "baru-lama-poli", title: "Perbandingan Pasien Baru dan Lama menurut Poli", modes: ["day", "month"], def: DEF_AGG, render({ cid, range }) {
    const [i0, i1] = rangeIdx(range), tot = sumArr(i0, i1, "poli", 10), baru = sumArr(i0, i1, "baru", 10);
    makeChart(cid, { type: "bar", data: { labels: SHORT_POLI, datasets: [{ label: "Pasien baru", data: baru, backgroundColor: "#f27b8e", borderRadius: 3 }, { label: "Pasien lama", data: tot.map((v, j) => v - baru[j]), backgroundColor: "#5b8def", borderRadius: 3 }] },
      options: { plugins: { legend: { position: "bottom", labels: { boxWidth: 10 } } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { ticks: { font: { size: 9 }, maxRotation: 40 }, grid: { display: false } } } } });
  } },
  pieCfg("bayar", "Persentase BPJS, Umum, dan Asuransi Lainnya", ["BPJS", "Umum", "Asuransi lainnya"], (a, b) => sumArr(a, b, "bayar", 3), ["#24857f", "#f7a76c", "#b48cf2"]),
  pieCfg("kategori", "Persentase Pasien menurut Kategori Perawatan", ["Rawat jalan", "Rawat inap"], (a, b) => [sumDays(a, b, visitsRJ), sumDays(a, b, visitsRI)], ["#5b8def", "#f27b8e"]),
  { id: "puas", title: "Tingkat Kepuasan Pasien", modes: ["day", "month"], def: DEF_TREN, render({ cid, mode, range }) {
    const bs = makeBuckets(range, mode);
    const vals = bs.map(b => { const n = sumDays(b.i0, b.i1, d => d.puas.n); return n ? +(sumDays(b.i0, b.i1, d => d.puas.n * d.puas.s) / n).toFixed(1) : 0; });
    makeChart(cid, { type: "line", data: { labels: bs.map(b => b.label), datasets: [{ label: "Pasien puas (%)", data: vals, borderColor: "#24857f", backgroundColor: "#24857f", tension: .25, borderWidth: 2, pointRadius: bs.length > 45 ? 0 : 3 },
        { label: "Target 85%", data: bs.map(() => 85), borderColor: "#999", borderDash: [6, 4], pointRadius: 0, borderWidth: 1.5 }] },
      options: { interaction: { mode: "index", intersect: false }, plugins: { legend: { position: "bottom", labels: { boxWidth: 12 } } }, scales: { y: { min: 60, max: 100, ticks: { callback: v => v + "%" }, title: { display: true, text: "Pasien puas" } }, x: { ticks: xTicks, title: axisX(mode) } } } });
  } },
  { id: "bed", title: "Jumlah Tempat Tidur Terisi dan Tersedia", modes: ["day", "month"], def: DEF_TREN, render({ cid, mode, range }) {
    const bs = makeBuckets(range, mode), terisi = bs.map(b => +(sumDays(b.i0, b.i1, d => d.bed.reduce((x, y) => x + y, 0)) / (b.i1 - b.i0 + 1)).toFixed(1));
    makeChart(cid, { type: "line", data: { labels: bs.map(b => b.label), datasets: [{ label: "Terisi", data: terisi, borderColor: "#f27b8e", backgroundColor: "#f27b8e", tension: .25, borderWidth: 2, pointRadius: bs.length > 45 ? 0 : 3 },
        { label: "Tersedia", data: terisi.map(v => +(TT_TOTAL - v).toFixed(1)), borderColor: "#5b8def", backgroundColor: "#5b8def", tension: .25, borderWidth: 2, pointRadius: bs.length > 45 ? 0 : 3 }] },
      options: { interaction: { mode: "index", intersect: false }, plugins: { legend: { position: "bottom", labels: { boxWidth: 12 } } }, scales: { y: { beginAtZero: true, max: TT_TOTAL, title: { display: true, text: `Tempat tidur (total ${TT_TOTAL})` } }, x: { ticks: xTicks, title: axisX(mode, mode === "month" ? " (rata-rata harian)" : "") } } } });
  } },
  { id: "kelas", title: "Ketersediaan Tempat Tidur menurut Kelas Perawatan", modes: ["day", "month"], def: DEF_AGG, render({ cid, mode, range }) {
    const [i0, i1] = rangeIdx(range), n = i1 - i0 + 1, terisi = sumArr(i0, i1, "bed", 5).map(v => +(v / n).toFixed(1));
    makeChart(cid, { type: "bar", data: { labels: KELAS_BED.map(c => "Kelas " + c.k), datasets: [{ label: "Terisi", data: terisi, backgroundColor: "#f27b8e" }, { label: "Tersedia", data: terisi.map((v, j) => +(KELAS_BED[j].cap - v).toFixed(1)), backgroundColor: "#a5d6a7" }] },
      options: { plugins: { legend: { position: "bottom", labels: { boxWidth: 10 } }, tooltip: { callbacks: { footer: items => `Kapasitas ${KELAS_BED[items[0].dataIndex].cap} tempat tidur` } } },
        scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, beginAtZero: true, title: { display: true, text: mode === "day" && n === 1 ? "Tempat tidur" : "Tempat tidur (rata-rata harian)" } } } } });
  } }
];
const lapCards = [];
function renderLaporan() {
  if (!lapCards.length) buildAll($("#lapGrid"), LAP_LIST, lapCards);
  lapCards.forEach(c => c.refresh());
}

/* =========================================================
   RME → KELENGKAPAN RM
   ========================================================= */
const kasusSelect = `<label class="inl">Jenis kasus<select class="field pill-select" data-cc style="width:auto"><option value="Semua">Semua jenis kasus</option>${KASUS_MUTU.map(k => `<option>${k}</option>`).join("")}</select></label>`;
const selKasus = el => $("select[data-cc]", el).value;
const ketRange = r => `${fmtDMY(r.start)} – ${fmtDMY(r.end)}`;

const DEF_POLI_HARI = { day: { start: "2026-11-24", end: "2026-11-30" } };
/* bar horizontal per poli: tipe "tl" = % tidak lengkap, "l" = % lengkap */
const poliBar = (tipe) => ({ render({ cid, range }) {
  const [i0, i1] = rangeIdx(range), lengkap = tipe === "l";
  const rows = POLI.map((n, p) => { let b = 0, tl = 0; for (let di = i0; di <= i1; di++) { const v = DAYS[di].poli[p]; b += v; tl += v * (100 - lengkapPoli(p, di)) / 100; } const pt = b ? tl / b * 100 : 0; return { n: SHORT_POLI[p], b, pct: +(lengkap ? 100 - pt : pt).toFixed(1) }; }).sort((a, b) => b.pct - a.pct);
  makeChart(cid, { type: "bar", data: { labels: rows.map(r => r.n), datasets: [{ data: rows.map(r => r.pct), backgroundColor: rows.map(r => lengkap ? (r.pct >= 75 ? "#24857f" : "#a8d3cf") : (r.pct > 25 ? "#d6456f" : "#e3c4cf")), borderRadius: 4 }] },
    options: { indexAxis: "y", plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${num(c.raw)}% ${lengkap ? "lengkap" : "tidak lengkap"} (${fmtN(rows[c.dataIndex].b)} berkas)` } } },
      scales: { x: { min: 0, max: lengkap ? 100 : 60, ticks: { callback: v => v + "%" }, title: { display: true, text: lengkap ? "% berkas lengkap" : "% berkas tidak lengkap" } }, y: { grid: { display: false } } } } });
} });
const trenLine = (label, color, yTitle, fn) => ({ render({ cid, range, el }) {
  const kasus = selKasus(el), bs = makeBuckets(range, "month");
  makeChart(cid, { type: "line", data: { labels: bs.map(b => b.label), datasets: [{ label: kasus === "Semua" ? "Semua jenis kasus" : kasus, data: bs.map(b => fn(kasus, monthAbs(b.full))), borderColor: color, backgroundColor: color, tension: .3, borderWidth: 2 }] },
    options: { interaction: { mode: "index", intersect: false }, plugins: { legend: { display: false } }, scales: { y: { min: 20, max: 100, ticks: { callback: v => v + "%" }, title: { display: true, text: yTitle } }, x: { ticks: xTicks, title: axisX("month") } } } });
} });
const KEL_LIST = [
  { id: "kel-poli", title: "Persentase Berkas Tidak Lengkap per Poli", modes: ["day"], def: DEF_POLI_HARI, size: "tall", ...poliBar("tl") },
  { id: "kel-harian", title: "Persentase Berkas Lengkap per Poli", modes: ["day"], def: DEF_POLI_HARI, size: "tall", ...poliBar("l") },
  { id: "kel-tren", title: "Tren Kelengkapan RM", modes: ["month"], def: { month: { start: "2026-01-01", end: "2026-12-31" } }, extra: kasusSelect, size: "tall", wide: true, ...trenLine("", "#d6456f", "% berkas lengkap", lengkapKasus) }
];
const kelCards = [];
function renderKelengkapan() {
  if (!kelCards.length) buildAll($("#kelGrid"), KEL_LIST, kelCards);
  kelCards.forEach(c => c.refresh());
}

/* =========================================================
   RME → KETEPATAN RM (ketepatan waktu pengisian RM)
   ========================================================= */
const tepatBar = (tipe) => ({ render({ cid, range }) {
  const [i0, i1] = rangeIdx(range), tepat = tipe === "t";
  const rows = POLI.map((n, p) => { let b = 0, tpw = 0; for (let di = i0; di <= i1; di++) { const v = DAYS[di].poli[p]; b += v; tpw += v * tepatPoli(p, di) / 100; } const t = b ? tpw / b * 100 : 0; return { n: SHORT_POLI[p], b, pct: +(tepat ? t : 100 - t).toFixed(1) }; }).sort((a, b) => b.pct - a.pct);
  makeChart(cid, { type: "bar", data: { labels: rows.map(r => r.n), datasets: [{ data: rows.map(r => r.pct), backgroundColor: rows.map(r => tepat ? (r.pct >= 75 ? "#24857f" : "#a8d3cf") : (r.pct > 25 ? "#d6456f" : "#e3c4cf")), borderRadius: 4 }] },
    options: { indexAxis: "y", plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${num(c.raw)}% ${tepat ? "tepat waktu (≤ 24 jam)" : "tidak tepat waktu"} (${fmtN(rows[c.dataIndex].b)} berkas)` } } },
      scales: { x: { min: 0, max: tepat ? 100 : 60, ticks: { callback: v => v + "%" }, title: { display: true, text: tepat ? "% berkas tepat waktu" : "% berkas tidak tepat waktu" } }, y: { grid: { display: false } } } } });
} });
const TEPAT_LIST = [
  { id: "tepat-poli", title: "Persentase Berkas Tepat Waktu per Poli", modes: ["day"], def: DEF_POLI_HARI, size: "tall", ...tepatBar("t") },
  { id: "tidak-tepat-poli", title: "Persentase Berkas Tidak Tepat Waktu per Poli", modes: ["day"], def: DEF_POLI_HARI, size: "tall", ...tepatBar("tt") },
  { id: "tepat-tren", title: "Tren Ketepatan Waktu Pengisian RM", modes: ["month"], def: { month: { start: "2026-01-01", end: "2026-12-31" } }, extra: kasusSelect, size: "tall", wide: true, ...trenLine("", "#24857f", "% berkas tepat waktu", tepatKasus) }
];
const tepatCards = [];
const fmtWaktu = d => `${fmtTglPendek(iso(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())))} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
function renderKetepatan() {
  if (!tepatCards.length) buildAll($("#tepatGrid"), TEPAT_LIST, tepatCards);
  tepatCards.forEach(c => c.refresh());
  $("#tepatBody").innerHTML = [...state.patients].sort((a, b) => a.tgl.localeCompare(b.tgl)).map(p => {
    const t0 = new Date(`${p.tgl}T${p.jam}:00`), t1 = new Date(t0.getTime() + p.isiJam * 36e5), ok = p.isiJam <= 24;
    return `<tr><td>${p.rm}</td><td>${esc(p.nama)}</td><td>${esc(p.poli)}</td><td>${fmtWaktu(t0)}</td><td>${fmtWaktu(t1)}</td><td>${p.isiJam} jam</td>
      <td>${ok ? `<span class="badge b-ok">Tepat waktu (≤24 jam)</span>` : `<span class="badge b-no">Tidak tepat waktu</span>`}</td></tr>`;
  }).join("");
}

/* =========================================================
   PETA SEBARAN PASIEN (+ filter bulan)
   ========================================================= */
function fillMonthSelect(sel, selectedKey) {
  sel.innerHTML = [...MONTH_STATS].reverse().map(m => `<option value="${m.key}">${BULAN[m.m]} ${m.y}</option>`).join("");
  sel.value = selectedKey;
}
fillMonthSelect($("#petaBulan"), "2026-10");
$("#petaKat").addEventListener("change", renderPeta);
$("#petaBulan").addEventListener("change", renderPeta);
function seeded(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
function renderPeta() {
  const kat = $("#petaKat").value, mAbs = monthAbs($("#petaBulan").value + "-01"), data = sebaranBulan(kat, mAbs);
  if (typeof L !== "undefined") {
    if (!state.map) {
      state.map = L.map("map", { scrollWheelZoom: false }).setView([-7.8005, 110.372], 13);
      // Peta dasar: OpenStreetMap bila dibuka lewat http/https; Esri bila lewat file:// (OSM menolak halaman tanpa Referer)
      const OSM = ["https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", "© OpenStreetMap contributors"];
      const ESRI = ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", "Tiles © Esri — Esri, HERE, Garmin, © OpenStreetMap contributors"];
      const TILE_SOURCES = location.protocol === "file:" ? [ESRI] : [OSM, ESRI];
      let src = 0, errs = 0;
      const addTiles = () => {
        const layer = L.tileLayer(TILE_SOURCES[src][0], { maxZoom: 19, subdomains: "abc", attribution: TILE_SOURCES[src][1] });
        layer.on("tileerror", () => { if (++errs > 4 && src < TILE_SOURCES.length - 1) { errs = 0; src++; state.map.removeLayer(layer); addTiles(); } });
        layer.addTo(state.map);
      };
      addTiles();
    }
    if (state.mapLayer) state.mapLayer.remove();
    state.mapLayer = L.layerGroup().addTo(state.map);
    const rnd = seeded(kat.length * 97 + 13 + mAbs * 31);
    KECAMATAN.forEach(k => {
      for (let i = 0; i < (data[k.nama] || 0); i++)
        L.circleMarker([k.lat + (rnd() - .5) * .009, k.lng + (rnd() - .5) * .009], { radius: 4, color: "#d32f2f", weight: 1, fillColor: "#e53935", fillOpacity: .85 }).bindTooltip(k.nama).addTo(state.mapLayer);
      L.marker([k.lat, k.lng], { icon: L.divIcon({ className: "", html: `<span style="font-size:10px;font-weight:700;color:#333;text-shadow:0 0 3px #fff">${k.nama}</span>` }) }).addTo(state.mapLayer);
    });
    setTimeout(() => state.map.invalidateSize(), 50);
  } else {
    $("#map").innerHTML = `<p class="empty">Peta membutuhkan koneksi internet (Leaflet + OpenStreetMap).</p>`;
  }
  const sorted = Object.entries(data).sort((a, b) => b[1] - a[1]), total = sorted.reduce((s, x) => s + x[1], 0) || 1;
  makeChart("chKec", { type: "bar", data: { labels: sorted.map(x => x[0]), datasets: [{ label: "Pasien", data: sorted.map(x => x[1]), backgroundColor: "#f07b86", borderRadius: 4 }] },
    options: { indexAxis: "y", plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${c.raw} pasien (${Math.round(c.raw / total * 100)}%)` } } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } } } });
}

/* =========================================================
   STATISTIK PELAYANAN
   ========================================================= */
const IDEAL_RI = [
  { k:"BOR", nama:"Bed Occupancy Rate",        unit:"%",            teks:"60–85%",          min:60, max:85 },
  { k:"LOS", nama:"Length of Stay",            unit:"hari",         teks:"6–9 hari",        min:6,  max:9 },
  { k:"TOI", nama:"Turn Over Interval",        unit:"hari",         teks:"1–3 hari",        min:1,  max:3 },
  { k:"BTO", nama:"Bed Turn Over",             unit:"kali/thn",     teks:"40–50 kali",      min:40, max:50 },
  { k:"NDR", nama:"Net Death Rate",            unit:"‰",            teks:"< 25‰",           max:25 },
  { k:"GDR", nama:"Gross Death Rate",          unit:"‰",            teks:"< 45‰",           max:45 },
  { k:"MMR", nama:"Maternal Mortality Ratio",  unit:"/100.000 KH",  teks:"< 70 /100.000 KH", max:70 },
  { k:"IMR", nama:"Infant Mortality Rate",     unit:"/1.000 KH",    teks:"< 16 /1.000 KH",   max:16 }
];
function indikatorRI({ TT, t, HP, D, LD, M, M48, KH, MI, MB }) {
  return {
    BOR: TT && t ? HP / (TT * t) * 100 : 0,
    LOS: D ? LD / D : 0,
    TOI: D ? (TT * t - HP) / D : 0,
    BTO: TT && t ? D / TT * 365 / t : 0,
    NDR: D ? M48 / D * 1000 : 0,
    GDR: D ? M / D * 1000 : 0,
    MMR: KH ? MI / KH * 100000 : 0,
    IMR: KH ? MB / KH * 1000 : 0
  };
}
function statusRI(def, v) {
  const low = def.min !== undefined && v < def.min, high = def.max !== undefined && v > def.max;
  return { ok: !low && !high, teks: low ? "Di bawah ideal" : "Di atas ideal" };
}
const badgeRI = (def, v) => { const s = statusRI(def, v); return s.ok ? `<span class="badge b-ok" style="width:max-content">Sesuai</span>` : `<span class="badge b-warn" style="width:max-content">${s.teks}</span>`; };
const hitungBulan = m => indikatorRI({ TT: TT_TOTAL, t: m.hari, HP: m.hp, D: m.d, LD: m.ld, M: m.mati, M48: m.mati48, KH: m.kh, MI: m.matiIbu, MB: m.matiBayi });
const fmtInd = (k, v) => k === "MMR" ? fmtN(Math.round(v)) : num(v.toFixed(1));

const STAT_IDS = ["bjTT","bjT","bjHP","bjD","bjLD","bjMati","bjMati48","bjKH","bjMI","bjMB"];
STAT_IDS.forEach(id => $("#" + id).addEventListener("input", calcBJ));
function calcBJ() {
  const v = id => Number($("#" + id).value) || 0;
  const r = indikatorRI({ TT: v("bjTT"), t: v("bjT"), HP: v("bjHP"), D: v("bjD"), LD: v("bjLD"), M: v("bjMati"), M48: v("bjMati48"), KH: v("bjKH"), MI: v("bjMI"), MB: v("bjMB") });
  $("#bjCards").innerHTML = IDEAL_RI.map(d => `<div class="bj-card"><span class="lbl">${d.k}</span><b>${fmtInd(d.k, r[d.k])} <small>${d.unit}</small></b>
    <small>${d.nama}</small><small>Ideal ${d.teks}</small>${badgeRI(d, r[d.k])}</div>`).join("");
  return r;
}
fillMonthSelect($("#stBulan"), "2026-10");
$("#stBulan").addEventListener("change", renderStatistik);
{ const th = [...new Set(MONTH_STATS.map(m => m.y))].reverse(); $("#bjTahun").innerHTML = th.map(y => `<option>${y}</option>`).join(""); $("#bjTahun").value = "2026"; }
$("#bjTahun").addEventListener("change", renderBJTahunan);

function renderStatistik() {
  const ms = MONTH_STATS.find(m => m.key === $("#stBulan").value);
  const set = (id, v) => $("#" + id).value = v;
  set("bjTT", TT_TOTAL); set("bjT", ms.hari); set("bjHP", ms.hp); set("bjD", ms.d); set("bjLD", ms.ld); set("bjMati", ms.mati); set("bjMati48", ms.mati48); set("bjKH", ms.kh); set("bjMI", ms.matiIbu); set("bjMB", ms.matiBayi);
  calcBJ();
  // grafik tiap indikator: 12 bulan pada tahun yang dipilih, bulan terpilih disorot
  $("#stTrenJudul").textContent = `Grafik Tiap Indikator · Tahun ${ms.y} (disorot: ${BULAN[ms.m]})`;
  const host = $("#stCharts");
  if (!host.children.length) host.innerHTML = IDEAL_RI.map(d => `<div class="st-card"><h4>${d.k} <small>${d.nama}</small></h4><p class="sub">Ideal ${d.teks}</p><div class="cbox short"><canvas id="ch-st-${d.k}" role="img" aria-label="Grafik ${d.k}"></canvas></div></div>`).join("");
  const tahun = MONTH_STATS.filter(m => m.y === ms.y), hit = tahun.map(hitungBulan);
  IDEAL_RI.forEach(d => {
    const vals = hit.map(r => +r[d.k].toFixed(d.k === "MMR" ? 0 : 1)), lines = [];
    if (d.min !== undefined) lines.push({ label: "Batas bawah", data: vals.map(() => d.min), borderColor: "#24857f", borderDash: [5, 4], pointRadius: 0, borderWidth: 1.2 });
    if (d.max !== undefined) lines.push({ label: "Batas atas", data: vals.map(() => d.max), borderColor: "#d6456f", borderDash: [5, 4], pointRadius: 0, borderWidth: 1.2 });
    makeChart("ch-st-" + d.k, { type: "line", data: { labels: tahun.map(m => BULAN_PENDEK[m.m]), datasets: [
        { label: `${d.k} (${d.unit})`, data: vals, borderColor: "#5b8def", backgroundColor: "#5b8def", tension: .25, borderWidth: 2,
          pointRadius: tahun.map(m => m.key === ms.key ? 6 : 2.5), pointBackgroundColor: tahun.map(m => m.key === ms.key ? "#d6456f" : "#5b8def") }, ...lines ] },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: d.min === undefined, title: { display: true, text: d.unit } }, x: { grid: { display: false } } } } });
  });
  renderBJTahunan();
}

/* diagram Barber-Johnson per tahun (model grafik klasik): X = TOI, Y = LOS (AVLOS).
   Garis BOR (biru) dan garis BTO (merah marun) melalui titik rata-rata tahunan; garis kuning = TOI; area hijau = daerah efisien. */
const bjAreaPlugin = { id: "bjArea", beforeDatasetsDraw(chart) {
  const { ctx, scales: { x, y } } = chart, pts = chart.options.bjArea; if (!pts) return;
  ctx.save(); ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(x.getPixelForValue(p.x), y.getPixelForValue(p.y)) : ctx.moveTo(x.getPixelForValue(p.x), y.getPixelForValue(p.y)));
  ctx.closePath(); ctx.fillStyle = "#b9d99b"; ctx.fill();
  const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
  ctx.translate(x.getPixelForValue(cx), y.getPixelForValue(cy)); ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#1f2b12"; ctx.font = "800 12px 'Open Sans', sans-serif"; ctx.textAlign = "center"; ctx.fillText("EFISIENSI", 0, 4);
  ctx.restore();
}, afterDatasetsDraw(chart) {
  const ref = chart.options.bjRef;
  if (ref) { const { ctx, scales: { x, y } } = chart, px = (X, Y) => [x.getPixelForValue(X), y.getPixelForValue(Y)];
    ctx.save(); ctx.beginPath(); ctx.rect(x.left, y.top, x.width, y.height); ctx.clip();
    ref.forEach(l => { const [x1, y1] = px(...l.a), [x2, y2] = px(...l.b), t = l.t;
      ctx.save(); ctx.translate(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t); ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
      ctx.font = "700 10px 'Open Sans', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.strokeText(l.text, 0, 0); ctx.fillStyle = l.color; ctx.fillText(l.text, 0, 0); ctx.restore(); });
    ctx.restore(); }
  const ds = chart.data.datasets[chart.data.datasets.length - 1]; if (!ds.pointLabel) return;
  const pt = chart.getDatasetMeta(chart.data.datasets.length - 1).data[0], ctx = chart.ctx;
  ctx.save(); ctx.font = "700 11px 'Open Sans', sans-serif"; ctx.fillStyle = "#1a6e9c"; ctx.fillText(ds.pointLabel, pt.x + 9, pt.y - 8); ctx.restore();
} };
function renderBJTahunan() {
  const y = +$("#bjTahun").value, tahun = MONTH_STATS.filter(m => m.y === y);
  const sum = k => tahun.reduce((s, m) => s + m[k], 0), hari = sum("hari");
  const a = indikatorRI({ TT: TT_TOTAL, t: hari, HP: sum("hp"), D: sum("d"), LD: sum("ld"), M: sum("mati"), M48: sum("mati48"), KH: sum("kh"), MI: sum("matiIbu"), MB: sum("matiBayi") });
  $("#bjJudul").textContent = `Diagram Barber-Johnson Tahun ${y}`;
  const XMAX = 10, YMAX = 22, toi = +a.TOI.toFixed(2), los = +a.LOS.toFixed(2), r = los / toi, s = los + toi;
  $("#bjLegend").innerHTML = `<span style="color:#1a6e9c">BOR <i>: ${num(a.BOR.toFixed(1))} %</i></span><span style="color:#7b2d3a">BTO <i>: ${Math.round(a.BTO)} KALI</i></span>
    <span style="color:#8a8d99">AVLOS <i>: ${num(a.LOS.toFixed(1))} HARI</i></span><span style="color:#b38f00">TOI <i>: ${num(a.TOI.toFixed(1))} HARI</i></span><span style="color:#444">PERIODE <i>: ${hari}</i></span>`;
  const rb = b => b / (100 - b), sud = (b, t) => { const x = (365 / t) / (1 + rb(b)); return { x, y: x * rb(b) }; };
  /* daerah efisien model klasik: TOI 1–3 hari, di atas garis BOR 75 %, sampai batas atas AVLOS (12 hari) */
  const area = [{ x: 1, y: 3 }, { x: 3, y: 9 }, { x: 3, y: YMAX }, { x: 1, y: YMAX }];
  /* garis acuan (patokan visual) */
  const REF_BOR = "#e8743b", REF_BTO = "#2f9e44";
  const refBor = [50, 70, 80, 90].map(r => { const sl = rb(r), xe = Math.min(XMAX, YMAX / sl); return { text: `BOR ${r}%`, color: REF_BOR, a: [0, 0], b: [xe, xe * sl], t: .93 }; });
  const refBto = [[30, "30"], [20, "20"], [15, "15"], [12.5, "12,5"]].map(([r, tx]) => { const S = 365 / r; return { text: `BTO ${tx}`, color: REF_BTO, a: [Math.max(0, S - YMAX), Math.min(S, YMAX)], b: [Math.min(S, XMAX), Math.max(0, S - XMAX)], t: S > YMAX ? .45 : .5 }; });
  const refAll = [...refBor, ...refBto];
  const refDs = refAll.map(l => ({ data: [{ x: l.a[0], y: l.a[1] }, { x: l.b[0], y: l.b[1] }], showLine: true, borderColor: l.color, borderWidth: 1.1, borderDash: [5, 3], pointRadius: 0, pointHoverRadius: 0 }));
  const garisBOR = [{ x: 0, y: 0 }, { x: Math.min(XMAX, YMAX / r), y: Math.min(XMAX * r, YMAX) }];
  makeChart("chBJ", { type: "scatter", plugins: [bjAreaPlugin], data: { datasets: [
      ...refDs,
      { label: "BOR", data: garisBOR, showLine: true, borderColor: "#1a6e9c", borderWidth: 2, pointRadius: 0 },
      { label: "BTO", data: [{ x: 0, y: s }, { x: s, y: 0 }], showLine: true, borderColor: "#7b2d3a", borderWidth: 2, pointRadius: 0 },
      { label: "TOI", data: [{ x: toi, y: 0 }, { x: toi, y: los }], showLine: true, borderColor: "#e0b400", borderWidth: 2.5, pointRadius: 0 },
      { label: "AVLOS", data: [{ x: 0, y: los }, { x: toi, y: los }], showLine: true, borderColor: "#6b6f7d", borderWidth: 1.2, pointRadius: 0 },
      { label: "Rata-rata tahun " + y, data: [{ x: toi, y: los }], backgroundColor: "#1a6e9c", borderColor: "#1a6e9c", pointRadius: 5, pointLabel: `BOR: ${num(a.BOR.toFixed(0))}%` } ] },
    options: { bjArea: area, bjRef: refAll, plugins: { legend: { display: false }, tooltip: { filter: it => it.datasetIndex === refDs.length + 4, callbacks: { label: c => `TOI ${num(c.parsed.x)} hari · LOS ${num(c.parsed.y)} hari` } } },
      scales: { x: { min: 0, max: XMAX, ticks: { stepSize: 1 }, grid: { color: "#8d909c", lineWidth: .8 }, title: { display: true, text: "TURN OVER INTERVAL (HARI)", font: { size: 10 } } },
                y: { min: 0, max: YMAX, ticks: { stepSize: 2 }, grid: { color: "#8d909c", lineWidth: .8 }, title: { display: true, text: "AVERAGE LENGTH OF STAY (HARI)", font: { size: 10 } } } } } });
}
