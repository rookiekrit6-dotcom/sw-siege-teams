// แท็บ "เทียร์ RTA" ในหน้าสถิติลับ · ข้อมูลอยู่ใน Worker (/rta ต้องใช้รหัสสถิติ) ไม่อยู่ใน GitHub · ใช้ดูวางแผนส่วนตัวเท่านั้น
(() => {
  "use strict";
  const EL = { fire: ["ไฟ", "#ff6b4a"], water: ["น้ำ", "#4aa8ff"], wind: ["ลม", "#f2c14e"], light: ["แสง", "#f4f1e4"], dark: ["มืด", "#b07cff"] };
  const GROUPS = { all: ["fire", "water", "wind", "light", "dark"], ld: ["light", "dark"], fww: ["fire", "water", "wind"] };
  const GNAME = { all: "ทุกธาตุ", ld: "แสง / มืด", fww: "ไฟ / น้ำ / ลม" };
  const TIERS = ["SSS", "SS", "S", "A", "B", "C", "D", "F"], CUT = [90, 85, 78, 68, 55, 42, 30, -1];
  const GR = ["linear-gradient(135deg,#ff4d6d,#ffb703)", "linear-gradient(135deg,#ff7b00,#ffd166)", "linear-gradient(135deg,#ffd166,#f6e7a1)", "linear-gradient(135deg,#7bd389,#c7f2a4)", "linear-gradient(135deg,#4cc9f0,#a0e7ff)", "linear-gradient(135deg,#9d8df1,#d5cdfc)", "linear-gradient(135deg,#8d99ae,#c9d1dc)", "linear-gradient(135deg,#5c5f66,#8b8f96)"];
  const W = { wadj: 0.55, pick: 0.15, ban: 0.15, gfull: 0.15 }, K = 50000;
  const SORTS = [["tier", "เทียร์"], ["score", "คะแนน"], ["win", "อัตราชนะ"], ["pick", "อัตราเลือก"], ["ban", "อัตราแบน"], ["games", "จำนวนเกม"]];
  const st = { g: "all", el: "", s: "tier", q: "" };
  let ALL = [], META = null, view = [], bound = false;
  const box = () => document.getElementById("rtaBox");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fmt = (g) => (g >= 1e6 ? (g / 1e6).toFixed(2) + "M" : Math.round(g / 1e3) + "K");
  const wrc = (w) => (w >= 51.5 ? "#5fe08f" : w < 48 ? "#ff7b7b" : "#e9d9b4");
  const safeImg = (s) => (/^(img\/[\w/.-]+\.webp|data:image\/(webp|png);base64,[A-Za-z0-9+/=]+)$/.test(s) ? s : "");

  function compute() {
    const rows = ALL.filter((r) => GROUPS[st.g].includes(r.el)).map((r) => ({ ...r }));
    for (const k of Object.keys(W)) {
      const xs = rows.map((r) => r[k]), n = xs.length;
      for (const r of rows) {
        let lt = 0, eq = 0;
        for (const x of xs) { if (x < r[k]) lt++; else if (x === r[k]) eq++; }
        r["p_" + k] = (100 * (lt + 0.5 * eq)) / n;
      }
    }
    const nc = {};
    for (const r of rows) {
      r.score = Math.round(Object.keys(W).reduce((s, k) => s + r["p_" + k] * W[k], 0) * 10) / 10;
      r.T = CUT.findIndex((c) => r.score >= c);
      nc[r.base] = (nc[r.base] || 0) + 1;
    }
    for (const r of rows) r.name = nc[r.base] > 1 && !/\(/.test(r.base) ? `${r.base} (${EL[r.el][0]})` : r.base;
    return rows;
  }
  const match = (r) => (!st.el || r.el === st.el) && (!st.q || (r.th + " " + r.en).toLowerCase().includes(st.q));
  const ic = (r) => {
    const a = r.s40 > 0 ? '<span class="rt-ar" style="background:#3ddc84">▲</span>' : r.s40 < 0 ? '<span class="rt-ar" style="background:#ff5d5d">▼</span>' : "";
    return `<div class="rt-ic" style="--el:${EL[r.el][1]}"><img src="${esc(r.img)}" alt="" loading="lazy" width="48" height="48">${a}<span class="rt-sc">${Math.round(r.score)}</span></div>`;
  };

  function list() {
    view = compute();
    const shown = view.filter(match);
    if (!shown.length) return '<p class="hint" style="text-align:center;padding:20px 0">ไม่พบมอนที่ค้นหา</p>';
    if (st.s === "tier") {
      return TIERS.map((t, i) => {
        const xs = shown.filter((r) => r.T === i).sort((a, b) => b.score - a.score);
        if (!xs.length) return "";
        return `<div class="rt-row"><div class="rt-tier" style="background:${GR[i]}"><b>${t}</b><small>${xs.length} ตัว</small></div><div class="rt-mons">` +
          xs.map((r) => `<button type="button" class="rt-mon" data-rid="${r.id}">${ic(r)}<div class="rt-nm">${esc(r.name)}${r.partial ? "<sup>*</sup>" : ""}</div><div class="rt-wr" style="color:${wrc(r.win)}">${r.win.toFixed(1)}%</div></button>`).join("") + "</div></div>";
      }).join("");
    }
    const key = st.s, lab = { score: "คะแนน", win: "ชนะ", pick: "เลือก", ban: "แบน", games: "เกม" }[key];
    const val = (r) => (key === "games" ? fmt(r.games) : key === "score" ? Math.round(r.score) : r[key].toFixed(key === "win" ? 1 : 2) + "%");
    return '<div class="rt-list">' + shown.slice().sort((a, b) => b[key] - a[key]).map((r, i) => `<button type="button" class="rt-li" data-rid="${r.id}"><span class="rt-rk">${i + 1}</span><img src="${esc(r.img)}" alt="" loading="lazy" style="--el:${EL[r.el][1]}"><span class="rt-n">${esc(r.name)}${r.partial ? "<sup>*</sup>" : ""}<small>${TIERS[r.T]} · คะแนน ${Math.round(r.score)} · ชนะ ${r.win.toFixed(1)}% · ${fmt(r.games)} เกม</small></span><span class="rt-v">${val(r)}<small>${lab}</small></span></button>`).join("") + "</div>";
  }
  const chips = (items, attr, cur) => `<div class="chips">${items.map(([k, l]) => `<button type="button" ${attr}="${k}" aria-pressed="${cur === k}">${l}</button>`).join("")}</div>`;
  function drawAll() {
    const b = box(); if (!b) return;
    if (st.el && !GROUPS[st.g].includes(st.el)) st.el = "";
    const [y, m, d] = String(META.through || "").split("-").map(Number);
    const mon = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."][m - 1] || "";
    b.innerHTML = `<p class="hint">🔒 ข้อมูลส่วนตัว ดูได้เฉพาะหน้านี้ · ซีซัน ${esc(META.season)} · ${esc(META.battles)} แมตช์ Punisher+ · ข้อมูลถึง ${d} ${mon} ${(y + 543) % 100} · ${ALL.length} ตัว</p>
      ${chips(Object.entries(GNAME), "data-rg", st.g)}
      <input class="rt-q" id="rtq" type="search" placeholder="🔍 ค้นหาชื่อมอน" value="${esc(st.q)}" autocomplete="off">
      ${chips([["", "ทุกธาตุ"], ...GROUPS[st.g].map((e) => [e, EL[e][0]])], "data-re", st.el)}
      ${chips(SORTS, "data-rs", st.s)}
      <div id="rtOut">${list()}</div>
      <div class="card rt-how"><b>คิดคะแนนยังไง</b><br>ชนะ 55% + เลือก 15% + แบน 15% + จำนวนเกม 15% · แต่ละด้านเป็นอันดับเทียบในแท็บ (0–100) · ตัวที่เล่นน้อยอัตราชนะถูกดึงเข้าหา 50% · เทียร์ SSS 90+ · SS 85 · S 78 · A 68 · B 55 · C 42 · D 30 · * = นับเกมตั้งแต่ 25 พ.ย. · ▲ สเกล HP/DEF (กฎซีซัน 40 ช่วย) · ▼ ประกาศว่าไม่บัฟ</div>
      <div class="rt-pk" id="rtpk" hidden><div class="rt-pkb" id="rtpkb" role="dialog" aria-modal="true"></div></div>`;
  }
  function open(id) {
    const r = view.find((x) => x.id === id); if (!r) return;
    const bar = (t, v, p) => `<div><div class="rt-t"><span>${t}</span><b>${v}</b></div><div class="rt-g"><i style="width:${p.toFixed(0)}%"></i></div><div class="rt-t"><span style="font-size:12px">ดีกว่า ${p.toFixed(0)}% ของมอนในแท็บนี้</span></div></div>`;
    const s40 = r.s40 > 0 ? "▲ ดาเมจคิดจาก HP/DEF ตัวเอง กฎยืดเยื้อซีซัน 40 น่าจะช่วย" : r.s40 < 0 ? "▼ ประกาศซีซัน 40 ระบุว่าดาเมจเสริมไม่ได้บัฟ" : "";
    document.getElementById("rtpkb").innerHTML = `<div class="rt-pkh"><img src="${esc(r.img)}" alt="" style="--el:${EL[r.el][1]}"><div class="rt-h3">${esc(r.name)}<small>${esc(r.th && r.en !== r.th ? r.en + " · " : "")}ธาตุ${EL[r.el][0]} · ${GNAME[st.g]} · เทียร์ ${TIERS[r.T]}</small></div><div class="rt-big"><b>${Math.round(r.score)}</b><small>คะแนน</small></div><button type="button" class="rt-x" data-rx aria-label="ปิด">✕</button></div>
      <div class="rt-cmp">${bar("อัตราชนะ (55%)", r.win.toFixed(2) + "%" + (Math.abs(r.wadj - r.win) >= 0.05 ? ` → ปรับเป็น ${r.wadj.toFixed(2)}%` : ""), r.p_wadj)}${bar("อัตราเลือก (15%)", r.pick.toFixed(2) + "%", r.p_pick)}${bar("อัตราแบน (15%)", r.ban.toFixed(2) + "%", r.p_ban)}${bar("จำนวนเกม (15%)", r.games.toLocaleString("th-TH") + (r.partial ? " *" : ""), r.p_gfull)}</div>
      ${r.partial ? '<div class="rt-badge">* นับเกมตั้งแต่ 25 พ.ย. คะแนนจำนวนเกมประมาณจากอัตราเลือก</div>' : ""}${s40 ? `<div class="rt-badge">${s40}</div>` : ""}`;
    document.getElementById("rtpk").hidden = false;
  }
  function bind() {
    if (bound) return; bound = true;
    document.addEventListener("click", (e) => {
      if (!box()) return;
      const t = e.target.closest("[data-rg],[data-re],[data-rs],[data-rid],[data-rx],#rtpk");
      if (!t) return;
      if (t.id === "rtpk") { if (e.target.id === "rtpk") t.hidden = true; return; }
      if (t.hasAttribute("data-rx")) { document.getElementById("rtpk").hidden = true; return; }
      if (t.dataset.rid) { open(+t.dataset.rid); return; }
      if (t.hasAttribute("data-rg")) st.g = t.dataset.rg;
      else if (t.hasAttribute("data-re")) st.el = t.dataset.re;
      else if (t.hasAttribute("data-rs")) st.s = t.dataset.rs;
      drawAll();
    });
    document.addEventListener("input", (e) => {
      if (e.target.id !== "rtq") return;
      st.q = e.target.value.trim().toLowerCase();
      const o = document.getElementById("rtOut"); if (o) o.innerHTML = list();
    });
    document.addEventListener("keydown", (e) => { const p = document.getElementById("rtpk"); if (e.key === "Escape" && p) p.hidden = true; });
  }
  window.RTAV = {
    mount(d) {
      if (!ALL.length) {
        META = d.meta || {};
        const ratio = Number(META.ratio) || 153207;
        ALL = (d.rows || []).filter((x) => Array.isArray(x) && EL[x[3]]).map(([id, th, en, el, win, games, pick, ban, partial, s40, img]) => ({
          id: +id, th: String(th || ""), en: String(en || ""), el, win: +win, games: +games, pick: +pick, ban: +ban, partial: !!partial, s40: +s40 || 0, img: safeImg(String(img || "")),
          base: String(th || en || id), wadj: (win * games + 50 * K) / (games + K), gfull: partial ? pick * ratio : +games,
        }));
      }
      bind(); drawAll();
    },
  };
})();
