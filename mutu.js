/* =========================================================
   MUTU & AKREDITASI → AUDIT DIGITAL (mengikuti file spreadsheet Ck_List)
                     → INSIDEN & REGISTER RISIKO
   ========================================================= */

/* ---------- data audit per kasus ----------
   Kasus Bedah memakai angka asli dari spreadsheet. Kasus lain dibangkitkan (simulasi) dengan pola
   yang sama: kebidanan, perinatal, dan kelainan kongenital lebih sering tidak lengkap. */
const AUDIT_BASE = { Kebidanan: .66, Perinatal: .71, "Kelainan Kongenital": .6, Umum: .86 };
const auditItems = (sec, kasus) => [...AUDIT_TEMPLATE[sec].umum, ...(AUDIT_TEMPLATE[sec].khusus[kasus] || [])];

function buatAuditAwal() {
  const out = {};
  AUDIT_KASUS.forEach((kasus, ki) => {
    if (kasus === "Bedah") { out[kasus] = JSON.parse(JSON.stringify(AUDIT_BEDAH)); return; }
    const r = mulberry(900 + ki * 37), N = 36 + Math.floor(r() * 10), base = AUDIT_BASE[kasus] || .75, sec = {};
    ["A", "B", "C", "D"].forEach(s => {
      sec[s] = auditItems(s, kasus).map(() => {
        const pct = clamp(base + (r() - .5) * .34 + (s === "A" ? .08 : 0), .25, 1), L = Math.round(N * pct), sisa = N - L;
        if (s === "D") return [L, sisa];
        const TL = Math.round(sisa * (.3 + r() * .4));
        return [L, TL, sisa - TL];
      });
    });
    out[kasus] = sec;
  });
  return out;
}
const auditAwal = () => ({
  data: buatAuditAwal(),
  log: []
});
state.audit = auditAwal();
state.auditKasus = "Bedah";

const jumlahRM = (kasus) => Math.max(...state.audit.data[kasus].A.map(r => r[0] + r[1] + r[2]));
const sumCol = (rows, j) => rows.reduce((a, r) => a + (r[j] || 0), 0);

/* ---------- tampilan Audit Digital ---------- */
const AUD_WARNA = { L: "#5b8def", TL: "#f7a76c", Tdk: "#b3b7c2", B: "#5b8def", TB: "#f27b8e" };
function renderAudit() {
  const kasus = state.auditKasus, d = state.audit.data[kasus];
  const sel = $("#aKasusSel"); if (!sel.options.length) { sel.innerHTML = AUDIT_KASUS.map(k => `<option>${k}</option>`).join(""); }
  sel.value = kasus;
  if (!$("#aTglSel").value) $("#aTglSel").value = new Date().toISOString().slice(0, 10);
  if (!$("#aAuditor").value) $("#aAuditor").value = state.user ? state.user.nama : "";
  $("#auditMeta").textContent = `Kasus: ${kasus} · Tanggal audit: ${fmtTgl($("#aTglSel").value)} · Auditor: ${$("#aAuditor").value} · Jumlah rekam medis diaudit: ${jumlahRM(kasus)}`;

  let h = `<thead><tr><th class="no">No</th><th>KOMPONEN ANALISA</th><th class="c">L</th><th class="c">TL</th><th class="c">Tdk</th></tr></thead>`;
  ["A", "B", "C", "D"].forEach(s => {
    const T = AUDIT_TEMPLATE[s], items = auditItems(s, kasus), rows = d[s], kol = T.kolom;
    h += `<tbody><tr class="sec"><th colspan="5">${T.judul}${s === "D" ? ` <small>(B = Benar, TB = Tidak Benar)</small>` : ""}</th></tr>`;
    items.forEach((n, i) => {
      h += `<tr><td class="no">${i + 1}</td><td>${esc(n)}</td>${[0, 1, 2].map(j => `<td class="c">${j < kol.length ? rows[i][j] : ""}</td>`).join("")}</tr>`;
    });
    h += `<tr class="jum"><td></td><td>Jumlah</td>${[0, 1, 2].map(j => `<td class="c">${j < kol.length ? sumCol(rows, j) : ""}</td>`).join("")}</tr></tbody>`;
  });
  $("#auditTbl").innerHTML = h;
  // kepala kolom bagian D berbeda (B / TB): tampilkan di baris judul
  // grafik per bagian (kolom berkelompok seperti pada spreadsheet)
  [["A", "chAudA"], ["B", "chAudB"], ["C", "chAudC"], ["D", "chAudD"]].forEach(([s, id]) => {
    const kol = AUDIT_TEMPLATE[s].kolom, items = auditItems(s, kasus), rows = d[s];
    makeChart(id, { type: "bar", data: { labels: items, datasets: kol.map((k, j) => ({ label: k === "L" ? "L (Lengkap)" : k === "TL" ? "TL (Tidak Lengkap)" : k === "Tdk" ? "Tdk (Tidak ada)" : k === "B" ? "B (Benar)" : "TB (Tidak Benar)", data: rows.map(r => r[j]), backgroundColor: AUD_WARNA[k], borderRadius: 3 })) },
      options: { plugins: { legend: { position: "bottom", labels: { boxWidth: 10 } } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 }, title: { display: true, text: "Jumlah" } }, x: { ticks: { font: { size: 9 }, maxRotation: 40 }, grid: { display: false }, title: { display: true, text: "Jenis lembar rekam medis" } } } } });
  });
}
$("#aKasusSel").addEventListener("change", e => { state.auditKasus = e.target.value; renderAudit(); });
$("#aTglSel").addEventListener("change", renderAudit);
$("#aAuditor").addEventListener("input", () => { $("#auditMeta").textContent = `Kasus: ${state.auditKasus} · Tanggal audit: ${fmtTgl($("#aTglSel").value)} · Auditor: ${$("#aAuditor").value} · Jumlah rekam medis diaudit: ${jumlahRM(state.auditKasus)}`; });
/* ---------- audit RM baru: tiap komponen ditandai L / TL / Tdk (atau B / TB), lalu masuk ke jumlah ---------- */
$("#openAudit").onclick = () => {
  const kasus = state.auditKasus, pasien = state.patients.filter(p => kasus === "Umum" ? p.kasus === "Umum" : p.kasus === kasus);
  const radios = (s, i) => AUDIT_TEMPLATE[s].kolom.map((k, j) => `<label class="rd"><input type="radio" name="au-${s}${i}" value="${j}" ${j === 0 ? "checked" : ""}>${k}</label>`).join("");
  openModal(`<h3>Audit RM Baru · ${esc(kasus)}</h3>
    <form id="auditForm" class="audit-form">
      <label>No. RM<input class="field" id="auRM" list="auRMList" required placeholder="Ketik / pilih No. RM"><datalist id="auRMList">${pasien.map(p => `<option value="${p.rm}">${esc(p.nama)}</option>`).join("")}</datalist></label>
      <p class="sub">Tandai tiap komponen: <b>L</b> lengkap · <b>TL</b> tidak lengkap · <b>Tdk</b> tidak ada. Bagian D: <b>B</b> benar · <b>TB</b> tidak benar.</p>
      ${["A", "B", "C", "D"].map(s => `<h4 class="au-sec">${AUDIT_TEMPLATE[s].judul}</h4>${auditItems(s, kasus).map((n, i) => `<div class="au-row"><span>${esc(n)}</span><span class="au-opt">${radios(s, i)}</span></div>`).join("")}`).join("")}
      <div class="row-btns" style="margin-top:12px"><span class="spacer"></span><button class="btn-navy sm" type="submit">SIMPAN AUDIT</button></div>
    </form>`);
  $("#auditForm").onsubmit = e => {
    e.preventDefault();
    ["A", "B", "C", "D"].forEach(s => auditItems(s, kasus).forEach((n, i) => {
      const v = +$(`input[name="au-${s}${i}"]:checked`).value; state.audit.data[kasus][s][i][v]++;
    }));
    state.audit.log.push({ tgl: $("#aTglSel").value, kasus, rm: $("#auRM").value.trim(), auditor: $("#aAuditor").value });
    closeModal(); renderAudit(); toast("Audit RM tersimpan dan masuk ke jumlah di cek list");
  };
};

/* ---------- cetak & ekspor ---------- */
function cetakHalaman(bodyClass) {
  document.body.classList.add(bodyClass); resizeCharts();
  setTimeout(() => window.print(), 200);
}
window.addEventListener("afterprint", () => { ["print-audit", "print-insiden"].forEach(c => document.body.classList.remove(c)); resizeCharts(); });
function unduhCSV(nama, rows) {
  const q = v => `"${(typeof v === "number" ? String(v).replace(".", ",") : String(v ?? "")).replace(/"/g, '""')}"`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + rows.map(r => r.map(q).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(`File ${nama} diunduh (buka dengan Excel)`);
}
$("#printAudit").onclick = () => cetakHalaman("print-audit");
$("#exportAudit").onclick = () => {
  const kasus = state.auditKasus, d = state.audit.data[kasus], rows = [["CEK LIST ANALISIS KUANTITATIF"], ["Kasus", kasus], ["Tanggal audit", $("#aTglSel").value], ["Auditor", $("#aAuditor").value], ["Jumlah RM diaudit", jumlahRM(kasus)], []];
  ["A", "B", "C", "D"].forEach(s => {
    rows.push([AUDIT_TEMPLATE[s].judul]); rows.push(["No", "Komponen analisa", ...AUDIT_TEMPLATE[s].kolom]);
    auditItems(s, kasus).forEach((n, i) => rows.push([i + 1, n, ...d[s][i]]));
    rows.push(["", "Jumlah", ...AUDIT_TEMPLATE[s].kolom.map((_, j) => sumCol(d[s], j))], []);
  });
  unduhCSV(`audit-digital-${kasus.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.csv`, rows);
};

/* =========================================================
   INSIDEN & REGISTER RISIKO
   ========================================================= */
function renderInsiden() {
  makeChart("chIkp", { type: "bar", data: { labels: IKP.map(x => x[0]), datasets: [{ data: IKP.map(x => x[1]), backgroundColor: IKP.map(x => x[0] === "KTD" ? "#d63a3a" : "#5b8def"), borderRadius: 6 }] },
    options: { plugins: { legend: { display: false }, tooltip: { callbacks: { afterLabel: c => IKP[c.dataIndex][2] } } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { grid: { display: false } } } } });
  $("#riskBody").innerHTML = [...state.risks].sort((a, b) => b.k * b.d - a.k * a.d).map(r => { const s = r.k * r.d, [c, t] = riskLevel(s);
    return `<tr><td>${r.kode}</td><td>${esc(r.risiko)}</td><td>${esc(r.unit)}</td><td class="r">${r.k}</td><td class="r">${r.d}</td><td><span class="score lv-${c}">${s} ${t}</span></td><td>${esc(r.kendali)}</td><td>${esc(r.pj)}</td></tr>`; }).join("");
  let h = "";
  for (let k = 5; k >= 1; k--) {
    h += `<div class="max">K${k}</div>`;
    for (let d = 1; d <= 5; d++) {
      const list = state.risks.filter(r => r.k === k && r.d === d), [c] = riskLevel(k * d);
      h += `<div class="mcell lv-${c} ${list.length ? "" : "empty"}" title="${list.length ? "Skor " + k * d + ": " + list.map(r => r.kode).join(", ") : ""}">${list.length || ""}</div>`;
    }
  }
  h += `<div></div>` + [1, 2, 3, 4, 5].map(d => `<div class="max">D${d}</div>`).join("");
  $("#matrix").innerHTML = h;
}
$("#openRisk").onclick = () => {
  openModal(`<h3>Tambah Risiko</h3><form class="form-grid" id="riskForm">
    <label class="span2">Uraian risiko<input class="field" id="rRisk" required></label>
    <label>Unit<input class="field" id="rUnit" required></label>
    <label>Penanggung jawab<input class="field" id="rPJ" required></label>
    <label>Kemungkinan (1–5)<select class="field" id="rK">${[1, 2, 3, 4, 5].map(i => `<option>${i}</option>`).join("")}</select></label>
    <label>Dampak (1–5)<select class="field" id="rD">${[1, 2, 3, 4, 5].map(i => `<option>${i}</option>`).join("")}</select></label>
    <p class="span2" id="rScore" style="margin:0"></p>
    <label class="span2">Pengendalian<input class="field" id="rKendali" required></label>
    <div class="span2 row-btns"><span class="spacer"></span><button class="btn-navy sm" type="submit">SIMPAN RISIKO</button></div></form>`);
  const upd = () => { const s = $("#rK").value * $("#rD").value, [c, t] = riskLevel(s); $("#rScore").innerHTML = `Skor otomatis: <span class="score lv-${c}">${s} ${t}</span>`; };
  $("#rK").onchange = upd; $("#rD").onchange = upd; upd();
  $("#riskForm").onsubmit = e => {
    e.preventDefault();
    state.risks.push({ kode: "R-" + String(state.risks.length + 1).padStart(2, "0"), risiko: $("#rRisk").value.trim(), unit: $("#rUnit").value.trim(), k: +$("#rK").value, d: +$("#rD").value, kendali: $("#rKendali").value.trim(), pj: $("#rPJ").value.trim() });
    closeModal(); renderInsiden(); toast("Risiko ditambahkan ke register");
  };
};
$("#printInsiden").onclick = () => cetakHalaman("print-insiden");
$("#exportInsiden").onclick = () => {
  const rows = [["INSIDEN & REGISTER RISIKO"], ["Tanggal ekspor", new Date().toISOString().slice(0, 10)], [], ["Insiden Terkait Dokumentasi"], ["Jenis", "Jumlah", "Keterangan"], ...IKP.map(x => [x[0], x[1], x[2]]), [],
    ["Register Risiko"], ["Kode", "Risiko", "Unit", "Kemungkinan", "Dampak", "Skor", "Tingkat", "Pengendalian", "PJ"],
    ...[...state.risks].sort((a, b) => b.k * b.d - a.k * a.d).map(x => [x.kode, x.risiko, x.unit, x.k, x.d, x.k * x.d, riskLevel(x.k * x.d)[1], x.kendali, x.pj])];
  unduhCSV(`insiden-register-risiko-${new Date().toISOString().slice(0, 10)}.csv`, rows);
};
