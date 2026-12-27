// หน้าสถิติการใช้งานเว็บ (ส่วนตัว) · ดึงจาก Worker siege-count /top · ต้องใส่รหัสสถิติก่อน (เก็บใน sessionStorage ของแท็บนี้เท่านั้น)
(() => {
  "use strict";
  const API = "https://siege-count.rookiekrit6.workers.dev/top";
  const SK = "skey.v1";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const num = (n) => Number(n || 0).toLocaleString("th-TH");
  const S = { days: 1, cat: "", show: 30, data: null, key: "", at: "" };
  const catOf = (k) => String(k).split("/")[0];
  const ICON = { "เปิดทีม": "👁️", "ค้นหา": "🔍", "ไม่มีทีมแก้": "❓", "สนับสนุน": "💛", "หน้ารูน": "🎯", "ตั้งเป้ารูน": "🎯" };
  const ico = (c) => ICON[c] || (/ข้ามพิภพ/.test(c) ? "🌐" : "•");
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
    const list = (base) => TEAMS.def.filter((t) => !t.mus.length && t.base === base && (t.seen || t.hit || t.swlens))
      .sort((a, b) => (b.seen || 0) - (a.seen || 0) || (opened[b.id] || 0) - (opened[a.id] || 0) || (a.rank ?? 1e9) - (b.rank ?? 1e9)).slice(0, 10)
      .map((t) => `<div class="nd"><span class="ndm">${t.m.map(icon).join("")}</span><span class="ndt">${t.hit ? `ตี ${t.hit} ครั้ง ยังไม่แตก` : t.seen ? `เจอ ${t.seen} ครั้ง` : "ยอดนิยม SWLens"}${opened[t.id] ? `<small>👆 คนกดเปิด ${num(opened[t.id])} ครั้ง</small>` : ""}</span></div>`).join("");
    const b5 = list("5"), b4 = list("4");
    return `<h2>🙏 เด็คที่ยังไม่มีทีมแก้ <small class="hint">(เห็นเฉพาะหน้านี้)</small></h2>
      <p class="hint">เรียงจากที่ศัตรูวางบ่อย · คนกดเปิดเด็คที่ไม่มีทีมแก้รวม ${num(totalOpen)} ครั้งในช่วงนี้</p>
      ${b5 ? `<h3>บ้าน 5★</h3><div class="card">${b5}</div>` : ""}${b4 ? `<h3>บ้าน 4★</h3><div class="card">${b4}</div>` : ""}`;
  }

  function draw() {
    loadSiege();
    const d0 = S.data, tot = (d0.total || []).filter((c) => c.cat !== NOCTR), d = { ...d0, top: (d0.top || []).filter((x) => catOf(x.k) !== NOCTR) };
    const all = tot.reduce((a, c) => a + c.n, 0), items = tot.reduce((a, c) => a + c.items, 0);
    const mx = Math.max(...tot.map((c) => c.n), 1);
    const top = (d.top || []).filter((x) => !S.cat || catOf(x.k) === S.cat);
    const label = (x) => { const c = catOf(x.k), t = x.t && x.t !== x.k ? x.t : String(x.k).slice(c.length + 1) || x.k; return { c, t }; };
    $("#main").innerHTML = `
      <div class="chips">${[[1, "วันนี้"], [2, "2 วัน"], [7, "7 วัน"], [30, "30 วัน"], [90, "90 วัน"]].map(([n, l]) => `<button data-days="${n}" aria-pressed="${S.days === n}">${l}</button>`).join("")}</div>
      <p class="hint">${S.days === 1 ? "วันนี้" : `ตั้งแต่ ${esc(d.since)}`} (เวลาไทย) · นับไม่ซ้ำในการเปิดเว็บครั้งเดียว · ไม่เก็บตัวตนผู้ใช้</p>
      <div class="big"><div class="card"><span>ทั้งหมด</span><b>${num(all)}</b><span>ครั้ง</span></div><div class="card"><span>รายการไม่ซ้ำ</span><b>${num(items)}</b><span>อย่าง</span></div></div>
      <h2>🗂️ แยกตามหมวด</h2>
      <div class="card">${tot.length ? tot.map((c) => `<div class="cat"><b>${ico(c.cat)} ${esc(c.cat)}</b><span class="n">${num(c.n)}</span><div class="bar"><i style="width:${Math.max(2, (100 * c.n) / mx).toFixed(1)}%"></i></div><small>${num(c.items)} รายการ</small></div>`).join("") : `<p class="hint">ยังไม่มีคนใช้งานในช่วงนี้</p>`}</div>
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

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-days],[data-cat],[data-more],[data-reload],#out");
    if (!t) return;
    if (t.id === "out") { ss.del(SK); S.data = null; S.key = ""; login(""); return; }
    if (!S.data) return;
    if (t.dataset.days) { S.days = Number(t.dataset.days); S.cat = ""; S.show = 30; load(S.key); return; }
    if (t.hasAttribute("data-reload")) { load(S.key); return; }
    if (t.hasAttribute("data-more")) S.show += 50;
    else if (t.hasAttribute("data-cat")) { S.cat = t.dataset.cat; S.show = 30; }
    draw();
  });

  const saved = ss.get(SK);
  if (saved) load(saved); else login("");
})();
