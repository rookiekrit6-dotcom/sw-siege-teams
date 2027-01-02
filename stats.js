// หน้าสถิติการใช้งานเว็บ (ส่วนตัว) · ดึงจาก Worker siege-count /top · ต้องใส่รหัสสถิติก่อน (เก็บใน sessionStorage ของแท็บนี้เท่านั้น)
(() => {
  "use strict";
  const API = "https://siege-count.rookiekrit6.workers.dev/top";
  const SK = "skey.v1";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const num = (n) => Number(n || 0).toLocaleString("th-TH");
  const S = { days: 1, cat: "", show: 30, data: null, key: "", at: "", tab: "all", site: "siege", extra: {}, busy: new Set(), clr: 0 };
  const catOf = (k) => String(k).split("/")[0];
  const ICON = { "เปิดทีม": "👁️", "ค้นหา": "🔍", "ไม่มีทีมแก้": "❓", "สนับสนุน": "💛", "หน้ารูน": "🎯", "ตั้งเป้ารูน": "🎯", "มอน": "📖", "ดูหน้าสถิติ": "📊", "โหลดกล่องมอน": "📂",
    "ตัวกรอง": "🎛️", "ปุ่ม": "👆", "มินิเกม": "🎮", "เครื่องมือ": "🧮", "ภาษา": "🌐", "นำเข้า": "📥", "คลิป": "🎬", "ไม่พบหน้า": "❔" };
  const ico = (c) => ICON[c] || ICON[String(c).replace("(ข้ามพิภพ)", "")] || (/ข้ามพิภพ/.test(c) ? "🌐" : "•");
  const ss = { get: (k) => { try { return sessionStorage.getItem(k) || ""; } catch (e) { return ""; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* โหมดส่วนตัว */ } }, del: (k) => { try { sessionStorage.removeItem(k); } catch (e) { /* */ } } };

  function login(msg) {
    $("#out").hidden = true;
    $("#main").innerHTML = `<form class="login" id="lf"><label for="pw">🔒 ใส่รหัสสถิติ</label><input id="pw" type="password" autocomplete="current-password" required><button type="submit">ดูสถิติ</button><p class="err" id="er">${esc(msg || "")}</p></form>`;
    $("#lf").addEventListener("submit", (e) => { e.preventDefault(); const k = $("#pw").value.trim(); if (k) load(k, true); });
  }

  async function load(key, fromForm) {
    const btn = document.querySelector("#lf button, .reload");
    if (btn) { btn.disabled = true; btn.textContent = "⏳ กำลังโหลด…"; }
    try {
      const r = await fetch(`${API}?key=${encodeURIComponent(key)}&days=${S.days}&limit=1000`, { cache: "no-store", referrerPolicy: "no-referrer" });
      if (r.status === 403) { ss.del(SK); login("รหัสไม่ถูกต้อง"); return; }
      if (!r.ok) throw new Error(String(r.status));
      S.data = await r.json(); S.key = key; S.at = new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
      ss.set(SK, key);
      $("#out").hidden = false;
      draw();
    } catch (e) {
      if (fromForm || !S.data) login("เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง");
      else if (btn) { btn.disabled = false; btn.textContent = "⚠️ เชื่อมต่อไม่ได้ · กดลองใหม่"; }
    }
  }

  function dayChart(byDay) {
    if (!byDay || byDay.length < 2) return "";
    const W = 340, H = 150, L = 8, R = 8, T = 18, B = 26, mx = Math.max(...byDay.map((d) => d.n), 1);
    const bw = (W - L - R) / byDay.length;
    const bars = byDay.map((d, i) => {
      const h = ((H - T - B) * d.n) / mx, x = L + i * bw + bw * 0.15, y = H - B - h;
      const lab = d.day.slice(8, 10) + "/" + d.day.slice(5, 7);
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="#e8c46a"/>` +
        (byDay.length <= 14 || i % Math.ceil(byDay.length / 10) === 0 ? `<text x="${(x + bw * 0.35).toFixed(1)}" y="${H - 9}" text-anchor="middle" font-size="10" fill="#cdb999">${lab}</text>` : "") +
        (byDay.length <= 14 ? `<text x="${(x + bw * 0.35).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="10" fill="#f6ecd8">${d.n}</text>` : "");
    }).join("");
    return `<h2>📅 รายวัน</h2><div class="card days"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="ยอดรายวัน">${bars}</svg></div>`;
  }

  // ธงชาติจากรหัสประเทศ 2 ตัว (Cloudflare) · ไทยไม่ต้องเตือน ประเทศอื่นขึ้น ⚠️
  const flag = (cc) => /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "🏳️";
  const CC = { TH: "ไทย", LA: "ลาว", MM: "พม่า", KH: "กัมพูชา", MY: "มาเลเซีย", SG: "สิงคโปร์", VN: "เวียดนาม", PH: "ฟิลิปปินส์", ID: "อินโดนีเซีย", JP: "ญี่ปุ่น", KR: "เกาหลีใต้", CN: "จีน", TW: "ไต้หวัน", HK: "ฮ่องกง", US: "สหรัฐฯ", GB: "อังกฤษ" };
  function vipBox(rows) {
    if (!rows) return `<h2>🔒 หน้าลับกิล VIP</h2><div class="card"><p class="hint">ยังไม่มีข้อมูล (ตัวนับยังไม่ได้ติดตั้ง)</p></div>`;
    const sum = (f) => rows.filter(f).reduce((a, r) => a + r.n, 0);
    const ok = sum((r) => r.kind === "ok"), bad = sum((r) => r.kind === "fail");
    const group = (key) => { const m = {}; rows.forEach((r) => { const g = (m[r[key]] = m[r[key]] || { ok: 0, fail: 0 }); g[r.kind] += r.n; }); return Object.entries(m).sort((a, b) => b[1].ok + b[1].fail - (a[1].ok + a[1].fail)); };
    const line = (name, g, warn) => `<div class="vrow${warn ? " warn" : ""}"><span class="t">${warn ? "⚠️ " : ""}${name}</span><span class="n">✅ ${num(g.ok)}${g.fail ? ` · ❌ ${num(g.fail)}` : ""}</span></div>`;
    const days = group("day").sort((a, b) => (a[0] < b[0] ? 1 : -1));
    return `<h2>🔒 หน้าลับกิล VIP</h2>
      <p class="hint">นับทุกครั้งที่เปิดหน้า VIP แล้วรหัสผ่าน (รีเฟรชก็นับ) · ไม่เก็บ IP · ประเทศดูจากเครือข่าย ถ้าใช้ VPN อาจเพี้ยน</p>
      <div class="big"><div class="card"><span>เข้าสำเร็จ</span><b>${num(ok)}</b><span>ครั้ง</span></div><div class="card${bad ? " warn" : ""}"><span>ใส่รหัสผิด</span><b>${num(bad)}</b><span>ครั้ง</span></div></div>
      ${rows.length ? `<h3>🌏 ประเทศ</h3><div class="card">${group("cc").map(([c, g]) => line(`${flag(c)} ${esc(CC[c] || c)}`, g, c !== "TH")).join("")}</div>
      <h3>📱 เครื่อง</h3><div class="card">${group("dev").map(([d, g]) => line(esc(d), g, d === "บอท/สคริปต์")).join("")}</div>
      <h3>📅 เข้าแต่ละวัน</h3><div class="card">${days.map(([d, g]) => line(`${d.slice(8, 10)}/${d.slice(5, 7)}`, g, false)).join("")}</div>` : `<div class="card"><p class="hint">ยังไม่มีคนเข้าในช่วงนี้</p></div>`}`;
  }

  // 🙏 เด็คที่ยังไม่มีทีมแก้ (ย้ายมาจากเว็บหลัก ให้เห็นเฉพาะเจ้าของเว็บ)
  // เปิดหน้าเว็บหลักใน iframe ที่ซ่อนไว้ แล้วอ่านรายการเด็คที่คำนวณแล้ว (ใช้สูตรเดียวกับเว็บหลัก ไม่ต้องเขียนซ้ำ)
  const NOCTR = "ไม่มีทีมแก้";
  function loadSiege() {
    if (S.siege || S.siegeLoading) return;
    S.siegeLoading = true;
    const f = document.createElement("iframe");
    f.src = "index.html?embed=1"; f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
    f.style.cssText = "position:absolute;width:1px;height:1px;left:-9999px;border:0;visibility:hidden";
    document.body.appendChild(f);
    let tries = 0;
    const poll = setInterval(() => {
      let g = null; try { g = f.contentWindow && f.contentWindow.__SIEGE; } catch (e) {}
      if ((g && g.TEAMS && g.TEAMS.def.length) || ++tries > 60) {
        clearInterval(poll);
        if (g) S.siege = g; else S.siegeErr = true;
        S.siegeLoading = false; f.remove(); if (S.data) draw();
      }
    }, 250);
  }
  function needBox(d) {
    if (!S.siege) return `<h2>🙏 เด็คที่ยังไม่มีทีมแก้</h2><div class="card"><p class="hint">${S.siegeErr ? "โหลดข้อมูลเด็คไม่สำเร็จ ลองกดโหลดใหม่" : "กำลังโหลดรายการเด็ค…"}</p></div>`;
    const { TEAMS, MON } = S.siege, opened = {};
    (d.top || []).forEach((x) => { if (catOf(x.k) === NOCTR) opened[String(x.k).slice(NOCTR.length + 1)] = x.n; });
    const totalOpen = ((d.total || []).find((c) => c.cat === NOCTR) || {}).n || 0;
    const icon = (k) => { const v = MON[k] || {}; return `<img src="${esc(v.img || "")}" alt="${esc(v.n || k)}" title="${esc(v.n || k)}" loading="lazy">`; };
    const list = (base) => TEAMS.def.filter((t) => !t.mus.length && t.base === base && (t.seen || t.hit))
      .sort((a, b) => (b.seen || 0) - (a.seen || 0) || (opened[b.id] || 0) - (opened[a.id] || 0) || (a.rank ?? 1e9) - (b.rank ?? 1e9)).slice(0, 10)
      .map((t) => `<div class="nd"><span class="ndm">${t.m.map(icon).join("")}</span><span class="ndt">${t.hit ? `ตี ${t.hit} ครั้ง ยังไม่แตก` : `เจอ ${t.seen} ครั้ง`}${opened[t.id] ? `<small>👆 คนกดเปิด ${num(opened[t.id])} ครั้ง</small>` : ""}</span></div>`).join("");
    const b5 = list("5"), b4 = list("4");
    return `<h2>🙏 เด็คที่ยังไม่มีทีมแก้ <small class="hint">(เห็นเฉพาะหน้านี้)</small></h2>
      <p class="hint">เรียงจากที่ศัตรูวางบ่อย · คนกดเปิดเด็คที่ไม่มีทีมแก้รวม ${num(totalOpen)} ครั้งในช่วงนี้</p>
      ${b5 ? `<h3>บ้าน 5★</h3><div class="card">${b5}</div>` : ""}${b4 ? `<h3>บ้าน 4★</h3><div class="card">${b4}</div>` : ""}`;
  }

  // ---------- แท็บ ----------
  // สองเว็บ: เว็บสงคราม (siege) / เว็บรวมแมพ thaimapgame.com (hub: kind "h.*", error "รวมแมพ·*", คีย์ "H|*")
  const SITES = [["siege", "🏰 เว็บสงคราม"], ["hub", "🎮 เว็บรวมแมพ"], ["rta", "🏆 เทียร์ RTA"]];
  const TABS_SIEGE = [["all", "📊 ภาพรวม"], ["visit", "👣 คนเข้าเว็บ"], ["lang", "🌐 ภาษา"], ["btn", "🎛️ ปุ่มที่กด"], ["play", "🎮 เกม & เครื่องมือ"], ["err", "⚠️ Error"]];
  const TABS_HUB = [["all", "📊 ภาพรวม"], ["visit", "👣 คนเข้าเว็บ"], ["lang", "🌐 ภาษา"], ["err", "⚠️ Error"]];
  const tabsOf = () => (S.site === "hub" ? TABS_HUB : TABS_SIEGE);
  const PREFIX_SIEGE = { btn: ["ตัวกรอง", "ปุ่ม", "คลิป"], play: ["มินิเกม", "เครื่องมือ", "หน้ารูน", "ตั้งเป้ารูน", "นำเข้า"], lang: ["ภาษา"] };
  const PREFIX_HUB = { all: ["H|"], lang: ["H|ภาษา"] };
  const PREFIX = new Proxy({}, { get: (o, k) => (S.site === "hub" ? PREFIX_HUB : PREFIX_SIEGE)[k] });
  const HUBERR = "รวมแมพ·";
  const siteErrs = () => (Array.isArray(S.data.errs) ? S.data.errs.filter((x) => String(x.pg).startsWith(HUBERR) === (S.site === "hub")).map((x) => ({ ...x, pg: String(x.pg).replace(HUBERR, "") })) : null);
  // ดึงรายการเฉพาะหมวด (LIKE prefix จับ "หมวด(ข้ามพิภพ)" ด้วย) · เก็บไว้ต่อช่วงวัน ไม่ดึงซ้ำ
  async function loadExtra(tab) {
    const want = (PREFIX[tab] || []).filter((p) => !S.extra[S.days + "|" + p] && !S.busy.has(S.days + "|" + p));
    if (!want.length) return;
    const days = S.days, keys = want.map((p) => days + "|" + p);
    keys.forEach((k) => S.busy.add(k));
    try {
      const res = await Promise.all(want.map((p) => fetch(`${API}?key=${encodeURIComponent(S.key)}&days=${days}&p=${encodeURIComponent(p)}&limit=500&only=1`, { cache: "no-store", referrerPolicy: "no-referrer" }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))));
      keys.forEach((k, i) => { S.extra[k] = res[i].top || []; });
    } catch (e) { if (S.days === days) S.extraErr = true; }
    keys.forEach((k) => S.busy.delete(k));
    if (S.data && (S.tab !== "all" || S.site === "hub")) draw();
  }
  const extra = (tab) => (PREFIX[tab] || []).flatMap((p) => S.extra[S.days + "|" + p] || []);
  const extraReady = (tab) => (PREFIX[tab] || []).every((p) => S.extra[S.days + "|" + p]);
  const pend = () => `<div class="card"><p class="hint">${S.extraErr ? "โหลดไม่สำเร็จ กด 🔄 โหลดใหม่" : "⏳ กำลังโหลด…"}</p></div>`;

  // รวมรายการ: ตัด "(ข้ามพิภพ)" ออกแล้วบวกรวม (แยกโหมดไว้ใน sub)
  function merge(rows) {
    const m = new Map();
    rows.forEach((x) => {
      const raw = String(x.k), wgb = raw.split("/")[0].includes("(ข้ามพิภพ)"), k = raw.replace("(ข้ามพิภพ)", "");
      const g = m.get(k) || { k, n: 0, w: 0 }; g.n += x.n; if (wgb) g.w += x.n; m.set(k, g);
    });
    return [...m.values()].sort((a, b) => b.n - a.n);
  }
  const bars = (list, opt = {}) => {
    if (!list.length) return `<div class="card"><p class="hint">${opt.empty || "ยังไม่มีข้อมูลในช่วงนี้"}</p></div>`;
    const mx = Math.max(...list.map((x) => x.n), 1), all = list.reduce((a, x) => a + x.n, 0);
    return `<div class="card">${list.map((x) => `<div class="cat${x.warn ? " warn" : ""}"><b>${x.l}</b><span class="n">${num(x.n)}</span><div class="bar"><i style="width:${Math.max(2, (100 * x.n) / mx).toFixed(1)}%"></i></div>${opt.pct !== false || x.sub ? `<small>${opt.pct !== false ? `${Math.round((100 * x.n) / all)}%` : ""}${x.sub ? `${opt.pct !== false ? " · " : ""}${x.sub}` : ""}</small>` : ""}</div>`).join("")}</div>`;
  };
  const sumBy = (rows, key) => { const m = {}; rows.forEach((r) => { m[r[key]] = (m[r[key]] || 0) + r.n; }); return m; };
  const ofKind = (kind) => { const k = (S.site === "hub" ? "h." : "") + kind; return (S.data.visits || []).filter((r) => r.kind === k); };
  const ent = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);

  // กราฟรายวัน 2 ชุด: เปิดหน้า (แท่งทอง) + คนไม่ซ้ำ (แท่งเขียวด้านใน)
  function visitChart(days) {
    if (days.length < 2) return "";
    const W = 340, H = 160, L = 8, R = 8, T = 18, B = 26, mx = Math.max(...days.map((d) => d.n), 1), bw = (W - L - R) / days.length;
    const g = days.map((d, i) => {
      const x = L + i * bw + bw * 0.12, w = bw * 0.76, h = ((H - T - B) * d.n) / mx, hu = ((H - T - B) * d.u) / mx, y = H - B - h;
      const lab = d.day.slice(8, 10) + "/" + d.day.slice(5, 7);
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="#e8c46a"/>` +
        `<rect x="${(x + w * 0.25).toFixed(1)}" y="${(H - B - hu).toFixed(1)}" width="${(w * 0.5).toFixed(1)}" height="${hu.toFixed(1)}" rx="2" fill="#46c77a"/>` +
        (days.length <= 14 || i % Math.ceil(days.length / 10) === 0 ? `<text x="${(x + w / 2).toFixed(1)}" y="${H - 9}" text-anchor="middle" font-size="10" fill="#cdb999">${lab}</text>` : "") +
        (days.length <= 10 ? `<text x="${(x + w / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="10" fill="#f6ecd8">${d.n}</text>` : "");
    }).join("");
    return `<div class="card days"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="เปิดหน้าและคนไม่ซ้ำรายวัน">${g}</svg><p class="hint lg"><i style="background:#e8c46a"></i>เปิดหน้า <i style="background:#46c77a"></i>คนไม่ซ้ำ</p></div>`;
  }
  function hourChart(h) {
    const W = 340, H = 130, L = 6, R = 6, T = 14, B = 24, v = Array.from({ length: 24 }, (_, i) => h[String(i).padStart(2, "0")] || 0), mx = Math.max(...v, 1), bw = (W - L - R) / 24;
    const peak = v.indexOf(Math.max(...v));
    const g = v.map((n, i) => { const hh = ((H - T - B) * n) / mx, x = L + i * bw + bw * 0.12; return `<rect x="${x.toFixed(1)}" y="${(H - B - hh).toFixed(1)}" width="${(bw * 0.76).toFixed(1)}" height="${hh.toFixed(1)}" rx="2" fill="${i === peak && n ? "#ff9f5a" : "#e8c46a"}"/>` + (i % 3 === 0 ? `<text x="${(x + bw * 0.38).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#cdb999">${i}</text>` : ""); }).join("");
    return `<div class="card days"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="เปิดหน้าแต่ละชั่วโมง">${g}</svg>${v.some(Boolean) ? `<p class="hint">คนเข้ามากสุดช่วง <b>${peak}:00–${peak + 1}:00 น.</b> (เวลาไทย)</p>` : ""}</div>`;
  }
  const REF = { line: "💬 LINE", facebook: "📘 Facebook", google: "🔎 Google", youtube: "▶️ YouTube", discord: "🎧 Discord", tiktok: "🎵 TikTok", reddit: "👽 Reddit", x: "✖️ X (Twitter)", roblox: "🟥 Roblox", bing: "🔎 Bing", "อื่น ๆ": "🌐 เว็บอื่น ๆ", "ตรง/ไม่ทราบ": "🔗 พิมพ์ลิงก์เอง / บุ๊กมาร์ก / ไม่ทราบ" };
  const LANG = { th: "🇹🇭 ไทย", en: "🇬🇧 English", zh: "🇨🇳 中文", ja: "🇯🇵 日本語", ko: "🇰🇷 한국어", vi: "🇻🇳 Tiếng Việt", lo: "🇱🇦 ລາວ", my: "🇲🇲 မြန်မာ", km: "🇰🇭 ខ្មែរ", ms: "🇲🇾 Melayu", id: "🇮🇩 Indonesia", fr: "🇫🇷 Français", de: "🇩🇪 Deutsch", es: "🇪🇸 Español", ru: "🇷🇺 Русский", pt: "🇵🇹 Português", fil: "🇵🇭 Filipino", tl: "🇵🇭 Tagalog" };
  const PAGE_ICO = { "หน้าหลัก": "🏰", "ข้ามพิภพ": "🌍", "มินิเกม": "🎮", "คู่มือ": "📘", "นำเข้า SWEX": "📥", "ตั้งเป้ารูน": "🎯", "เช็กรูน": "🔍", "จูนสปีด": "⚡",
    "หน้าแรก": "🏠", "แมพทั้งหมด": "🗺️", "โค้ด": "🎁", "ร้านค้า": "🛒", "บอร์ดงาน": "💼", "ครีเอเตอร์": "🎨", "ของแจก": "🎉", "รวมบทความ": "📚", "บทความ": "📖", "หน้าข้อมูล": "ℹ️", "ไม่พบหน้า": "❔" };
  const visitsReady = () => Array.isArray(S.data.visits);
  const noVisits = `<div class="card"><p class="hint">ยังไม่มีข้อมูล (ตัวนับคนเข้าเว็บเพิ่งติดตั้ง เริ่มนับตั้งแต่อัปเว็บรอบนี้)</p></div>`;

  function visitTab() {
    if (!visitsReady()) return noVisits;
    const pg = ofKind("page"), uq = ofKind("uniq"), loads = pg.reduce((a, r) => a + r.n, 0), uniq = uq.reduce((a, r) => a + r.n, 0);
    const byDay = {}; pg.forEach((r) => { (byDay[r.day] = byDay[r.day] || { day: r.day, n: 0, u: 0 }).n += r.n; }); uq.forEach((r) => { (byDay[r.day] = byDay[r.day] || { day: r.day, n: 0, u: 0 }).u += r.n; });
    const days = Object.values(byDay).sort((a, b) => (a.day < b.day ? -1 : 1));
    const nd = Math.max(days.length, 1);
    return `<p class="hint">เปิดหน้า = ทุกครั้งที่โหลดหน้า (รีเฟรชก็นับ) · คนไม่ซ้ำ = เครื่องที่เข้าครั้งแรกของวันนั้น (เช็กในเครื่องเอง ไม่เก็บตัวตน) · ไม่นับบอท</p>
      <div class="big"><div class="card"><span>เปิดหน้า</span><b>${num(loads)}</b><span>ครั้ง${S.days > 1 ? ` · เฉลี่ย ${num(Math.round(loads / nd))}/วัน` : ""}</span></div><div class="card"><span>คนไม่ซ้ำ${S.days > 1 ? " (รวมทุกวัน)" : ""}</span><b>${num(uniq)}</b><span>เครื่อง${S.days > 1 ? ` · เฉลี่ย ${num(Math.round(uniq / nd))}/วัน` : ""}</span></div></div>
      ${days.length > 1 ? `<h2>📅 รายวัน</h2>${visitChart(days)}` : ""}
      <h2>📄 หน้าที่เปิด</h2>${bars(ent(sumBy(pg, "val")).map(([k, n]) => ({ l: `${PAGE_ICO[k] || "📄"} ${esc(k)}`, n })))}
      <h2>🔗 มาจากไหน</h2><p class="hint">นับเฉพาะหน้าแรกที่เข้ามาในแท็บนั้น (กดลิงก์ไปหน้าอื่นในเว็บไม่นับซ้ำ) · เปิดจากแอป LINE/Facebook ดูจากแอปได้แม้ไม่มีลิงก์ต้นทาง</p>${bars(ent(sumBy(ofKind("ref"), "val")).map(([k, n]) => ({ l: esc(REF[k] || k), n })))}
      <h2>🕐 ช่วงเวลาที่เข้า</h2>${hourChart(sumBy(ofKind("hour"), "val"))}
      <h2>🌏 ประเทศ</h2><p class="hint">ดูจากเครือข่าย ถ้าใช้ VPN อาจเพี้ยน</p>${bars(ent(sumBy(ofKind("cc"), "val")).map(([k, n]) => ({ l: `${flag(k)} ${esc(CC[k] || k)}`, n })))}
      <h2>📱 เครื่อง</h2>${bars(ent(sumBy(ofKind("dev"), "val")).map(([k, n]) => ({ l: esc(k), n })))}
      <h2>⏱️ อยู่ในหน้านานแค่ไหน</h2><p class="hint">นับเฉพาะเวลาที่หน้าเปิดให้เห็นจริง (สลับแอปไม่นับ) · ส่วนใหญ่ "ไม่ถึง 10 วิ" = หน้าแรกยังดึงคนไม่อยู่</p>${stayBars()}
      <h2>🚀 ความเร็วโหลดหน้า</h2><p class="hint">เวลาตั้งแต่กดเข้าจนหน้าโหลดเสร็จ · "4 วิขึ้นไป" เยอะ = ควรทำให้เบาลง</p>${speedBars()}`;
  }
  const STAY_ORDER = ["ไม่ถึง 10 วิ", "10–30 วิ", "30 วิ–2 นาที", "2–10 นาที", "เกิน 10 นาที"];
  const SPEED_ORDER = ["ไม่ถึง 1 วิ", "1–2 วิ", "2–4 วิ", "4–8 วิ", "เกิน 8 วิ"];
  function stayBars() {
    const m = sumBy(ofKind("stay"), "val");
    return bars(STAY_ORDER.filter((k) => m[k]).map((k) => ({ l: esc(k), n: m[k], warn: k === "ไม่ถึง 10 วิ" })), { empty: "ยังไม่มีข้อมูล (เริ่มนับตั้งแต่อัปรอบนี้)" });
  }
  function speedBars() {
    const m = sumBy(ofKind("spd"), "val"), out = [];
    ["มือถือ", "คอม"].forEach((d) => { const xs = SPEED_ORDER.filter((k) => m[`${d}|${k}`]).map((k) => ({ l: esc(k), n: m[`${d}|${k}`], warn: /4–8|เกิน 8/.test(k) })); if (xs.length) out.push(`<h3>${d === "มือถือ" ? "📱 มือถือ" : "💻 คอม"}</h3>${bars(xs)}`); });
    return out.join("") || `<div class="card"><p class="hint">ยังไม่มีข้อมูล (เริ่มนับตั้งแต่อัปรอบนี้)</p></div>`;
  }
  function langTab() {
    const sw = extraReady("lang") ? merge(extra("lang")) : null;
    return `${visitsReady() ? `<h2>🌐 ภาษาที่ใช้ในเว็บ</h2><p class="hint">นับทุกครั้งที่เปิดหน้า ตามภาษาที่เลือกไว้ (ค่าเริ่มต้นไทย)</p>${bars(ent(sumBy(ofKind("lang"), "val")).map(([k, n]) => ({ l: esc(LANG[k] || k), n })))}
      <h2>💻 ภาษาของเครื่องคนเข้า</h2><p class="hint">ภาษาที่ตั้งไว้ในโทรศัพท์/คอม ช่วยดูว่าควรแปลภาษาไหนเพิ่ม</p>${bars(ent(sumBy(ofKind("blang"), "val")).map(([k, n]) => ({ l: esc(LANG[k] || k.toUpperCase()), n })))}` : noVisits}
      <h2>🔁 กดเปลี่ยนภาษา</h2>${sw ? bars(sw.map((x) => ({ l: esc(LANG[x.k.split("/").pop()] || x.k.split("/").pop()), n: x.n })), { empty: "ยังไม่มีคนกดเปลี่ยนภาษาในช่วงนี้" }) : pend()}`;
  }
  // จัดกลุ่มรายการตามหมวดย่อย เช่น ตัวกรอง/ธาตุทีม/ไฟ → กลุ่ม "ธาตุทีม"
  function groups(list, top) {
    const m = new Map();
    list.filter((x) => x.k.split("/")[0] === top).forEach((x) => { const p = x.k.split("/"), g = p.length > 2 ? p[1] : "", l = p.length > 2 ? p.slice(2).join("/") : p.slice(1).join("/"); (m.get(g) || m.set(g, []).get(g)).push({ ...x, l }); });
    return m;
  }
  const wsub = (x) => (x.w ? `ข้ามพิภพ ${num(x.w)}` : "");
  // ชื่อในสถิติคลิป: รหัสภายใน (unk…) → ชื่อจริง (ตรงกับ data/monsters.json)
  const UNK = {"unk001": "เอวอร์", "unk002": "อากาสึมะ เซ็นอิทสึ", "unk003": "ราเมลและจูดิอาห์", "unk004": "จาร่า", "unk005": "เฟอร์มิออน", "unk006": "นีกง", "unk007": "จีเซล"};
  const clipL = (k) => esc(k.replace(/unk\d{3}/g, (u) => UNK[u] || u));
  const FILTER_L = { "ช่วงเวลา": "📅 ช่วงเวลา", "แท็บ": "📑 แท็บ", "บ้าน": "🏠 บ้าน", "ธาตุทีม": "🔥 ธาตุ (กรองทีม)", "ธาตุไอคอน": "🎨 ธาตุ (กรองไอคอน)", "ข้อมูล": "📋 ข้อมูลรูน", "ดาวทีมตี": "⭐ ดาวทีมตี" };
  function btnTab() {
    if (!extraReady("btn")) return pend();
    const L = merge(extra("btn"));
    const f = groups(L, "ตัวกรอง"), b = L.filter((x) => x.k.startsWith("ปุ่ม/")), c = L.filter((x) => x.k.startsWith("คลิป/"));
    return `<p class="hint">นับทุกครั้งที่คนกดเอง (ไม่นับที่เว็บกดให้อัตโนมัติ) · รวมทั้งสงครามยึดครองและข้ามพิภพ</p>
      <h2>👆 ปุ่ม</h2>${bars(b.map((x) => ({ l: esc(x.k.slice(5)), n: x.n, sub: wsub(x) })), { empty: "ยังไม่มีคนกดในช่วงนี้" })}
      <h2>🎛️ ตัวกรอง</h2>${f.size ? [...f.entries()].sort((a, z) => z[1].reduce((s, x) => s + x.n, 0) - a[1].reduce((s, x) => s + x.n, 0)).map(([g, xs]) => `<h3>${esc(FILTER_L[g] || g)}</h3>${bars(xs.map((x) => ({ l: esc(x.l), n: x.n, sub: wsub(x) })))}`).join("") : `<div class="card"><p class="hint">ยังไม่มีคนกดตัวกรองในช่วงนี้</p></div>`}
      <h2>🎬 คลิปที่คนกดดูในเว็บ</h2>${bars(c.filter((x) => !x.k.startsWith("คลิป/YouTube/")).map((x) => ({ l: clipL(x.k.slice(5)), n: x.n })), { empty: "ยังไม่มีคนกดดูคลิปในช่วงนี้", pct: false })}
      <h2>▶️ กดไปดูต่อบน YouTube</h2>${bars(c.filter((x) => x.k.startsWith("คลิป/YouTube/")).map((x) => ({ l: clipL(x.k.slice(13)), n: x.n })), { empty: "ยังไม่มีคนกดในช่วงนี้", pct: false })}`;
  }
  function playTab() {
    if (!extraReady("play")) return pend();
    const L = merge(extra("play")), get = (k) => (L.find((x) => x.k === k) || { n: 0 }).n;
    const game = (g) => { const n = get(`มินิเกม/${g}/ตอบ`), ok = get(`มินิเกม/${g}/ตอบถูก`), p = [1, 5, 10, 20].map((m) => [m, get(`มินิเกม/${g}/เล่นถึง ${m} ข้อ`)]);
      return `<h3>${g === "ทายทีมแก้" ? "⚔️" : "⚡"} ${g}</h3><div class="card"><div class="vrow"><span class="t">ตอบทั้งหมด</span><span class="n">${num(n)} ข้อ</span></div><div class="vrow"><span class="t">ตอบถูก</span><span class="n">${num(ok)}${n ? ` (${Math.round((100 * ok) / n)}%)` : ""}</span></div>
        ${p.map(([m, c]) => `<div class="vrow"><span class="t">${m === 1 ? "คนเริ่มเล่น" : `เล่นถึง ${m} ข้อ`}</span><span class="n">${num(c)} ครั้ง${m > 1 && p[0][1] ? ` · ${Math.round((100 * c) / p[0][1])}%` : ""}</span></div>`).join("")}</div>`; };
    const tool = [["เครื่องมือ/เช็กรูน/คำนวณ", "🔍 เช็กรูน: กรอกคำนวณจริง"], ["เครื่องมือ/จูนสปีด/คำนวณ", "⚡ จูนสปีด: กรอกคำนวณจริง"], ["เครื่องมือ/จูนสปีด/เพิ่มมอน", "⚡ จูนสปีด: เพิ่มมอน"], ["เครื่องมือ/จูนสปีด/ลบมอน", "⚡ จูนสปีด: ลบมอน"], ["หน้ารูน/แชร์ลิงก์", "🎯 ตั้งเป้ารูน: แชร์ลิงก์"], ["หน้ารูน/เปิดลิงก์ที่แชร์", "🎯 ตั้งเป้ารูน: เปิดลิงก์ที่แชร์มา"], ["หน้ารูน/มาจากหน้าต่างมอน", "🎯 ตั้งเป้ารูน: มาจากหน้าต่างมอน"], ["นำเข้า/อ่านไฟล์สำเร็จ", "📥 นำเข้า SWEX: อ่านไฟล์สำเร็จ"]];
    const rune = L.filter((x) => x.k.startsWith("ตั้งเป้ารูน/")).slice(0, 15);
    return `<h2>🎮 มินิเกม</h2><p class="hint">"คนเริ่มเล่น / เล่นถึง" นับครั้งละการเปิดหน้า · % = เทียบกับคนเริ่มเล่น</p>${game("ทายทีมแก้")}${game("ใครออกก่อน")}
      <h2>🧮 เครื่องมือ</h2><p class="hint">"กรอกคำนวณจริง" นับครั้งเดียวต่อการเปิดหน้า เมื่อคนแก้ค่าเอง (ไม่เก็บค่าที่กรอก)</p>${bars(tool.map(([k, l]) => ({ l, n: get(k) })).filter((x) => x.n), { empty: "ยังไม่มีคนใช้เครื่องมือในช่วงนี้", pct: false })}
      <h2>🎯 มอนที่ตั้งเป้ารูนบ่อย</h2>${bars(rune.map((x) => ({ l: esc(x.k.slice(12)), n: x.n })), { empty: "ยังไม่มีในช่วงนี้" })}`;
  }
  function errTab() {
    const e = siteErrs();
    if (!Array.isArray(e)) return noVisits;
    return `<p class="hint">error ที่เกิดในเครื่องคนใช้จริง (ตัดลิงก์ออก ไม่มีข้อมูลคน) · แก้บัคแล้วกดล้าง จะได้เห็นเฉพาะของใหม่</p>
      ${e.length ? `<div class="card">${e.map((x) => `<div class="row"><span class="i">${num(x.n)}×</span><span class="t">${esc(x.msg)}<small>${PAGE_ICO[x.pg] || "📄"} ${esc(x.pg)} · ล่าสุด ${esc(String(x.last).slice(8, 10))}/${esc(String(x.last).slice(5, 7))}</small></span><span class="n"></span></div>`).join("")}</div>
      <button class="more danger" data-clrerr>${S.clr ? "⚠️ กดอีกครั้งเพื่อยืนยันล้างทั้งหมด" : "🗑️ ล้างรายการ error (แก้แล้ว)"}</button>` : `<div class="card"><p class="hint">✅ ไม่มี error ในช่วงนี้</p></div>`}`;
  }
  async function clearErr() {
    try { const r = await fetch(`${API.replace("/top", "/del")}?key=${encodeURIComponent(S.key)}&errs=${S.site === "hub" ? "hub" : "siege"}`, { cache: "no-store", referrerPolicy: "no-referrer" }); if (!r.ok) throw new Error(r.status); } catch (e) { S.clr = 0; draw(); return; }
    S.clr = 0; load(S.key);
  }

  // หมวดละเอียด (ปุ่ม ตัวกรอง เกม เครื่องมือ ภาษา) ดูในแท็บของมัน ไม่ปนในภาพรวม → ตัวเลขภาพรวมความหมายเหมือนเดิม
  const DETAIL = new Set(["ตัวกรอง", "ปุ่ม", "คลิป", "มินิเกม", "เครื่องมือ", "ภาษา", "นำเข้า"]);
  const isDetail = (c) => DETAIL.has(String(c).replace("(ข้ามพิภพ)", ""));
  // ---------- ภาพรวมเว็บรวมแมพ ----------
  const HUB_L = { "แมพ/เข้าเล่น": "▶️ กดเข้าเล่นแมพ", "แมพ/เปิดจากอันดับ": "🏆 เปิดแมพจากอันดับ", "แมพ/ไลก์": "❤️ กดไลก์แมพ", "แมพ/คอมเมนต์": "💬 กดคอมเมนต์แมพ", "แมพ/แชร์": "🔗 แชร์แมพ",
    "ค้นหาไม่เจอ": "🚫 ค้นหาแล้วไม่เจอ (แมพที่ควรเพิ่ม)", "ไม่พบหน้า": "❔ ลิงก์เสีย (404)", "หมวด": "🗂️ หมวดที่กด", "หมวดย่อย": "🇹🇭 หมวดย่อยแมพคนไทย", "ค้นหา": "🔍 คำที่ค้นหา (เจอ)", "โค้ด/คัดลอก": "📋 คัดลอกโค้ด (แยกตามแมพ)", "ปุ่ม": "👆 ปุ่มอื่น ๆ", "ลิงก์ออก": "↗️ กดลิงก์ออกไปโซเชียล", "บทความ": "📖 บทความที่อ่าน", "ภาษา/เปลี่ยนเป็น": "🌐 เปลี่ยนภาษา",
    "ร้านค้า/ดูของ": "🛒 ร้านค้า: ของที่กดดู", "ร้านค้า/แลกสำเร็จ": "🎁 ร้านค้า: แลกสำเร็จ", "ร้านค้า/ดาวน์โหลด": "⬇️ ร้านค้า: ดาวน์โหลด", "ร้านค้า": "🪙 ร้านค้า: อื่น ๆ",
    "บอร์ดงาน/เปิดฟอร์ม": "💼 บอร์ดงาน: เปิดฟอร์ม", "บอร์ดงาน/ส่งสำเร็จ": "✅ บอร์ดงาน: ส่งสำเร็จ", "บอร์ดงาน": "⭐ บอร์ดงาน: อื่น ๆ",
    "ล็อกอิน/กดปุ่ม": "🔑 กดปุ่มล็อกอิน", "ล็อกอิน/สำเร็จ": "✅ ล็อกอินสำเร็จ", "เควส/ได้คะแนน": "📅 เควสที่ได้คะแนน", "โฆษณา": "📢 โฆษณาโหลดได้ / ถูกบล็อก (ต่อเครื่องต่อวัน)" };
  const HUB_ORDER = Object.keys(HUB_L);
  function hubAll() {
    if (!extraReady("all")) return pend();
    const L = extra("all").map((x) => ({ k: String(x.k).replace(/^H\|/, ""), n: x.n }));
    const g = new Map();
    L.forEach((x) => { const p = x.k.split("/"), two = p.slice(0, 2).join("/"), key = HUB_L[two] ? two : p[0], item = x.k.slice(key.length + 1) || x.k; (g.get(key) || g.set(key, []).get(key)).push({ l: item, n: x.n }); });
    const sum = (xs) => xs.reduce((a, x) => a + x.n, 0), all = sum(L);
    const keys = [...g.keys()].sort((a, b) => (HUB_ORDER.indexOf(a) + 1 || 99) - (HUB_ORDER.indexOf(b) + 1 || 99));
    const loads = ofKind("page").reduce((a, r) => a + r.n, 0), uniq = ofKind("uniq").reduce((a, r) => a + r.n, 0);
    return `<div class="big"><div class="card"><span>เปิดหน้า</span><b>${num(loads)}</b><span>ครั้ง · คนไม่ซ้ำ ${num(uniq)}</span></div><div class="card"><span>การกดทั้งหมด</span><b>${num(all)}</b><span>ครั้ง</span></div></div>
      ${keys.length ? keys.map((k) => { const xs = g.get(k).sort((a, b) => b.n - a.n); return `<h2>${esc(HUB_L[k] || k)} <span class="hcnt">${num(sum(xs))} ครั้ง</span></h2>${bars(xs.slice(0, 15).map((x) => ({ l: esc(x.l), n: x.n })), { pct: xs.length > 1 })}${xs.length > 15 ? `<p class="hint">และอีก ${num(xs.length - 15)} รายการ</p>` : ""}`; }).join("") : `<div class="card"><p class="hint">ยังไม่มีคนกดในช่วงนี้ (เริ่มนับตั้งแต่อัปเว็บรอบนี้)</p></div>`}`;
  }

  // แท็บเทียร์ RTA (ส่วนตัว) · ข้อมูลจาก Worker /rta ใช้รหัสเดียวกัน · หน้าตาอยู่ใน stats-rta.js
  function drawRta() {
    const msg = S.rtaErr ? `<div class="card"><p class="hint">⚠️ ${esc(S.rtaErr)}</p><button class="reload" data-rtaretry>ลองใหม่</button></div>` : `<p class="hint">⏳ กำลังโหลดข้อมูล RTA…</p>`;
    $("#main").innerHTML = `<div class="chips site">${SITES.map(([k, l]) => `<button data-site="${k}" aria-pressed="${S.site === k}">${l}</button>`).join("")}</div><div id="rtaBox">${S.rta ? "" : msg}</div>`;
    if (S.rta) { if (window.RTAV) window.RTAV.mount(S.rta); return; }
    if (S.rtaBusy || S.rtaErr) return;
    S.rtaBusy = true;
    fetch(`${API.replace("/top", "/rta")}?key=${encodeURIComponent(S.key)}`, { cache: "no-store", referrerPolicy: "no-referrer" })
      .then((r) => { if (r.status === 404) throw new Error("none"); if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d) => { S.rta = d; })
      .catch((e) => { S.rtaErr = e.message === "none" ? "ยังไม่มีข้อมูล RTA" : "โหลดข้อมูล RTA ไม่สำเร็จ"; })
      .finally(() => { S.rtaBusy = false; if (S.site === "rta") drawRta(); });
  }

  function draw() {
    if (S.site === "rta") return drawRta();
    if (S.tab !== "all" || S.site === "hub") return drawTab();
    loadSiege();
    const isHub = (c) => String(c).startsWith("H|");
    const d0 = S.data, tot = (d0.total || []).filter((c) => c.cat !== NOCTR && !isDetail(c.cat) && !isHub(c.cat));
    const bd = {}; (d0.byDay || []).forEach((r) => { if (r.cat === undefined || (!isDetail(r.cat) && !isHub(r.cat))) bd[r.day] = (bd[r.day] || 0) + r.n; });
    const d = { ...d0, top: (d0.top || []).filter((x) => catOf(x.k) !== NOCTR && !isDetail(catOf(x.k)) && !isHub(catOf(x.k))), byDay: Object.keys(bd).sort().map((day) => ({ day, n: bd[day] })) };
    const all = tot.reduce((a, c) => a + c.n, 0), items = tot.reduce((a, c) => a + c.items, 0);
    const mx = Math.max(...tot.map((c) => c.n), 1);
    const top = (d.top || []).filter((x) => !S.cat || catOf(x.k) === S.cat);
    const label = (x) => { const c = catOf(x.k), t = x.t && x.t !== x.k ? x.t : String(x.k).slice(c.length + 1) || x.k; return { c, t }; };
    $("#main").innerHTML = `${topChips()}
      <p class="hint">${S.days === 1 ? "วันนี้" : `ตั้งแต่ ${esc(d.since)}`} (เวลาไทย) · นับไม่ซ้ำในการเปิดเว็บครั้งเดียว · ไม่เก็บตัวตนผู้ใช้</p>
      <div class="big"><div class="card"><span>ทั้งหมด</span><b>${num(all)}</b><span>ครั้ง</span></div><div class="card"><span>รายการไม่ซ้ำ</span><b>${num(items)}</b><span>อย่าง</span></div></div>
      <h2>🗂️ แยกตามหมวด</h2>
      <div class="card">${tot.length ? tot.map((c) => `<div class="cat"><b>${ico(c.cat)} ${esc(c.cat)}</b><span class="n">${num(c.n)}</span><div class="bar"><i style="width:${Math.max(2, (100 * c.n) / mx).toFixed(1)}%"></i></div><small>${num(c.items)} รายการ</small></div>`).join("") : `<p class="hint">ยังไม่มีคนใช้งานในช่วงนี้</p>`}</div>
      ${missBox(d0.top || [])}
      ${vipBox(d.vip)}
      ${needBox(d0)}
      ${dayChart(d.byDay)}
      <h2>🏆 ใช้มากสุด</h2>
      ${tot.length > 1 ? `<div class="chips"><button data-cat="" aria-pressed="${!S.cat}">ทุกหมวด</button>${tot.map((c) => `<button data-cat="${esc(c.cat)}" aria-pressed="${S.cat === c.cat}">${ico(c.cat)} ${esc(c.cat)}</button>`).join("")}</div>` : ""}
      <div class="card">${top.length ? top.slice(0, S.show).map((x, i) => { const { c, t } = label(x); return `<div class="row"><span class="i">${i + 1}</span><span class="t">${esc(t)}${S.cat ? "" : `<small>${ico(c)} ${esc(c)}</small>`}</span><span class="n">${num(x.n)}</span></div>`; }).join("") : `<p class="hint">ไม่มีรายการ</p>`}</div>
      ${top.length > S.show ? `<button class="more" data-more>ดูเพิ่ม (${num(top.length - S.show)} รายการ)</button>` : ""}
      <button class="reload" data-reload>🔄 โหลดใหม่</button>
      <p class="upd">โหลดล่าสุด ${esc(S.at)} น.</p>`;
  }

  // ค้นแล้วไม่เจอ (เว็บสงครามเก็บไว้ในคีย์ ค้นหา/<โหมด>/ไม่เจอ/<คำ>) + ลิงก์เสีย 404
  function missBox(top) {
    const miss = new Map(); let n404 = [];
    top.forEach((x) => { const k = String(x.k), m = /^ค้นหา(?:\(ข้ามพิภพ\))?\/[^/]+\/ไม่เจอ\/(.+)$/.exec(k); if (m) miss.set(m[1], (miss.get(m[1]) || 0) + x.n); else if (k.startsWith("ไม่พบหน้า/")) n404.push({ l: esc(k.slice(10)), n: x.n }); });
    const ms = [...miss.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([q, n]) => ({ l: esc(q), n }));
    return `<h2>🚫 ค้นหาแล้วไม่เจอ</h2><p class="hint">คำที่คนพิมพ์แล้วไม่เจอทีม · ใช้ดูว่าควรเพิ่มชื่อเล่นมอนหรือทีมไหน</p>${bars(ms, { empty: "ไม่มีในช่วงนี้", pct: false })}
      ${n404.length ? `<h2>❔ ลิงก์เสีย (404)</h2><p class="hint">ลิงก์ที่คนกดเข้ามาแล้วไม่เจอหน้า</p>${bars(n404.slice(0, 15), { pct: false })}` : ""}`;
  }
  function topChips() {
    const se = siteErrs(), ne = se ? se.length : 0;
    return `<div class="chips site">${SITES.map(([k, l]) => `<button data-site="${k}" aria-pressed="${S.site === k}">${l}</button>`).join("")}</div>
      <div class="chips">${[[1, "วันนี้"], [2, "2 วัน"], [7, "7 วัน"], [30, "30 วัน"], [90, "90 วัน"]].map(([n, l]) => `<button data-days="${n}" aria-pressed="${S.days === n}">${l}</button>`).join("")}</div>
      <div class="chips tabs" role="tablist">${tabsOf().map(([k, l]) => `<button data-tab="${k}" role="tab" aria-selected="${S.tab === k}" aria-pressed="${S.tab === k}">${l}${k === "err" && ne ? ` <em>${ne}</em>` : ""}</button>`).join("")}</div>`;
  }
  function drawTab() {
    if (PREFIX[S.tab] && !extraReady(S.tab) && !S.extraErr) loadExtra(S.tab);
    const body = (S.site === "hub" && S.tab === "all" ? hubAll : { visit: visitTab, lang: langTab, btn: btnTab, play: playTab, err: errTab }[S.tab])();
    $("#main").innerHTML = `${topChips()}
      <p class="hint">${S.days === 1 ? "วันนี้" : `ตั้งแต่ ${esc(S.data.since)}`} (เวลาไทย) · ไม่เก็บตัวตนผู้ใช้</p>
      ${body}
      <button class="reload" data-reload>🔄 โหลดใหม่</button>
      <p class="upd">โหลดล่าสุด ${esc(S.at)} น.</p>`;
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-days],[data-cat],[data-more],[data-reload],[data-tab],[data-site],[data-clrerr],[data-rtaretry],#out");
    if (!t) return;
    if (t.hasAttribute("data-rtaretry")) { S.rtaErr = ""; drawRta(); return; }
    if (t.id === "out") { ss.del(SK); S.data = null; S.key = ""; login(""); return; }
    if (!S.data) return;
    if (t.dataset.days) { S.days = Number(t.dataset.days); S.cat = ""; S.show = 30; S.clr = 0; S.extraErr = false; load(S.key); return; }
    if (t.hasAttribute("data-reload")) { S.extra = {}; S.busy.clear(); S.extraErr = false; S.clr = 0; load(S.key); return; }
    if (t.dataset.site) { if (t.dataset.site === S.site) return; S.site = t.dataset.site; ss.set("ssite.v1", S.site); if (!tabsOf().some((x) => x[0] === S.tab)) S.tab = "all"; S.clr = 0; S.extraErr = false; draw(); window.scrollTo(0, 0); return; }
    if (t.dataset.tab) { if (t.dataset.tab === S.tab) return; S.tab = t.dataset.tab; S.clr = 0; S.extraErr = false; draw(); window.scrollTo(0, 0); return; }
    if (t.hasAttribute("data-clrerr")) { if (!S.clr) { S.clr = 1; draw(); } else clearErr(); return; }
    if (t.hasAttribute("data-more")) S.show += 50;
    else if (t.hasAttribute("data-cat")) { S.cat = t.dataset.cat; S.show = 30; }
    draw();
  });

  try { const sv = sessionStorage.getItem("ssite.v1"); if (sv === "hub" || sv === "rta") S.site = sv; const tb = sessionStorage.getItem("stab.v1"); if (tabsOf().some((x) => x[0] === tb)) S.tab = tb; } catch (e) { /* */ }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-tab]"); if (b) ss.set("stab.v1", b.dataset.tab); });
  const saved = ss.get(SK);
  if (saved) load(saved); else login("");
})();
