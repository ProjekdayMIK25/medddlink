/* =========================================================
   RangePicker – filter tanggal/bulan bergaya slicer "Date" (Manual / Relatif + slider)
   Dipakai di RME, Laporan, Kelengkapan & Ketepatan RM.
   mode "day"   → memilih rentang tanggal (kalender)
   mode "month" → memilih rentang bulan (kisi 12 bulan)
   ========================================================= */
const HARI_PENDEK = ["Min","Sen","Sel","Rab","Kam","Jum","Sab"];
const fmtDMY = s => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
const fmtMY = s => `${BULAN_PENDEK[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
const ICO_CAL = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="8" cy="14" r="1.1"/><circle cx="12" cy="14" r="1.1"/><circle cx="16" cy="14" r="1.1"/><circle cx="8" cy="18" r="1.1"/><circle cx="12" cy="18" r="1.1"/></svg>`;
const ICO_REL = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M15.5 14.5a3.5 3.5 0 1 0-1 2.5M15.5 12.2v2.4h-2.4" stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`;

const _pickers = [];
document.addEventListener("mousedown", e => _pickers.forEach(p => { if (!p.host.contains(e.target)) p.close(); }));
document.addEventListener("keydown", e => { if (e.key === "Escape") _pickers.forEach(p => p.close()); });

function RangePicker(host, opt) {
  const S = { mode: opt.mode || "day", min: opt.min, max: opt.max, start: opt.start, end: opt.end,
              tab: "manual", a: null, b: null, picking: false, vy: 0, vm: 0, rel: "" };
  const uid = "rp" + _pickers.length;
  host.classList.add("rp");
  host.innerHTML = `
    <div class="rp-label"></div>
    <div class="rp-line"><button type="button" class="rp-open" aria-haspopup="dialog" aria-expanded="false"></button><span class="rp-text"></span></div>
    <div class="rp-rel"></div>
    <div class="rp-slider"><div class="rp-track"><i></i></div><input type="range" class="rp-lo" aria-label="Awal rentang"><input type="range" class="rp-hi" aria-label="Akhir rentang"></div>
    <div class="rp-pop" role="dialog" hidden></div>`;
  const $q = s => host.querySelector(s);
  const btn = $q(".rp-open"), pop = $q(".rp-pop"), lo = $q(".rp-lo"), hi = $q(".rp-hi"), fill = $q(".rp-track i");

  /* ----- util satuan (hari atau bulan) ----- */
  const day = S.mode === "day";
  const isDay = () => S.mode === "day";
  const unitOf = s => isDay() ? isoToIdx(s) : monthAbs(s);
  const minU = () => unitOf(S.min), maxU = () => unitOf(S.max);
  const isoFromUnit = (u, end) => isDay() ? idxToIso(u) : (end ? monthEndIso(u) : monthStartIso(u));
  function normalize(a, b) {
    let ua = clamp(unitOf(a), minU(), maxU()), ub = clamp(unitOf(b), minU(), maxU());
    if (ua > ub) [ua, ub] = [ub, ua];
    return { start: isoFromUnit(ua, false), end: clampIso(isoFromUnit(ub, true)) };
  }
  const clampIso = s => s > S.max ? S.max : s < S.min ? S.min : s;

  function render() {
    $q(".rp-label").textContent = opt.label || (isDay() ? "Tanggal" : "Bulan");
    btn.innerHTML = ICO_CAL; btn.title = "Pilih rentang " + (isDay() ? "tanggal" : "bulan"); btn.setAttribute("aria-label", btn.title);
    $q(".rp-text").textContent = isDay() ? `${fmtDMY(S.start)} – ${fmtDMY(S.end)}` : `${fmtMY(S.start)} – ${fmtMY(S.end)}`;
    $q(".rp-rel").textContent = S.rel;
    const n = maxU() - minU();
    [lo, hi].forEach(el => { el.min = 0; el.max = n; el.step = 1; });
    lo.value = unitOf(S.start) - minU(); hi.value = unitOf(S.end) - minU();
    paintSlider();
  }
  function paintSlider() {
    const n = Math.max(1, +lo.max), a = +lo.value / n * 100, b = +hi.value / n * 100;
    fill.style.left = a + "%"; fill.style.width = (b - a) + "%";
    lo.style.zIndex = +lo.value > n * .5 ? 4 : 3; hi.style.zIndex = +lo.value > n * .5 ? 3 : 4;
  }
  function commit(a, b, rel) {
    const r = normalize(a, b); S.start = r.start; S.end = r.end; S.rel = rel || "";
    render();
    if (opt.onChange) opt.onChange({ start: S.start, end: S.end, mode: S.mode });
  }

  /* ----- slider ----- */
  const sliderText = () => {
    const a = isoFromUnit(+lo.value + minU(), false), b = clampIso(isoFromUnit(+hi.value + minU(), true));
    $q(".rp-text").textContent = isDay() ? `${fmtDMY(a)} – ${fmtDMY(b)}` : `${fmtMY(a)} – ${fmtMY(b)}`;
  };
  lo.addEventListener("input", () => { if (+lo.value > +hi.value) lo.value = hi.value; paintSlider(); sliderText(); });
  hi.addEventListener("input", () => { if (+hi.value < +lo.value) hi.value = lo.value; paintSlider(); sliderText(); });
  const sliderCommit = () => commit(isoFromUnit(+lo.value + minU(), false), isoFromUnit(+hi.value + minU(), true));
  lo.addEventListener("change", sliderCommit); hi.addEventListener("change", sliderCommit);

  /* ----- popup ----- */
  function open() {
    S.a = S.start; S.b = S.end; S.picking = false; S.tab = "manual";
    const d = S.a; S.vy = +d.slice(0, 4); S.vm = +d.slice(5, 7) - 1;
    pop.hidden = false; btn.setAttribute("aria-expanded", "true"); drawPop();
  }
  function close() { if (!pop.hidden) { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); } }
  btn.addEventListener("click", () => pop.hidden ? open() : close());

  function drawPop() {
    pop.innerHTML = `
      <div class="rp-body">${isDay() ? dayCal() : monthGrid()}</div>
      <div class="rp-foot"><button type="button" class="rp-apply">Terapkan</button></div>`;
    pop.querySelector(".rp-apply").onclick = apply;
    if (S.tab === "manual") {
      pop.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => {
        const k = +b.dataset.nav;
        if (isDay()) { S.vm += k; if (S.vm < 0) { S.vm = 11; S.vy--; } if (S.vm > 11) { S.vm = 0; S.vy++; } } else S.vy += k;
        drawPop();
      });
      pop.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => pickCell(b.dataset.pick));
    }
  }
  function pickCell(v) {
    if (!S.picking) { S.a = S.b = v; S.picking = true; } else { S.b = v; S.picking = false; if (S.b < S.a) [S.a, S.b] = [S.b, S.a]; }
    drawPop();
  }
  function apply() {
    if (S.tab === "rel") {
      const n = Math.max(1, Math.floor(+pop.querySelector("#" + uid + "n").value || 1)), u = pop.querySelector("#" + uid + "u").value;
      const endU = maxU(); let startU;
      if (isDay()) {
        const e = new Date(Date.parse(S.max + "T00:00:00Z"));
        if (u === "hari") startU = endU - n + 1;
        else if (u === "minggu") startU = endU - n * 7 + 1;
        else if (u === "bulan") startU = isoToIdx(iso(Date.UTC(e.getUTCFullYear(), e.getUTCMonth() - n + 1, 1)));
        else startU = isoToIdx(iso(Date.UTC(e.getUTCFullYear() - n + 1, 0, 1)));
        commit(idxToIso(startU), idxToIso(endU), `Dalam ${n} ${u} terakhir`);
      } else {
        startU = u === "bulan" ? endU - n + 1 : Math.floor(endU / 12) * 12 - (n - 1) * 12;
        commit(monthStartIso(startU), monthEndIso(endU), `Dalam ${n} ${u} terakhir`);
      }
    } else commit(S.a, S.b);
    close();
  }

  /* kalender hari (mulai Minggu) */
  function dayCal() {
    const first = Date.UTC(S.vy, S.vm, 1), grid0 = first - new Date(first).getUTCDay() * DAY_MS;
    const lo_ = S.a < S.b ? S.a : S.b, hi_ = S.a < S.b ? S.b : S.a;
    let cells = "";
    for (let k = 0; k < 42; k++) {
      const ms = grid0 + k * DAY_MS, s = iso(ms), d = new Date(ms), out = d.getUTCMonth() !== S.vm, dis = s < S.min || s > S.max;
      const cls = ["rp-cell", out ? "out" : "", s >= lo_ && s <= hi_ ? "in" : "", s === lo_ ? "st" : "", s === hi_ ? "en" : "", s === lo_ && s === hi_ ? "one" : ""].join(" ");
      cells += `<button type="button" class="${cls}" ${dis ? "disabled" : `data-pick="${s}"`}><span>${d.getUTCDate()}</span></button>`;
    }
    return `<div class="rp-nav"><b>${BULAN[S.vm]} ${S.vy}</b><span><button type="button" data-nav="-1" aria-label="Bulan sebelumnya">↑</button><button type="button" data-nav="1" aria-label="Bulan berikutnya">↓</button></span></div>
      <div class="rp-grid rp-dow">${HARI_PENDEK.map(h => `<i>${h}</i>`).join("")}</div><div class="rp-grid">${cells}</div>`;
  }
  /* kisi bulan */
  function monthGrid() {
    const lo_ = monthAbs(S.a) < monthAbs(S.b) ? S.a : S.b, hi_ = monthAbs(S.a) < monthAbs(S.b) ? S.b : S.a, la = monthAbs(lo_), ha = monthAbs(hi_);
    let cells = "";
    for (let m = 0; m < 12; m++) {
      const a = S.vy * 12 + m, dis = a < monthAbs(S.min) || a > monthAbs(S.max);
      const cls = ["rp-mcell", a >= la && a <= ha ? "in" : "", a === la ? "st" : "", a === ha ? "en" : ""].join(" ");
      cells += `<button type="button" class="${cls}" ${dis ? "disabled" : `data-pick="${monthStartIso(a)}"`}>${BULAN_PENDEK[m]}</button>`;
    }
    return `<div class="rp-nav"><b>${S.vy}</b><span><button type="button" data-nav="-1" aria-label="Tahun sebelumnya">↑</button><button type="button" data-nav="1" aria-label="Tahun berikutnya">↓</button></span></div><div class="rp-mgrid">${cells}</div>`;
  }
  function relForm() {
    const units = isDay() ? ["hari", "minggu", "bulan", "tahun"] : ["bulan", "tahun"];
    return `<div class="rp-relform"><p>Dalam</p><input type="number" min="1" max="99" value="${isDay() ? 30 : 6}" id="${uid}n" aria-label="Jumlah">
      <select id="${uid}u" aria-label="Satuan">${units.map(u => `<option>${u}</option>`).join("")}</select><p>terakhir</p>
      <small>dihitung mundur dari data terbaru (${isDay() ? fmtDMY(S.max) : fmtMY(S.max)})</small></div>`;
  }

  /* ----- API ----- */
  const api = {
    host, close,
    get: () => ({ start: S.start, end: S.end, mode: S.mode }),
    set(mode, start, end) { S.mode = mode; S.rel = ""; const r = normalize(start, end); S.start = r.start; S.end = r.end; close(); render(); },
    setLabel(t) { opt.label = t; render(); }
  };
  _pickers.push(api);
  const r0 = normalize(S.start, S.end); S.start = r0.start; S.end = r0.end;
  render();
  return api;
}
