/* หน้าสถิติกิลด์ (ส่วนตัว) — ไม่มีลิงก์จากหน้าอื่น · ข้อมูลอยู่หลังรหัสผ่านใน Worker siege-count (D1) ไม่ได้อยู่ใน GitHub */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let D = null;
  const S = { tab: "rank", g: null, gf: "", pf: "", pb: null, open: null, r: 0 };
  const pct = (w, n) => (n ? Math.round((100 * w) / n) : 0);
  const ELC = { water: "#4aa3ff", fire: "#ff6a4a", wind: "#f2c94c", light: "#e9e4c8", dark: "#b06cff" };

  const EL = { 1: "water", 2: "fire", 3: "wind", 4: "light", 5: "dark" };
  const mon = (k, size, nocm) => {
    let m = D.mon[k] || { n: k, img: null, el: "light" };
    if (/^id\d+$/.test(m.n)) m = { n: "มอนใหม่", img: null, el: EL[k.slice(-1)] || "light" };
    const src = m.img ? m.img.replace(/^_sample\/gi\/(\d+)/, "img/mon/g$1") : "";
    return `<span class="mn" style="--c:${ELC[m.el] || "#888"};--s:${size || 56}px">${src ? `<img src="${esc(src)}" alt="" loading="lazy" width="${size || 56}" height="${size || 56}">` : `<i class="noimg">?</i>`}<small>${esc(m.n)}</small>${m.cm && !nocm ? `<em class="cm" title="รวมสถิติมอนคอลแลบ ${esc(m.cm.join(", "))} (สกิลเหมือนกัน)">+${esc(m.cm.join(", "))}</em>` : ""}</span>`;
  };
  // ไอคอนกิลด์: รูปจริง (ตัดจากภาพหน้าจอเกม เก็บหลังรหัส) ถ้าไม่มีใช้อักษรแรกบนสีประจำกิลด์
  const gico = (gid, name, size) => {
    const s = size || 44, u = D.gicon && D.gicon[gid];
    if (u) return `<img class="gi" src="${esc(u)}" width="${s}" height="${s}" alt="" style="--gs:${s}px">`;
    const ch = [...String(name || "").replace(/[^\p{L}\p{N}]/gu, "")][0] || "?";
    return `<span class="gi gl" style="--gs:${s}px;--h:${(Number(gid) * 47) % 360}" aria-hidden="true">${esc(ch.toUpperCase())}</span>`;
  };
  const gidOf = (name) => { const g = D.guilds.find((x) => x.name === name); return g ? g.gid : 0; };
  const team = (t, size, nocm) => `<div class="tm">${t.map((k) => mon(k, size, nocm)).join("")}</div>`;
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
    return `<h2>${(D.rsum || [])[0] && !D.rsum[0].live ? "🏁 รอบล่าสุด (จบแล้ว)" : "🔴 กำลังสู้รอบนี้"}</h2>${cur.map((g) => row(g, "") + vsHist(g)).join("")}
      <h2>🏆 อันดับกิลด์ที่เคยเจอ</h2><p class="hint">เรียงตามคะแนนความโหด = (⚔️ ตีเราชนะ % + 🛡️ กันเราได้ %) ÷ 2 · มอนคอลแลบรวมกับตัวต้นฉบับแล้ว (สกิลเหมือนกัน เช่น ซีรี → ฟีโอน่า) ตัวที่รวมแสดงเป็นตัวอักษรสีทองใต้ชื่อ</p>${rest.map((g, i) => row(g, i + 1)).join("")}`;
  }

  // ประวัติคู่แข่งรอบนี้: เคยเจอไหม ผลรอบก่อน ๆ ช่วงที่เขาบุก และทีมตีที่เคยชนะเด็คเขา
  function vsHist(g) {
    const past = (D.rsum || []).filter((r) => !r.live).map((r) => ({ r, o: (r.opp || []).find((o) => String(o.gid) === String(g.gid)) })).filter((x) => x.o);
    const recs = [];
    for (const p of g.prep || []) for (const c of p.recs || []) if (c.lvl === "g" && !recs.some((x) => x.t.join() === c.t.join())) recs.push(c);
    recs.sort((a, b) => b.w - a.w);
    const hist = past.length
      ? `<p>📅 เคยเจอ <b>${past.length} รอบ</b></p>${past.slice(0, 4).map(({ r, o }) => `<p class="hint">• ${esc(r.date)}: เราตีชนะ ${o.aw}/${o.an} · กันได้ ${o.dh}/${o.dn}${rankOk(r) ? ` · เขาได้อันดับ ${o.rank} · เรา ${r.rank}` : ""}</p>`).join("")}`
      : `<p>🆕 <b>เจอครั้งแรก</b> ยังไม่มีประวัติรอบก่อน</p>`;
    return `<div class="card sum vsh">${hist}
      ${g.peak && g.peak.length ? `<p>⏰ เขาบุกหนักช่วง <b>${g.peak.map(hh).join(" และ ")}</b></p>` : ""}
      ${recs.length ? `<p>⚔️ ทีมตีที่เคยชนะเด็คเขา</p>${recs.slice(0, 3).map((c) => `<div class="dk">${team(c.t, 40)}<div class="dk-r"><b class="ok">ชนะ ${c.w}/${c.n}</b></div></div>`).join("")}` : ""}
      <button class="link-btn" data-g="${esc(String(g.gid))}">ดูรายละเอียดกิลนี้ ›</button></div>`;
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
      <h2>🛡️ เด็คเราที่กันกิลด์นี้ได้</h2><p class="hint">กันได้ดีสุดอยู่บน · โดนตีน้อยกว่า 3 ครั้ง = ข้อมูลน้อย (ไว้ท้าย) · ตัวเลขข้างชื่อ = คนนั้นกันกิลด์นี้ได้กี่ครั้ง</p>
      ${g.holds.length && g.holds.every((d) => !d.held) ? `<div class="card warn">⚠️ กิลด์นี้ตีแตกทุกเด็คของเรา (${g.atk_w}/${g.atk_n}) · ถ้าเจออีก ลองเด็คแนวใหม่ที่ยังไม่เคยตั้งให้เขาเห็น</div>` : ""}
      ${g.holds.map((d) => `<div class="card hold"><div class="dk">${team(d.d, 44)}<div class="dk-r"><b class="${!d.held ? "bad" : pct(d.held, d.n) >= 50 ? "ok" : "mid"}">กันได้ ${d.held}/${d.n}</b>${bar(pct(d.held, d.n), d.held ? (pct(d.held, d.n) >= 50 ? true : "mid") : false)}${d.n < 3 ? '<small class="mid">ข้อมูลน้อย</small>' : ""}</div></div>${ownChips(d.ow, "คนที่ตั้ง")}</div>`).join("")}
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
      const real = d.real ? `<p class="who">🎭 ตัวที่ตั้งจริง: ${esc(d.real.join(" / "))}</p>` : "";
      if (d.st.w) return `<div class="dk-done"><span class="dk-ow">${esc(d.owner)}</span>${team(d.deck, 36, true)}${stTag(d.st)}${d.real ? `<small class="real">🎭 ตัวจริง: ${esc(d.real.join(" / "))}</small>` : ""}</div>`;
      const lv = d.recs[0] ? LV[d.recs[0].lvl] : ["🔴", "ยังไม่มีทีมแก้", "bad"];
      return `<div class="dk-open"><div class="dk-h"><span class="dk-ow">${esc(d.owner)}</span>${stTag(d.st)}<span class="lv ${lv[2]}">${lv[0]} ${lv[1]}</span></div>
        ${team(d.deck, 60, true)}${real}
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
      ${peakCard()}
      <div class="btn2"><button class="copy" data-img="plan">🖼️ สร้างรูปแผนบุก</button><button class="copy alt" data-copy>📋 คัดลอก</button></div>
      <p class="hint">ใช้บ้านตามที่กรองอยู่ (${ps.length} บ้าน) · เฉพาะเด็คที่ยังไม่ชนะ</p>
      <div id="imgout"></div>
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
    const pk = peakInfo();
    if (pk) L.push(`⏰ ศัตรูบุกหนัก ${pk.spans.map(span).join(", ")} รีบตีก่อนช่วงนี้`);
    for (const p of planFilter()) {
      const ds = p.decks.filter((d) => !d.st.w);
      if (!ds.length) continue;
      L.push("", `🏠${p.base} ${p.guild}`);
      for (const d of ds) {
        L.push(`• ${d.owner}: ${nm(d.deck)}${d.real ? ` [ตัวจริง: ${d.real.join("/")}]` : ""}${d.st.l ? ` (เราแพ้มา ${d.st.l})` : ""}`);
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

  // ---------- ⏰ ช่วงที่ศัตรูบุกหนัก (รวมกิลด์คู่แข่งรอบนี้) ----------
  const bkkHour = () => { try { return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", hourCycle: "h23" }).format(new Date())); } catch (e) { return new Date().getHours(); } };
  function peakInfo() {
    const cur = D.guilds.filter((g) => g.cur);
    const sum = Array(24).fill(0);
    cur.forEach((g) => g.hours.forEach((v, i) => { sum[i] += v; }));
    const mx = Math.max(...sum);
    if (!mx) return null;
    const hot = sum.map((v) => v >= mx * 0.5);
    // ช่วงต่อเนื่องของชั่วโมงที่บุกหนัก
    const spans = [];
    for (let h = 0; h < 24; h++) if (hot[h] && !hot[(h + 23) % 24]) { let e = h; while (hot[(e + 1) % 24] && e - h < 23) e++; spans.push([h, (e + 1) % 24]); }
    const now = bkkHour();
    let next = null;
    if (!hot[now]) for (let k = 1; k < 24; k++) if (hot[(now + k) % 24]) { next = k; break; }
    return { cur, sum, hot, spans, now, next, inNow: hot[now] };
  }
  const span = ([a, b]) => `${String(a).padStart(2, "0")}:00–${String(b).padStart(2, "0")}:00`;
  function peakCard() {
    const p = peakInfo();
    if (!p) return "";
    const mx = Math.max(...p.sum);
    return `<div class="card peak${p.inNow ? " hotnow" : ""}">
      <p class="pk-t">${p.inNow ? `🔴 ตอนนี้ (${String(p.now).padStart(2, "0")}:xx) ศัตรูกำลังบุกหนัก` : `⏰ อีกประมาณ <b>${p.next}</b> ชม. ถึงช่วงศัตรูบุกหนัก`}</p>
      <p>ช่วงบุกหนัก: <b>${p.spans.map(span).join(", ")}</b></p>
      <div class="heat">${p.sum.map((v, i) => `<i class="${i === p.now ? "nowh" : ""}" title="${i}:00 · ${v}" style="opacity:${v ? 0.18 + (0.82 * v) / mx : 0.06}"></i>`).join("")}</div><div class="hx">${p.sum.map((v, i) => `<span>${i % 3 ? "" : i}</span>`).join("")}</div>
      <p class="hint">${p.cur.map((g) => `${esc(g.name)} ${g.peak.map((h) => String(h).padStart(2, "0") + ":00").join("/") || "-"}`).join(" · ")} · ▮ ขอบขาว = ตอนนี้ · คิดจากทุกครั้งที่กิลด์เหล่านี้เคยตีเรา</p>
      <p class="hint">💡 ก่อนถึงช่วงนี้: ให้คนที่ยังไม่ได้ตีรีบตี และตั้งเด็คที่กันได้ดีไว้ก่อน</p></div>`;
  }

  // ---------- 🖼️ วาดรูป (canvas) ----------
  const W = 1080, PAD = 36, FONT = '"Noto Sans Thai", sans-serif';
  const imgCache = {};
  const loadImg = (src) => imgCache[src] || (imgCache[src] = new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }));
  const monSrc = (k) => { const m = D.mon[k]; return m && m.img ? m.img.replace(/^_sample\/gi\/(\d+)/, "img/mon/g$1") : ""; };
  async function preload(keys, gids) {
    await Promise.all([...new Set(keys)].map(monSrc).filter(Boolean).map(loadImg).concat([...new Set(gids)].map((g) => D.gicon && D.gicon[g]).filter(Boolean).map(loadImg)));
    try { await Promise.all(["400", "600", "800"].map((w) => document.fonts.load(`${w} 24px "Noto Sans Thai"`, "กขคABC"))); } catch (e) { /* ใช้ฟอนต์สำรอง */ }
  }
  const C = { bg: "#17110b", card: "#251b12", line: "#4a3826", txt: "#f4ead8", mute: "#b9a68a", gold: "#f0c060", ok: "#5fd18b", mid: "#f2c94c", bad: "#ff6b5e" };
  function fit(x, s, w) { s = String(s); if (x.measureText(s).width <= w) return s; while (s.length > 1 && x.measureText(s + "…").width > w) s = s.slice(0, -1); return s + "…"; }
  function text(x, s, X, Y, o) {
    o = o || {}; x.font = `${o.w || 400} ${o.s || 26}px ${FONT}`; x.fillStyle = o.c || C.txt; x.textAlign = o.a || "left"; x.textBaseline = "alphabetic";
    const t = o.max ? fit(x, s, o.max) : String(s); x.fillText(t, X, Y); return x.measureText(t).width;
  }
  function rr(x, X, Y, w, h, r, fill, stroke) { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 2; x.stroke(); } }
  async function drawMon(x, k, X, Y, s, names) {
    const m = D.mon[k] || { n: k, el: "light" };
    const nm = /^id\d+$/.test(m.n) ? "มอนใหม่" : m.n;
    const im = monSrc(k) ? await loadImg(monSrc(k)) : null;
    rr(x, X, Y, s, s, 12, "#2c2117", ELC[m.el] || "#888");
    if (im) { x.save(); rr(x, X + 2, Y + 2, s - 4, s - 4, 10); x.clip(); x.drawImage(im, X + 2, Y + 2, s - 4, s - 4); x.restore(); }
    else text(x, "?", X + s / 2, Y + s * 0.65, { s: s * 0.45, w: 800, c: C.mute, a: "center" });
    if (names) text(x, nm, X + s / 2, Y + s + 22, { s: 17, c: C.mute, a: "center", max: s + 14 });
  }
  async function drawTeam(x, t, X, Y, s, names) { for (let i = 0; i < t.length; i++) await drawMon(x, t[i], X + i * (s + 12), Y, s, names); return t.length * (s + 12) - 12; }
  async function drawGicon(x, gid, name, X, Y, s) {
    const u = D.gicon && D.gicon[gid], im = u ? await loadImg(u) : null;
    if (im) { x.save(); rr(x, X, Y, s, s, s * 0.18); x.clip(); x.drawImage(im, X, Y, s, s); x.restore(); return; }
    rr(x, X, Y, s, s, s * 0.18, `hsl(${(Number(gid) * 47) % 360} 45% 32%)`);
    const ch = [...String(name || "").replace(/[^\p{L}\p{N}]/gu, "")][0] || "?";
    text(x, ch.toUpperCase(), X + s / 2, Y + s * 0.68, { s: s * 0.5, w: 800, c: "#fff", a: "center" });
  }
  // วาดบล็อกต่อกันลงหลายหน้า (หน้าละไม่เกิน MAXH) แล้วคืน dataURL
  const MAXH = 3600;
  // แถบสรุปรอบล่าสุด 1 บรรทัด
  function topBar() {
    const r = (D.rsum || [])[0]; if (!r) return "";
    const t = tierOf(r.sid);
    return `<div class="top"><div class="tl">${t ? `${tierImg(t, "tbi")}<span class="tbn">${tierName(t)}</span>` : ""}<span>· รอบล่าสุด ${esc(r.date)}${r.live ? " · ยังไม่จบ" : ""}</span></div><div class="ts"><span><small>อันดับ</small><b>${r.rank ?? "-"}</b></span><span><small>ตีชนะ</small><b>${pct(r.aw, r.an)}%</b></span><span><small>กันได้</small><b>${pct(r.dh, r.dn)}%</b></span></div></div>`;
  }
  async function render(blocks, title) {
    const pages = []; let cur = [], h = 0;
    for (const b of blocks) { if (cur.length && h + b.h > MAXH - 60) { pages.push(cur); cur = []; h = 0; } cur.push(b); h += b.h; }
    if (cur.length) pages.push(cur);
    const out = [];
    for (let p = 0; p < pages.length; p++) {
      const H = pages[p].reduce((a, b) => a + b.h, 0) + PAD * 2 + 50;
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const x = cv.getContext("2d");
      x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
      let y = PAD;
      for (const b of pages[p]) { await b.draw(x, y); y += b.h; }
      text(x, `${title}${pages.length > 1 ? ` · หน้า ${p + 1}/${pages.length}` : ""} · กิลด์เรา`, W / 2, H - PAD + 4, { s: 18, c: C.mute, a: "center" });
      out.push(cv.toDataURL("image/png"));
    }
    return out;
  }
  const pctTxt = (w, n) => `${pct(w, n)}%`;

  // 1) รูปแผนบุก
  async function planImage() {
    const ps = planFilter().map((p) => ({ ...p, od: p.decks.filter((d) => !d.st.w) })).filter((p) => p.od.length);
    const keys = ps.flatMap((p) => p.od.flatMap((d) => d.deck.concat(d.recs[0] ? d.recs[0].t : [])));
    await preload(keys, ps.map((p) => p.gid));
    const pk = peakInfo();
    const blocks = [{ h: pk ? 150 : 110, draw: async (x, y) => {
      text(x, "🗺️ แผนบุกวันนี้", PAD, y + 48, { s: 46, w: 800, c: C.gold });
      text(x, `ข้อมูล ${D.updated} · เหลือ ${ps.reduce((a, p) => a + p.od.length, 0)} เด็คใน ${ps.length} บ้าน`, PAD, y + 92, { s: 26, c: C.mute });
      if (pk) text(x, `⏰ ศัตรูบุกหนัก ${pk.spans.map(span).join(", ")} — รีบตีก่อนช่วงนี้`, PAD, y + 132, { s: 26, w: 600, c: C.bad, max: W - PAD * 2 });
    } }];
    if (!ps.length) blocks.push({ h: 120, draw: async (x, y) => { rr(x, PAD, y, W - PAD * 2, 100, 18, C.card, C.line); text(x, "🎉 ชนะครบทุกบ้านแล้ว", W / 2, y + 64, { s: 36, w: 800, c: C.ok, a: "center" }); } });
    for (const p of ps) {
      blocks.push({ h: 84, draw: async (x, y) => {
        rr(x, PAD, y + 10, W - PAD * 2, 64, 14, "#3a2a1a");
        const bw = text(x, `🏠 ${p.base}`, PAD + 18, y + 54, { s: 32, w: 800, c: C.gold });
        await drawGicon(x, p.gid, p.guild, PAD + 40 + bw, y + 18, 48);
        text(x, p.guild, PAD + 100 + bw, y + 54, { s: 28, w: 600, max: 560 - bw });
        text(x, `เหลือ ${p.od.length}/${p.decks.length} เด็ค`, W - PAD - 18, y + 54, { s: 24, c: C.mute, a: "right" });
      } });
      for (const d of p.od) {
        const r = d.recs[0];
        blocks.push({ h: 214, draw: async (x, y) => {
          rr(x, PAD, y + 6, W - PAD * 2, 200, 16, C.card, C.line);
          text(x, d.owner, PAD + 20, y + 46, { s: 26, w: 700, max: 560 });
          const st = d.st.l ? [`⚔️ เราแพ้มา ${d.st.l} ครั้ง`, C.bad] : ["⬜ ยังไม่มีใครตี", C.mute];
          text(x, st[0], W - PAD - 20, y + 46, { s: 22, c: st[1], a: "right" });
          await drawTeam(x, d.deck, PAD + 20, y + 62, 76, true);
          if (d.real) text(x, `🎭 ตัวจริง: ${d.real.join(" / ")}`, PAD + 20, y + 194, { s: 17, c: C.gold, max: W - PAD * 2 - 40 });
          text(x, "➜", PAD + 296, y + 112, { s: 40, w: 800, c: C.gold, a: "center" });
          if (r) {
            await drawTeam(x, r.t, PAD + 330, y + 62, 76, true);
            const sure = r.lvl === "g" && !few(r);
            const tx = PAD + 610;
            text(x, `${sure ? "🟢 ชัว" : "🟡 พอได้"}`, tx, y + 92, { s: 26, w: 800, c: sure ? C.ok : C.mid });
            text(x, `ชนะ ${r.w}/${r.n}${r.spd ? ` · ⚡+${r.spd}` : ""}`, tx, y + 126, { s: 24, c: C.txt, max: W - PAD - 20 - tx });
            const sub = r.who && r.who.length ? `👤 ${r.who.slice(0, 2).join(", ")}` : r.sim ? "🔍 จากเด็คคล้าย" : "";
            if (sub) text(x, sub, tx, y + 160, { s: 21, c: C.mute, max: W - PAD - 20 - tx });
          } else text(x, "🔴 ยังไม่มีทีมแก้", PAD + 330, y + 112, { s: 28, w: 800, c: C.bad });
        } });
      }
    }
    return render(blocks, `แผนบุก ${D.updated}`);
  }

  // 3) รูปสรุปหลังจบรอบ
  const MED = ["🥇", "🥈", "🥉"];
  const rankOk = (r) => !r.live && new Set([r.rank].concat(r.opp.map((o) => o.rank))).size === r.opp.length + 1;
  async function sumImage(r) {
    const keys = r.best.flatMap((b) => b.d);
    await preload(keys, r.opp.map((o) => o.gid));
    const ok = rankOk(r);
    const blocks = [];
    blocks.push({ h: 120, draw: async (x, y) => {
      text(x, `📜 สรุปซีจรอบ ${r.date}`, PAD, y + 50, { s: 46, w: 800, c: C.gold });
      text(x, r.live ? `⏳ รอบนี้ยังไม่จบ · ข้อมูลถึง ${D.updated}` : `${ok ? `กิลด์เราได้อันดับ ${r.rank} ${MED[r.rank - 1] || ""} · ` : ""}คนลงตี ${r.members} คน`, PAD, y + 96, { s: 26, c: C.mute });
    } });
    blocks.push({ h: 170, draw: async (x, y) => {
      const bw = (W - PAD * 2 - 20) / 2;
      for (const [i, [lab, w, n, good]] of [["⚔️ เราตีชนะ", r.aw, r.an, true], ["🛡️ เรากันได้", r.dh, r.dn, true]].entries()) {
        const X = PAD + i * (bw + 20); rr(x, X, y + 6, bw, 150, 18, C.card, C.line);
        text(x, lab, X + 24, y + 50, { s: 26, c: C.mute });
        text(x, pctTxt(w, n), X + 24, y + 120, { s: 64, w: 800, c: pct(w, n) >= 70 ? C.ok : pct(w, n) >= 40 ? C.mid : C.bad });
        text(x, `${w}/${n}`, X + bw - 24, y + 120, { s: 28, c: C.mute, a: "right" });
      }
    } });
    for (const o of r.opp) blocks.push({ h: 112, draw: async (x, y) => {
      rr(x, PAD, y + 6, W - PAD * 2, 100, 16, C.card, C.line);
      await drawGicon(x, o.gid, o.name, PAD + 16, y + 20, 72);
      text(x, `${ok ? (MED[o.rank - 1] || "") + " " : ""}${o.name}`, PAD + 104, y + 52, { s: 28, w: 700, max: 470 });
      text(x, `⚔️ เราตีชนะ ${o.aw}/${o.an} · 🛡️ กันได้ ${o.dh}/${o.dn}`, PAD + 104, y + 88, { s: 22, c: C.mute, max: 560 });
      text(x, pctTxt(o.aw, o.an), W - PAD - 24, y + 72, { s: 40, w: 800, c: pct(o.aw, o.an) >= 70 ? C.ok : C.mid, a: "right" });
    } });
    if (r.top_a.length) {
      blocks.push({ h: 60, draw: async (x, y) => text(x, "👑 ตัวตีเด่น", PAD, y + 44, { s: 32, w: 800, c: C.gold }) });
      r.top_a.forEach((m, i) => blocks.push({ h: 56, draw: async (x, y) => {
        text(x, `${i < 3 ? MED[i] : i + 1 + "."}  ${m.name}`, PAD + 10, y + 38, { s: 28, w: i < 3 ? 700 : 400, max: 700 });
        text(x, `ชนะ ${m.w}/${m.n}`, W - PAD - 10, y + 38, { s: 28, w: 700, c: m.w === m.n ? C.ok : C.txt, a: "right" });
      } }));
    }
    if (r.top_d.length) {
      blocks.push({ h: 70, draw: async (x, y) => text(x, "🛡️ คนที่เด็คกันได้บ่อยสุด", PAD, y + 54, { s: 32, w: 800, c: C.gold }) });
      r.top_d.forEach((m, i) => blocks.push({ h: 56, draw: async (x, y) => {
        text(x, `${MED[i]}  ${m.name}`, PAD + 10, y + 38, { s: 28, w: 600, max: 700 });
        text(x, `กันได้ ${m.h}/${m.n}`, W - PAD - 10, y + 38, { s: 28, w: 700, c: C.ok, a: "right" });
      } }));
    }
    if (r.best.length) {
      blocks.push({ h: 70, draw: async (x, y) => text(x, "✅ เด็คที่กันได้ดีรอบนี้", PAD, y + 54, { s: 32, w: 800, c: C.gold }) });
      r.best.forEach((b) => blocks.push({ h: 130, draw: async (x, y) => {
        rr(x, PAD, y + 4, W - PAD * 2, 120, 16, C.card, C.line);
        await drawTeam(x, b.d, PAD + 20, y + 14, 72, true);
        text(x, `กันได้ ${b.h}/${b.n}`, W - PAD - 24, y + 74, { s: 30, w: 800, c: pct(b.h, b.n) >= 50 ? C.ok : C.mid, a: "right" });
      } }));
    }
    return render(blocks, `สรุปซีจ ${r.date}`);
  }
  // แสดงรูปที่สร้าง + ปุ่มบันทึก/แชร์
  async function makeImg(btn, kind) {
    const box = $("#imgout"); if (!box) return;
    const old = btn.innerHTML; btn.disabled = true; btn.innerHTML = "⏳ กำลังสร้างรูป…";
    let urls = [];
    try { urls = kind === "plan" ? await planImage() : kind === "vs" ? await vsImage(D.rsum[S.r || 0], S.vs) : await sumImage(D.rsum[S.r || 0]); }
    catch (e) { box.innerHTML = `<p class="err">สร้างรูปไม่ได้ (${esc(e.message)})</p>`; }
    btn.disabled = false; btn.innerHTML = old;
    if (!urls.length) return;
    const name = kind === "plan" ? "แผนบุก" : kind === "vs" ? "ใครตีใคร" : "สรุปซีจ";
    box.innerHTML = urls.map((u, i) => `<div class="imgw"><img src="${u}" alt="${name} ${i + 1}"><div class="img-b"><a class="copy sm" href="${u}" download="${name}-${i + 1}.png">💾 บันทึกรูป${urls.length > 1 ? ` ${i + 1}/${urls.length}` : ""}</a>${navigator.canShare ? `<button class="copy sm alt" data-share="${i}">📤 แชร์ (LINE)</button>` : ""}</div></div>`).join("");
    box._urls = urls; box._name = name;
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function shareImg(i) {
    const box = $("#imgout"); const u = box && box._urls && box._urls[i]; if (!u) return;
    try {
      const b = await (await fetch(u)).blob();
      const f = new File([b], `${box._name}-${i + 1}.png`, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] });
    } catch (e) { /* ผู้ใช้กดยกเลิก */ }
  }

  // ---------- 🏅 แยกตามระดับ (G1–G3 รูนไม่เท่ากัน ต้องดูแยก) ----------
  const TIER_ID = { 2026110501: 4002, 2026120101: 3502, 2026120201: 4001, 2026120202: 4002, 2026120301: 4001, 2026120302: 4002, 2026120401: 4003 };
  const tierName = (id) => ({ 4001: "ผู้พิทักษ์ 1", 4002: "ผู้พิทักษ์ 2", 4003: "ผู้พิทักษ์ 3", 3501: "ผู้พิพากษา 1", 3502: "ผู้พิพากษา 2", 3503: "ผู้พิพากษา 3" })[id] || "?";
  const tierImg = (id, cls) => [4001, 4002, 4003, 3501, 3502, 3503].includes(+id) ? `<img class="${cls}" src="img/tier/${+id}.webp" alt="${tierName(id)}" width="110" height="140">` : `<b class="${cls}">${tierName(id)}</b>`;
  const tierOf = (sid) => { const r = (D.rsum || []).find((x) => String(x.sid) === String(sid)); return (r && r.tier) || TIER_ID[sid] || 0; };
  function tiers() {
    const rs = (D.rsum || []).filter((r) => tierOf(r.sid));
    if (!rs.length) return "";
    const ids = [...new Set(rs.map((r) => tierOf(r.sid)))].sort((a, b) => b - a);
    const add = (m, k, d, w, n) => { const key = [...d].sort().join("|"); const o = m.get(key) || { d, w: 0, n: 0 }; o.w += w; o.n += n; m.set(key, o); };
    const block = (t) => {
      const rr = rs.filter((r) => tierOf(r.sid) === t);
      const aw = rr.reduce((a, r) => a + r.aw, 0), an = rr.reduce((a, r) => a + r.an, 0), dh = rr.reduce((a, r) => a + r.dh, 0), dn = rr.reduce((a, r) => a + r.dn, 0);
      const sids = new Set(rr.map((r) => String(r.sid)));
      // กิลด์ที่เจอเฉพาะในระดับนี้ (ถ้าเคยเจอหลายระดับ ไม่นับ เพราะแยกเด็คตามรอบไม่ได้)
      const gs = D.guilds.filter((g) => g.rounds.length && g.rounds.every((s) => sids.has(String(s))));
      const en = new Map(), ow = new Map();
      for (const g of gs) { for (const x of g.prep || []) add(en, 0, x.d, x.held, x.n); for (const h of g.holds || []) add(ow, 0, h.d, h.held, h.n); }
      const top = [...en.values()].sort((a, b) => b.n - a.n).slice(0, 5);
      const good = [...ow.values()].filter((o) => o.n >= 3 && o.w).sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n).slice(0, 3);
      const open = S.open === "t" + t;
      return `<div class="card tier"><button class="tier-h" data-open="t${t}" aria-expanded="${open}">${tierImg(t, "tier-i")}<span class="m-s tier-t"><b>${tierName(t)}</b><small>${rr.length} รอบ</small></span>
        <span class="m-s"><b class="${cls(pct(aw, an), 80, 65)}">⚔️ ${pct(aw, an)}%</b><small>${aw}/${an}</small></span>
        <span class="m-s"><b class="${cls(pct(dh, dn), 40, 20)}">🛡️ ${pct(dh, dn)}%</b><small>${dh}/${dn}</small></span><span class="m-c">${open ? "▾" : "›"}</span></button>
        ${open ? `<div class="mem-b"><p class="hint">รอบ: ${rr.map((r) => esc(r.date)).join(", ")}</p>
          ${top.length ? `<p class="lab2">🛡️ เด็คศัตรูที่เจอบ่อยในระดับนี้</p>${top.map((o) => `<div class="dk">${team(o.d, 40)}<div class="dk-r"><b class="seen">เจอ ${o.n}</b><small class="${cls(pct(o.w, o.n), 50, 30)}">กันเราได้ ${o.w}/${o.n}</small></div></div>`).join("")}` : ""}
          ${good.length ? `<p class="lab2">✅ เด็คเราที่กันได้ดีในระดับนี้</p>${good.map((o) => `<div class="dk">${team(o.d, 40)}<div class="dk-r"><b class="${cls(pct(o.w, o.n), 40, 20)}">กันได้ ${o.w}/${o.n}</b></div></div>`).join("")}` : ""}</div>` : ""}</div>`;
    };
    return `<h2>🏅 แยกตามระดับ</h2><p class="hint">รูนของกิลด์แต่ละระดับไม่เท่ากัน ดูแยกจะแม่นกว่า · แตะเพื่อดูเด็คที่เจอบ่อย</p>${ids.map(block).join("")}`;
  }

  // ---------- 📜 สรุปรอบ ----------

  // ---------- ⚔️ ใครตีใคร (แยกกิลด์ แตะการ์ดเพื่อดูละเอียด) ----------
  const DOT = { r: "🔴", y: "🟡" };
  const dotOf = (r, gid) => { const v = r.vs && r.vs[gid]; return (v && DOT[v.col]) || "⚔️"; };
  const bkk = (ts) => new Date((ts + 7 * 3600) * 1000);
  const hm = (ts) => { const d = bkk(ts); return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
  function vsStats(r, gid) {
    const v = r.vs && r.vs[gid]; if (!v) return null;
    const them = v.ev.filter((x) => x[1] === 2), us = v.ev.filter((x) => x[1] === 1);
    const agg = (arr, i) => { const m = new Map(); arr.forEach((x) => { const o = m.get(x[i]) || { k: x[i], n: 0, w: 0 }; o.n++; o.w += x[4]; m.set(x[i], o); }); return [...m.values()].sort((a, b) => b.n - a.n || a.w - b.w); };
    const slots = new Map();
    v.ev.forEach((x) => { const k = Math.floor((x[0] + 7 * 3600) / 600); const o = slots.get(k) || { k, ev: [], t: 0, tb: 0, u: 0, uw: 0 }; o.ev.push(x); if (x[1] === 2) { o.t++; o.tb += 1 - x[4]; } else { o.u++; o.uw += x[4]; } slots.set(k, o); });
    return { v, them, us, decks: agg(them, 3).slice(0, 3), who: agg(them, 2).slice(0, 3), slots: [...slots.values()].sort((a, b) => a.k - b.k) };
  }
  const slotLab = (k) => { const m = (k * 10) % 1440, e = m + 10; const f = (x) => `${String(Math.floor(x / 60) % 24).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; return `${f(m)}–${f(e)}`; };
  function vsDetail(r, o) {
    const st = vsStats(r, o.gid);
    if (!st) return `<div class="card vsd"><p class="hint">รอบนี้ยังไม่มีข้อมูลทีละดาบ (ต้องอัปจาก log ใหม่)</p></div>`;
    const e = dotOf(r, o.gid), nm = (i) => esc(r.evn[i]), dk = (i) => r.evd[i] || [];
    const f1 = st.them[0], f2 = st.us[0];
    const meet = (D.rsum || []).map((x, i) => ({ x, i, y: (x.opp || []).find((y) => String(y.gid) === String(o.gid)) })).filter((m) => m.y);
    const evRow = (x) => `<div class="ev"><b>${hm(x[0])}</b><span class="evw">${x[1] === 2 ? `${e} ${nm(x[2])}` : `<span class="us">เรา→${e}</span> ${nm(x[2])}`}</span>${team(dk(x[3]), 26, true)}<span class="res ${x[1] === 2 ? (x[4] ? "ok" : "bad") : (x[4] ? "ok" : "bad")}">${x[1] === 2 ? (x[4] ? "กันได้" : "แตก") : (x[4] ? "ชนะ" : "แพ้")}</span></div>`;
    const slot = (s) => {
      const parts = [];
      if (s.t) parts.push(`${e} ตีเรา ${s.t}${s.tb ? ` <small>(แตก ${s.tb})</small>` : ""}`);
      if (s.u) parts.push(`<span class="us">เราตี ${e} ${s.u}</span>`);
      return `<details class="slot"><summary><span class="st">${slotLab(s.k)}</span><span>${parts.join(" · ")}${s.t >= 5 ? " ⚠️" : ""}</span></summary><div class="evs">${s.ev.map(evRow).join("")}</div></details>`;
    };
    return `<div class="card vsd">
      <p class="lab2">⏱️ ใครเริ่มก่อน</p>
      <p class="who">${e} ตีเราครั้งแรก <b>${f1 ? hm(f1[0]) : "-"}</b> · เราตี ${e} ครั้งแรก <b>${f2 ? hm(f2[0]) : "-"}</b></p>
      <details class="tl"><summary class="lab2">🕒 ไทม์ไลน์ทุก 10 นาที · ${st.slots.length} ช่วง <small>(แตะเพื่อเปิด แล้วแตะช่วงไหนเพื่อดูทีละดาบ)</small></summary>
      <div class="slots">${st.slots.map(slot).join("")}</div></details>
      ${st.decks.length ? `<p class="lab2">🏠 บ้านเราที่เขาตีเยอะสุด</p>${st.decks.map((d) => `<div class="dk vsdk">${team(dk(d.k), 40, true)}<div class="dk-r"><b class="bad">${e} ${d.n}</b><small>กันได้ ${d.w}</small></div></div>`).join("")}` : ""}
      ${st.who.length ? `<p class="lab2">👤 คนของเขาที่ตีเราเยอะสุด</p>${st.who.map((w, i) => `<div class="lr2"><span>${MED[i]}</span><b class="m-n">${nm(w.k)}</b><small>${w.n} ดาบ · แตก ${w.n - w.w}</small></div>`).join("")}` : ""}
      ${meet.length > 1 ? `<p class="lab2">📅 เคยเจอกิลด์นี้ ${meet.length} รอบ <small>(เลือกรอบ · ข้อมูลแยกกันทุกรอบ)</small></p><div class="chips">${meet.map((m) => `<button data-vsr="${m.i}" aria-pressed="${m.x.sid === r.sid}">${esc(m.x.date)} <small>เราตี ${m.y.an} · เขาตี ${m.y.dn}</small></button>`).join("")}</div><p class="who">รวมทุกรอบ: เราตี ${meet.reduce((a, m) => a + m.y.an, 0)} / เขาตีเรา ${meet.reduce((a, m) => a + m.y.dn, 0)}</p>` : `<p class="who">📅 เจอกันครั้งแรก</p>`}
      <button class="copy" data-img="vs">📷 ทำรูปสรุปของ ${esc(o.name)} <small>(ไว้ส่งในแชท)</small></button>
    </div>`;
  }
  async function vsImage(r, gid) {
    const o = r.opp.find((y) => String(y.gid) === String(gid)), st = vsStats(r, gid);
    if (!o || !st) return [];
    const e = dotOf(r, gid);
    await preload(st.decks.flatMap((d) => r.evd[d.k] || []), [gid]);
    const hrs = new Map(); st.v.ev.forEach((x) => { const h = bkk(x[0]).getUTCHours(); const a = hrs.get(h) || [0, 0]; a[x[1] === 2 ? 0 : 1]++; hrs.set(h, a); });
    const hl = [...hrs.entries()].sort((a, b) => a[0] - b[0]);
    const blocks = [{ h: 250, draw: async (x, y) => {
      await drawGicon(x, gid, o.name, PAD, y + 10, 80);
      text(x, `${e} ${o.name}`, PAD + 100, y + 52, { s: 40, w: 800, c: C.gold, max: W - PAD * 2 - 100 });
      text(x, `ใครตีใคร · รอบ ${r.date}`, PAD + 100, y + 92, { s: 26, c: C.mute });
      rr(x, PAD, y + 120, W - PAD * 2, 120, 18, C.card, C.line);
      text(x, `เขาตีเรา ${st.them.length} ดาบ`, PAD + 30, y + 175, { s: 36, w: 800, c: C.bad });
      text(x, `เราตีเขา ${st.us.length} ดาบ`, W - PAD - 30, y + 175, { s: 36, w: 800, c: C.txt, a: "right" });
      const f1 = st.them[0], f2 = st.us[0];
      text(x, `เริ่มตีเราครั้งแรก ${f1 ? hm(f1[0]) : "-"} · เราตีเขาครั้งแรก ${f2 ? hm(f2[0]) : "-"}`, W / 2, y + 220, { s: 24, c: C.mute, a: "center" });
    } }];
    blocks.push({ h: 70 + hl.length * 40, draw: async (x, y) => {
      text(x, "🕒 รายชั่วโมง (เขาตีเรา / เราตีเขา)", PAD, y + 40, { s: 28, w: 700, c: C.gold });
      hl.forEach(([h, a], i) => { text(x, `${String(h).padStart(2, "0")}:00`, PAD + 10, y + 82 + i * 40, { s: 24, c: C.mute }); text(x, `${a[0]}`, PAD + 260, y + 82 + i * 40, { s: 26, w: 700, c: C.bad }); text(x, `${a[1]}`, PAD + 420, y + 82 + i * 40, { s: 26, w: 700 }); });
    } });
    if (st.decks.length) blocks.push({ h: 60 + st.decks.length * 110, draw: async (x, y) => {
      text(x, "🏠 บ้านเราที่เขาตีเยอะสุด", PAD, y + 40, { s: 28, w: 700, c: C.gold });
      for (let i = 0; i < st.decks.length; i++) { const d = st.decks[i]; await drawTeam(x, r.evd[d.k] || [], PAD + 10, y + 60 + i * 110, 90, false); text(x, `โดนตี ${d.n} · กันได้ ${d.w}`, W - PAD - 10, y + 115 + i * 110, { s: 28, w: 700, a: "right" }); }
    } });
    return render(blocks, `ใครตีใคร ${r.date}`);
  }

  function rounds() {
    const rs = D.rsum || [];
    if (!rs.length) return '<p class="hint">ยังไม่มีข้อมูล</p>';
    const r = rs[S.r || 0], ok = rankOk(r);
    const big = (lab, w, n) => `<div class="card bigst"><span class="lab">${lab}</span><b class="${pct(w, n) >= 70 ? "ok" : pct(w, n) >= 40 ? "mid" : "bad"}">${pct(w, n)}%</b><small>${w}/${n}</small></div>`;
    return `<h2>📜 สรุปหลังจบรอบ</h2>${trend()}
      <div class="chips">${rs.map((x, i) => `<button data-r="${i}" aria-pressed="${(S.r || 0) === i}">${x.live ? "⏳ " : ""}${esc(x.date)}</button>`).join("")}</div>
      <p class="hint">${tierOf(r.sid) ? `🏅 ระดับ ${tierName(tierOf(r.sid))} · ` : ""}${r.live ? `⏳ รอบนี้ยังไม่จบ · ข้อมูลถึง ${esc(D.updated)}` : `${ok ? `กิลด์เราได้อันดับ ${r.rank} ${MED[r.rank - 1] || ""} · ` : "ไม่มีข้อมูลอันดับสุดท้าย · "}คนลงตี ${r.members} คน`}</p>
      <div class="bigs">${big("⚔️ เราตีชนะ", r.aw, r.an)}${big("🛡️ เรากันได้", r.dh, r.dn)}</div>
      <p class="lab2">⚔️ ใครตีใคร <small>(แตะกิลด์เพื่อดูละเอียด)</small></p>
      ${r.opp.map((o) => `<div class="card vs tap" data-vs="${o.gid}" role="button" aria-expanded="${String(S.vs) === String(o.gid)}">${gico(o.gid, o.name, 56)}<span class="vs-n"><b>${dotOf(r, o.gid)} ${ok ? (MED[o.rank - 1] || "") + " " : ""}${esc(o.name)}</b><small>เราตีเขา <b>${o.an}</b> (ชนะ ${o.aw}) · เขาตีเรา <b class="bad">${o.dn}</b> (แตก ${o.dn - o.dh})</small></span><b class="vs-a">${String(S.vs) === String(o.gid) ? "▾" : "›"}</b></div>${String(S.vs) === String(o.gid) ? vsDetail(r, o) : ""}`).join("")}
      <button class="copy" data-img="sum">🖼️ สร้างรูปสรุปรอบ ${esc(r.date)} <small>(บันทึกหรือแชร์ส่งไลน์กิลด์ได้)</small></button>
      <div id="imgout"></div>
      <h2>👑 ตัวตีเด่น</h2>${r.top_a.map((m, i) => `<div class="card lr"><span>${i < 3 ? MED[i] : i + 1}</span><b class="m-n">${esc(m.name)}</b><b class="${m.w === m.n ? "ok" : ""}">ชนะ ${m.w}/${m.n}</b></div>`).join("")}
      ${r.top_d.length ? `<h2>🛡️ คนที่เด็คกันได้บ่อยสุด</h2>${r.top_d.map((m, i) => `<div class="card lr"><span>${MED[i]}</span><b class="m-n">${esc(m.name)}</b><b class="ok">กันได้ ${m.h}/${m.n}</b></div>`).join("")}` : ""}
      ${r.best.length ? `<h2>✅ เด็คที่กันได้ดีรอบนี้</h2><p class="hint">โดนตี 3 ครั้งขึ้นไป</p>${r.best.map((b) => `<div class="card dk">${team(b.d, 48)}<div class="dk-r"><b class="${pct(b.h, b.n) >= 50 ? "ok" : "mid"}">กันได้ ${b.h}/${b.n}</b>${bar(pct(b.h, b.n), pct(b.h, b.n) >= 50 ? true : "mid")}</div></div>`).join("")}` : ""}
      ${tiers()}`;
  }

  // ---------- 🛡️ เด็คเรา ----------
  // ---------- 🛡️ ฝั่งป้องกัน ----------
  const cls = (p, a, b) => (p >= a ? "ok" : p >= b ? "mid" : "bad");
  const miniTeams = (ts) => ts.map((r) => `<div class="ctr">${team(r.t, 46)}<small class="${r.lvl === "g" ? "ok" : "mid"}">ชนะ ${r.w}/${r.n}</small></div>`).join("");
  function ownChips(ow, title) {
    if (!ow || !ow.length) return "";
    const chip = (o, i) => `<span class="owc${i === 0 && o[1] ? " top" : ""}">${i === 0 && o[1] ? "⭐ " : ""}${esc(o[0])} <small class="${pct(o[1], o[2]) >= 50 ? "ok" : pct(o[1], o[2]) >= 25 ? "mid" : "bad"}">${o[1]}/${o[2]}</small></span>`;
    const first = ow.slice(0, 6).map(chip).join(""), rest = ow.slice(6).map((o, i) => chip(o, i + 6)).join("");
    return `<p class="lab2">👤 ${title} · ${ow.length} คน <small>(ไปลอกหรือขอซ้อมตีได้)</small></p><div class="owl">${first}</div>${rest ? `<details class="owm"><summary>ดูอีก ${ow.length - 6} คน</summary><div class="owl">${rest}</div></details>` : ""}`;
  }
  function ours() {
    const X = D.defx || [];
    const cur = (D.rsum || [])[0];
    const weak = X.slice(0, 10);
    const wl = (h, n) => { const z = 1.28, p = h / n, z2 = z * z / n; return (p + z2 / 2 - z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n))) / (1 + z2); };
    const strong = X.filter((d) => d.h && d.n >= 10).sort((a, b) => wl(b.h, b.n) - wl(a.h, a.n) || b.n - a.n).slice(0, 6);
    const owners = (d) => {
      if (d.ow) return ownChips(d.ow, "คนที่ตั้งเด็คนี้");
      if (!d.ow) return `<p class="who">👤 ${d.own.map(esc).join(", ")}${d.nown > 3 ? ` +${d.nown - 3}` : ""}</p>`;
      const chip = (o, i) => `<span class="owc${i === 0 && o[1] ? " top" : ""}">${i === 0 && o[1] ? "⭐ " : ""}${esc(o[0])} <small class="${cls(pct(o[1], o[2]), 50, 25)}">${o[1]}/${o[2]}</small></span>`;
      const head = `<p class="lab2">👤 คนที่ตั้งเด็คนี้ · ${d.ow.length} คน <small>(ไปลอกหรือขอซ้อมตีได้)</small></p>`;
      const first = d.ow.slice(0, 6).map(chip).join(""), rest = d.ow.slice(6).map((o, i) => chip(o, i + 6)).join("");
      return `${head}<div class="owl">${first}</div>${rest ? `<details class="owm"><summary>ดูอีก ${d.ow.length - 6} คน</summary><div class="owl">${rest}</div></details>` : ""}`;
    };
    // 💥 คนที่ตีเด็คนี้แตก เรียงอันดับ (ข้อมูลเก่าที่ยังไม่มี bp ใช้ชื่อกิลแทน)
    const breakers = (d) => {
      const bp = d.bp || [];
      if (!bp.length) return d.brk && d.brk.length ? `<p class="who">💥 แตกโดย ${d.brk.map(([g, n]) => `${esc(g)} ×${n}`).join(" · ")}</p>` : "";
      const row = ([nm, g, n], i) => `<div class="bpr"><span class="bpi">${i < 3 ? MED[i] : i + 1}</span><b class="m-n">${esc(nm)}</b><small>${esc(g)}</small><b class="bad">แตก ${n}</b></div>`;
      const first = bp.slice(0, 5).map(row).join(""), rest = bp.slice(5).map((z, i) => row(z, i + 5)).join("");
      return `<p class="lab2">💥 คนที่ตีแตก · ${bp.length} คน</p><div class="bpl">${first}</div>${rest ? `<details class="owm"><summary>ดูอีก ${bp.length - 5} คน</summary><div class="bpl">${rest}</div></details>` : ""}`;
    };
    const dcard = (d) => {
      const p = pct(d.h, d.n);
      return `<div class="card dfx"><div class="dk">${team(d.d, 48)}<div class="dk-r"><b class="${cls(p, 50, 25)}">กันได้ ${p}%</b><small>${d.h}/${d.n} ครั้ง · ${d.rounds} รอบ</small>${d.cn ? `<small>รอบนี้ ${d.ch}/${d.cn}</small>` : ""}</div></div>
        ${owners(d)}
        ${breakers(d)}</div>`;
    };
    return `<h2>🛡️ ฝั่งป้องกัน</h2>
      ${cur ? `<div class="bigs">${[["รอบนี้", cur.dh, cur.dn], ["ทุกรอบ", D.rsum.reduce((a, r) => a + r.dh, 0), D.rsum.reduce((a, r) => a + r.dn, 0)]].map(([l, h, n]) => `<div class="card bigst"><span class="lab">🛡️ กันได้ ${l}</span><b class="${cls(pct(h, n), 40, 20)}">${pct(h, n)}%</b><small>${h}/${n}</small></div>`).join("")}</div>` : ""}
      <p class="hint">ℹ️ เกมไม่บอกว่าศัตรูใช้ทีมอะไรตีเรา บอกแค่ว่าใครตีแตก</p>
      <h2>🔴 เด็คที่แตกบ่อยสุด → ควรเปลี่ยน</h2><p class="hint">โดนตี 5 ครั้งขึ้นไป · เรียงจากกันได้น้อยสุด</p>${weak.map(dcard).join("")}
      <h2>✅ เด็คเราที่ยังกันได้ดี</h2><p class="hint">โดนตี 10 ครั้งขึ้นไป · เด็คที่โดนตีเยอะแล้วยังกันได้ดีอยู่บน (ไม่ใช่ดูแค่ %)</p>${strong.map(dcard).join("")}
      ${statCards()}
      ${(D.ideas || []).length ? `<h2>💡 ไอเดียเด็คใหม่</h2><p class="hint">เด็คของศัตรูที่กิลด์เราตีแตกยาก · เจอ 10 ครั้งขึ้นไป กันเราได้ 30%+ · เรียงจากเจอบ่อยสุด (ข้อมูลแน่นสุด) · ถ้ามีมอนครบลองตั้งแบบนี้</p>${D.ideas.map((d) => `<div class="card dk">${team(d.d, 48)}<div class="dk-r"><b class="seen">เจอ ${d.n} ครั้ง</b><small>${d.guilds} กิลด์</small><b class="${cls(pct(d.held, d.n), 50, 30)}">กันเราได้ ${pct(d.held, d.n)}%</b><small>${d.held}/${d.n}</small></div></div>`).join("")}` : ""}`;
  }

  function guideLink() {
    const u = typeof D.guide === "string" && /^https:\/\/claude\.ai\/artifact\/[A-Za-z0-9_-]+$/.test(D.guide) ? D.guide : "";
    return u ? `<p class="guide"><a href="${u}" target="_blank" rel="noopener">📘 ไกด์ทำเว็บทีมสามทางด้วย Claude <small>(ลับ · เฉพาะในกิลด์)</small></a></p>` : "";
  }

  // ---------- 📋 ตั้งแบบนี้ (สเตตัสจริงจากรูน) ----------
  function statCards() {
    const C = D.defcards || [];
    if (!C.length) return "";
    const nf = (v) => Number(v).toLocaleString("en-US");
    // ตอนสู้จริงในสามทาง ≈ ค่าในหน้าสเตตัส + สกิลซัมมอนเนอร์ (ต่อสู้ + กิลด์) คิดจากค่าพื้นฐาน · ยังไม่รวมลีดเดอร์และบัฟ
    const SB = { spd: 0.15, hp: 0.4, df: 0.4, atk: 0.4, cd: 50 };
    const fight = (u) => {
      const b = D.base && D.base[u.k];
      if (!b) return "";
      const [hp, atk, df, spd] = b;
      return `<p class="fight">⚔️ ตอนสู้ในสามทาง ≈ SPD <b>${u.spd + Math.ceil(spd * SB.spd)}</b> · HP <b>${nf(u.hp + Math.ceil(hp * SB.hp))}</b> · DEF <b>${nf(u.df + Math.ceil(df * SB.df))}</b> · ATK <b>${nf(u.atk + Math.ceil(atk * SB.atk))}</b> · CD <b>${u.cd + SB.cd}%</b></p>`;
    };
    const row = (u) => `<div class="su">${mon(u.k, 40, true)}<div class="sv"><p class="sets">${u.sets.map(esc).join(" + ") || "-"}</p><div class="sg">${[["SPD", u.spd], ["HP", nf(u.hp)], ["DEF", nf(u.df)], ["ATK", nf(u.atk)], ["ACC", u.acc + "%"], ["RES", u.res + "%"], ["CR", u.cr + "%"], ["CD", u.cd + "%"]].map(([l, v]) => `<span><small>${l}</small><b>${v}</b></span>`).join("")}</div>${fight(u)}</div></div>`;
    const card = (c) => `<div class="card sc">${team(c.d, 44, true)}<p class="who">${c.n ? `กันได้ <b class="${cls(pct(c.h, c.n), 50, 25)}">${c.h}/${c.n}</b>` : "ยังไม่มีสถิติรอบนี้"}</p>${c.u.map(row).join("")}</div>`;
    const first = C.slice(0, 6).map(card).join(""), rest = C.slice(6).map(card).join("");
    return `<h2>📋 ตั้งแบบนี้ · สเตตัสจริง</h2><p class="hint">ตัวเลขในกรอบ = ค่ารวมรูน + อาร์ติแฟกต์ + เรลิค ตรงกับหน้าสเตตัสในเกม · บรรทัด ⚔️ = บวกสกิลซัมมอนเนอร์ (ต่อสู้ + กิลด์: ATK/DEF/HP +40%, SPD +15%, CD +50%) แล้ว ยังไม่รวมลีดเดอร์ · เรียงจากเด็คที่กันได้ดีและโดนตีเยอะ · ${C.length} เด็ค</p>${first}${rest ? `<details class="owm"><summary>ดูอีก ${C.length - 6} เด็ค</summary>${rest}</details>` : ""}`;
  }

  // ---------- 📈 กราฟแนวโน้ม ----------
  function trend() {
    const rs = [...(D.rsum || [])].reverse();
    if (rs.length < 2) return "";
    const Wd = 340, H = 170, L = 34, R = 22, T = 14, B = 30;
    const xs = (i) => L + (i * (Wd - L - R)) / (rs.length - 1), ys = (p) => T + ((100 - p) * (H - T - B)) / 100;
    const line = (f, c) => { const pts = rs.map((r, i) => [xs(i), ys(f(r))]); return `<polyline points="${pts.map((q) => q.join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${c}"${rs[i].live ? ' stroke="#fff" stroke-width="1.5"' : ""}/><text x="${x}" y="${y - 9}" text-anchor="middle" font-size="11" fill="${c}">${f(rs[i])}</text>`).join("")}`; };
    const grid = [0, 25, 50, 75, 100].map((p) => `<line x1="${L}" x2="${Wd - R}" y1="${ys(p)}" y2="${ys(p)}" stroke="#4a3826" stroke-width="1"/><text x="${L - 6}" y="${ys(p) + 4}" text-anchor="end" font-size="10" fill="#b9a68a">${p}</text>`).join("");
    const xl = rs.map((r, i) => `<text x="${xs(i)}" y="${H - 10}" text-anchor="middle" font-size="10.5" fill="#b9a68a">${esc(r.date)}</text>`).join("");
    return `<div class="card trend"><p class="pk-t">📈 แนวโน้ม ${rs.length} รอบ</p><svg viewBox="0 0 ${Wd} ${H}" role="img" aria-label="กราฟแนวโน้ม">${grid}${line((r) => pct(r.aw, r.an), "#5fd18b")}${line((r) => pct(r.dh, r.dn), "#ff8a5e")}${xl}</svg>
      <p class="lg"><span style="--c:#5fd18b">⚔️ % ตีชนะ</span><span style="--c:#ff8a5e">🛡️ % กันได้</span></p></div>`;
  }

  // ---------- 👥 สมาชิก ----------
  // สรุปรายคนสั้น ๆ: ลงตีกี่รอบ · ชนะเฉลี่ย · รอบล่าสุดเทียบค่าเฉลี่ย · จุดอ่อน/เด็คกันดีสุด
  function memSum(m) {
    const played = m.rr.filter(Boolean), tot = m.rr.length, avg = pct(m.aw, m.an);
    const last = m.rr[0], lp = last ? pct(last[0], last[1]) : null;
    const trend = last == null ? "รอบล่าสุดไม่ได้ลงตี" : played.length < 2 ? `รอบล่าสุด ${last[0]}/${last[1]}` : `รอบล่าสุด ${last[0]}/${last[1]} (${lp >= avg + 5 ? "ดีกว่าปกติ 📈" : lp <= avg - 5 ? "แย่กว่าปกติ 📉" : "พอ ๆ กับปกติ"})`;
    const bestD = m.dk.filter((d) => d.n >= 3).sort((a, b) => b.h / b.n - a.h / a.n)[0];
    const bits = [`ลงตี ${played.length}/${tot} รอบ`, m.an ? `ชนะเฉลี่ย ${avg}%` : "", trend,
      m.lost[0] ? `แพ้เด็ค ${esc(nmT(m.lost[0].d).replace(/\//g, " / "))} บ่อยสุด` : "",
      bestD && bestD.h ? `เด็คกันดีสุด ${esc(nmT(bestD.d).replace(/\//g, " / "))} (${bestD.h}/${bestD.n})` : ""].filter(Boolean);
    return `<p class="msum">📝 ${bits.join(" · ")}</p>`;
  }
  function members() {
    const ms = D.members || [];
    const ds = (D.rsum || []).map((r) => r.date);
    const flag = (m) => m.an >= 10 && pct(m.aw, m.an) < 70;
    const row = (m) => {
      const op = S.open === "m:" + m.name, pa = pct(m.aw, m.an), pd = pct(m.dh, m.dn);
      return `<div class="card mem${op ? " on" : ""}"><button class="mem-h" data-open="m:${esc(m.name)}" aria-expanded="${op}">
        <b class="m-n">${flag(m) ? "⚠️ " : ""}${esc(m.name)}</b>
        <span class="m-s"><b class="${m.an ? cls(pa, 80, 65) : ""}">⚔️ ${m.an ? pa + "%" : "-"}</b><small>${m.aw}/${m.an}</small></span>
        <span class="m-s"><b class="${m.dn ? cls(pd, 40, 20) : ""}">🛡️ ${m.dn ? pd + "%" : "-"}</b><small>${m.dh}/${m.dn}</small></span><span class="m-c">${op ? "▾" : "›"}</span></button>
        ${op ? `<div class="mem-b">${memSum(m)}<p class="lab2">ตีแต่ละรอบ (ล่าสุดก่อน)</p><div class="rr">${m.rr.map((x, i) => `<span class="${x ? cls(pct(x[0], x[1]), 80, 65) : "off"}"><small>${esc(ds[i] || "")}</small>${x ? `${x[0]}/${x[1]}` : "ไม่ได้ตี"}</span>`).join("")}</div>
          ${m.lost.length ? `<p class="lab2">💥 แพ้เด็คแบบนี้บ่อย</p>${m.lost.map((l) => `<div class="dk">${team(l.d, 40)}<div class="dk-r"><b class="bad">แพ้ ${l.n}</b></div></div>`).join("")}` : ""}
          ${m.dk.length ? `<p class="lab2">🛡️ เด็คกันของเขา</p>${m.dk.map((l) => `<div class="dk">${team(l.d, 40)}<div class="dk-r"><b class="${cls(pct(l.h, l.n), 40, 20)}">กันได้ ${l.h}/${l.n}</b></div></div>`).join("")}` : ""}</div>` : ""}</div>`;
    };
    return `<h2>👥 สถิติรายคน</h2><p class="hint">${ms.length} คน · ทุกรอบรวมกัน · ⚠️ = ตี 10 ครั้งขึ้นไปแต่ชนะไม่ถึง 70% · แตะชื่อเพื่อดูรายละเอียด</p>${ms.map(row).join("")}`;
  }

  function draw() {
    document.querySelectorAll(".nav button").forEach((b) => b.setAttribute("aria-current", String(b.dataset.tab === S.tab)));
    $("#main").innerHTML = topBar() + (S.tab === "rank" ? (S.g ? guild() : rank()) : S.tab === "plan" ? plan() : S.tab === "sum" ? rounds() : S.tab === "mem" ? members() : ours()) + guideLink();
  }
  document.addEventListener("click", (e) => {
    if (!D) return;
    const t = e.target.closest("[data-tab],[data-g],[data-back],[data-open],[data-gf],[data-pf],[data-copy],[data-img],[data-share],[data-r],[data-vs],[data-vsr]");
    if (!t) return;
    if (t.hasAttribute("data-copy")) { copyPlan(t); return; }
    if (t.dataset.img) { makeImg(t, t.dataset.img); return; }
    if (t.dataset.share) { shareImg(Number(t.dataset.share)); return; }
    if (t.dataset.tab) { S.tab = t.dataset.tab; S.g = null; window.scrollTo(0, 0); }
    else if (t.dataset.g) { S.g = t.dataset.g; S.open = null; window.scrollTo(0, 0); }
    else if (t.hasAttribute("data-back")) { S.g = null; }
    else if (t.dataset.open) { S.open = S.open === t.dataset.open ? null : t.dataset.open; }
    else if (t.hasAttribute("data-gf")) { S.gf = t.dataset.gf; }
    else if (t.hasAttribute("data-pf")) { S.pf = t.dataset.pf; }
    else if (t.dataset.r) { S.r = Number(t.dataset.r); S.vs = null; }
    else if (t.dataset.vsr) { S.r = Number(t.dataset.vsr); }
    else if (t.dataset.vs) { S.vs = String(S.vs) === t.dataset.vs ? null : t.dataset.vs; }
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
