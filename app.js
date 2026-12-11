/* =========================================================
   MEDILINK – inti aplikasi (tanpa framework)
   Navigasi memakai hash URL: #login, #home, #rme, #rme-216128, #kelengkapan-rm, #ketepatan-rm,
   #laporan, #peta, #statistik, #mutu, #audit, #insiden
   File lain: sim.js (data harian), picker.js (filter tanggal), laporan.js, mutu.js, boot.js
   ========================================================= */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const fmtTgl = iso => { const d = new Date(iso + "T00:00:00"); return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const fmtTglPendek = iso => { const [y,m,d] = iso.split("-"); return `${d}-${m}-${y}`; };
const num = n => String(n).replace(".", ",");
const fmtN = n => Number(n).toLocaleString("id-ID");
const PALET = ["#5b8def","#b48cf2","#f7a76c","#ffd560","#f27b8e","#7fd1c7","#c99ad8","#9bb7e0","#e8a0a0","#a5d6a7"];

const state = {
  user: null,
  patients: PATIENTS.map(p => ({ ...p, missing: [...p.missing] })),
  risks: RISKS.map(r => ({ ...r })),
  surat: SKM_LIST.map(s => ({ ...s })),
  farmasiDone: new Set(),
  charts: {},
  map: null, mapLayer: null,
  history: []
};

/* ---------- utilitas ---------- */
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 2800);
}
function openModal(html) { $("#modalBody").innerHTML = html; $("#modal").hidden = false; }
function closeModal() { $("#modal").hidden = true; }
$("#modalX").onclick = closeModal;
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });

function makeChart(id, config) {
  if (state.charts[id]) state.charts[id].destroy();
  const cv = document.getElementById(id);
  if (!cv || typeof Chart === "undefined") return;
  config.options = Object.assign({ responsive: true, maintainAspectRatio: false }, config.options || {});
  state.charts[id] = new Chart(cv, config);
  return state.charts[id];
}
if (typeof Chart !== "undefined") {
  Chart.defaults.font.family = '"Open Sans", system-ui, sans-serif';
  Chart.defaults.font.size = 11;
  Chart.defaults.color = "#5d6070";
}
const resizeCharts = () => Object.values(state.charts).forEach(c => c.resize());

function fillSelect(sel, list, keepFirst = true) {
  const first = keepFirst ? sel.options[0].outerHTML : "";
  sel.innerHTML = first + list.map(v => `<option>${esc(v)}</option>`).join("");
}
function badgeStatus(lengkap) { return lengkap ? `<span class="badge b-ok">Lengkap</span>` : `<span class="badge b-no">Belum Lengkap</span>`; }
function riskLevel(s) { return s >= 15 ? ["ext","Ekstrem"] : s >= 10 ? ["high","Tinggi"] : s >= 5 ? ["mid","Sedang"] : ["low","Rendah"]; }
/* umur ditampilkan dalam satuan tahun */
const umurTh = p => parseInt(p.umurPanjang, 10) || 0;
const fmtUmur = p => `${umurTh(p)} tahun`;

/* ---------- dokumen RM per pasien ----------
   Daftar dokumen mengikuti layanan, jenis kasus, dan tindakan (operasi → laporan operasi, laporan anestesi, dst.) */
function docsFor(p) {
  const ri = p.layanan === "Rawat inap", k = ri ? ["consent","rmk","cppt","perintah","askep","resumePulang"] : ["consent","asesmen","resumeJalan"];
  if (p.operasi) k.push("ic_op","who","lap_an","lap_op","pasca_op");
  if (p.kasus === "Kebidanan") k.push(...(ri ? ["partograf","persalinan","nifas"] : ["anc"]));
  if (p.kasus === "Perinatal") k.push("apgar","idbayi","resusitasi");
  if (p.kasus === "Kelainan Kongenital") k.push("surveilans","edukasi","rujukan");
  return k;
}
function skor(p) {
  const items = docsFor(p), miss = p.missing.filter(m => items.includes(m)).length, ok = items.length - miss;
  return { ok, total: items.length, pct: Math.round(ok / items.length * 100), lengkap: miss === 0 };
}
const missNames = p => p.missing.filter(m => docsFor(p).includes(m)).map(k => DOK[k].nama);

/* ---------- logo ---------- */
const LOGO_SVG = `<img src="assets/logo.png" alt="Logo MEDILINK">`;
$$("[data-logo]").forEach(el => el.innerHTML = LOGO_SVG);

/* ---------- sesi ---------- */
try { state.user = JSON.parse(sessionStorage.getItem("medilink_user")); } catch (e) { state.user = null; }
function saveSession() { try { sessionStorage.setItem("medilink_user", JSON.stringify(state.user)); } catch (e) {} }
function logout() { state.user = null; try { sessionStorage.removeItem("medilink_user"); } catch (e) {} location.hash = "login"; }
$$("[data-logout]").forEach(b => b.onclick = logout);

function renderProfiles() {
  $$("[data-profile]").forEach(el => {
    el.innerHTML = `<span class="avatar">👤</span><span>${esc(state.user?.nama || "Admin")}<small>${esc(state.user?.email || "")}</small></span><span class="chev">⌄</span>`;
    el.onclick = e => {
      e.stopPropagation();
      const open = el.querySelector(".profile-menu");
      $$(".profile-menu").forEach(m => m.remove());
      if (open) return;
      const m = document.createElement("div");
      m.className = "profile-menu";
      m.innerHTML = `<button data-act="profil">Profil</button><button data-act="pw">Ganti Password</button><button data-act="out">Logout</button>`;
      m.onclick = ev => {
        ev.stopPropagation();
        const a = ev.target.dataset.act; m.remove();
        if (a === "out") logout();
        if (a === "profil") openModal(`<h3>Profil Pengguna</h3><p>Nama: <b>${esc(state.user.nama)}</b><br>Email: ${esc(state.user.email)}</p>`);
        if (a === "pw") { openModal(`<h3>Ganti Password</h3><div class="form-grid"><label class="span2">Password baru<input class="field" type="password" id="newPw"></label><div class="span2 row-btns"><span class="spacer"></span><button class="btn-navy sm" id="savePw">SIMPAN</button></div></div>`);
          $("#savePw").onclick = () => { const v = $("#newPw").value; if (v.length < 6) return toast("Password minimal 6 karakter"); USERS[0].password = v; closeModal(); toast("Password berhasil diganti"); }; }
      };
      el.appendChild(m);
    };
  });
}
document.addEventListener("click", () => $$(".profile-menu").forEach(m => m.remove()));

/* =========================================================
   LOGIN (email + password)
   ========================================================= */
$("#togglePw").onclick = () => { const i = $("#loginPass"); i.type = i.type === "password" ? "text" : "password"; };
$("#loginForm").addEventListener("submit", e => {
  e.preventDefault();
  const email = $("#loginEmail").value.trim(), pw = $("#loginPass").value, err = $("#loginError");
  err.hidden = true;
  if (!email || !pw) { err.textContent = "Email dan password wajib diisi"; err.hidden = false; return; }
  const u = USERS.find(x => x.email.toLowerCase() === email.toLowerCase() && x.password === pw);
  if (!u) { err.textContent = "Email atau password salah"; err.hidden = false; return; }
  state.user = { nama: u.nama, email: u.email };
  saveSession();
  $("#loginPass").value = "";
  location.hash = "home";
});
$("#forgotBtn").onclick = () => {
  openModal(`<h3>Lupa Password</h3><p class="sub">Masukkan email yang terdaftar.</p>
    <input class="field" id="resetEmail" type="email" placeholder="Email"><br><br>
    <button class="btn-navy sm" id="sendReset">KIRIM TAUTAN RESET</button><p class="form-error" id="resetErr" hidden></p>`);
  $("#sendReset").onclick = () => {
    const v = $("#resetEmail").value.trim();
    if (!/^\S+@\S+\.\S+$/.test(v)) { $("#resetErr").textContent = "Format email tidak valid"; $("#resetErr").hidden = false; return; }
    closeModal(); toast("Tautan reset telah dikirim ke email Anda");
  };
};

/* =========================================================
   ROUTER
   ========================================================= */
const TITLES = {
  rme:"REKAM MEDIS ELEKTRONIK", "rme-detail":"REKAM MEDIS ELEKTRONIK", kelengkapan:"KELENGKAPAN RM", ketepatan:"KETEPATAN WAKTU RM",
  laporan:"LAPORAN", peta:"LAPORAN · PETA SEBARAN PASIEN", statistik:"LAPORAN · STATISTIK PELAYANAN",
  mutu:"MUTU & AKREDITASI", audit:"MUTU & AKREDITASI · AUDIT DIGITAL", insiden:"MUTU & AKREDITASI · INSIDEN & REGISTER RISIKO"
};
/* halaman yang sengaja dikunci (belum dapat dibuka) */
const TERKUNCI = ["rawat-jalan", "rawat-inap", "skm", "farmasi"];
const SLUG = { "kelengkapan-rm":"kelengkapan", "ketepatan-rm":"ketepatan" };
const HASH_OF = { kelengkapan:"kelengkapan-rm", ketepatan:"ketepatan-rm" };

function route() {
  let h = location.hash.slice(1) || "login";
  if (!state.user && h !== "login") { location.hash = "login"; return; }
  if (state.user && h === "login") { location.hash = "home"; return; }
  if (TERKUNCI.includes(h)) { toast("Halaman ini belum dapat diakses"); location.hash = state.history[state.history.length - 1] || "home"; return; }
  if (state.history[state.history.length - 1] !== h) state.history.push(h);

  let page = SLUG[h] || h, param = null;
  if (h.startsWith("rme-")) { page = "rme-detail"; param = h.slice(4); }

  $$(".page").forEach(p => p.hidden = true);
  $("#page-login").hidden = page !== "login";
  $("#page-home").hidden = page !== "home";
  const inShell = !["login","home"].includes(page);
  $("#shell").hidden = !inShell;
  renderProfiles();

  if (page === "home") {
    const now = new Date();
    $("#greet").textContent = `Selamat datang, ${state.user.nama} · ${now.getDate()} ${BULAN[now.getMonth()]} ${now.getFullYear()}`;
  }
  if (!inShell) return;

  const el = $("#page-" + page);
  if (!el) { location.hash = "home"; return; }
  el.hidden = false;
  $("#pageTitle").textContent = TITLES[page] || "";
  setNavActive(page);
  window.scrollTo(0, 0);

  ({ rme: renderRME, "rme-detail": () => renderDetail(param), kelengkapan: renderKelengkapan, ketepatan: renderKetepatan,
     laporan: renderLaporan, peta: renderPeta, statistik: renderStatistik,
     mutu: () => {}, audit: renderAudit, insiden: renderInsiden }[page] || (() => {}))();
}
window.addEventListener("hashchange", route);
$("#backBtn").onclick = () => {
  state.history.pop();
  const prev = state.history.pop();
  location.hash = prev || "home";
};

/* sidebar: tandai menu aktif + buka submenu (dropdown) grup yang sedang dibuka */
const GROUP_OF = { rme:"rme", "rme-detail":"rme", kelengkapan:"rme", ketepatan:"rme", laporan:"laporan", peta:"laporan", statistik:"laporan" };
function setNavActive(page) {
  const key = page === "rme-detail" ? "rme" : page;
  $$("#sideNav [data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === key));
  $$("#sideNav .nav-group").forEach(g => {
    const open = GROUP_OF[page] === g.dataset.group;
    if (open) g.classList.add("open");
    g.querySelector(".nav-tog").setAttribute("aria-expanded", g.classList.contains("open"));
  });
}
$$("#sideNav .nav-tog").forEach(b => b.onclick = e => {
  e.preventDefault();
  const g = b.closest(".nav-group"); g.classList.toggle("open"); b.setAttribute("aria-expanded", g.classList.contains("open"));
});
$$("#sideNav a.disabled").forEach(a => a.addEventListener("click", e => { e.preventDefault(); toast("Halaman ini belum dapat diakses"); }));

/* =========================================================
   RME – DAFTAR
   ========================================================= */
fillSelect($("#fPoli"), POLI);
fillSelect($("#fKasus"), JENIS_KASUS);
const RME_DEF = { start: "2026-10-01", end: "2026-12-31" };   // periode kunjungan yang ada di data contoh
const fTgl = RangePicker($("#fTgl"), { mode: "day", min: SIM_MIN, max: SIM_MAX, start: RME_DEF.start, end: RME_DEF.end, label: "Tanggal kunjungan", onChange: () => renderRME() });
["fNama","fPoli","fKasus","fStatus"].forEach(id => $("#" + id).addEventListener("input", renderRME));
$("#fReset").onclick = () => { ["fNama","fPoli","fKasus","fStatus"].forEach(id => $("#" + id).value = ""); fTgl.set("day", RME_DEF.start, RME_DEF.end); renderRME(); };

function renderRME() {
  const q = $("#fNama").value.toLowerCase(), poli = $("#fPoli").value, kasus = $("#fKasus").value, st = $("#fStatus").value, r = fTgl.get();
  const rows = state.patients.filter(p => {
    const s = skor(p);
    return (!q || p.nama.toLowerCase().includes(q) || p.rm.includes(q))
      && (!poli || p.poli === poli) && (!kasus || p.kasus === kasus)
      && (!st || (st === "Lengkap") === s.lengkap)
      && p.tgl >= r.start && p.tgl <= r.end;
  });
  $("#rmeBody").innerHTML = rows.length ? rows.map(p => {
    const s = skor(p);
    const flag = !s.lengkap && p.kasus !== "Umum" ? `<span class="dot" title="Kasus fokus belum lengkap"></span>` : "";
    return `<tr><td>${flag}${p.rm}</td><td>${esc(p.nama)}</td><td>${fmtUmur(p)}</td><td>${esc(p.poli)}</td><td>${p.kasus}</td><td>${fmtTgl(p.tgl)}</td>
      <td>${badgeStatus(s.lengkap)}</td>
      <td><a class="link-detail" href="#rme-${p.rm}">Lihat Detail</a></td></tr>`;
  }).join("") : `<tr><td colspan="8" class="empty">Tidak ada data yang cocok dengan filter.</td></tr>`;
}

/* =========================================================
   RME – DETAIL
   ========================================================= */
const dxTxt = p => p.icd10.map(d => `${d[0]} (${d[1]})`).join("; ") || "–";
const tindTxt = p => p.icd9.map(d => `${d[0]} (${d[1]})`).join("; ") || "–";
const obatTxt = p => p.terapi.map(t => `${t[0]} ${t[1]}`).join("; ") || "–";
const vitalTxt = p => Object.entries(p.fisik).slice(0, 4).map(([a, b]) => `${a} ${b}`).join(", ") || "–";
const tglJam = p => `${fmtTgl(p.tgl)} pukul ${p.jam}`;
/* isi contoh tiap dokumen (diturunkan dari data pasien) */
const ISI_DOK = {
  consent:     p => [["Pernyataan", "Pasien/wali menyetujui pelayanan, penggunaan data rekam medis untuk perawatan, dan ketentuan pembayaran"], ["Penandatangan", "Pasien / wali"], ["Tanggal", fmtTgl(p.tgl)]],
  asesmen:     p => [["Keluhan utama / anamnesis", p.anamnesis || "–"], ["Tanda vital", vitalTxt(p)], ["Diagnosis kerja", dxTxt(p)]],
  resumeJalan: p => [["Diagnosis", dxTxt(p)], ["Tindakan", tindTxt(p)], ["Terapi", obatTxt(p)], ["Dokter", p.dokter]],
  rmk:         p => [["Tanggal masuk", tglJam(p)], ["Diagnosis masuk", dxTxt(p)], ["Unit rawat", p.poli], ["Cara keluar", "Pulang dengan perbaikan kondisi"]],
  cppt:        p => [["S (Subjektif)", p.anamnesis || "–"], ["O (Objektif)", vitalTxt(p)], ["A (Asesmen)", dxTxt(p)], ["P (Perencanaan)", obatTxt(p)]],
  perintah:    p => [["Instruksi terapi", obatTxt(p)], ["Dokter pemberi perintah", p.dokter]],
  askep:       p => [["Diagnosis keperawatan", "Nyeri akut / risiko infeksi / gangguan mobilitas (sesuai kondisi pasien)"], ["Intervensi", "Observasi tanda vital, edukasi pasien dan keluarga, kolaborasi pemberian terapi"], ["Evaluasi", "Dicatat setiap pergantian shift"]],
  resumePulang:p => [["Diagnosis akhir", dxTxt(p)], ["Tindakan", tindTxt(p)], ["Terapi pulang", obatTxt(p)], ["Dokter", p.dokter]],
  ic_op:       p => [["Tindakan", tindTxt(p)], ["Operator", p.dokter], ["Risiko dan alternatif", "Telah dijelaskan kepada pasien/keluarga dan dipahami"], ["Persetujuan", "Ditandatangani pasien/wali dan saksi"]],
  who:         p => [["Sign in (sebelum induksi)", "Identitas, lokasi, dan persetujuan dikonfirmasi"], ["Time out (sebelum insisi)", "Tim memperkenalkan diri, antibiotik profilaksis diberikan"], ["Sign out", "Jumlah kasa/instrumen sesuai, spesimen diberi label"]],
  lap_an:      p => [["Jenis anestesi", p.kasus === "Kebidanan" ? "Spinal" : "Anestesi umum"], ["Dokter anestesi", "dr. Bagus Satria, Sp.An"], ["Monitoring", "Tekanan darah, nadi, SpO₂ tiap 5 menit"], ["Waktu", tglJam(p)]],
  lap_op:      p => [["Diagnosis pra-bedah", dxTxt(p)], ["Tindakan operasi", tindTxt(p)], ["Operator", p.dokter], ["Waktu", tglJam(p)], ["Temuan & perdarahan", "Sesuai diagnosis; perdarahan terkontrol"]],
  pasca_op:    p => [["Kondisi di ruang pemulihan", "Sadar, tanda vital stabil"], ["Instruksi pasca-operasi", obatTxt(p)], ["Pemantauan", "Nyeri, luka operasi, produksi urine"]],
  anc:         p => [["Usia kehamilan / keluhan", p.anamnesis || "–"], ["Pemeriksaan", vitalTxt(p)], ["Suplemen", obatTxt(p)]],
  partograf:   p => [["Pembukaan serviks & DJJ", "Dipantau tiap 30 menit (fase aktif)"], ["His", "3 kali / 10 menit, durasi 40 detik"], ["Garis waspada", "Tidak terlewati"]],
  persalinan:  p => [["Tindakan persalinan", tindTxt(p)], ["Penolong", p.dokter], ["Waktu", tglJam(p)]],
  nifas:       p => [["Kontrol nifas", "Tanda vital, kontraksi uterus, lokia, dan ASI dipantau"], ["Terapi", obatTxt(p)]],
  apgar:       p => [["APGAR menit 1 / 5", "7 / 9"], ["Penilai", p.dokter]],
  idbayi:      p => [["Gelang identitas", "Nama ibu, jenis kelamin, tanggal lahir, No. RM"], ["Verifikasi", "Dua identitas oleh petugas"]],
  resusitasi:  p => [["Tindakan resusitasi", "Pengeringan, stimulasi, penilaian napas"], ["Hasil", "Bayi bernapas spontan"]],
  surveilans:  p => [["Diagnosis kongenital", dxTxt(p)], ["Kode ICD-10 bab Q", p.icd10.map(d => d[1]).join(", ")], ["Pelapor", "Koder rekam medis"]],
  edukasi:     p => [["Materi edukasi", "Penjelasan kondisi, rencana perawatan, tanda bahaya"], ["Penerima", "Orang tua pasien"]],
  rujukan:     p => [["Diagnosis", dxTxt(p)], ["Alasan rujukan", "Pemeriksaan dan penanganan lanjutan"], ["Dokter pengirim", p.dokter]]
};
function kirimPengingat(p, k) {
  toast(`Pengingat dikirim ke ${DOK[k].unit}: ${DOK[k].nama} (No. RM ${p.rm})`);
}
function bukaDokumen(p, k) {
  const d = DOK[k], terisi = !p.missing.includes(k);
  openModal(`<h3>${d.ico} ${esc(d.nama)}</h3>
    <p class="sub">${esc(p.nama)} · No. RM ${p.rm} · ${fmtTgl(p.tgl)} · ${esc(p.poli)}</p>
    <div class="row-btns" style="margin-bottom:10px"><span class="badge ${terisi ? "b-ok" : "b-no"}">${terisi ? "Sudah terisi" : "Belum terisi"}</span><small class="sub" style="margin:0">Penanggung jawab: ${esc(d.unit)}</small></div>
    ${terisi ? `<table class="kv">${ISI_DOK[k](p).map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join("")}</table>`
             : `<p>Dokumen ini belum diisi oleh <b>${esc(d.unit)}</b>.</p><div class="row-btns"><button class="btn-navy sm" id="dokRemind">Kirim Pengingat ke ${esc(d.unit)}</button></div>`}`);
  const b = $("#dokRemind"); if (b) b.onclick = () => { kirimPengingat(p, k); closeModal(); };
}

function renderDetail(rm) {
  const p = state.patients.find(x => x.rm === rm);
  if (!p) { $("#detailGrid").innerHTML = `<div class="card">Pasien tidak ditemukan.</div>`; return; }
  const tableBlock = (title, key, cols) => `
    <div class="card"><h3>${title}</h3>
      <table class="navy-tbl"><thead><tr><th>${cols[0]}</th><th style="width:30%">${cols[1]}</th></tr></thead>
      <tbody>${p[key].map(r => `<tr><td>${esc(r[0])}</td><td style="text-align:center">${esc(r[1])}</td></tr>`).join("")}
        <tr class="add-row" data-key="${key}"><td><button class="btn-mini" data-add="${key}">+</button></td><td><button class="btn-mini" data-add="${key}">+</button></td></tr>
      </tbody></table></div>`;

  const keys = docsFor(p), s = skor(p), groups = {};
  keys.forEach(k => (groups[DOK[k].grp] = groups[DOK[k].grp] || []).push(k));

  $("#detailGrid").innerHTML = `
    <div class="card"><h3>IDENTITAS KUNJUNGAN</h3>
      <div class="id-grid">
        <div><b>ID Kunjungan</b><span>${p.idKunj}</span></div><div><b>Poli</b><span>${esc(p.poli)}</span></div>
        <div><b>NO RM</b><span>${p.rm}</span></div><div><b>Tanggal dan Jam</b><span>${fmtTgl(p.tgl)} - ${p.jam}</span></div>
        <div><b>Nama</b><span>${esc(p.nama)}</span></div><div><b>Tenaga Kesehatan</b><span>${esc(p.dokter)}</span></div>
        <div><b>Umur</b><span>${p.umurPanjang}</span></div><div><b>Pembayaran</b><span>${p.bayar}</span></div>
        <div><b>Jenis Kelamin</b><span>${p.jk}</span></div><div><b>Jenis Layanan</b><span>${p.layanan}</span></div>
      </div></div>
    <div style="display:grid;gap:16px;align-content:start">
      <div class="card"><h3>ANAMNESIS</h3><p class="anam">${esc(p.anamnesis || "–")}</p></div>
      <div class="card"><h3>PEMERIKSAAN FISIK</h3><div class="fisik">${Object.entries(p.fisik).map(([k,v]) => `<div><b>${k}</b>${esc(v)}</div>`).join("") || "–"}</div></div>
    </div>
    ${tableBlock("DIAGNOSIS ICD-10","icd10",["Diagnosis","Kode"])}
    ${tableBlock("DIAGNOSIS ICD-9 CM","icd9",["Diagnosis","Kode"])}
    ${tableBlock("TERAPI OBAT","terapi",["Obat","Dosis"])}
    <div class="act-btns" role="group" aria-label="Menu dokumen rekam medis">
      <button class="act" data-act="riwayat"><span>🕘</span>Riwayat Kunjungan</button>
      <button class="act" data-act="penunjang"><span>🧪</span>Hasil Pemeriksaan Penunjang</button>
      <button class="act" data-act="cetak"><span>📄</span>Cetak PDF Rekam Medis</button>
      ${keys.map(k => `<button class="act dok" data-dok="${k}" title="${esc(DOK[k].nama)}"><i class="st ${p.missing.includes(k) ? "no" : "ok"}" aria-hidden="true"></i><span>${DOK[k].ico}</span>${esc(DOK[k].nama.replace(/ \(.*\)$/, ""))}</button>`).join("")}
    </div>
    <div class="card klpcm">
      <div class="klpcm-head"><h3 style="margin:0">CEKLIS KELENGKAPAN RM (KLPCM) · ${p.kasus}${p.operasi ? " · Operasi" : ""}</h3>
        <div class="row-btns"><b id="kScore">${s.ok}/${s.total} (${s.pct}%)</b><span id="kBadge">${badgeStatus(s.lengkap)}</span></div></div>
      <div class="prog"><i id="kProg" style="width:${s.pct}%"></i></div>
      <div class="chk-groups">${Object.entries(groups).map(([g, list]) => `<div><h4>${esc(g)}</h4>
        ${list.map(k => { const done = !p.missing.includes(k); return `<div class="chk-row">
          <label class="chk"><input type="checkbox" data-item="${k}" ${done ? "checked" : ""}> <span>${esc(DOK[k].nama)}</span></label>
          <span class="pj">PJ: ${esc(DOK[k].unit)}</span>
          <button type="button" class="bell ${done ? "off" : ""}" data-remind="${k}" ${done ? "disabled" : ""} title="${done ? "Dokumen sudah terisi" : "Kirim pengingat ke " + esc(DOK[k].unit)}">🔔 Ingatkan</button></div>`; }).join("")}</div>`).join("")}
      </div>
    </div>`;

  // tambah baris diagnosis/terapi
  $$("[data-add]").forEach(b => b.onclick = () => {
    const key = b.dataset.add, row = b.closest("tr");
    row.innerHTML = `<td><input placeholder="${key === "terapi" ? "Nama obat" : "Diagnosis/tindakan"}"></td><td><input placeholder="${key === "terapi" ? "Dosis" : "Kode"}" style="text-align:center"></td>`;
    const [a, c] = $$("input", row); a.focus();
    const save = ev => { if (ev.key !== "Enter") return; if (!a.value.trim()) return; p[key].push([a.value.trim(), c.value.trim()]); renderDetail(rm); toast("Data ditambahkan"); };
    a.onkeydown = save; c.onkeydown = save;
  });
  // ceklis dokumen
  $$("[data-item]").forEach(cb => cb.onchange = () => {
    const k = cb.dataset.item, y = window.scrollY;
    p.missing = cb.checked ? p.missing.filter(m => m !== k) : [...new Set([...p.missing, k])];
    renderDetail(rm); window.scrollTo(0, y);
  });
  // pengingat ke unit penanggung jawab (abu-abu bila sudah terceklis)
  $$("[data-remind]").forEach(b => b.onclick = () => { if (!b.disabled) kirimPengingat(p, b.dataset.remind); });
  $$("[data-dok]").forEach(b => b.onclick = () => bukaDokumen(p, b.dataset.dok));
  $$("[data-act]", $("#detailGrid")).forEach(b => b.onclick = () => {
    if (b.dataset.act === "cetak") return window.print();
    if (b.dataset.act === "riwayat") {
      const list = state.patients.filter(x => x.nama === p.nama);
      openModal(`<h3>Riwayat Kunjungan – ${esc(p.nama)}</h3><div class="tbl"><table><thead><tr><th>Tanggal</th><th>Poli</th><th>Diagnosis</th><th>Dokter</th></tr></thead><tbody>
        ${list.map(x => `<tr><td>${fmtTgl(x.tgl)}</td><td>${esc(x.poli)}</td><td>${x.icd10.map(d => d[1]).join(", ") || "–"}</td><td>${esc(x.dokter)}</td></tr>`).join("")}</tbody></table></div>`);
    }
    if (b.dataset.act === "penunjang") openModal(`<h3>Hasil Pemeriksaan Penunjang</h3><p class="sub">${p.icd9.length ? "Tindakan tercatat:" : "Belum ada hasil penunjang."}</p><ul>${p.icd9.map(x => `<li>${esc(x[0])} (${esc(x[1])})</li>`).join("")}</ul>`);
  });
}

/* =========================================================
   PENDAFTARAN RAWAT JALAN / RAWAT INAP  (halaman dikunci; kode dipertahankan)
   ========================================================= */
fillSelect($("#dKec"), KECAMATAN.map(k => k.nama), false);
let daftarMode = "rawat-jalan";
function renderDaftar(mode) {
  daftarMode = mode;
  const ri = mode === "rawat-inap";
  $("#daftarTitle").textContent = ri ? "Formulir Pendaftaran Rawat Inap" : "Formulir Pendaftaran Rawat Jalan";
  fillSelect($("#dPoli"), POLI.filter(p => ri ? p.includes("Rawat Inap") : !p.includes("Rawat Inap")), false);
  if (!$("#dTgl").value) $("#dTgl").value = new Date().toISOString().slice(0, 10);
}
function hitungUmur(lahir, tgl) {
  const a = new Date(lahir), b = new Date(tgl);
  let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
  if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return { panjang: `${y} Tahun ${m} Bulan ${d} Hari`, valid: y >= 0 && y < 130 };
}
$("#daftarForm").addEventListener("submit", e => {
  e.preventDefault();
  const err = $("#daftarError"); err.hidden = true;
  const nama = $("#dNama").value.trim(), lahir = $("#dLahir").value, tgl = $("#dTgl").value;
  if (!nama || !lahir || !tgl) { err.textContent = "Nama, tanggal lahir, dan tanggal kunjungan wajib diisi"; err.hidden = false; return; }
  const u = hitungUmur(lahir, tgl);
  if (!u.valid) { err.textContent = "Tanggal lahir tidak boleh setelah tanggal kunjungan"; err.hidden = false; return; }
  const rm = String(Math.max(...state.patients.map(p => +p.rm)) + 1);
  const p = { rm, nama, umurPanjang: u.panjang, jk: $("#dJK").value, poli: $("#dPoli").value, kasus: $("#dKasus").value, layanan: daftarMode === "rawat-inap" ? "Rawat inap" : "Rawat jalan",
    tgl, jam: new Date().toTimeString().slice(0, 5), idKunj: "KJG-2026-" + String(Math.floor(Math.random() * 90000) + 10000), dokter: "–", bayar: $("#dBayar").value, kec: $("#dKec").value, kunjungan: "Baru",
    anamnesis: $("#dKeluhan").value.trim(), fisik: {}, icd10: [], icd9: [], terapi: [], isiJam: 0 };
  p.missing = docsFor(p).filter(k => k !== "consent");
  state.patients.push(p);
  $("#daftarForm").reset();
  toast(`Pasien terdaftar dengan No. RM ${rm}`);
  location.hash = "rme-" + rm;
});

/* =========================================================
   SKM  (halaman dikunci; kode dipertahankan)
   ========================================================= */
const ROMAWI = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];
fillSelect($("#sJenis"), Object.keys(SKM_JENIS));
["sCari","sJenis","sStatus"].forEach(id => $("#" + id).addEventListener("input", renderSKM));
$("#sReset").onclick = () => { ["sCari","sJenis","sStatus"].forEach(id => $("#" + id).value = ""); renderSKM(); };
const statusBadge = s => ({ Diajukan:"b-warn", Diverifikasi:"b-no", Ditandatangani:"b-ok", Diserahkan:"b-ok" }[s]);
const pasienOf = rm => state.patients.find(p => p.rm === rm);

function renderSKM() {
  const L = state.surat, cnt = s => L.filter(x => x.status === s).length;
  $("#skmKpi").innerHTML = [["Total Permohonan", L.length], ["Menunggu Verifikasi", cnt("Diajukan")], ["Menunggu Tanda Tangan", cnt("Diverifikasi")], ["Siap Diserahkan", cnt("Ditandatangani")], ["Sudah Diserahkan", cnt("Diserahkan")]]
    .map(k => `<div class="kpi"><span>${k[0]}</span><b>${k[1]}</b></div>`).join("");
  const q = $("#sCari").value.toLowerCase(), j = $("#sJenis").value, st = $("#sStatus").value;
  const rows = L.filter(s => { const p = pasienOf(s.rm);
    return (!q || s.no.toLowerCase().includes(q) || s.rm.includes(q) || (p && p.nama.toLowerCase().includes(q))) && (!j || s.jenis === j) && (!st || s.status === st); });
  $("#skmBody").innerHTML = rows.length ? rows.map(s => { const p = pasienOf(s.rm);
    const next = { Diajukan:"Verifikasi", Diverifikasi:"Tanda Tangani", Ditandatangani:"Serahkan" }[s.status];
    return `<tr><td>${esc(s.no)}</td><td>${fmtTglPendek(s.tgl)}</td><td>${s.rm}</td><td>${esc(p?.nama || "–")}</td><td>${esc(s.jenis)}</td><td>${esc(p?.dokter || "–")}</td>
      <td><span class="badge ${statusBadge(s.status)}">${s.status}</span></td>
      <td style="white-space:nowrap"><button class="btn-pill" data-lihat="${esc(s.no)}">Lihat Surat</button> ${next ? `<button class="btn-pill" data-next="${esc(s.no)}">${next}</button>` : ""}</td></tr>`; }).join("")
    : `<tr><td colspan="8" class="empty">Tidak ada permohonan.</td></tr>`;
  $$("[data-lihat]").forEach(b => b.onclick = () => lihatSurat(b.dataset.lihat));
  $$("[data-next]").forEach(b => b.onclick = () => majukanSurat(b.dataset.next));
}
function majukanSurat(no) {
  const s = state.surat.find(x => x.no === no), p = pasienOf(s.rm);
  if (s.status === "Diajukan") {
    const sk = skor(p);
    if (!sk.lengkap) {
      openModal(`<h3>Verifikasi ditunda</h3><p>Rekam medis <b>${esc(p.nama)}</b> (No. RM ${p.rm}) belum lengkap: <b>${sk.ok}/${sk.total}</b>.</p>
        <p class="sub">Dokumen belum terisi: ${esc(missNames(p).join(", "))}</p><p>Surat tidak dapat diterbitkan sampai DPJP melengkapi rekam medis.</p>
        <div class="row-btns"><span class="spacer"></span><a class="btn-pill" href="#rme-${p.rm}" onclick="closeModal()">Buka RME pasien</a></div>`);
      return;
    }
  }
  s.status = SKM_STATUS[SKM_STATUS.indexOf(s.status) + 1];
  renderSKM(); toast(`Status ${s.no}: ${s.status}`);
}
function suratHTML(s) {
  const p = pasienOf(s.rm), dx = p.icd10.map(d => `${d[0]} (${d[1]})`).join("; ") || "–";
  let isi = "";
  switch (s.jenis) {
    case "Surat Keterangan Sehat": isi = `<p>Berdasarkan hasil pemeriksaan pada tanggal ${fmtTgl(p.tgl)}, yang bersangkutan dinyatakan <b>SEHAT</b> dan tidak ditemukan kelainan yang menghalangi untuk keperluan: <b>${esc(s.keperluan)}</b>.</p>
      <p>Hasil pemeriksaan: ${Object.entries(p.fisik).map(([k,v]) => `${k} ${esc(v)}`).join(", ")}.</p>`; break;
    case "Surat Keterangan Sakit": { const a = new Date(p.tgl + "T00:00:00"), b = new Date(a); b.setDate(a.getDate() + Math.max(1, s.istirahat) - 1);
      isi = `<p>Berdasarkan hasil pemeriksaan, yang bersangkutan dalam keadaan <b>SAKIT</b> dan perlu beristirahat selama <b>${s.istirahat} (${["nol","satu","dua","tiga","empat","lima","enam","tujuh"][s.istirahat] || s.istirahat}) hari</b>, terhitung tanggal ${fmtTgl(p.tgl)} sampai dengan ${b.getDate()} ${BULAN[b.getMonth()]} ${b.getFullYear()}.</p>`; break; }
    case "Surat Keterangan Lahir": isi = `<p>Telah lahir seorang bayi dari ibu <b>${esc(p.nama)}</b> di ${RS_NAMA} pada tanggal ${fmtTgl(p.tgl)} pukul ${p.jam} WIB, ditolong oleh ${esc(p.dokter)}.</p><p>Jenis kelamin bayi, berat dan panjang lahir sesuai catatan persalinan pada rekam medis No. ${p.rm}.</p>`; break;
    case "Surat Keterangan Kematian": isi = `<p>Telah meninggal dunia pada tanggal ${fmtTgl(p.tgl)} dengan sebab kematian: <b>${esc(dx)}</b>.</p>`; break;
    case "Resume Medis untuk Asuransi": isi = `<p>Ringkasan pelayanan tanggal ${fmtTgl(p.tgl)} di ${esc(p.poli)}:</p><ul><li>Anamnesis: ${esc(p.anamnesis)}</li><li>Diagnosis: ${esc(dx)}</li><li>Tindakan: ${esc(tindTxt(p))}</li><li>Terapi: ${esc(obatTxt(p))}</li></ul>`; break;
    case "Surat Keterangan Rujukan": isi = `<p>Mohon pemeriksaan dan penanganan lebih lanjut terhadap pasien dengan diagnosis <b>${esc(dx)}</b>. Alasan rujukan: ${esc(s.keperluan)}.</p>`; break;
  }
  const ttd = ["Ditandatangani","Diserahkan"].includes(s.status);
  return `<div class="surat" id="suratPrint">
    <div class="kop"><div class="logo-icon">${LOGO_SVG}</div><div><b>${RS_NAMA}</b><small>${RS_ALAMAT}</small></div></div>
    <h3 class="surat-judul">${s.jenis.toUpperCase()}</h3><p class="surat-no">Nomor: ${esc(s.no)}</p>
    <p>Yang bertanda tangan di bawah ini, dokter ${RS_NAMA}, menerangkan bahwa:</p>
    <table class="surat-id"><tr><td>Nama</td><td>: ${esc(p.nama)}</td></tr><tr><td>No. Rekam Medis</td><td>: ${p.rm}</td></tr><tr><td>Umur</td><td>: ${p.umurPanjang}</td></tr>
      <tr><td>Jenis kelamin</td><td>: ${p.jk}</td></tr><tr><td>Alamat (kecamatan)</td><td>: ${esc(p.kec)}</td></tr></table>
    ${isi}
    <p>Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>
    <div class="surat-ttd"><p>Yogyakarta, ${fmtTgl(s.tgl)}<br>Dokter pemeriksa,</p><div class="ttd-box">${ttd ? "✔ Ditandatangani elektronik" : "<i>belum ditandatangani</i>"}</div><p><b>${esc(p.dokter)}</b></p></div>
  </div>`;
}
function lihatSurat(no) {
  const s = state.surat.find(x => x.no === no);
  openModal(suratHTML(s) + `<div class="row-btns surat-actions" style="margin-top:12px"><span class="badge ${statusBadge(s.status)}">${s.status}</span><span class="spacer"></span>
    <button class="btn-navy sm" id="cetakSurat" ${["Ditandatangani","Diserahkan"].includes(s.status) ? "" : "disabled title='Surat bisa dicetak setelah ditandatangani'"}>CETAK SURAT</button></div>`);
  $("#cetakSurat").onclick = () => { document.body.classList.add("printing-surat"); window.print(); document.body.classList.remove("printing-surat"); };
}
$("#openSurat").onclick = () => {
  const today = new Date().toISOString().slice(0, 10);
  openModal(`<h3>Permohonan Surat Keterangan Medis</h3><form class="form-grid" id="suratForm">
    <label class="span2">Jenis surat<select class="field" id="nsJenis">${Object.keys(SKM_JENIS).map(j => `<option>${j}</option>`).join("")}</select></label>
    <p class="sub span2" id="nsButuh" style="margin:0"></p>
    <label>No. RM pasien<input class="field" id="nsRM" list="nsRmList" required placeholder="cth. 216128"><datalist id="nsRmList">${state.patients.map(p => `<option value="${p.rm}">${esc(p.nama)}</option>`).join("")}</datalist></label>
    <label>Tanggal permohonan<input class="field" type="date" id="nsTgl" value="${today}" required></label>
    <p class="span2" id="nsInfo" style="margin:0;font-size:12.5px"></p>
    <label>Pemohon<select class="field" id="nsPemohon"><option>Pasien sendiri</option><option>Keluarga pasien</option><option>Pihak asuransi</option><option>Instansi/perusahaan</option></select></label>
    <label id="nsIstWrap">Lama istirahat (hari)<input class="field" type="number" min="1" max="14" id="nsIst" value="2"></label>
    <label class="span2">Keperluan<input class="field" id="nsPerlu" required placeholder="cth. izin kerja, akta kelahiran, klaim asuransi"></label>
    <p class="form-error span2" id="nsErr" hidden></p>
    <div class="span2 row-btns"><span class="spacer"></span><button class="btn-navy sm" type="submit">AJUKAN</button></div></form>`);
  const upd = () => {
    const j = $("#nsJenis").value; $("#nsButuh").textContent = "Data RM yang dibutuhkan: " + SKM_JENIS[j].butuh;
    $("#nsIstWrap").hidden = j !== "Surat Keterangan Sakit";
    const p = pasienOf($("#nsRM").value.trim());
    if (p) { const s = skor(p); $("#nsInfo").innerHTML = `${esc(p.nama)} · ${esc(p.poli)} · ${esc(p.dokter)} · Kelengkapan RM: <b class="${s.lengkap ? "score-ok" : "score-no"}">${s.ok}/${s.total}</b>`; }
    else $("#nsInfo").textContent = "";
  };
  $("#nsJenis").onchange = upd; $("#nsRM").oninput = upd; upd();
  $("#suratForm").onsubmit = e => {
    e.preventDefault();
    const p = pasienOf($("#nsRM").value.trim()), err = $("#nsErr");
    if (!p) { err.textContent = "No. RM tidak ditemukan. Daftarkan pasien terlebih dahulu."; err.hidden = false; return; }
    if (!$("#nsPerlu").value.trim()) { err.textContent = "Keperluan wajib diisi."; err.hidden = false; return; }
    const j = $("#nsJenis").value, tgl = $("#nsTgl").value, d = new Date(tgl + "T00:00:00");
    const no = `${SKM_JENIS[j].kode}/${String(state.surat.length + 1).padStart(3, "0")}/RM/${ROMAWI[d.getMonth()]}/${d.getFullYear()}`;
    state.surat.unshift({ no, tgl, rm: p.rm, jenis: j, keperluan: $("#nsPerlu").value.trim(), istirahat: +$("#nsIst").value || 0, status: "Diajukan", pemohon: $("#nsPemohon").value });
    closeModal(); renderSKM(); toast(`Permohonan ${no} diajukan`);
  };
};

/* =========================================================
   FARMASI  (halaman dikunci; kode dipertahankan)
   ========================================================= */
function renderFarmasi() {
  const rows = [];
  state.patients.forEach(p => p.terapi.forEach((t, i) => rows.push({ id: `${p.rm}-${i}`, p, obat: t[0], dosis: t[1] })));
  $("#farBody").innerHTML = rows.length ? rows.map(r => { const done = state.farmasiDone.has(r.id); return `<tr><td>${fmtTglPendek(r.p.tgl)}</td><td>${r.p.rm}</td><td>${esc(r.p.nama)}</td><td>${esc(r.p.dokter)}</td><td>${esc(r.obat)}</td><td>${esc(r.dosis)}</td>
    <td>${done ? `<span class="badge b-ok">Diserahkan</span>` : `<span class="badge b-warn">Menunggu</span>`}</td>
    <td>${done ? "–" : `<button class="btn-pill" data-serah="${r.id}">Serahkan</button>`}</td></tr>`; }).join("") : `<tr><td colspan="8" class="empty">Belum ada resep.</td></tr>`;
  $$("[data-serah]").forEach(b => b.onclick = () => { state.farmasiDone.add(b.dataset.serah); renderFarmasi(); toast("Obat diserahkan ke pasien"); });
}
