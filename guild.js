/* หน้าสถิติกิลด์ (ส่วนตัว) — ไม่มีลิงก์จากหน้าอื่น · ข้อมูลอยู่หลังรหัสผ่านใน Worker siege-count (D1) ไม่ได้อยู่ใน GitHub */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let D = null;
  const S = { tab: "rank", g: null, gf: "", pf: "", pb: null, open: null };
  const pct = (w, n) => (n ? Math.round((100 * w) / n) : 0);
  const ELC = { water: "#4aa3ff", fire: "#ff6a4a", wind: "#f2c94c", light: "#e9e4c8", dark: "#b06cff" };

  const EL = { 1: "water", 2: "fire", 3: "wind", 4: "light", 5: "dark" };
  const mon = (k, size) => {
    let m = D.mon[k] || { n: k, img: null, el: "light" };
    if (/^id\d+$/.test(m.n)) m = { n: "มอนใหม่", img: null, el: EL[k.slice(-1)] || "light" };
    const src = m.img ? m.img.replace(/^_sample\/gi\/(\d+)/, "img/mon/g$1") : "";
    return `<span class="mn" style="--c:${ELC[m.el] || "#888"};--s:${size || 56}px">${src ? `<img src="${esc(src)}" alt="" loading="lazy" width="${size || 56}" height="${size || 56}">` : `<i class="noimg">?</i>`}<small>${esc(m.n)}</small></span>`;
  };
  // ไอคอนกิลด์: รูปจริง (ตัดจากภาพหน้าจอเกม เก็บหลังรหัส) ถ้าไม่มีใช้อักษรแรกบนสีประจำกิลด์
  const gico = (gid, name, size) => {
    const s = size || 44, u = D.gicon && D.gicon[gid];
    if (u) return `<img class="gi" src="${esc(u)}" width="${s}" height="${s}" alt="" style="--gs:${s}px">`;
    const ch = [...String(name || "").replace(/[^\p{L}\p{N}]/gu, "")][0] || "?";
    return `<span class="gi gl" style="--gs:${s}px;--h:${(Number(gid) * 47) % 360}" aria-hidden="true">${esc(ch.toUpperCase())}</span>`;
  };
  const gidOf = (name) => { const g = D.guilds.find((x) => x.name === name); return g ? g.gid : 0; };
  const team = (t, size) => `<div class="tm">${t.map((k) => mon(k, size)).join("")}</div>`;
  const bar = (p, good) => `<div class="bar"><i style="width:${p}%;background:${good === "mid" ? "var(--mid)" : good ? "var(--ok)" : "var(--bad)"}"></i></div>`;
  const hours = (h) => {
    const mx = Math.max(...h) || 1;
    return `<div class="heat">${h.map((v, i) => `<i title="${i}:00 · ${v}" style="opacity:${v ? 0.18 + (0.82 * v) / mx : 0.06}"></i>`).join("")}</div><div class="hx">${h.map((v, i) => `<span>${i % 3 ? "" : i}</span>`).join("")}</div>`;
  };
  const hh = (h) => `${String(h).padStart(2, "0")}:00–${String(h + 1).padStart(2, "0")}:00`;

  // ---------- 🏆 อันดับกิลด์ ----------
  // การ์ดกิลด์: ซ้าย = รูปกิลด์ใหญ่ (+ป้ายอันดับ) · ขวาบน = ชื่อ | คะแนน · ขวาล่าง = ⚔️ ตีเราชนะ | 🛡️ กันเราได้
  const gcard = (g, no, link) => {
    const a = pct(g.atk_w, g.atk_n), d = pct(g.def_hold, g.def_n);
    const tag = link ? "button" : "div";
    return `<${tag} class="card g-row${g.cur ? " cur" : ""}${link ? "" : " head"}"${link ? ` data-g="${g.gid}"` : ""}>
      <span class="gw">${gico(g.gid, g.name, 88)}${no !== "" ? `<span class="rk${g.cur ? " now" : ""}">${g.cur ? "🔴" : "#" + no}</span>` : ""}</span>
      <span class="top"><span class="gn"><b class="g-n">${esc(g.name)}</b><small>เจอ ${g.rounds.length} รอบ${g.few ? ' · <span class="pill">ข้อมูลน้อย</span>' : ""}</small></span>
      <span class="score">${g.score}<small>ความโหด</small></span></span>
      <span class="st"><span class="lab">⚔️ ตีเราชนะ</span><b>${a}%</b><small>${g.atk_w}/${g.atk_n}</small>${bar(a, false)}</span>
      <span class="st"><span class="lab">🛡️ กันเราได้</span><b>${d}%</b><small>${g.def_hold}/${g.def_n}</small>${bar(d, false)}</span>
      ${link ? '<span class="chev2" aria-hidden="true">›</span>' : ""}</${tag}>`;
  };
  function rank() {
    const row = (g, i) => gcard(g, i, true);
    const cur = D.guilds.filter((g) => g.cur), rest = D.guilds.filter((g) => !g.cur);
    return `<h2>🔴 กำลังสู้รอบนี้</h2>${cur.map((g) => row(g, "")).join("")}
      <h2>🏆 อันดับกิลด์ที่เคยเจอ</h2><p class="hint">เรียงตามคะแนนความโหด = (⚔️ ตีเราชนะ % + 🛡️ กันเราได้ %) ÷ 2</p>${rest.map((g, i) => row(g, i + 1)).join("")}`;
  }

  // ---------- หน้ากิลด์ ----------
  function guild() {
    const g = D.guilds.find((x) => String(x.gid) === String(S.g));
    if (!g) return rank();
    const top = g.members.filter((m) => m.w > 0);
    const topW = top.slice(0, 5).reduce((a, m) => a + m.w, 0);
    const worst = g.ourdecks[0];
    const mrow = (m, i) => {
      const open = S.open === "m" + i;
      return `<div class="card m-row"><button class="m-h" data-open="m${i}"><span class="no">${i < 3 && m.w ? "👑" : i + 1}</span><b class="m-n">${esc(m.name)}</b><span class="m-s"><b class="${pct(m.w, m.n) >= 70 ? "bad" : ""}">${m.n ? pct(m.w, m.n) + "%" : "-"}</b><small>⚔️ ชนะ ${m.w}/${m.n}</small></span><span class="chev">${open ? "▴" : "▾"}</span></button>
        ${open ? `<div class="m-d">${m.hits.length ? m.hits.map((h) => `<div class="hit">${team(h.d, 44)}<span class="${h.w ? "bad" : "ok"}">${h.w ? `💥 ตีแตก ${h.w}` : "🛡️ กันได้"}${h.n > 1 ? ` / ${h.n}` : ""}</span></div>`).join("") : '<p class="hint">ยังไม่เคยมาตีเรา</p>'}${m.dn ? `<p class="hint">🛡️ เด็คของเขากันเราได้ ${m.dh}/${m.dn} ครั้ง</p>` : ""}</div>` : ""}</div>`;
    };
    return `<button class="back" data-back>‹ กลับ</button>
      ${gcard(g, g.cur ? "x" : D.guilds.filter((x) => !x.cur).indexOf(g) + 1, false)}
      <div class="sum card">
        <p>⚔️ ตัวตีหลัก ${Math.min(5, top.length)} คน ทำได้ <b>${pct(topW, g.atk_w)}%</b> ของไฟต์ที่ตีเราแตก</p>
        <p>⏰ บุกหนักช่วง <b>${g.peak.map(hh).join(" และ ") || "-"}</b></p>
        ${worst ? `<p>🛡️ เด็คเราที่โดนกิลด์นี้ตีแตกบ่อยสุด</p>${team(worst.d, 48)}<p class="hint">โดนตีแตก ${worst.w}/${worst.n} ครั้ง</p>` : ""}
      </div>
      <h2>🎯 มอนที่ควรใช้ตีกิลด์นี้</h2><p class="hint">มอนที่อยู่ในทีมที่ชนะกิลด์นี้บ่อยสุด (ทุกรอบ)</p>
      ${g.usemon.length ? `<div class="card um">${g.usemon.map((u) => `<span class="umi">${mon(u.k, 56)}<b class="ok">ชนะ ${u.w}</b><small>จาก ${u.n}</small></span>`).join("")}</div>` : '<p class="hint">ยังไม่มีข้อมูลพอ</p>'}
      <h2>🗺️ แผนเตรียมรบ</h2><p class="hint">เด็คที่กิลด์นี้เคยตั้ง (เจอบ่อยสุดอยู่บน) + ทีมที่ควรใช้ตี · ใช้ได้ทันทีถ้าเจอกิลด์นี้อีก</p>
      ${g.prep.map(prepCard).join("") || '<p class="hint">ยังไม่เคยตีกิลด์นี้</p>'}
      <h2>🛡️ เด็คเราที่กันกิลด์นี้ได้</h2><p class="hint">กันได้ดีสุดอยู่บน · โดนตีน้อยกว่า 3 ครั้ง = ข้อมูลน้อย</p>
      ${g.holds.length && g.holds.every((d) => !d.held) ? `<div class="card warn">⚠️ กิลด์นี้ตีแตกทุกเด็คของเรา (${g.atk_w}/${g.atk_n}) · ถ้าเจออีก ลองเด็คแนวใหม่ที่ยังไม่เคยตั้งให้เขาเห็น</div>` : ""}
      ${g.holds.map((d) => `<div class="card dk">${team(d.d, 44)}<div class="dk-r"><b class="${!d.held ? "bad" : pct(d.held, d.n) >= 50 ? "ok" : "mid"}">กันได้ ${d.held}/${d.n}</b>${bar(pct(d.held, d.n), d.held ? (pct(d.held, d.n) >= 50 ? true : "mid") : false)}${d.n < 3 ? '<small class="mid">ข้อมูลน้อย</small>' : ""}</div></div>`).join("")}
      <h2>⏰ เวลาที่กิลด์นี้บุก</h2><div class="card">${hours(g.hours)}</div>
      <h2>👑 คนที่มาตีเรา</h2><p class="hint">กดชื่อเพื่อดูว่าเขาตีเด็คไหนของเรา</p>${g.members.filter((m) => m.n).map(mrow).join("")}`;
  }

  // ---------- 🗺️ แผนบุก ----------
  const LV = { g: ["🟢", "ชัว", "ok"], y: ["🟡", "พอได้", "mid"] };
  const few = (r) => r.n < 3;
  const nmT = (t) => t.map((k) => (D.mon[k] || { n: k }).n).join("/");
  const rec = (r) => {
    const sure = r.lvl === "g" && !few(r);
    return `<div class="rec"><span class="ic">⚔️</span>${team(r.t, 44)}<div class="rr"><b class="${sure ? "ok" : "mid"}">ชนะ ${r.w}/${r.n}</b>${bar(pct(r.w, r.n), sure ? true : "mid")}${few(r) ? '<small class="mid">ข้อมูลน้อย</small>' : ""}${r.spd ? `<small>⚡ ตัวเร็วสุด +${r.spd}</small>` : ""}</div></div>${r.sim ? `<p class="who">🔍 จากเด็คคล้าย (เหมือน 2 ใน 3): ${esc(nmT(r.sim))}</p>` : ""}${r.who && r.who.length ? `<p class="who">👤 เคยชนะ: ${r.who.map(esc).join(", ")}</p>` : ""}`;
  };
  const badRow = (r) => `<div class="rec no-use"><span class="ic">⛔</span>${team(r.t, 36)}<div class="rr"><b class="bad">อย่าใช้</b><small>แพ้ ${r.n - r.w}/${r.n}</small></div></div>`;
  const prepCard = (x) => `<div class="card base"><div class="dk-h"><span class="dk-ow">เจอ ${x.n} ครั้ง · ${x.owners} คนตั้ง</span><span class="stg ${x.held ? "bad" : "ok"}">กันเราได้ ${x.held}/${x.n}</span>${x.prev ? '<span class="stg">🔮 รอบก่อน</span>' : ""}</div>
      ${team(x.d, 56)}
      <div class="recs">${x.recs.map(rec).join("") || '<p class="hint">🔴 ยังไม่มีทีมแก้</p>'}${x.bad.map(badRow).join("")}</div></div>`;
  const recLv = (d) => (d.recs[0] ? d.recs[0].lvl : "");
  const planFilter = () => D.plan.filter((p) => (!S.gf || p.guild === S.gf)
    && (S.pf !== "open" || p.decks.some((d) => !d.st.w))
    && (S.pf !== "nosure" || p.decks.some((d) => !d.st.w && recLv(d) !== "g")));
  const stTag = (st) => st.w ? `<span class="stg ok">✅ ชนะแล้ว</span>` : st.l ? `<span class="stg bad">⚔️ แพ้ ${st.l} ครั้ง</span>` : `<span class="stg">⬜ ยังไม่มีใครตี</span>`;
  function plan() {
    const gs = [...new Set(D.plan.map((p) => p.guild))];
    const ps = planFilter();
    const deck = (d) => {
      if (d.st.w) return `<div class="dk-done"><span class="dk-ow">${esc(d.owner)}</span>${team(d.deck, 36)}${stTag(d.st)}</div>`;
      const lv = d.recs[0] ? LV[d.recs[0].lvl] : ["🔴", "ยังไม่มีทีมแก้", "bad"];
      return `<div class="dk-open"><div class="dk-h"><span class="dk-ow">${esc(d.owner)}</span>${stTag(d.st)}<span class="lv ${lv[2]}">${lv[0]} ${lv[1]}</span></div>
        ${team(d.deck, 60)}
        ${d.ours[1] ? `<p class="hint">กิลด์เราตีเด็คนี้มาแล้ว ชนะ ${d.ours[0]}/${d.ours[1]} ครั้ง (ทุกรอบ)</p>` : ""}
        <div class="recs">${d.recs.map(rec).join("")}
        ${d.bad.map(badRow).join("")}</div></div>`;
    };
    const card = (p) => {
      const open = p.decks.filter((d) => !d.st.w).length;
      return `<div class="card base"><div class="b-h"><span class="b-no">🏠 ${p.base}</span><span class="b-o"><span class="b-g">${gico(p.gid, p.guild, 26)}${esc(p.guild)}</span><small>${open ? `เหลือ ${open}/${p.decks.length} เด็ค` : `✅ ชนะครบ ${p.decks.length} เด็ค`}</small></span></div>
        ${p.decks.map(deck).join("")}</div>`;
    };
    return `<h2>🗺️ แผนบุกรอบนี้</h2><p class="hint">ข้อมูล ณ ${esc(D.updated)} · บ้านที่ยังเหลือเด็คอยู่บนสุด · 🟢 ชัว = ชนะ 3 ครั้งขึ้นไปและ 80%+</p>
      <div class="chips">${[["", "ทุกบ้าน"], ["open", "ยังเหลือเด็ค"], ["nosure", "ยังไม่มีทีมชัว"]].map(([k, l]) => `<button data-pf="${k}" aria-pressed="${S.pf === k}">${l}</button>`).join("")}</div>
      <div class="chips"><button data-gf="" aria-pressed="${!S.gf}">ทุกกิลด์</button>${gs.map((g) => `<button data-gf="${esc(g)}" aria-pressed="${S.gf === g}">${gico(gidOf(g), g, 28)}${esc(g)}</button>`).join("")}</div>
      <button class="copy" data-copy>📋 คัดลอกแผนส่ง LINE <small>(${ps.length} บ้านที่เห็นอยู่ · เฉพาะเด็คที่ยังไม่ชนะ)</small></button>
      ${ps.map(card).join("") || '<p class="hint">ไม่มีบ้านตามที่กรอง · ถ้ายังไม่มีข้อมูล เปิด SWEX แล้วกดเข้าดูบ้านศัตรู</p>'}
      ${predict()}`;
  }
  // 🔮 เด็คที่กิลด์คู่แข่งรอบนี้เคยตั้งในรอบก่อน แต่รอบนี้ยังไม่เห็น
  function predict() {
    const seen = new Set(D.plan.flatMap((p) => p.decks.map((d) => [...d.deck].sort().join("|"))));
    const out = D.guilds.filter((g) => g.cur && (!S.gf || g.name === S.gf)).map((g) => {
      const xs = g.prep.filter((x) => x.prev && !seen.has([...x.d].sort().join("|")));
      return xs.length ? `<h3 class="pr-h">${gico(g.gid, g.name, 28)}${esc(g.name)}</h3>${xs.map(prepCard).join("")}` : "";
    }).join("");
    return out ? `<h2>🔮 เด็คที่คาดว่าจะเจอ (จากรอบก่อน)</h2><p class="hint">กิลด์นี้เคยตั้งเด็คเหล่านี้ในรอบก่อน แต่รอบนี้ยังไม่เห็น · พอเปิดดูบ้านใน SWEX จะย้ายขึ้นไปอยู่ในแผนด้านบน</p>${out}` : "";
  }
  // ข้อความแผนสำหรับวางในไลน์กิลด์
  function planText() {
    const nm = nmT;
    const L = [`🗺️ แผนบุก (ข้อมูล ${D.updated})`];
    for (const p of planFilter()) {
      const ds = p.decks.filter((d) => !d.st.w);
      if (!ds.length) continue;
      L.push("", `🏠${p.base} ${p.guild}`);
      for (const d of ds) {
        L.push(`• ${d.owner}: ${nm(d.deck)}${d.st.l ? ` (เราแพ้มา ${d.st.l})` : ""}`);
        const r = d.recs[0];
        if (r) L.push(`  ⚔️ ${nm(r.t)} ${r.lvl === "g" && !few(r) ? "🟢" : "🟡"}${r.w}/${r.n}${r.spd ? ` ⚡+${r.spd}` : ""}${r.who && r.who.length ? ` 👤${r.who.slice(0, 2).join(",")}` : ""}`);
        else L.push("  🔴 ยังไม่มีทีมแก้");
      }
    }
    return L.join("\n");
  }
  async function copyPlan(btn) {
    const txt = planText();
    let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {
      const ta = document.createElement("textarea"); ta.value = txt; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
      ta.remove();
    }
    const old = btn.innerHTML;
    btn.innerHTML = ok ? "✅ คัดลอกแล้ว วางในไลน์ได้เลย" : "คัดลอกไม่ได้ ลองกดค้างที่ข้อความ";
    if (!ok) { const pre = document.createElement("pre"); pre.className = "plan-txt"; pre.textContent = txt; btn.after(pre); }
    setTimeout(() => { if (btn.isConnected) btn.innerHTML = old; }, 2500);
  }

  // ---------- 🛡️ เด็คเรา ----------
  function ours() {
    const ds = D.ourdecks;
    const weak = [...ds].sort((a, b) => pct(a.hold, a.n) - pct(b.hold, b.n)).slice(0, 8);
    const strong = [...ds].sort((a, b) => pct(b.hold, b.n) - pct(a.hold, a.n)).slice(0, 8);
    const row = (d) => `<div class="card dk">${team(d.d, 48)}<div class="dk-r"><b class="${pct(d.hold, d.n) >= 50 ? "ok" : pct(d.hold, d.n) >= 35 ? "mid" : "bad"}">${pct(d.hold, d.n)}%</b><small>กันได้ ${d.hold}/${d.n}</small><small>ใช้ ${d.owners} คน</small>${d.counters ? `<small class="bad">เว็บมีทีมแก้ ${d.counters}</small>` : ""}</div></div>`;
    return `<h2>⚠️ เด็คที่ควรเปลี่ยน</h2><p class="hint">กันได้น้อยสุด · ทุกรอบรวมกัน · โดนตี 10 ครั้งขึ้นไป</p>${weak.map(row).join("")}
      <h2>✅ เด็คที่ควรใช้ต่อ</h2><p class="hint">กันได้ดีสุด</p>${strong.map(row).join("")}`;
  }

  function draw() {
    document.querySelectorAll(".nav button").forEach((b) => b.setAttribute("aria-current", String(b.dataset.tab === S.tab)));
    $("#main").innerHTML = S.tab === "rank" ? (S.g ? guild() : rank()) : S.tab === "plan" ? plan() : ours();
  }
  document.addEventListener("click", (e) => {
    if (!D) return;
    const t = e.target.closest("[data-tab],[data-g],[data-back],[data-open],[data-gf],[data-pf],[data-copy]");
    if (!t) return;
    if (t.hasAttribute("data-copy")) { copyPlan(t); return; }
    if (t.dataset.tab) { S.tab = t.dataset.tab; S.g = null; window.scrollTo(0, 0); }
    else if (t.dataset.g) { S.g = t.dataset.g; S.open = null; window.scrollTo(0, 0); }
    else if (t.hasAttribute("data-back")) { S.g = null; }
    else if (t.dataset.open) { S.open = S.open === t.dataset.open ? null : t.dataset.open; }
    else if (t.hasAttribute("data-gf")) { S.gf = t.dataset.gf; }
    else if (t.hasAttribute("data-pf")) { S.pf = t.dataset.pf; }
    draw();
  });
  // ---------- 🔒 ใส่รหัส ----------
  const API = "https://siege-count.rookiekrit6.workers.dev/guild";
  const KEY = "gpw.v1";
  const store = { get: () => { try { return sessionStorage.getItem(KEY) || ""; } catch (e) { return ""; } }, set: (v) => { try { v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ } } };
  function login(msg) {
    D = null;
    $(".nav").hidden = true; $("#out").hidden = true; $("#upd").textContent = "";
    $("#main").innerHTML = `<form class="login" id="lf"><label for="pw">🔒 ใส่รหัสผ่านเพื่อดูสถิติ</label><input id="pw" type="password" autocomplete="current-password" maxlength="200" required><button type="submit">เข้าดู</button><p class="err" id="err" role="alert">${esc(msg || "")}</p></form>`;
    $("#pw").focus();
  }
  async function load(pw) {
    const btn = $("#lf button");
    if (btn) { btn.disabled = true; btn.textContent = "กำลังโหลด…"; }
    let r;
    try { r = await fetch(API, { method: "POST", body: pw, cache: "no-store" }); }
    catch (e) { return login("เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง"); }
    if (r.ok) {
      try { D = await r.json(); } catch (e) { return login("ข้อมูลเสียหาย"); }
      store.set(pw);
      $(".nav").hidden = false; $("#out").hidden = false;
      $("#upd").textContent = `อัปเดต ${D.updated}`;
      return draw();
    }
    store.set("");
    login(r.status === 403 ? "รหัสไม่ถูกต้อง" : r.status === 429 ? "ใส่รหัสผิดหลายครั้ง ลองใหม่ในอีก 10 นาที" : r.status === 404 ? "ยังไม่มีข้อมูล" : "ระบบขัดข้อง (" + r.status + ")");
  }
  document.addEventListener("submit", (e) => { if (e.target.id === "lf") { e.preventDefault(); const v = $("#pw").value; if (v) load(v); } });
  $("#out").addEventListener("click", () => { store.set(""); login(""); });
  const saved = store.get();
  if (saved) { $("#main").innerHTML = '<p class="hint">กำลังโหลด…</p>'; load(saved); } else login("");
})();
