"use strict";
(() => {
  const EL = { water: ["น้ำ", "--water"], fire: ["ไฟ", "--fire"], wind: ["ลม", "--wind"], light: ["แสง", "--light"], dark: ["มืด", "--dark"] };
  const NEW_DAYS = 14;
  const OLD_DAYS = 365; // ตีไว้นานกว่านี้ ขึ้นป้าย "ข้อมูลเก่า"
  const FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSc1rqq_RnKAq3Cj2cuzaY803iS1UplVPSjjcH0cPlXlvbo0Ig/viewform";
  const MAX_PICK = 3;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const WGB = window.SITE === "wgb"; // หน้า ศึกกิลด์ข้ามพิภพ (wgb.html) ใช้โค้ดชุดเดียวกัน แต่อ่านข้อมูลจาก data/wgb/ และไม่มีแยกบ้าน
  const state = { mode: "def", q: "", el: "", data: "", base: (() => { if (WGB) return "5"; try { return localStorage.getItem("base.v1") === "4" ? "4" : "5"; } catch (e) { return "5"; } })(), from: "", to: "", pick: [], pq: "", pel: "", open: new Set(), runesOpen: new Set(), more: new Set(), star: (() => { if (WGB) return "5"; try { return localStorage.getItem("star.v1") === "4" ? "4" : "5"; } catch (e) { return "5"; } })() };
  let MON = {}, TEAMS = { def: [], atk: [] }, BY_ID = {}, UPDATED = "", MONTHS = [], MUS = [];
  // สกินคอลแลบ = มอนต้นฉบับ SW (สกิลชุดเดียวกัน ข้อมูลจาก SWARFARM skill_group) → รวมสถิติเป็นตัวเดียว แสดงชื่อต้นฉบับ
  // ตระกูลคอลแลบ → ตระกูลต้นฉบับ (เลขตระกูล = id ÷ 100 ปัดลง, ธาตุเดียวกัน)
  let NICK = {}; // ชื่อเล่นตระกูลมอน ใช้ค้นหา (data/nick.json)
  let COLLAB = {}; // โหลดจาก data/collab.json (ตารางเดียว ใช้ร่วมกับเครื่องมือ Python)
  let MU_ALIAS = {}; // id การ์ดที่ถูกรวม → id การ์ดที่เหลือ (จาก mu.json)
  const ID_ALIAS = {}; // id มอนคอลแลบ → id มอนต้นฉบับ (ใช้แปลงลิงก์เก่า)

  /* ---------- helpers ---------- */
  const keyOf = (ms) => [...ms].sort().join("|");
  const RECENT_DAYS = 90; // สถิติ "เจอ/ชนะ" นับเฉพาะช่วงนี้นับจากวันล่าสุดในสมุดบันทึก ของเก่ายังเก็บอยู่ในไฟล์
  const SHOW_FIRST = 5; // เด็คที่มีทีมแก้เยอะ โชว์ก่อนกี่ทีม ที่เหลือกด "ดูอีก N ทีม"
  const MIN_N = 5; // ต้องมีข้อมูลอย่างน้อยกี่ครั้งถึงจะโชว์เปอร์เซ็นต์ชนะ
  const pctOf = (w, n) => (n >= MIN_N ? w / n : -1); // ใช้เรียง: รายการที่ข้อมูลยังไม่พอไม่เอา % มาเทียบ
  let ROUNDS = [];
  // ชื่อที่แสดง: ชื่อตระกูลก่อนอเวค + ธาตุ เช่น "ฮาวล์ (น้ำ)" (คนคุ้นกว่าชื่ออเวค) · มอนที่ไม่มีชื่อตระกูล (คอลแลบ ฯลฯ) ใช้ชื่อเดิม + ธาตุ
  const EL_NAME = { fire: "ไฟ", water: "น้ำ", wind: "ลม", light: "แสง", dark: "มืด" };
  // ปิดไว้ก่อน: ชื่อตระกูลภาษาไทยใน tools/family_th.json ยังเป็นคำแปลเอง ไม่ตรงกับในเกม (เช่น Sky Dancer ในเกมคือ "นักระบำเวหา")
  // เปิดเป็น true เมื่อได้ชื่อจริงจากเกมครบแล้ว
  const USE_FAMILY = false;
  // ภาษาอื่นที่ไม่ใช่ไทย (ปุ่ม 🌐 · i18n.js): ใช้ชื่ออังกฤษ ถ้าชื่ออังกฤษซ้ำกันหลายธาตุ เติมธาตุในวงเล็บ
  const LANG = (window.I18N && window.I18N.lang) || "th", EN_UI = LANG !== "th";
  const EL_EN = { fire: "Fire", water: "Water", wind: "Wind", light: "Light", dark: "Dark" };
  let EN_DUP = null;
  const monEn = (k) => {
    const v = MON[k]; if (!v) return k;
    if (!EN_DUP) { EN_DUP = new Map(); Object.values(MON).forEach((x) => EN_DUP.set(x.en, (EN_DUP.get(x.en) || 0) + 1)); }
    const en = v.en || v.n;
    return EN_DUP.get(en) > 1 && EL_EN[v.el] ? `${en} (${EL_EN[v.el]})` : en;
  };
  const monName = (k) => {
    const v = MON[k];
    if (!v) return k;
    if (EN_UI) return monEn(k);
    if (!USE_FAMILY) return v.n;
    const el = EL_NAME[v.el];
    if (!el) return v.n;
    if (v.f) return `${v.f} (${el})`;
    const m = v.n.match(/^(.+?)\s*\((.+)\)$/);
    return m ? (Object.values(EL_NAME).includes(m[2]) ? `${m[1]} (${el})` : v.n) : `${v.n} (${el})`;
  };
  const monAwk = (k) => (MON[k] ? MON[k].n : k); // ชื่อหลังอเวค (ยังใช้ค้นหาได้ และโชว์ตอนแตะค้าง)
  // ค้นหาแบบอภัยการพิมพ์: ไม่สนวรรณยุกต์ ไม้ไต่คู้ การันต์ สระสั้น/ยาว (ิ ี / ึ ื / ุ ู) ใ/ไ และช่องว่าง เช่น "ฟิโอนา" เจอ "ฟีโอน่า"
  const norm = (x) => String(x || "").toLowerCase().replace(/[\u0E47-\u0E4E\s\-_.()]/g, "").replace(/\u0E35/g, "\u0E34").replace(/\u0E37/g, "\u0E36").replace(/\u0E39/g, "\u0E38").replace(/\u0E43/g, "\u0E44");
  const NORM = new Map();
  // ชื่อเล่น (data/nick.json): { ชื่อเล่น: [คีย์มอนตัวที่หมายถึง] }
  //  - พิมพ์ชื่อเล่นตรงทั้งคำ → เจอทั้งตระกูลของตัวนั้น ไม่ไปชนชื่ออื่น (ลิง ไม่เจอ ชิลลิ่ง)
  //  - ชื่อเล่น+ธาตุ (ลิงน้ำ) → ตัวในตระกูลเดียวกันธาตุนั้น
  //  - พิมพ์ไม่เต็มคำ (วู) → เจอตัวของชื่อเล่นนั้นด้วย ค้นแบบบางส่วนตามปกติ
  let NK = null;
  const rawq = (x) => String(x || "").toLowerCase().replace(/\s+/g, ""); // เทียบแบบมีวรรณยุกต์ ("แส" ≠ "แส้")
  const nickIdx = () => {
    if (NK) return NK;
    NK = { ex: new Map(), part: new Map() };
    const add = (q, ks) => { if (!ks.length) return; const s = NK.ex.get(q) || new Set(); ks.forEach((k) => s.add(k)); NK.ex.set(q, s); };
    const famOf = (k) => { const v = MON[k] || {}; return Object.keys(MON).filter((x) => (v.fe ? MON[x].fe === v.fe : MON[x].en === v.en)); };
    Object.entries(NICK).forEach(([nick, ks]) => {
      if (!Array.isArray(ks)) return;
      ks = ks.filter((k) => MON[k]);
      const fam = [...new Set(ks.flatMap(famOf))]; // ทั้งตระกูล ทุกธาตุ
      add(rawq(nick), fam);
      fam.forEach((k) => { const a = NK.part.get(k) || []; a.push(norm(nick)); NK.part.set(k, a); });
      Object.entries(EL).forEach(([el, e]) => add(rawq(nick + e[0]), fam.filter((k) => MON[k].el === el)));
    });
    return NK;
  };
  const monMatch = (k, q) => {
    const nq = norm(q);
    if (!nq) return false;
    const ex = nickIdx().ex.get(rawq(q));
    if (ex) return ex.has(k) || norm(monName(k)) === nq || norm((MON[k] || {}).n) === nq; // ชื่อเล่นตรงทั้งคำ (ยังเจอมอนที่ชื่อในเกมตรงคำนี้)
    let n = NORM.get(k);
    if (!n) {
      const v = MON[k] || {}, elTh = (EL[v.el] || [])[0] || "", elEn = { fire: "fire", water: "water", wind: "wind", light: "light", dark: "dark" }[v.el] || "";
      // ค้นด้วยชื่อตระกูลได้ด้วย: "เงือก", "เงือกน้ำ", "mermaid", "water mermaid"
      const fam = [v.f, v.fe, v.f && elTh ? v.f + elTh : "", v.fe && elEn ? elEn + " " + v.fe : "", v.fe && elEn ? v.fe + " " + elEn : ""];
      n = [monName(k), v.n, v.en, ...fam, ...(v.alt || [])].filter(Boolean).map(norm).concat(NK.part.get(k) || []);
      NORM.set(k, n);
    }
    return n.some((x) => x.includes(nq));
  };
  // ค้นการ์ด (เฉพาะ 3 ตัวหลัก): ทั้งคำตรงตัวไหนก็ได้ → เจอ (ชื่อที่มีเว้นวรรคยังค้นได้)
  // ไม่งั้นถ้ามีเว้นวรรค → แยกเป็นหลายตัว ต้องเจอครบทุกตัวในการ์ดเดียว และเป็นคนละตัวกัน ("แฝดน้ำ จัสติสลม")
  const QT = new Map();
  const teamMatch = (ms, q) => {
    if (ms.some((k) => monMatch(k, q))) return true;
    let ts = QT.get(q);
    if (!ts) { ts = q.split(/[\s,+&/]+/).filter((x) => norm(x)); QT.set(q, ts); }
    if (ts.length < 2 || ts.length > ms.length) return false;
    const used = new Set();
    const go = (i) => i === ts.length || ms.some((k, j) => !used.has(j) && monMatch(k, ts[i]) && (used.add(j), go(i + 1) || (used.delete(j), false)));
    return go(0);
  };
  const monColor = (k) => (MON[k] && EL[MON[k].el] ? `var(${EL[MON[k].el][1]})` : "var(--line)");
  const bkk = (iso) => new Date(iso + "T00:00:00+07:00").getTime();
  const isOld = (iso) => !!iso && (Date.now() - bkk(iso)) / 864e5 > OLD_DAYS;
  const OLD_TAG = '<span class="old" title="ตีไว้นานกว่า 1 ปี เกมอาจปรับสมดุลไปแล้ว">ข้อมูลเก่า</span>';
  const isNew = (iso) => { if (!iso) return false; const d = (Date.now() - bkk(iso)) / 864e5; return d <= NEW_DAYS && d >= -1; };
  const thDate = (iso) => {
    try { return new Date(bkk(iso)).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit", timeZone: "Asia/Bangkok" }); }
    catch (e) { return iso; }
  };
  // ทีมที่ใช้มอนไม่ครบ 3 ตัว (เช่น ตี 2 ตัว): เติมช่องว่างให้เห็นชัด
  const LEAD = ""; // ไม่แสดงมงกุฎ (ผู้ใช้ไม่เอา) — ลำดับยังเรียงตามช่องจริงในเกม ช่องแรก = หัวหน้า
  const pad3 = (ms) => [...ms, ...Array(Math.max(0, 3 - ms.length)).fill(null)];
  const EMPTY_MON = '<span class="m m0" title="ช่องว่าง (ไม่ใช้มอน)"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="" width="52" height="52"><span class="nm">ว่าง</span></span>';
  // รูปมอน: ถ้ารวมกับร่างคอลแลบ → ผ่าครึ่งแนวตั้ง (ซ้าย = ร่างปกติ, ขวา = คอลแลบ)
  const dimg = (k, attrs) => {
    const v = MON[k] || {}, one = `<img src="${esc(v.img || "")}" ${attrs}>`;
    return v.cimg ? `<span class="dual" title="${esc(EN_UI ? monEn(k) : v.n)}${EN_UI ? "" : " / " + esc(v.cn)}">${one}<img class="d2 ${/class="([^"]*)"/.exec(attrs)?.[1] || ""}" src="${esc(v.cimg)}" alt="" loading="lazy" decoding="async"></span>` : one;
  };
  const monHTML = (k, extra, extraHtml) => {
    const m = MON[k];
    const nm = monName(k) + (m && m.cn && !EN_UI ? " / " + m.cn : ""), sp = monName(k).match(/^(.+?)\s*(\(.+\))$/);
    const label = sp ? `${esc(sp[1])}<small>${esc(sp[2])}</small>` : esc(monName(k));
    return `<span class="m" style="--c:${monColor(k)}" title="${esc(nm)}${USE_FAMILY && m && m.f ? " · " + esc(m.n) : ""}">${dimg(k, 'alt="" width="52" height="52" loading="lazy" decoding="async"')}<span class="nm">${label}</span>${extra ? `<b class="spd-tag">${esc(extra)}</b>` : ""}${extraHtml || ""}</span>`;
  };

  /* ---------- สถิติการใช้งาน (GoatCounter) ----------
     นับแบบไม่เก็บข้อมูลส่วนตัว: เปิดทีมไหน ค้นหาอะไรแล้วเจอ/ไม่เจอทีมแก้
     เปิดใช้โดยใส่รหัสใน window.GC_CODE ที่ index.html */
  // นับสถิติการใช้ (ไม่เก็บตัวตน) → Worker siege-count (tools/count-worker.js) · นับซ้ำคีย์เดิมไม่ได้ในการเปิดหน้าเว็บครั้งเดียว
  const COUNT_URL = "https://siege-count.rookiekrit6.workers.dev/hit", counted = new Set();
  function track(path, title) {
    if (WGB) { path = path.replace(/^[^/]+/, (c) => c + "(ข้ามพิภพ)"); if (title) title = "ข้ามพิภพ · " + title; }
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: path.slice(0, 200), title: title || path, event: true }); } catch (e) {}
    try {
      if (counted.has(path) || location.protocol !== "https:") return;
      counted.add(path);
      fetch(`${COUNT_URL}?k=${encodeURIComponent(path.slice(0, 150))}&t=${encodeURIComponent((title || path).slice(0, 200))}`, { mode: "no-cors", keepalive: true }).catch(() => {});
    } catch (e) {}
  }
  const teamLabel = (t) => t.m.map(monName).join(" · ");
  // ปุ่มสนับสนุน: นับแค่จำนวนครั้ง (เปิดหน้าต่าง / คัดลอกเลขบัญชี / PayPal) · ฟังแบบ passive ไม่ไปยุ่งกับการทำงานเดิมของปุ่ม
  document.addEventListener("click", (e) => {
    const el = e.target.closest && e.target.closest("#donateBtn,.donate-copy,.donate-ppcopy,.donate-ppbtn,.donate-qr");
    if (!el) return;
    const k = el.id === "donateBtn" ? "สนับสนุน/เปิดหน้าต่าง" : el.classList.contains("donate-copy") ? "สนับสนุน/คัดลอกเลขบัญชี" : "สนับสนุน/PayPal";
    track(k);
  }, { capture: true, passive: true });
  // ตัวกรอง/ปุ่มที่คนกดจริง (ไม่นับการกดที่โค้ดสั่งเอง) → cnt.js · ฟังแบบ passive ไม่ยุ่งกับการทำงานของปุ่ม
  const cntKey = (k) => (WGB ? k.replace(/^[^/]+/, (c) => c + "(ข้ามพิภพ)") : k);
  const DATA_L = { mine: "ฉันมีครบ", "": "ทุกทีม", with: "มีข้อมูล", without: "ยังไม่มี", two: "ตี 1–2 ตัว" };
  document.addEventListener("click", (e) => {
    try {
      if (!e.isTrusted || !window.CNT || !e.target.closest) return;
      const cnt = (k, once) => window.CNT(cntKey(k), cntKey(k).replace(/\//g, " · "), once);
      if (e.target.closest(".runes img")) return cnt("ปุ่ม/ดูรูปรูน", false);
      // คลิป: นับทุกครั้งที่คลิปเริ่มเล่น (เลือกจากรายการ หรือกดไอคอนของทีมที่มีคลิปเดียวซึ่งเล่นทันที) + กดไปดูต่อบน YouTube แยกยอด
      const clipK = (c) => (c.a.join(" ") + " ตี " + c.d.join(" ")).slice(0, 120);
      const clip = e.target.closest("[data-clip]");
      if (clip) { const c = CLIPS.find((x) => x.y === clip.dataset.clip); return c && cnt("คลิป/" + clipK(c), false); }
      const clips = e.target.closest("[data-clips]");
      if (clips) { const t = BY_ID[clips.dataset.clips], l = t ? clipsFor(t) : []; return l.length === 1 && cnt("คลิป/" + clipK(l[0]), false); }
      const yt = e.target.closest("[data-yt]");
      if (yt) { const c = CLIPS.find((x) => x.y === yt.dataset.yt); return c && cnt("คลิป/YouTube/" + clipK(c), false); }
      const b = e.target.closest("button,a"); if (!b) return;
      const d = b.dataset, g = (b.parentElement && b.parentElement.id) || "";
      let k = "";
      if (g === "tabs" && d.m) k = "ตัวกรอง/แท็บ/" + ({ def: "ทีมตั้งรับ (เด็คศัตรู)", atk: "ทีมโจมตี", stats: "สถิติ" }[d.m] || d.m);
      else if (g === "baseSeg" && d.b) k = `ตัวกรอง/บ้าน/${d.b}★`;
      else if ((g === "els" || g === "pels") && d.el !== undefined) k = `ตัวกรอง/${g === "els" ? "ธาตุทีม" : "ธาตุไอคอน"}/${d.el ? (EL[d.el] || [d.el])[0] : "ทั้งหมด"}`;
      else if (g === "dataSeg" && d.d !== undefined) k = "ตัวกรอง/ข้อมูล/" + (DATA_L[d.d] || d.d);
      else if (g === "starSeg" && d.s) k = `ตัวกรอง/ดาวทีมตี/${d.s}★ ลงไป`;
      else if (b.id === "pickToggle") k = "ปุ่ม/เปิดเลือกไอคอน";
      else if (d.pick !== undefined) { if (b.getAttribute("aria-pressed") !== "true") k = "ปุ่ม/เลือกไอคอนมอน"; }
      else if (d.runes !== undefined) { if (b.getAttribute("aria-expanded") !== "true") k = "ปุ่ม/ดูรูนทีมตี"; }
      else if (d.plan !== undefined) k = "ปุ่ม/ใส่แผนตี";
      else if (d.share !== undefined) k = "ปุ่ม/แชร์ลิงก์ทีม";
      else if (d.monshare !== undefined) k = "ปุ่ม/แชร์ลิงก์มอน";
      else if (d.monpick !== undefined) k = "ปุ่ม/ดูทุกทีมของมอน";
      else if (b.id === "boxBtn") k = "ปุ่ม/กล่องฉัน";
      else if (b.tagName === "A") {
        const h = b.getAttribute("href") || "";
        if (h.indexOf("docs.google.com/forms") >= 0) k = "ปุ่ม/ส่งข้อมูลทีม";
        else if (b.closest(".hdr-btns") && /games\.html/.test(h)) k = "ปุ่ม/ไปหน้าเกม";
        else if (b.closest(".hdr-btns") && /rune\.html/.test(h)) k = "ปุ่ม/ไปหน้ารูน";
        else if (b.closest(".mswitch") && b.getAttribute("aria-current") !== "page") k = /wgb/.test(h) ? "ปุ่ม/สลับไปข้ามพิภพ" : "ปุ่ม/สลับไปสงครามยึดครอง";
        else if (b.closest("#box") && /guide\.html/.test(h)) k = "ปุ่ม/วิธีทำไฟล์ SWEX";
      }
      if (k) cnt(k, false);
    } catch (err) { /* การนับห้ามทำให้หน้าเว็บพัง */ }
  }, { capture: true, passive: true });

  /* ---------- กล่องมอนของฉัน (ไฟล์ SWEX) ----------
     อ่านไฟล์ในเบราว์เซอร์เท่านั้น ไม่อัปโหลด เก็บไว้ในเครื่องแค่ "มีมอนตัวไหน + SPD จากรูน" */
  let PATCH = { label: "", m: {} }; // มอนที่โดนบัพ/เนิฟในแพตช์ล่าสุด (data/patch.json)
  const PICON = { nerf: "⬇", buff: "⬆", mix: "↕" };
  /* ---------- แผนตี (ร่างให้แอดมินคัดลอกไปวางในไลน์ ปักธงในเกมเอง) ---------- */
  const PLAN_KEY = WGB ? "plan.wgb.v1" : "plan.v1";
  let PLAN = []; try { PLAN = JSON.parse(localStorage.getItem(PLAN_KEY) || "[]"); } catch (e) {}
  const savePlan = () => { try { localStorage.setItem(PLAN_KEY, JSON.stringify(PLAN)); } catch (e) {} renderPlan(); };
  const planBtn = (t) => `<button type="button" class="link-btn" data-plan="${esc(t.id)}">${PLAN.includes(t.id) ? "✓ อยู่ในแผนตี" : "📋 ใส่แผนตี"}</button>`;
  // ทีมแก้ที่ดีที่สุด: เรามีครบก่อน → ชนะบ่อย → ล่าสุด
  function bestCounters(t) {
    const g = new Map();
    for (const x of t.mus) { const k = keyOf(x.atk); const e = g.get(k) || { atk: x.atk, lead: x.lead_atk, n: 0, last: "", spd: x.runes }; e.n++; if ((x.date || "") > e.last) { e.last = x.date || ""; e.spd = x.runes; } g.set(k, e); }
    return [...g.values()].sort((a, b) => (ownsAll(b.atk) - ownsAll(a.atk)) || b.n - a.n || b.last.localeCompare(a.last)).slice(0, 2);
  }
  function planText() {
    const lines = [`📋 ${WGB ? "แผนตีศึกกิลด์ข้ามพิภพ" : "แผนตีสงคราม"} (${new Date().toLocaleDateString(EN_UI ? "en-US" : "th-TH", { day: "numeric", month: "short" })})`];
    PLAN.forEach((id, i) => {
      const t = BY_ID[id]; if (!t) return;
      lines.push("", `${i + 1}) เด็ค ${t.m.map(monName).join(" / ")}${WGB ? "" : ` [บ้าน ${t.base}★]`}`);
      const bc = bestCounters(t);
      if (!bc.length) lines.push("   ยังไม่มีทีมแก้ในเว็บ");
      bc.forEach((c) => lines.push(`   ⚔️ ${c.atk.map((k, j) => { const r = (c.spd || []).find((x) => x.m === k); return monName(k) + (r && r.spd != null ? ` +${r.spd}` : ""); }).join(" / ")}${c.n > 1 ? ` (ชนะ ${c.n})` : ""}`));
    });
    lines.push("", (WGB ? "ดูทีมแก้: " : "รายละเอียดรูน: ") + location.origin + location.pathname);
    if (EN_UI && window.I18N) return lines.map((l) => window.I18N.t(l)).join("\n");
    return lines.join("\n");
  }
  function renderPlan() {
    let bar = document.getElementById("planBar");
    if (!PLAN.length) { if (bar) bar.remove(); return; }
    if (!bar) { bar = document.createElement("div"); bar.id = "planBar"; document.body.appendChild(bar); }
    bar.innerHTML = `<div class="pl-head"><b>📋 แผนตี ${PLAN.length} เด็ค</b><button type="button" data-pl="copy">คัดลอกไปวางไลน์</button><button type="button" data-pl="toggle">ดู</button><button type="button" data-pl="clear">ล้าง</button></div>
      <div class="pl-body" hidden>${PLAN.map((id) => { const t = BY_ID[id]; if (!t) return ""; const bc = bestCounters(t);
        return `<div class="pl-row"><span class="mons">${t.m.map((k, i) => monHTML(k, "", i === 0 && t.lead ? LEAD : "")).join("")}</span><span class="pl-c">${bc.length ? bc.map((c) => c.atk.map((k) => esc(monName(k))).join(" / ") + (ownsAll(c.atk) ? " ✓" : "")).join("<br>") : "ยังไม่มีทีมแก้"}</span><button type="button" data-pl-del="${esc(id)}" aria-label="เอาออก">×</button></div>`; }).join("")}</div>`;
  }
  document.addEventListener("click", async (e) => {
    const pb = e.target.closest("button[data-plan]");
    if (pb) { const id = pb.dataset.plan; PLAN.includes(id) ? PLAN.splice(PLAN.indexOf(id), 1) : PLAN.push(id); savePlan(); pb.textContent = PLAN.includes(id) ? "✓ อยู่ในแผนตี" : "📋 ใส่แผนตี"; return; }
    const d = e.target.closest("[data-pl-del]");
    if (d) { PLAN = PLAN.filter((x) => x !== d.dataset.plDel); savePlan(); document.querySelector("#planBar .pl-body")?.removeAttribute("hidden"); return; }
    const a = e.target.closest("#planBar button[data-pl]");
    if (!a) return;
    if (a.dataset.pl === "toggle") { const b = document.querySelector("#planBar .pl-body"); b.hidden = !b.hidden; a.textContent = b.hidden ? "ดู" : "ซ่อน"; }
    if (a.dataset.pl === "clear") { PLAN = []; savePlan(); }
    if (a.dataset.pl === "copy") { try { await navigator.clipboard.writeText(planText()); a.textContent = "✓ คัดลอกแล้ว"; } catch (err) { prompt(window.I18N ? window.I18N.t("คัดลอกข้อความนี้") : "คัดลอกข้อความนี้", planText()); } setTimeout(() => { a.textContent = "คัดลอกไปวางไลน์"; }, 2000); }
  });
  const patchTag = (team) => team.filter((k) => PATCH.m[k]).map((k) => {
    const [kind, note] = PATCH.m[k];
    return `<span class="patch ${kind}" title="${esc(PATCH.label + " · " + note)}">${PICON[kind] || "↕"} ${esc(monName(k))}${kind === "nerf" ? " โดนเนิฟ" : kind === "buff" ? " ได้บัพ" : " ถูกปรับ"}</span>`;
  }).join("");
  const BOX_KEY = "mybox.v1";
  let BOX = null; // { name, at, n, u: { "<family>-<element>": spdBonus } }
  try { BOX = JSON.parse(localStorage.getItem(BOX_KEY) || "null"); } catch (e) { BOX = null; }
  // ล้างข้อมูลจากโหมด "เลือกมอนเอง" ที่เคยมีช่วงสั้นๆ (ไม่มีค่า SPD)
  if (BOX && (BOX.src === "manual" || !BOX.u || Object.values(BOX.u).some((v) => typeof v !== "number"))) { BOX = null; try { localStorage.removeItem(BOX_KEY); } catch (e) {} }
  const famKey = (id) => (id >= 1000000 ? `h${Math.floor(id / 100)}-${id % 10}` : `${Math.floor(id / 100)}-${id % 10}`);
  // ค้นในกล่องทั้งร่างปกติและร่างคอลแลบ (รองรับกล่องที่บันทึกด้วยเลขแบบไหนก็ได้) เอาตัวที่เร็วกว่า
  const boxSpd = (k) => {
    const v = BOX && MON[k]; if (!v || !v.id) return undefined;
    let best;
    for (const id of [v.id, ...(v.cids || [])]) for (const key of [famKey(id), `${COLLAB[Math.floor(id / 100)] || ""}-${id % 10}`]) { const x = BOX.u[key]; if (typeof x === "number" && (best === undefined || x > best)) best = x; }
    return best;
  };
  const boxHas = (k) => boxSpd(k) !== undefined;
  const ownsAll = (team) => !!BOX && team.every(boxHas);

  // SPD ที่บวกจากรูน = ค่า SPD แบนทุกจุด (หลัก/รอง/ย่อย+เจียร) + ชุดสวิฟท์ 25% ของสปีดฐาน
  function runeSpd(u) {
    const runes = Array.isArray(u.runes) ? u.runes : Object.values(u.runes || {});
    let flat = 0, swift = 0, intangible = 0;
    for (const r of runes) {
      if (!r) continue;
      if (r.set_id === 3) swift++;
      if (r.set_id === 25) intangible++;
      if (r.pri_eff && r.pri_eff[0] === 8) flat += +r.pri_eff[1] || 0;
      if (r.prefix_eff && r.prefix_eff[0] === 8) flat += +r.prefix_eff[1] || 0;
      for (const sx of r.sec_eff || []) if (sx && sx[0] === 8) flat += (+sx[1] || 0) + (+sx[3] || 0);
    }
    const hasSwift = swift >= 4 || (swift === 3 && intangible > 0);
    return flat + (hasSwift ? Math.ceil((+u.spd || 0) * 0.25) : 0);
  }
  function parseSwex(data) {
    if (!data || !Array.isArray(data.unit_list)) throw new Error("ไม่ใช่ไฟล์ SWEX (ไม่พบรายชื่อมอน unit_list)");
    const units = [...data.unit_list, ...(Array.isArray(data.unit_storage_list) ? data.unit_storage_list : [])];
    const u = {};
    let n = 0;
    for (const x of units) {
      const id = +x.unit_master_id;
      if (!id) continue;
      const aw = Math.floor(id / 10) % 10;
      if (id < 1000000 && aw === 0) continue; // ยังไม่ปลุก ไม่นับ
      const key = famKey(id), sp = runeSpd(x);
      if (!(key in u) || sp > u[key]) u[key] = sp;
      n++;
    }
    if (!n) throw new Error("ไม่พบมอนที่ปลุกแล้วในไฟล์");
    const w = data.wizard_info || {};
    return { name: String(w.wizard_name || "").slice(0, 40), at: new Date().toISOString().slice(0, 10), n, u };
  }
  function saveBox(b) { BOX = b; try { b ? localStorage.setItem(BOX_KEY, JSON.stringify(b)) : localStorage.removeItem(BOX_KEY); } catch (e) {} }

  // ป้ายเทียบ SPD ใต้ไอคอนทีมตี
  function boxTag(k, need) {
    if (!BOX) return "";
    const mine = boxSpd(k);
    if (mine === undefined) return '<b class="my-tag no">ไม่มี</b>';
    if (need == null) return `<b class="my-tag ok">คุณ +${mine}</b>`;
    const gap = need - mine;
    return gap <= 0 ? `<b class="my-tag ok">คุณ +${mine}</b>` : `<b class="my-tag low">คุณ +${mine}<br>ขาด ${gap}</b>`;
  }

  /* ---------- data model ---------- */
  // ซีซั่น = เดือนที่ตี (เช่น "พ.ย. 69") เรียงใหม่→เก่า
  const TH_M = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  const seasonOf = (d) => `${TH_M[+d.slice(5, 7) - 1]} ${(+d.slice(0, 4) + 543) % 100}`;
  function mergeCollab(mu, sg, byId) {
    const AL = {};
    for (const [k, v] of Object.entries(MON)) {
      const tf = v.id && COLLAB[Math.floor(v.id / 100)], tk = tf && byId[tf * 100 + (v.id % 100)];
      if (!tk || tk === k) continue;
      AL[k] = tk; byId[v.id] = tk; ID_ALIAS[v.id] = MON[tk].id; MON[tk].cids = [...(MON[tk].cids || []), v.id]; MON[tk].cimg = v.img; MON[tk].cn = /^unk\d/.test(v.n) ? v.en : v.n; MON[tk].cen = v.en;
      const t = MON[tk]; t.alt = [...(t.alt || []), v.n, v.en].filter(Boolean); // ค้นชื่อคอลแลบก็เจอ
    }
    const c = (k) => AL[k] || k, ca = (a) => a && a.map(c);
    for (const x of mu.matchups) {
      x.atk = ca(x.atk); x.def = ca(x.def);
      for (const r of x.runes || []) { r.m0 = r.m; r.m = c(r.m); }
      for (const f of (x.guide && x.guide.first) || []) { f.m = c(f.m); for (const st of f.steps || []) if (st.t) st.t = c(st.t); }
    }
    // ด่านสำรอง: ปกติ tools/build_data.py ตัดการ์ดซ้ำหลังรวมร่างไว้แล้ว (เลือกรูนจากสถิติแนวรูน)
    // ถ้ายังเหลือซ้ำ (เช่น ไฟล์เก่าในแคช) → เหลือใบเดียว: มีรูนครบกว่า → ตีล่าสุด → นำเข้าทีหลัง
    { const best = new Map(), num = (x) => +(String(x.id).match(/\d+$/) || [0])[0], score = (x) => [(x.runes || []).filter((y) => y.hasrs).length, x.date || "", num(x)];
      for (const x of mu.matchups) {
        const k = (x.b || "") + "|" + [...x.atk].sort().join("|") + "#" + [...x.def].sort().join("|"), o = best.get(k);
        if (!o) { best.set(k, x); continue; }
        const [a1, a2] = score(x), [b1, b2] = score(o), win = a1 > b1 || (a1 === b1 && (a2 > b2 || (a2 === b2 && score(x)[2] > score(o)[2]))) ? x : o, lose = win === x ? o : x;
        if ((lose.date || "") > (win.date || "")) win.date = lose.date; // วันที่ตีล่าสุดของคู่นี้
        if (!win.guide && lose.guide) win.guide = lose.guide;
        MU_ALIAS[lose.id] = win.id;
        best.set(k, win);
      }
      mu.matchups = [...best.values()]; }
    if (sg && sg.decks) {
      const nd = {};
      for (const e of Object.values(sg.decks)) {
        const m = ca(e.m), k = (e.b || "") + "|" + [...m].sort().join("|");
        if (nd[k]) { nd[k].n += e.n; if ((e.last || "") > (nd[k].last || "")) nd[k].last = e.last; } else nd[k] = { ...e, m };
      }
      sg.decks = nd;
    }
  }
  function build(monsters, mu, sg, hist) {
    MON = monsters;
    MU_ALIAS = { ...(mu.alias || {}) };
    { const b = {}; for (const [k, v] of Object.entries(MON)) if (v.id) b[v.id] = k; mergeCollab(mu, sg, b); build.byId = b; }
    UPDATED = mu.updated || "";
    MUS = mu.matchups;
    // บ้านที่ตีจริงของแต่ละคู่: ใช้ค่าที่บันทึกไว้ (x.b) ก่อน ถ้าไม่มี → ตั้งรับมีแต่มอนไม่เกิน 4 ดาว = บ้าน 4★
    const only4 = (team) => team.every((k) => MON[k] && MON[k].s && MON[k].s <= 4);
    for (const x of mu.matchups) x.base = x.b === "4" || x.b === "5" ? x.b : only4(x.def) ? "4" : "5";
    // สมุดบันทึกการตี (data/history.json): [วันที่, รอบ, บ้าน, id ทีมตี, id ตั้งรับ, ชนะ] — สถิติทั้งหมดคิดจากช่วง RECENT_DAYS ล่าสุด
    const byId = build.byId; // id คอลแลบชี้ไปมอนต้นฉบับแล้ว
    const rows = ((hist && hist.rows) || []).map((r) => ({ date: r[0], round: r[1], base: r[2] === "4" ? "4" : "5", atk: r[3].map((i) => byId[i]), def: r[4].map((i) => byId[i]), di: r[4], win: r[5] }))
      .filter((r) => r.atk.every(Boolean) && r.def.every(Boolean));
    build.nRows = rows.length;
    const lastDay = rows.reduce((d, r) => (r.date > d ? r.date : d), "");
    const cut = lastDay ? new Date(Date.parse(lastDay) - RECENT_DAYS * 864e5).toISOString().slice(0, 10) : "";
    const rounds = [...new Set(rows.map((r) => r.round))].sort((a, b) => a - b), rNow = rounds[rounds.length - 1], rPrev = rounds[rounds.length - 2];
    const DK = new Map(), PR = new Map(), AT = new Map(); // เด็คตั้งรับ · คู่ทีมตี–เด็ค · ทีมตีโดยรวม
    ROUNDS = rounds.map((id) => { const rs = rows.filter((r) => r.round === id); return { id, date: rs.reduce((d, r) => (r.date > d ? r.date : d), ""), n: rs.length, w: rs.filter((r) => r.win).length, decks: new Set(rs.map((r) => r.base + "|" + keyOf(r.def))).size }; }).reverse();
    const PM = new Map(); // คู่ทีมตี–เด็ค → ทุกเดือนที่เคยตีชนะ (ใช้กับตัวกรองช่วงเวลา)
    for (const r of rows) {
      const dk = r.base + "|" + keyOf(r.def);
      if (r.win) { const k = dk + "#" + keyOf(r.atk); if (!PM.has(k)) PM.set(k, new Set()); PM.get(k).add(r.date.slice(0, 7)); }
      const d = DK.get(dk) || { m: r.def, base: r.base, n: 0, w: 0, now: 0, prev: 0, all: 0, last: "", ids: r.def.map((k) => MON[k].id).sort().join("-") }; // ใช้ id ร่างต้นฉบับ เลขเด็คจะไม่เปลี่ยนตามว่าแถวแรกเป็นร่างไหน
      d.all++; if (r.round === rNow) d.now++; if (r.round === rPrev) d.prev++;
      if (r.date >= cut) { d.n++; d.w += r.win; if (r.date > d.last) d.last = r.date; }
      DK.set(dk, d);
      if (r.date < cut) continue;
      const pk = dk + "#" + keyOf(r.atk), q = PR.get(pk) || { atk: r.atk, def: r.def, base: r.base, w: 0, n: 0, last: "" };
      q.n++; if (r.win) { q.w++; if (r.date > q.last) q.last = r.date; }
      PR.set(pk, q);
      const ak = r.base + "|" + keyOf(r.atk), a = AT.get(ak) || { w: 0, n: 0 };
      a.n++; a.w += r.win; AT.set(ak, a);
    }
    for (const x of mu.matchups) { const q = PR.get(x.base + "|" + keyOf(x.def) + "#" + keyOf(x.atk)); if (q) { x.w = q.w; x.n = q.n; q.used = 1; } }
    // คู่ที่ชนะในสงครามแต่ยังไม่มีรูน → แสดงเป็นทีมแก้แบบ "ยังไม่มีรูน"
    const hid = (q) => "h" + q.base + "-" + [...q.atk, ...q.def].map((k) => MON[k].id).join("-");
    for (const q of PR.values()) if (!q.used && q.w) mu.matchups.push({ id: hid(q), src: "log", atk: q.atk, def: q.def, date: q.last, added: q.last, b: q.base, base: q.base, w: q.w, n: q.n, note: "" });
    // ลำดับจริงในเกม: ช่องแรก = หัวหน้า (ลีดเดอร์) — ข้อมูลจาก SWEX (รีเพลย์/บันทึกการต่อสู้) เรียงตามช่องในเกมเสมอ
    // (ตรวจกับรีเพลย์ 113 เกมแล้ว: ช่อง 1 = leader ทุกเกม) · ข้อมูลจากคลิป/ฟอร์ม ไม่รู้ว่าใครเป็นหัวหน้า
    const ORD = new Map();
    // นับจากบันทึกการต่อสู้ (ครบทุกเกม) ก่อน ถ้าทีมไหนไม่มีค่อยใช้รีเพลย์ · ถ้าคนวางหัวหน้าต่างกัน เลือกแบบที่ชนะบ่อยสุด
    const addOrd = (base, side, ms, w) => { const k = side + base + "|" + keyOf(ms), o = ORD.get(k) || new Map(), s = ms.join("|"), c = o.get(s) || [0, 0]; c[0] += w; c[1]++; o.set(s, c); ORD.set(k, o); };
    for (const r of rows) { addOrd(r.base, "atk", r.atk, r.win); addOrd(r.base, "def", r.def, r.win); }
    for (const x of mu.matchups) if (x.src === "swex") for (const side of ["atk", "def"]) if (!ORD.has(side + x.base + "|" + keyOf(x[side]))) addOrd(x.base, side, x[side], 1);
    // เด็คศัตรูที่กดดูฐานในเกม (เรียงตามช่องจริงเหมือนกัน) — ใช้เมื่อยังไม่เคยตีเด็คนั้น
    for (const e of Object.values((sg && sg.decks) || {})) { const b = e.b === "4" ? "4" : "5"; if (e.m.every((k) => MON[k]) && !ORD.has("def" + b + "|" + keyOf(e.m))) addOrd(b, "def", e.m, 0); }
    const realOrder = (side, base, ms) => { const o = ORD.get(side + base + "|" + keyOf(ms)); return o ? [...o].sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1])[0][0].split("|") : null; };
    for (const x of mu.matchups) for (const side of ["atk", "def"]) { const o = realOrder(side, x.base, x[side]); if (o) { x[side] = o; x["lead_" + side] = true; } }
    MUS = mu.matchups;
    // ทีมแยกตามบ้าน: เด็คเดียวกันอยู่ได้ทั้งบ้าน 5★ และ 4★ แต่ละบ้านแสดงเฉพาะเกมที่ตีในบ้านนั้น
    const reg = { def: new Map(), atk: new Map() };
    for (const x of mu.matchups) {
      for (const side of ["atk", "def"]) {
        const k = x.base + "|" + keyOf(x[side]);
        if (!reg[side].has(k)) {
          const other = reg[side].get((x.base === "4" ? "5" : "4") + "|" + keyOf(x[side]));
          reg[side].set(k, other ? { ...other, base: x.base, id: other.id + "-b" + x.base, mus: [], seen: 0 }
            : { side, base: x.base, id: `${side}-x-${x.id}`, rank: null, m: x[side], mus: [] });
        }
        reg[side].get(k).mus.push(x);
      }
      x._atk = reg.atk.get(x.base + "|" + keyOf(x.atk));
      x._def = reg.def.get(x.base + "|" + keyOf(x.def));
    }
    // เด็คศัตรูที่เจอในสงคราม (นำเข้าจาก SWEX): นับจำนวนครั้งตามบ้าน
    let si = 0;
    for (const [k0, e] of Object.entries((sg && sg.decks) || {})) {
      if (!e.m.every((m) => MON[m])) continue;
      const base = e.b === "4" ? "4" : "5", k = base + "|" + keyOf(e.m);
      if (!reg.def.has(k)) reg.def.set(k, { side: "def", base, id: `def-s${++si}`, rank: null, m: e.m, mus: [] });
      reg.def.get(k).seen = e.n;
    }
    // จากสมุดบันทึก: เจอกี่ครั้ง (ช่วงล่าสุด) · บ้านแข็ง (โดนตี ≥5 ครั้ง ชนะไม่ถึงครึ่ง) · มาแรง (รอบล่าสุดเจอมากกว่ารอบก่อน)
    for (const [k, d] of DK) {
      if (!reg.def.has(k)) { if (!d.n) continue; reg.def.set(k, { side: "def", base: d.base, id: "def-h" + d.base + "-" + d.ids, rank: null, m: d.m, mus: [] }); }
      const t = reg.def.get(k);
      // เด็คหนึ่งใบตีแตกได้ครั้งเดียว → จำนวนครั้งที่ชนะ ≈ จำนวนเด็คแบบนี้ที่ศัตรูวางจริง (ใช้เรียงหน้าแรก) · hit = จำนวนครั้งที่เราเข้าตี
      t.seen = Math.max(t.seen || 0, d.w); t.hit = d.n; t.hitW = d.w; // ไม่บวกซ้ำกับจำนวนที่กดดูฐาน (เด็คที่ตีแตกส่วนใหญ่ก็ถูกกดดูด้วย)
      t.hard = d.n >= MIN_N && d.w * 2 < d.n;
      t.hot = rPrev != null && d.now >= 2 && d.now > d.prev;
    }
    for (const [k, t] of reg.atk) { const a = AT.get(k); t.use = a ? a.n : 0; t.useW = a ? a.w : 0; }
    for (const side of ["def", "atk"]) for (const t of reg[side].values()) { const o = realOrder(side, t.base, t.m); if (o) { t.m = o; t.lead = true; } }
    BY_ID = {};
    for (const side of ["def", "atk"]) {
      const arr = [...reg[side].values()];
      // ลำดับสำรองเมื่อคะแนนเท่ากัน = ลำดับที่ข้อมูลเข้ามา (ข้อมูลของกิลด์เราเองทั้งหมด)
      let next = 1;
      for (const t of arr) if (!t.rank) t.rank = next++;
      for (const t of arr) t.wins = t.useW || 0;
      // ตั้งรับ: เด็คที่เจอบ่อยขึ้นก่อน · โจมตี: ทีมที่ชนะในสงครามมากขึ้นก่อน (ชนะเท่ากัน → ตีน้อยครั้งกว่า = แพ้น้อยกว่า ขึ้นก่อน) · ที่เหลือเรียงตามลำดับที่ข้อมูลเข้ามา
      arr.sort((a, b) => (side === "def" ? (b.seen || 0) - (a.seen || 0) || (b.hit || 0) - (a.hit || 0) : b.wins - a.wins || (a.use || 0) - (b.use || 0)) || a.rank - b.rank);
      for (const t of arr) {
        t.mus.sort((a, b) => (b.w || 0) - (a.w || 0) || (a.n || 0) - (b.n || 0) || !!b.runes - !!a.runes || (b.date || "").localeCompare(a.date || ""));
        t.newest = t.mus.reduce((d, x) => (x.added > d ? x.added : d), "");
        t.latest = t.mus.reduce((d, x) => ((x.date || "") > d ? x.date : d), "");
        t.allOld = t.mus.length > 0 && t.mus.every((x) => isOld(x.date));
        BY_ID[t.id] = t;
      }
      TEAMS[side] = arr;
    }
    for (const x of mu.matchups) if (!x.season && x.date) x.season = seasonOf(x.date);
    for (const x of mu.matchups) { const s = new Set(PM.get(x.base + "|" + keyOf(x.def) + "#" + keyOf(x.atk)) || []); if (x.date) s.add(x.date.slice(0, 7)); x.ms = [...s]; }
    MONTHS = [...new Set(mu.matchups.flatMap((x) => x.ms))].sort();
    // ให้หน้าสถิติส่วนตัว (stats.html) อ่านรายการเด็คที่ยังไม่มีทีมแก้ได้ โดยเปิดหน้านี้ใน iframe ที่ซ่อนไว้
    window.__SIEGE = { TEAMS, MON };
  }

  // รายละเอียดรูนแยกไฟล์ (data/rs.json) โหลดตอนกดดูรูนครั้งแรก เว็บจะเปิดเร็วขึ้น
  let RS = null;
  async function loadRS() {
    try { RS = await (await fetch("data/rs.json?v=" + (window.APP_V || ""))).json(); } catch (e) { RS = {}; }
    for (const x of MUS) { const m = RS[x.id]; if (m && x.runes) for (const r of x.runes) if (m[r.m0 || r.m]) r.rs = m[r.m0 || r.m]; }
  }
  // กรอง "ตี 1–2 ตัว": เหลือเฉพาะการ์ดที่ทีมตีใช้ไม่ถึง 3 ตัว (ทีมโจมตี = ทีมนั้นต้องมี 1–2 ตัว)
  const two = (t, x) => (t.side === "atk" ? t.m : x.atk).length <= 2;
  // ทีมตีที่ใช้แค่มอนเกิด ≤4 ดาว (ตัวกรอง "ทีมตี 4★ ลงไป")
  const nat4 = (team) => team.filter(Boolean).every((k) => MON[k] && MON[k].s && MON[k].s <= 4);
  // ช่วงเวลา: เก็บเป็น "YYYY-MM" (ค่าว่าง = ไม่จำกัดฝั่งนั้น)
  const inRange = (x) => (!state.from && !state.to) || x.ms.some((m) => m >= state.from && (!state.to || m <= state.to));
  const musFor = (t) => t.mus.filter((x) => inRange(x) && (state.data !== "two" || two(t, x)));

  /* ---------- filtering ---------- */
  function baseFilter(t, ignorePick) {
    const mus = musFor(t);
    if (t.base !== state.base) return false;
    if (state.data === "with" && !mus.length) return false;
    if (state.data === "without" && t.mus.length) return false;
    if (state.data === "two" && !mus.length) return false;
    if (state.data === "mine" && !(BOX && (t.side === "atk" ? mus.length && ownsAll(t.m) : mus.some((x) => ownsAll(x.atk))))) return false;
    if ((state.from || state.to) && !mus.length) return false;
    if (state.star === "4" && t.side === "atk" && t.base !== "4" && !nat4(t.m)) return false; // ตัวกรองดาวใช้เฉพาะแท็บทีมโจมตี (ตั้งรับแบ่งด้วยปุ่มบ้านอยู่แล้ว)
    if (state.el && !t.m.some((k) => MON[k] && MON[k].el === state.el)) return false;
    if (state.q && !teamMatch(t.m, state.q)) return false; // ค้นเฉพาะ 3 ตัวหลักของการ์ด ไม่นับทีมที่อยู่ด้านล่าง
    if (!ignorePick && state.pick.length && !state.pick.every((k) => t.m.includes(k))) return false;
    return true;
  }
  const visibleTeams = () => (TEAMS[state.mode] || []).filter((t) => baseFilter(t, false));

  /* ---------- rendering ---------- */
  function matchupHTML(t, x) {
    const otherSide = t.side === "atk" ? "def" : "atk";
    const other = t.side === "atk" ? x._def : x._atk;
    const rid = `${t.id}:${x.id}`;
    const open = state.runesOpen.has(rid);
    const spdOf = Object.fromEntries((x.runes || []).map((r) => [r.m, r.spd]));
    const icons = pad3(x[otherSide]).map((k, i) => k === null ? EMPTY_MON : monHTML(k, otherSide === "atk" && spdOf[k] ? `SPD +${spdOf[k]}` : "", (i === 0 && x["lead_" + otherSide] ? LEAD : "") + (otherSide === "atk" ? boxTag(k, spdOf[k]) : ""))).join("");
    const miss = BOX ? x.atk.filter((k) => !boxHas(k)) : [];
    const mine = BOX ? (miss.length ? `<span class="my-sum no">ขาด ${miss.length} ตัว</span>` : '<span class="my-sum ok">✓ มีครบ</span>') : "";
    const mySpd = BOX && t.side === "atk" ? `<div class="mu-line">ของคุณ: ${x.atk.map((k) => { const v = boxSpd(k); return `${esc(monName(k))} ${v === undefined ? "ไม่มี" : "+" + v}`; }).join(" · ")}</div>` : "";
    const rk = "";
    const atkSpd = t.side === "atk" && x.runes && x.runes.some((r) => r.spd)
      ? `<div class="mu-line">SPD ทีมตี: ${x.runes.map((r) => `${esc(monName(r.m))} ${r.spd != null ? "+" + r.spd : "-"}`).join(" · ")}</div>` : "";
    const g = x.guide && x.guide.first && x.guide.first.length
      ? `<div class="guide"><b>🎯 เทิร์นแรกกดสกิลอะไร</b> <small>(จาก ${x.guide.games} เกม)</small>${x.guide.first.map((f, i) =>
          `<div class="g-row"><span class="g-n">${i + 1}</span>${dimg(f.m, 'alt="" width="28" height="28"')}<span>${esc(monName(f.m))} ${(f.steps || [f]).map((st) => `<b>S${st.s}</b>${st.t ? ` ใส่${esc(monName(st.t))}` : ""}`).join(" → ")}${x.guide.games > 1 ? ` <small class="g-cnt">${f.n || 1}/${x.guide.games} เกม</small>` : ""}</span></div>`).join("")}</div>`
      : "";
    const runes = open && x.runes
      ? (x.runes.some((r) => r.img) ? '<p class="hint tap">แตะรูปเพื่อขยาย</p>' : "") + `<div class="runes">${x.runes.map(runeCard).join("")}</div>`
      : "";
    return `<div class="mu${x.runes ? "" : " nr"}">
      <div class="mu-top"><div class="mons">${icons}</div>
        <div class="mu-meta">${x.atk.length < 3 ? `<span class="two">ใช้ ${x.atk.length} ตัว</span>` : ""}${mine}${patchTag(x.atk)}${x.season ? `<span class="season">${esc(x.season)}</span>` : ""}${x.date ? `<span>ตีเมื่อ ${esc(thDate(x.date))}</span>` : ""}${isOld(x.date) ? OLD_TAG : ""}${isNew(x.added) && !isOld(x.date) ? '<span class="new">ใหม่</span>' : ""}
          ${x.n ? rateTag("ชนะ", x.w, x.n, "wl") : ""}${x.runes ? `<button type="button" class="run-btn" data-runes="${esc(rid)}" aria-expanded="${open}">${open ? "ซ่อนรูน" : "ดูรูนทีมตี"}</button>` : WGB ? "" : '<span class="norune">ยังไม่มีรูน</span>'}</div></div>
      ${atkSpd}${mySpd}${g}${x.note ? `<div class="mu-line note-line">💬 ${esc(x.note)}</div>` : ""}
      ${runes}</div>`;
  }

  const RUNE_TH = {"Energy": "พลัง", "Guard": "พิทักษ์", "Swift": "ฉับไว", "Blade": "ดาบ", "Rage": "โทสะ", "Focus": "สมาธิ", "Endure": "ทนทาน", "Fatal": "พิฆาต", "Despair": "สิ้นท่า", "Vampire": "แวมไพร์", "Violent": "ดุเดือด", "Nemesis": "เนเมซิส", "Will": "ปณิธาน", "Shield": "เกราะ", "Revenge": "โต้กลับ", "Destroy": "ทำลาย", "Fight": "ต่อสู้", "Determination": "ฮึด", "Enhance": "เพิ่มพูน", "Accuracy": "แม่นยำ", "Tolerance": "อดทน", "Seal": "ผนึก", "Intangible": "ไร้ลักษณ์"};
  const runeName = (n) => (EN_UI ? n : RUNE_TH[n] || n);
  const runeSet = (n) => RUNE_TH[n] ? `<span class="rset"><img src="img/rune/${n}.webp" alt="" width="22" height="22">${runeName(n)}</span>` : esc(n);
  // แถวตัวอย่างบนการ์ด: ทีมตั้งรับ → ทีมแก้ที่ดีที่สุด / ทีมตี → เด็คที่ตีชนะ
  function previewRow(t, mus) {
    const seen = new Set(), rows = [];
    for (const x of mus) { const team = t.side === "def" ? x.atk : x.def, k = keyOf(team); if (seen.has(k)) continue; seen.add(k); rows.push(team); }
    if (!rows.length) return "";
    const ic = (k) => { const v = MON[k] || {}; return dimg(k, `alt="${esc(monName(k))}" title="${esc(monName(k))}" class="el-${esc(v.el || "")}" loading="lazy"`); };
    return `<span class="pv"><span class="pv-l">${t.side === "def" ? "⚔️ ตีด้วย" : "🛡️ ชนะ"}</span><span class="pv-t">${rows[0].map(ic).join("")}</span>${rows.length > 1 ? `<span class="pv-more">+${rows.length - 1}</span>` : ""}${clipTag(t)}</span>`;
  }
  // การ์ดรูน: แบบภาพหน้าจอ (ข้อมูลเก่า) หรือแบบตัวหนังสือ (นำเข้าจาก SWEX)
  function runeCard(r) {
    if (r.img) return `<figure${r.w ? ' class="wide"' : ""}><img src="${esc(r.img)}" alt="รูน ${esc(monName(r.m))}" loading="eager" decoding="async" width="${r.w || 720}" height="${r.h || 361}"><figcaption>${esc(monName(r.m))}${r.spd ? ` · SPD +${r.spd}` : ""}</figcaption></figure>`;
    const rs = r.rs || {}, st = rs.st || {};
    if (rs.slots && rs.base) return gameCard(r);
    const row = (l, v, pre = "+") => (v ? `<span><i>${l}</i>${pre}${v}</span>` : "");
    return `<div class="rcard"><div class="rc-head">${monHTML(r.m)}<div><b>${(rs.sets || []).map(runeSet).join(" ") || "ไม่ครบชุด"}</b>
      <small>ช่อง 2/4/6: ${esc((rs.main || []).join(" / "))}</small></div></div>
      <div class="rc-st">${row("SPD", st.spd)}${row("HP", st.hp)}${row("ATK", st.atk)}${row("DEF", st.def)}${row("CR", st.cr)}${row("CD", st.cd)}${row("RES", st.res)}${row("ACC", st.acc)}</div>
      <small class="rc-note">ค่าที่บวกจากรูน${rs.n && rs.n < 6 ? ` · ใส่รูน ${rs.n}/6` : ""}</small></div>`;
  }
  // การ์ดรูนแบบหน้าจอในเกม (วาดจากข้อมูล SWEX): ตารางค่าพื้นฐาน +ค่าจากรูน/อาร์ติแฟค · วงรูน 6 ช่อง · อาร์ติแฟค 2 ชิ้น
  const ART_EL = { 1: "water", 2: "fire", 3: "wind", 4: "light", 5: "dark" }, ART_ST = EN_UI ? { 1: "Attack", 2: "Defense", 3: "HP", 4: "Support" } : { 1: "โจมตี", 2: "ป้องกัน", 3: "HP", 4: "สนับสนุน" };
  const EL_TH2 = EN_UI ? EL_EN : { fire: "ไฟ", water: "น้ำ", wind: "ลม", light: "แสง", dark: "มืด" };
  const ART_SUB = { 200: "ATK เพิ่มตาม HP ที่เสีย สูงสุด {}%", 201: "DEF เพิ่มตาม HP ที่เสีย สูงสุด {}%", 202: "SPD เพิ่มตาม HP ที่เสีย สูงสุด {}%", 203: "SPD ขณะติดสถานะทำอะไรไม่ได้ +{}%",
    204: "ผลบัฟ ATK +{}%", 205: "ผลบัฟ DEF +{}%", 206: "ผลบัฟ SPD +{}%", 207: "ผลบัฟ CRI Rate +{}%", 208: "ดาเมจโต้กลับ +{}%", 209: "ดาเมจโจมตีร่วม +{}%", 210: "ดาเมจระเบิด +{}%", 211: "ดาเมจสะท้อน +{}%",
    212: "ดาเมจโจมตีบดขยี้ +{}%", 213: "ดาเมจที่ได้รับขณะทำอะไรไม่ได้ -{}%", 214: "CRI Dmg ที่ได้รับ -{}%", 215: "ดูดเลือด +{}%", 216: "HP ตอนฟื้นคืนชีพ +{}%", 217: "เกจโจมตีตอนฟื้นคืนชีพ +{}%",
    218: "ดาเมจเพิ่ม {}% ของ HP", 219: "ดาเมจเพิ่ม {}% ของ ATK", 220: "ดาเมจเพิ่ม {}% ของ DEF", 221: "ดาเมจเพิ่ม {}% ของ SPD", 222: "CRI Dmg สูงสุด +{}% ยิ่ง HP ศัตรูเหลือมาก", 223: "CRI Dmg สูงสุด +{}% ยิ่ง HP ศัตรูเหลือน้อย",
    224: "CRI Dmg สกิลเป้าเดี่ยวในเทิร์นตัวเอง +{}%", 225: "ดาเมจโต้กลับ/โจมตีร่วม +{}%", 226: "ผลบัฟ ATK/DEF +{}%",
    300: "ดาเมจใส่ธาตุไฟ +{}%", 301: "ดาเมจใส่ธาตุน้ำ +{}%", 302: "ดาเมจใส่ธาตุลม +{}%", 303: "ดาเมจใส่ธาตุแสง +{}%", 304: "ดาเมจใส่ธาตุมืด +{}%",
    305: "ดาเมจที่ได้รับจากธาตุไฟ -{}%", 306: "ดาเมจที่ได้รับจากธาตุน้ำ -{}%", 307: "ดาเมจที่ได้รับจากธาตุลม -{}%", 308: "ดาเมจที่ได้รับจากธาตุแสง -{}%", 309: "ดาเมจที่ได้รับจากธาตุมืด -{}%",
    400: "CRI Dmg สกิล 1 +{}%", 401: "CRI Dmg สกิล 2 +{}%", 402: "CRI Dmg สกิล 3 +{}%", 403: "CRI Dmg สกิล 4 +{}%", 404: "ฟื้นฟูสกิล 1 +{}%", 405: "ฟื้นฟูสกิล 2 +{}%", 406: "ฟื้นฟูสกิล 3 +{}%",
    407: "แม่นยำสกิล 1 +{}%", 408: "แม่นยำสกิล 2 +{}%", 409: "แม่นยำสกิล 3 +{}%", 410: "CRI Dmg สกิล 3/4 +{}%", 411: "CRI Dmg การโจมตีครั้งแรก +{}%" };
  const ART_SUB_EN = { 200: "ATK up by lost HP, max {}%", 201: "DEF up by lost HP, max {}%", 202: "SPD up by lost HP, max {}%", 203: "SPD +{}% while inability", 204: "ATK buff +{}%", 205: "DEF buff +{}%", 206: "SPD buff +{}%", 207: "CRI Rate buff +{}%",
    208: "Counter DMG +{}%", 209: "Co-op attack DMG +{}%", 210: "Bomb DMG +{}%", 211: "Reflect DMG +{}%", 212: "Crushing hit DMG +{}%", 213: "DMG taken while inability -{}%", 214: "CRI DMG taken -{}%", 215: "Life drain +{}%", 216: "HP on revive +{}%", 217: "ATB on revive +{}%",
    218: "Extra DMG {}% of HP", 219: "Extra DMG {}% of ATK", 220: "Extra DMG {}% of DEF", 221: "Extra DMG {}% of SPD", 222: "CRI DMG up to +{}% vs high-HP enemy", 223: "CRI DMG up to +{}% vs low-HP enemy", 224: "Single-target skill CRI DMG on own turn +{}%", 225: "Counter/Co-op DMG +{}%", 226: "ATK/DEF buff +{}%",
    300: "DMG dealt on Fire +{}%", 301: "DMG dealt on Water +{}%", 302: "DMG dealt on Wind +{}%", 303: "DMG dealt on Light +{}%", 304: "DMG dealt on Dark +{}%", 305: "DMG taken from Fire -{}%", 306: "DMG taken from Water -{}%", 307: "DMG taken from Wind -{}%", 308: "DMG taken from Light -{}%", 309: "DMG taken from Dark -{}%",
    400: "S1 CRI DMG +{}%", 401: "S2 CRI DMG +{}%", 402: "S3 CRI DMG +{}%", 403: "S4 CRI DMG +{}%", 404: "S1 Recovery +{}%", 405: "S2 Recovery +{}%", 406: "S3 Recovery +{}%", 407: "S1 Accuracy +{}%", 408: "S2 Accuracy +{}%", 409: "S3 Accuracy +{}%", 410: "S3/S4 CRI DMG +{}%", 411: "First attack CRI DMG +{}%" };
  const artTitle = (a) => (EN_UI ? (a.t === "el" ? `${EL_TH2[ART_EL[a.k]] || ""} artifact` : `${ART_ST[a.k] || ""} artifact`) : "อาร์ติแฟค" + (a.t === "el" ? "ธาตุ" + (EL_TH2[ART_EL[a.k]] || "") : "สาย" + (ART_ST[a.k] || "")));
  function gameCard(r) {
    const rs = r.rs, st = rs.st || {}, b = rs.base || {}, v = MON[r.m0 || r.m] || MON[r.m] || {};
    const two = (l, k) => `<div class="gr"><i>${l}</i><b>${b[k] || 0}</b><em>${st[k] ? "+" + st[k] : ""}</em></div>`;
    const pc = (l, k) => `<div class="gr"><i>${l}</i><b>${b[k] == null ? "+" + (st[k] || 0) : b[k] + (st[k] || 0)}%</b><em></em></div>`;
    const slot = (n, i) => `<span class="gs s${i + 1}${n ? "" : " empty"}" title="ช่อง ${i + 1}${n ? " · " + runeName(n) : " · ว่าง"}">${n ? `<img src="img/rune/${esc(n)}.webp" alt="${esc(runeName(n))}" width="40" height="40" onerror="this.remove()">` : ""}</span>`;
    const art = (a) => { const el = a.t === "el" ? ART_EL[a.k] : ""; return `<span class="ga ${a.t}" title="${artTitle(a)}">${el ? `<img src="img/el/${el}.webp" alt="" width="22" height="22">` : `<u>${esc(ART_ST[a.k] || "?")}</u>`}<small>${esc(a.main)}</small></span>`; };
    const artLine = (a) => `<p><b>${artTitle(a)}</b> (${esc(a.main)} +${a.v}): ${a.sub.map(([id, val]) => esc(((EN_UI ? ART_SUB_EN : ART_SUB)[id] || "#" + id + " {}").replace("{}", val))).join(" · ")}</p>`;
    const arts = rs.art || [];
    return `<div class="gcard">
      <div class="gc-h">${v.el ? `<img src="img/el/${esc(v.el)}.webp" alt="" width="18" height="18">` : ""}<span>Lv.${rs.lv || 40}</span><b>${esc(monName(r.m))}${r.m0 && r.m0 !== r.m ? ` <small>(${esc((EN_UI ? (MON[r.m] || {}).cen : (MON[r.m] || {}).cn) || "")})</small>` : ""}</b><span class="gstar">${"★".repeat(rs.cls || 6)}</span></div>
      <div class="gc-b"><div class="gc-l">${two("HP", "hp")}${two("ATK", "atk")}${two("DEF", "def")}${two("SPD", "spd")}<div class="gsep"></div>${pc("CRI Rate", "cr")}${pc("CRI Dmg", "cd")}${pc("ต้านทาน", "res")}${pc("แม่นยำ", "acc")}</div>
      <div class="gc-r"><div class="garts">${arts.map(art).join("")}</div><div class="gwheel">${(rs.slots || []).map(slot).join("")}<img class="gmon" src="${esc(v.img || "")}" alt="" loading="lazy"></div></div></div>
      <div class="gc-f"><b>${(rs.sets || []).map(runeSet).join(" ") || "ไม่ครบชุด"}</b><small>ช่อง 2/4/6: ${esc((rs.main || []).join(" / "))}${rs.n && rs.n < 6 ? ` · ใส่รูน ${rs.n}/6` : ""}</small></div>
      ${arts.length ? `<details class="gc-art"><summary>ออปชันอาร์ติแฟค</summary>${arts.map(artLine).join("")}</details>` : ""}</div>`;
  }


  // ---------- ▶️ คลิปสู้จริง: กดแล้วเลือกคู่ที่อยากดู (ไอคอนทีมตี ▶ ทีมรับ เรียงลงมาแบบในเกม) · วิดีโออยู่ YouTube โหลดเมื่อกดเท่านั้น ----------
  let CLIPS = [];
  const clipsFor = (t) => (CLIPS.length ? CLIPS.filter((c) => c.b === t.base && keyOf(t.side === "atk" ? c.a : c.d) === keyOf(t.m)) : []);
  const clipTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const clipIcons = (ms) => `<span class="cl-t">${ms.map((k) => `<span class="cl-m">${dimg(k, `alt="${esc(monName(k))}" title="${esc(monName(k))}" width="46" height="46" decoding="async"`)}</span>`).join("")}</span>`;
  const clipTag = (t) => { const n = clipsFor(t).length; return n ? `<span class="clip-c" data-clips="${esc(t.id)}" title="ดูคลิปสู้จริง ${n} คลิป"><img src="img/clip.svg" alt="" width="32" height="28"><b>${n}</b></span>` : ""; };
  const clipBtn = (t) => { const n = clipsFor(t).length; return n ? `<button type="button" class="clip-btn" data-clips="${esc(t.id)}"><img src="img/clip.svg" alt="" width="32" height="28"> <span>ดูคลิปสู้จริง</span> <b>${n} คลิป</b></button>` : ""; };
  function openClips(id) {
    const t = BY_ID[id], list = t && clipsFor(t); if (!list || !list.length) return;
    let el = document.getElementById("cl");
    if (!el) { el = document.createElement("div"); el.id = "cl"; el.className = "ms"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "เลือกคลิป"); document.body.appendChild(el); }
    el.innerHTML = `<div class="ms-box cl-box"><button type="button" class="ms-close" data-clclose="1" aria-label="ปิด">✕</button>
      <h2 class="cl-h">${t.side === "def" ? "คลิปตีเด็คนี้" : "คลิปทีมนี้ตี"} <small>${list.length} คลิป</small></h2><div id="clPlay"></div>
      <div class="cl-head"><span>ทีมตี</span><span>ทีมรับ</span></div>
      <div class="cl-list">${list.map((c) => `<button type="button" class="cl-row" data-clip="${esc(c.y)}" aria-label="▶ ${esc(c.a.map(monName).join(" · "))} VS ${esc(c.d.map(monName).join(" · "))}">${clipIcons(c.a)}<span class="cl-go"><i>▶</i><small>${clipTime(c.s)}</small></span>${clipIcons(c.d)}</button>`).join("")}</div></div>`;
    el.hidden = false; el.scrollTop = 0; document.body.classList.add("ms-on");
    el.querySelector(".ms-close").focus({ preventScroll: true });
    if (list.length === 1) playClip(list[0].y); // มีคลิปเดียว ไม่ต้องให้เลือก
  }
  function closeClips() { const el = document.getElementById("cl"); if (!el || el.hidden) return; el.innerHTML = ""; el.hidden = true; document.body.classList.remove("ms-on"); } // ล้างตัวเล่นทิ้ง เสียง/เน็ตหยุดทันที
  function playClip(y) {
    const box = document.getElementById("clPlay"), el = document.getElementById("cl"); if (!box || !/^[\w-]{11}$/.test(y)) return;
    box.innerHTML = `<div class="cl-v"><iframe src="https://www.youtube-nocookie.com/embed/${y}?autoplay=1&playsinline=1&rel=0" title="คลิปสู้จริง" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><a class="link-btn" data-yt="${y}" href="https://youtu.be/${y}" target="_blank" rel="noopener">เปิดใน YouTube ↗</a>`;
    el.querySelectorAll(".cl-row").forEach((r) => r.classList.toggle("on", r.dataset.clip === y)); el.scrollTop = 0;
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("[data-clips],[data-clip],[data-clclose],#cl"); if (!t) return;
    if (t.dataset.clips) { e.preventDefault(); e.stopPropagation(); openClips(t.dataset.clips); return; }
    if (t.dataset.clip) { playClip(t.dataset.clip); return; }
    if (t.dataset.clclose || (t.id === "cl" && e.target === t)) closeClips();
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeClips(); });

  function detailHTML(t) {
    const mus = musFor(t);
    const title = t.side === "atk" ? `ตีชนะทีมตั้งรับ ${mus.length} ทีม` : `ทีมตีที่ชนะเด็คนี้ ${mus.length} ทีม`;
    const all = state.more.has(t.id), shown = all ? mus : mus.slice(0, SHOW_FIRST), rest = mus.length - shown.length;
    return `<div class="det" id="det-${esc(t.id)}"><h3><img class="h3-art" src="img/art/cheer.webp" alt="" width="34" height="34">${title}</h3>${clipBtn(t)}${shown.map((x) => matchupHTML(t, x)).join("")}
      ${rest > 0 ? `<button type="button" class="more-btn" data-more="${esc(t.id)}">ดูอีก ${rest} ทีม ▾</button>` : all && mus.length > SHOW_FIRST ? `<button type="button" class="more-btn" data-less="${esc(t.id)}">ซ่อน ▴</button>` : ""}
      <div class="det-foot">${t.side === "def" ? planBtn(t) : ""}<button type="button" class="link-btn" data-share="${esc(t.id)}">🔗 คัดลอกลิงก์ทีมนี้</button></div>${monBtns(t.m)}</div>`;
  }

  // ---------- 📖 หน้ามอนแต่ละตัว: อยู่ในทีมตีไหน / เด็คป้องกันไหน / คู่หูที่ใช้บ่อย (ดูตามบ้านที่เลือกอยู่) ----------
  const monBtns = (ms) => `<span class="mon-links">${ms.filter(Boolean).map((k) => `<button type="button" class="link-btn" data-mon="${esc(k)}">📖 ${esc(monName(k))}</button>`).join("")}</span>`;
  // หน้ามอนรวมทุกบ้าน (ไม่ขึ้นกับปุ่มบ้าน 5★/4★): ทีมเดียวกันที่อยู่ทั้งสองบ้านรวมเป็นแถวเดียว ลิงก์ไปบ้านที่ใช้บ่อยกว่า
  function mergeBases(list) {
    const g = new Map();
    for (const t of list) {
      const key = [...t.m].sort().join("|"), o = g.get(key);
      if (!o) { g.set(key, { ...t, mus: [...t.mus], _n: (t.use || 0) + (t.seen || 0) }); continue; }
      o.use = (o.use || 0) + (t.use || 0); o.useW = (o.useW || 0) + (t.useW || 0); o.seen = (o.seen || 0) + (t.seen || 0); o.mus = o.mus.concat(t.mus);
      const n = (t.use || 0) + (t.seen || 0); if (n > o._n) { o.id = t.id; o.m = t.m; o._n = n; }
    }
    return [...g.values()];
  }
  function monSheetHTML(k) {
    const m = MON[k] || {};
    const atk = mergeBases((TEAMS.atk || []).filter((t) => t.m.includes(k)));
    const def = mergeBases((TEAMS.def || []).filter((t) => t.m.includes(k)));
    const aw = atk.reduce((a, t) => a + (t.useW || 0), 0), an = atk.reduce((a, t) => a + (t.use || 0), 0);
    const seen = def.reduce((a, t) => a + (t.seen || 0), 0);
    const pal = {};
    for (const t of atk) for (const o of t.m) if (o !== k) pal[o] = (pal[o] || 0) + Math.max(1, t.useW || 0);
    const pals = Object.keys(pal).sort((x, y) => pal[y] - pal[x]).slice(0, 6);
    const topA = atk.filter((t) => t.use || t.mus.length).sort((x, y) => (y.useW || 0) - (x.useW || 0) || (y.use || 0) - (x.use || 0)).slice(0, 5);
    const topD = def.slice().sort((x, y) => (y.seen || 0) - (x.seen || 0) || y.mus.length - x.mus.length).slice(0, 5);
    const row = (t, tag) => `<a class="st-deck" href="#${esc(t.id)}" data-msgo="1"><span class="mons">${t.m.map((x) => monHTML(x, "", "")).join("")}</span><span class="tag">${tag}</span></a>`;
    const star = m.s ? "★".repeat(Math.min(6, m.s)) : "";
    return `<div class="ms-box" role="document">
      <button type="button" class="ms-close" data-msclose="1" aria-label="ปิด">✕</button>
      <div class="ms-head">${dimg(k, 'alt="" width="72" height="72"')}<div><h2>${esc(monName(k))}</h2><p class="hint">${EL[m.el] ? "ธาตุ" + esc(EL[m.el][0]) : ""} ${star}${WGB ? "" : " · รวมทุกบ้าน"}</p></div></div>
      <p class="ms-rank" id="msRank"${rankLine(k) ? "" : " hidden"}>${rankLine(k)}</p>
      <div id="msx-top" class="msx"></div>
      <div class="ms-stats"><div><b>${atk.length}</b><small>ทีมตีที่มีตัวนี้</small></div><div><b>${an ? (an >= MIN_N ? Math.round((aw / an) * 100) + "%" : aw + "/" + an) : "-"}</b><small>ตีชนะรวม${an >= MIN_N ? ` (${aw}/${an})` : ""}</small></div><div><b>${def.length}</b><small>เด็คป้องกันที่มีตัวนี้</small></div></div>
      ${topA.length ? `<h3>⚔️ ทีมตีที่ใช้ตัวนี้</h3>${topA.map((t) => row(t, t.use ? `ชนะ ${t.useW || 0}/${t.use}` : `ตีได้ ${t.mus.length} ทีม`)).join("")}` : ""}
      ${topD.length ? `<h3>🛡️ เด็คป้องกันที่มีตัวนี้</h3>${topD.map((t) => row(t, t.mus.length ? `มีทีมแก้ ${t.mus.length} ทีม` : "ยังไม่มีทีมแก้")).join("")}${seen ? `<p class="hint">เจอในสงครามรวม ${seen} ครั้ง</p>` : ""}` : ""}
      ${pals.length ? `<h3>🤝 ตัวที่จับคู่ตีด้วยบ่อย</h3><div class="mons ms-pals">${pals.map((x) => `<button type="button" class="ms-pal" data-mon="${esc(x)}">${monHTML(x, "", "")}</button>`).join("")}</div>` : ""}
      ${!atk.length && !def.length ? `<p class="nodata">ยังไม่มีข้อมูลตัวนี้</p>` : ""}
      <div id="msx-bot" class="msx"></div>
      <div class="det-foot"><button type="button" class="link-btn" data-monpick="${esc(k)}">🔎 ดูทุกทีมที่มีตัวนี้</button><button type="button" class="link-btn" data-monshare="${esc(k)}">🔗 คัดลอกลิงก์</button></div>
    </div>`;
  }
  // ---------- ข้อมูลเสริมในหน้าต่างมอน: ค่าพื้นฐาน ลีดสกิล สกิล รูนที่เจอในสงคราม (data/mon/<id>.json สร้างจาก tools/build_monextra.py) ----------
  const FXL = Object.fromEntries([["atk", ["บัพตี", "b"]], ["def", ["บัพเกราะ", "b"]], ["spd", ["บัพปีก", "b"]], ["cr", ["บัพคริ", "b"]], ["imm", ["กันดีบัพ", "b"]], ["shd", ["โล่", "b"]], ["inv", ["อมตะ", "b"]], ["end", ["ไม่ตาย", "b"]], ["rec", ["ฟื้นฟูต่อเนื่อง", "b"]], ["ctr", ["สวนกลับ", "b"]], ["crr", ["กันคริ", "b"]], ["rfl", ["สะท้อนดาเมจ", "b"]], ["dfd", ["ปกป้อง", "b"]], ["sp", ["ปกป้องวิญญาณ", "b"]], ["thr", ["ล่อเป้า", "b"]], ["bdef", ["เกราะแตก", "d"]], ["batk", ["ลดตี", "d"]], ["slow", ["ช้า", "d"]], ["stun", ["สตั้น", "d"]], ["slp", ["หลับ", "d"]], ["frz", ["แช่แข็ง", "d"]], ["prv", ["ยั่วยุ", "d"]], ["sil", ["ใบ้", "d"]], ["obl", ["ลืม (ปิดพาสซีฟ)", "d"]], ["dot", ["ดอท", "d"]], ["brd", ["ตีตรา", "d"]], ["unr", ["ห้ามฮีล", "d"]], ["blk", ["ห้ามบัพ", "d"]], ["gl", ["เพิ่มเฉียด", "d"]], ["bmb", ["ระเบิด", "d"]], ["seal", ["ผนึก", "d"]], ["up", ["ดันเกจ", "n"]], ["down", ["ลดเกจ", "n"]], ["abs", ["ดูดเกจ", "n"]], ["strip", ["ลบบัพ", "n"]], ["steal", ["ขโมยบัพ", "n"]], ["heal", ["ฮีล", "n"]], ["cls", ["ล้างดีบัพ", "n"]], ["rev", ["ชุบ", "n"]], ["cdr", ["ลดคูลดาวน์", "n"]], ["cdu", ["เพิ่มคูลดาวน์ศัตรู", "n"]], ["turn", ["เทิร์นเพิ่ม", "n"]], ["ign", ["เจาะเกราะ", "n"]], ["dhp", ["ทำลาย HP", "n"]], ["anti", ["กันชุบ", "n"]]]);
  const STL = { hp: "HP", atk: "ATK", def: "DEF", spd: "SPD", cr: "CRI Rate", cd: "CRI Dmg", res: "ต้านทาน", acc: "แม่นยำ" }, STP = { cr: 1, cd: 1, res: 1, acc: 1 };
  const SETTH = { Energy: "พลัง", Guard: "พิทักษ์", Swift: "ฉับไว", Blade: "ดาบ", Rage: "โทสะ", Focus: "สมาธิ", Endure: "ทนทาน", Fatal: "พิฆาต", Despair: "สิ้นท่า", Vampire: "แวมไพร์", Violent: "ดุเดือด", Nemesis: "เนเมซิส", Will: "ปณิธาน", Shield: "เกราะ", Revenge: "โต้กลับ", Destroy: "ทำลาย", Fight: "ต่อสู้", Determination: "ฮึด", Enhance: "เพิ่มพูน", Accuracy: "แม่นยำ", Tolerance: "อดทน", Seal: "ผนึก", Intangible: "ไร้ตัวตน" };
  const MAINTH = { SPD: "SPD", "HP%": "HP%", "ATK%": "ATK%", "DEF%": "DEF%", CR: "CRI Rate", CD: "CRI Dmg", RES: "ต้านทาน", ACC: "แม่นยำ", HP: "HP", ATK: "ATK", DEF: "DEF" };
  const setTh = (t) => t.split(" + ").map((x) => SETTH[x] || x).join(" + ");
  const fmt = (k, v) => Number(v).toLocaleString() + (STP[k] ? "%" : "");
  const b64u = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  function runeLink(x) { // ลิงก์ไปหน้าตั้งเป้ารูน พร้อมเซ็ต/ค่าหลัก/SPD ที่เจอบ่อยสุด
    const r = x.rune, top = r.sets[0][0], sets = top === "ไม่ครบเซ็ต" ? [] : top.split(" + ");
    const okSlot = { 0: ["SPD", "HP%", "ATK%", "DEF%"], 1: ["CR", "CD", "HP%", "ATK%", "DEF%"], 2: ["RES", "ACC", "HP%", "ATK%", "DEF%"] };
    const mains = {}; [2, 4, 6].forEach((sl, i) => { const mm = (r.mains[i][0] || [])[0]; mains[sl] = okSlot[i].includes(mm) ? mm : "auto"; });
    const t = { spd: x.base.spd + r.st.spd[1] };
    return `rune.html#s=${b64u({ v: 1, src: "war", m: x.rc, sets, mains, t, mx: {}, inn: false, tm: "plus", anc: "none", ancSlots: [], x: {} })}`;
  }
  function msxTop(x) {
    const b = x.base; if (!b) return "";
    return `<div class="msx-base">${["hp", "atk", "def", "spd"].map((k) => `<div><small>${STL[k]}</small><b>${fmt(k, b[k])}</b></div>`).join("")}</div>
      ${x.lead ? `<p class="msx-lead">👑 ลีดสกิล: ${esc(x.lead.s)} +${x.lead.v}% <small>(${esc(x.lead.a)})</small></p>` : ""}`;
  }
  function msxBot(x, k) {
    let h = "";
    const r = x.rune;
    if (r && x.base) {
      const few = r.n < 3, rng = (key) => { const [a, m, c] = r.st[key]; return few || a === c ? `+${fmt(key, m)}` : `+${fmt(key, m)} <small>(${fmt(key, a)}–${fmt(key, c)})</small>`; };
      h += `<h3>💎 รูนที่เจอในสงคราม <small class="msx-n">จาก ${r.n} ชุดรูน${few ? " · ข้อมูลยังน้อย" : ""}</small></h3>
        <div class="msx-card"><div class="msx-row"><span>เซ็ต</span><b>${r.sets.map(([t, n]) => `${esc(setTh(t))} <small>${Math.round((100 * n) / r.n)}%</small>`).join("<br>")}</b></div>
        <div class="msx-row"><span>ช่อง 2 / 4 / 6</span><b>${r.mains.map((m) => (m[0] ? esc(MAINTH[m[0][0]] || m[0][0]) : "-")).join(" / ")}</b></div>
        <div class="msx-g">${["spd", "hp", "atk", "def", "cr", "cd", "res", "acc"].map((key) => `<div><small>${STL[key]}</small><b>${rng(key)}</b><i>รวม ${fmt(key, x.base[key] + r.st[key][1])}</i></div>`).join("")}</div>
        <p class="msx-note">ตัวเลข + = ค่าที่ได้เพิ่มจากรูนและอาร์ติแฟค (เลขสีเขียวในเกม) ค่ากลางของทุกชุด${few ? "" : " · ในวงเล็บ = ช่วงที่คนส่วนใหญ่ใช้"} · รวม = บวกค่าพื้นฐานแล้ว</p>
        ${x.rc ? `<a class="msx-btn" href="${runeLink(x)}">🎯 ตั้งเป้ารูนตัวนี้</a>` : ""}</div>`;
    } else if (x.rc) h += `<a class="msx-btn msx-btn2" href="rune.html">🎯 ไปหน้าตั้งเป้ารูน</a>`;
    if (x.sk && x.sk.length) {
      h += `<h3>📜 สกิล</h3><div class="msx-card">${x.sk.map((s, i) => `<div class="msx-sk"><span class="msx-no${s.p ? " p" : ""}">${s.p ? "P" : i + 1}</span><div><b>${esc(s.n)}</b>${s.cd ? ` <small>คูล ${s.cd}</small>` : ""}${s.p ? " <small>ติดตัว</small>" : ""}
        ${s.fx.length ? `<div class="msx-fx">${s.fx.map((c) => FXL[c] ? `<span>${FXL[c][1] !== "n" ? `<img src="img/fx/${c}.webp" alt="" width="16" height="16">` : ""}${esc(FXL[c][0])}</span>` : "").join("")}</div>` : ""}
        <p lang="en">${esc(s.d)}</p></div></div>`).join("")}<p class="msx-note">ข้อมูลสกิลจาก SWARFARM (คำอธิบายภาษาอังกฤษ)</p></div>`;
    }
    return h;
  }
  async function loadMsx(k) {
    const id = MON[k] && MON[k].id; if (!id) return;
    try {
      const x = await (await fetch(`data/mon/${id}.json?v=${window.APP_V || ""}`)).json();
      const el = document.getElementById("ms"); if (!el || el.hidden || el.dataset.k !== k) return;
      const t = document.getElementById("msx-top"), b = document.getElementById("msx-bot");
      if (t) t.innerHTML = msxTop(x); if (b) b.innerHTML = msxBot(x, k);
    } catch (e) {}
  }
  function openMon(k) {
    if (!MON[k]) return;
    let el = document.getElementById("ms");
    if (!el) { el = document.createElement("div"); el.id = "ms"; el.className = "ms"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); document.body.appendChild(el); }
    el.setAttribute("aria-label", monName(k));
    el.innerHTML = monSheetHTML(k); el.hidden = false; el.scrollTop = 0; el.dataset.k = k; loadMsx(k); loadRank();
    document.body.classList.add("ms-on");
    const c = el.querySelector(".ms-close"); if (c) c.focus({ preventScroll: true });
    track("มอน/" + (MON[k].id || k), "ดูมอน: " + monName(k));
  }
  function closeMon() { const el = document.getElementById("ms"); if (el) el.hidden = true; document.body.classList.remove("ms-on"); }
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("[data-mon],[data-msclose],[data-msgo],[data-monpick],[data-monshare],#ms");
    if (!t) return;
    if (t.dataset.mon) { e.preventDefault(); openMon(t.dataset.mon); return; }
    if (t.dataset.msclose) { closeMon(); return; }
    if (t.dataset.msgo) { closeMon(); return; } // ลิงก์ #ทีม → hashchange เปิดการ์ดเอง
    if (t.dataset.monpick) { const k = t.dataset.monpick; closeMon(); resetFilters(); state.pick = [k]; render(); renderPicker(); window.scrollTo(0, 0); return; }
    if (t.dataset.monshare) {
      const url = location.origin + location.pathname + "#mon-" + (MON[t.dataset.monshare].id || "");
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast("คัดลอกลิงก์แล้ว"), () => prompt("ลิงก์", url));
      return;
    }
    if (t.id === "ms" && e.target === t) closeMon(); // แตะพื้นหลัง
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const el = document.getElementById("ms"); if (el && !el.hidden) closeMon(); } });

  // เปอร์เซ็นต์ชนะ: โชว์เมื่อมีข้อมูลครบ MIN_N ครั้ง (น้อยกว่านั้นโชว์แค่ ชนะ/ครั้ง กันตัวเลขหลอกจากข้อมูลน้อย) · สี: เขียว ≥70% ทอง 50–69% แดง <50%
  const rateTag = (label, w, n, cls = "tag") => {
    if (n < MIN_N) return `<span class="${cls} rate few">${label} ${w}/${n} ครั้ง</span>`;
    const p = Math.round((w / n) * 100);
    return `<span class="${cls} rate ${p >= 70 ? "good" : p >= 50 ? "mid" : "bad"}">${label} ${p}% (${w}/${n})</span>`;
  };
  // ป้ายฝั่งเด็คตั้งรับ: ตีแตกกี่เด็ค (≈ ศัตรูวางกี่ใบ) + เราตีชนะกี่ % (บ้านแข็ง = ครบ MIN_N ครั้ง ชนะไม่ถึงครึ่ง)
  const seenTag = (t) => {
    if (t.side !== "def") return "";
    let h = "";
    // มาแรง = เจอรอบล่าสุดมากกว่ารอบก่อน → เปลี่ยนไอคอน 👀 เป็น 🔥 ในป้ายเดิม (ไม่เพิ่มป้าย ไม่รก)
    const eye = t.hot ? '<span class="tag seen hot" title="มาแรง: รอบล่าสุดเจอมากกว่ารอบก่อน">🔥 ' : '<span class="tag seen">👀 ';
    if (t.hit >= MIN_N) h = (t.hitW ? `${eye}ตีแตก ${t.hitW} เด็ค</span>` : "") + rateTag(t.hard ? (WGB ? "🧱 เด็คแข็ง · เราตีชนะ" : "🧱 บ้านแข็ง · เราตีชนะ") : "เราตีชนะ", t.hitW, t.hit);
    else if (t.hit) h = `${eye}ตีแตก ${t.hitW} เด็ค · ใช้ ${t.hit} ครั้ง</span>`;
    else if (t.seen) h = `${eye}เจอในสงคราม ${t.seen} ครั้ง</span>`;
    return h;
  };
  function teamHTML(t) {
    const rk = "";
    const mons = `<span class="mons">${pad3(t.m).map((k, i) => (k === null ? EMPTY_MON : monHTML(k, "", i === 0 && t.lead ? LEAD : ""))).join("")}</span>`;
    const mus = musFor(t);
    const open = state.open.has(t.id);
    if (!mus.length) {
      const msg = t.side === "def" ? "ยังไม่มีทีมแก้เด็คนี้" : "ยังไม่มีข้อมูลว่าทีมนี้ตีชนะเด็คไหน";
      return `<article class="team side-${t.side}" id="t-${esc(t.id)}">
      <button type="button" class="head" data-team="${esc(t.id)}" aria-expanded="${open}" aria-controls="det-${esc(t.id)}">${rk}${mons}${t.seen || t.hit || t.use || patchTag(t.m) ? `<span class="badges">${t.seen || t.hit ? '<span class="tag need">ยังไม่มีทีมแก้</span>' : ""}${t.side === "atk" && t.use ? rateTag("ชนะ", t.useW, t.use) : ""}${seenTag(t)}${patchTag(t.m)}</span>` : ""}</button>
      ${open ? `<div class="det" id="det-${esc(t.id)}"><p class="nodata"><img class="nd-art" src="img/art/sleep.webp" alt="" width="56" height="44">${msg} ถ้าเคยตีชนะ ส่งภาพหน้าจอมาได้เลย</p>
        <div class="det-foot">${t.side === "def" ? planBtn(t) : ""}<a class="link-btn" href="${FORM_URL}" target="_blank" rel="noopener">📤 ส่งข้อมูลทีมนี้</a><button type="button" class="link-btn" data-share="${esc(t.id)}">🔗 คัดลอกลิงก์</button></div>${monBtns(t.m)}</div>` : ""}</article>`;
    }
    let label = t.side === "atk" ? `ตีได้ ${mus.length} ทีม` : `มีทีมแก้ ${mus.length} ทีม`;
    let myBadge = "";
    if (BOX) {
      const can = t.side === "atk" ? (ownsAll(t.m) ? 1 : 0) : mus.filter((x) => ownsAll(x.atk)).length;
      if (can) myBadge = `<span class="my-sum ok">${t.side === "atk" ? "✓ คุณมีครบ" : `คุณทำได้ ${can}`}</span>`;
    }
    return `<article class="team has side-${t.side}" id="t-${esc(t.id)}">
      <button type="button" class="head" data-team="${esc(t.id)}" aria-expanded="${open}" aria-controls="det-${esc(t.id)}">${rk}${mons}
        ${previewRow(t, mus)}<span class="badges"><span class="tag">${label}</span>${t.side === "atk" && t.use ? rateTag(t.use >= MIN_N ? "ทีมนี้ชนะ" : "🏆 ชนะ", t.useW, t.use) : ""}${seenTag(t)}${myBadge}${patchTag(t.m)}</span></button>
      ${open ? detailHTML(t) : ""}</article>`;
  }

  // ค้นไม่เจอเลยทุกแท็บ: เดาว่าพิมพ์ผิดหรือพิมพ์ติดกัน → ปุ่ม "หมายถึง ...?" (เช่น ชีร่า→ซีร่า, โซเบล→โซลเบร, โอดินซิลเวีย→โอดิน ซิลเวีย)
  const lev = (a, b) => {
    if (Math.abs(a.length - b.length) > 2) return 9;
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[b.length];
  };
  function didYouMean(q) {
    const used = new Set();
    for (const m of ["atk", "def"]) for (const t of TEAMS[m] || []) t.m.forEach((k) => used.add(k));
    const full = new Set();
    for (const k of used) [monName(k), (MON[k] || {}).n, (MON[k] || {}).en, (MON[k] || {}).f].filter(Boolean).forEach((x) => full.add(norm(x)));
    nickIdx().ex.forEach((_, x) => full.add(norm(x)));
    const out = [], split = [];
    const raw = q.replace(/\s+/g, "");
    if (!/\s/.test(q)) for (let i = 2; i <= raw.length - 2; i++) { const a = raw.slice(0, i), b = raw.slice(i); if (full.has(norm(a)) && full.has(norm(b))) { split.push(a + " " + b); break; } }
    const nq = norm(q);
    if (nq.length >= 2) {
      const lim = nq.length <= 4 ? 1 : 2, best = [];
      for (const k of used) {
        const nm = [monName(k), (MON[k] || {}).n, (MON[k] || {}).en].filter(Boolean);
        let d = 9, shown = "";
        for (const x of nm) { const dx = lev(nq, norm(x)); if (dx < d) { d = dx; shown = x; } }
        if (d <= lim) best.push([d, LANG === "th" ? monName(k) : shown]);
      }
      best.sort((a, b) => a[0] - b[0]).forEach(([, x]) => { if (!out.includes(x)) out.push(x); });
    }
    return split.concat(out).slice(0, 3);
  }

  // ค้นแล้วหน้านี้ว่าง: ลองแท็บอื่นบ้านเดิม → แท็บเดิมอีกบ้าน → แท็บอื่นอีกบ้าน (ใช้ตัวกรองเดิมทั้งหมด)
  function altHit() {
    if (state.mode !== "def" && state.mode !== "atk") return null;
    const om = state.mode === "def" ? "atk" : "def", ob = state.base === "5" ? "4" : "5";
    const m0 = state.mode, b0 = state.base;
    try {
      for (const [m, b] of [[om, b0], [m0, ob], [om, ob]]) {
        state.mode = m; state.base = b;
        const n = (TEAMS[m] || []).filter((t) => baseFilter(t, false)).length;
        if (n) return { m, b, n };
      }
    } finally { state.mode = m0; state.base = b0; }
    return null;
  }

  function render() {
    document.body.classList.toggle("stats-mode", state.mode === "stats");
    if (state.mode === "stats") { renderStats(); return; }
    const all = (TEAMS[state.mode] || []).filter((t) => t.base === state.base);
    const rows = visibleTeams();
    const nData = all.filter((t) => musFor(t).length).length, nRune = all.filter((t) => musFor(t).some((x) => x.runes)).length;
    const filtered = rows.length !== all.length;
    $("#cnt").textContent = WGB ? (filtered ? `แสดง ${rows.length} จาก ` : "ทั้งหมด ") + `${all.length} ทีม · มีข้อมูล ${nData} ทีม`
      : (filtered ? `แสดง ${rows.length} จาก ` : "ทั้งหมด ") + `${all.length} ทีม (บ้าน ${state.base}★) · มีข้อมูล ${nData} ทีม (มีรูน ${nRune})`;
    LIST_ROWS = rows; LIST_N = Math.min(CHUNK, rows.length);
    const alt = !rows.length && state.q ? altHit() : null; // หน้านี้ไม่เจอ แต่แท็บ/บ้านอื่นเจอ → ปุ่มพาไปเลย
    $("#list").innerHTML = rows.slice(0, LIST_N).map(teamHTML).join("") + sentinel() || '<div class="empty"><img class="empty-art" src="img/art/search.webp" alt="" width="110" height="110"><br>' + (alt ? `<button type="button" class="alt-btn" data-am="${alt.m}" data-ab="${alt.b}">${WGB ? `เจอใน${alt.m === "atk" ? "ทีมตีของเรา" : "เด็คตั้งรับ"} ${alt.n} ทีม · กดดู` : `เจอใน${alt.m === "atk" ? "ทีมโจมตี" : "ทีมตั้งรับ"} บ้าน ${alt.b}★ ${alt.n} ทีม · กดดู`}</button>` : (QT.get(state.q) || []).length > 1 ? 'ไม่มีทีมที่มีครบทุกตัวที่พิมพ์ ลองลบออกทีละตัว' : 'ไม่พบทีมที่ตรงกับตัวกรอง ลองล้างช่องค้นหา ตัวที่เลือก หรือเลือกธาตุอื่น') + (!alt && state.q ? ((s) => s.length ? `<div class="dym">${LANG === "th" ? "หมายถึง" : "Did you mean"} ${s.map((x) => `<button type="button" class="alt-btn dym-b" data-sq="${esc(x)}">${esc(x)}</button>`).join(" ")} ${LANG === "th" ? "ใช่ไหม?" : "?"}</div>` : "")(didYouMean(state.q)) : "") + (LANG === "th" && state.q ? '<br><a href="guide.html#nick">ดูชื่อเล่นมอนที่พิมพ์ค้นหาได้</a>' : "") + '</div>';
    watchMore();
    renderChips();
    const done = $("#pickDone");
    done.textContent = `ดูผลลัพธ์ (${rows.length} ทีม)`;
    trackSearch(rows);
  }

  // วาดการ์ดทีละชุด: ทีแรกแค่ CHUNK ใบ ที่เหลือวาดเพิ่มเมื่อเลื่อนใกล้ท้ายรายการ (สลับแท็บ/กรองแล้วไม่ค้าง)
  const CHUNK = /[?&]audit=1/.test(location.search) ? 1e9 : 30; // ตอนตรวจ (audit) วาดครบทุกใบ
  let LIST_ROWS = [], LIST_N = 0, listIO = null;
  const sentinel = () => (LIST_N < LIST_ROWS.length ? '<div id="listMore" class="list-more" aria-hidden="true"></div>' : "");
  function appendMore(upto) {
    const end = Math.min(LIST_ROWS.length, Math.max(LIST_N + CHUNK, upto || 0));
    if (end <= LIST_N) return;
    const html = LIST_ROWS.slice(LIST_N, end).map(teamHTML).join("");
    LIST_N = end;
    const s = $("#listMore");
    if (s) { s.insertAdjacentHTML("beforebegin", html); if (LIST_N >= LIST_ROWS.length) s.remove(); else watchMore(); }
  }
  function watchMore() {
    const s = $("#listMore"); if (!s) return;
    if (!("IntersectionObserver" in window)) { appendMore(LIST_ROWS.length); return; }
    if (!listIO) listIO = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) appendMore(); }, { rootMargin: "1500px 0px" });
    listIO.disconnect(); listIO.observe(s);
  }
  // ให้การ์ดทีม id นี้อยู่ในหน้าแล้ว (ใช้ตอนเปิดจากลิงก์แชร์)
  function ensureRendered(id) {
    const i = LIST_ROWS.findIndex((t) => t.id === id);
    if (i >= LIST_N) appendMore(i + 1);
  }

  // นับคำค้นเฉพาะคำที่พิมพ์จบแล้ว: ส่งตอนออกจากช่องค้นหา / กด Enter / กดเปิดเด็ค / ปิดหรือสลับแอป / หยุดพิมพ์ 5 วินาที
  let lastQ = "", searchT, pendQ = null;
  function flushSearch() {
    clearTimeout(searchT);
    if (!pendQ) return;
    const p = pendQ; pendQ = null;
    if (p.q.length < 2 || p.q === lastQ) return;
    lastQ = p.q; track(`ค้นหา/${p.mode}/${p.hit ? "เจอ" : "ไม่เจอ"}/${p.q}`);
  }
  function trackSearch(rows) {
    clearTimeout(searchT);
    const q = state.q;
    if (!q) { pendQ = null; return; }
    pendQ = { q, mode: state.mode, hit: rows.some((t) => musFor(t).length) };
    searchT = setTimeout(flushSearch, 5000);
  }


  /* ---------- หน้าสถิติ ---------- */
  // อันดับมอนยอดนิยม 100 อันดับ: รวมบันทึกไฟต์ของกิลด์เรา ทั้งสงครามยึดครองและข้ามพิภพ (โหลดตอนเปิดแท็บสถิติครั้งแรก)
  const RK = { side: "atk", rows: null, busy: false, from: "", to: "" };
  async function loadRank() {
    if (RK.rows || RK.busy) return;
    RK.busy = true;
    const v = "?v=" + (window.APP_V || "");
    const get = (u) => fetch(u + v, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : { rows: [] })).catch(() => ({ rows: [] }));
    const [a, b] = await Promise.all([get("data/history.json"), get("data/wgb/history.json")]);
    RK.rows = [...(a.rows || []), ...(b.rows || [])];
    const ds = RK.rows.map((r) => r[0]).filter(Boolean).sort();
    RK.from = ds[0] || ""; RK.to = ds[ds.length - 1] || "";
    RK.busy = false; RK.cache = null;
    if (state.mode === "stats") renderStats();
    const ms = document.getElementById("ms"), r = document.getElementById("msRank");
    if (ms && !ms.hidden && r) { r.innerHTML = rankLine(ms.dataset.k); r.hidden = !r.innerHTML; }
  }
  function rankList(side) {
    if (RK.cache && RK.cache[side]) return RK.cache[side];
    const byId = build.byId || {}, c = new Map();
    for (const r of RK.rows || []) {
      const ks = new Set((side === "atk" ? r[3] : r[4]).map((i) => byId[i]).filter(Boolean)); // ตัวเดียวกันในไฟต์เดียว นับครั้งเดียว
      for (const k of ks) { const o = c.get(k) || { k, n: 0, w: 0 }; o.n++; o.w += r[5] ? 1 : 0; c.set(k, o); }
    }
    const out = [...c.values()].sort((a, b) => b.n - a.n || b.w - a.w || monName(a.k).localeCompare(monName(b.k), "th")).slice(0, 100);
    if (RK.rows) (RK.cache = RK.cache || {})[side] = out;
    return out;
  }
  // บรรทัดอันดับในหน้าต่างมอน (เฉพาะตัวที่ติด 100 อันดับ)
  function rankLine(k) {
    if (!RK.rows) return "";
    const a = rankList("atk").findIndex((o) => o.k === k), d = rankList("def").findIndex((o) => o.k === k), out = [];
    if (a >= 0) { const o = rankList("atk")[a]; out.push(`<span>⚔️ อันดับ ${a + 1} ฝั่งโจมตี · ใช้ ${o.n} ไฟต์ · ชนะ ${Math.round((o.w / o.n) * 100)}%</span>`); }
    if (d >= 0) { const o = rankList("def")[d]; out.push(`<span>🛡️ อันดับ ${d + 1} ในเด็คตั้งรับ · เจอ ${o.n} ไฟต์</span>`); }
    return out.length ? `🏆 ${out.join("")}` : "";
  }
  function rankHTML() {
    if (!RK.rows) { loadRank(); return '<h2 class="sec">🏆 มอนยอดนิยม 100 อันดับ <small class="rk-all">รวมทุกบ้าน</small></h2><p class="hint">⏳ กำลังโหลด…</p>'; }
    const list = rankList(RK.side), max = list.length ? list[0].n : 1;
    const lab = (o) => RK.side === "atk" ? `ใช้ ${o.n} ไฟต์ · ชนะ ${Math.round((o.w / o.n) * 100)}%` : `เจอ ${o.n} ไฟต์ · ตีแตก ${Math.round((o.w / o.n) * 100)}%`;
    const rows = list.map((o, i) => `<button type="button" class="st-bar rk-row" data-mon="${esc(o.k)}"><span class="rk-n">${i + 1}</span>${monHTML(o.k)}<span class="rk-mid"><span class="st-track"><span style="width:${Math.max(6, (o.n / max) * 100)}%"></span></span><small>${lab(o)}</small></span><span class="rk-go" aria-hidden="true">›</span></button>`).join("");
    return `<h2 class="sec">🏆 มอนยอดนิยม 100 อันดับ <small class="rk-all">รวมทุกบ้าน</small></h2>
      <div class="seg rk-seg" role="group"><button type="button" data-rk="atk" aria-pressed="${RK.side === "atk"}">⚔️ ใช้โจมตี</button><button type="button" data-rk="def" aria-pressed="${RK.side === "def"}">🛡️ เจอในตั้งรับ</button></div>
      <p class="hint">${RK.side === "atk" ? "มอนที่กิลด์เราใช้ตีบ่อยที่สุด" : "มอนในเด็คศัตรูที่กิลด์เราเจอบ่อยที่สุด"} · รวมสงครามยึดครองและข้ามพิภพ ${(RK.rows.length).toLocaleString("th-TH")} ไฟต์ (${RK.from ? thDate(RK.from) : "-"} – ${RK.to ? thDate(RK.to) : "-"}) · นับจากข้อมูลกิลด์เรา ไม่ใช่ทั้งเซิร์ฟเวอร์</p>
      <div class="st-list rk-box" id="rkBox" tabindex="0">${rows}</div>
      ${list.length > 10 ? `<p class="hint rk-tip">↕️ เลื่อนในกรอบเพื่อดูอันดับ 11–${list.length}</p>` : ""}`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-rk]"); if (!b || RK.side === b.dataset.rk) return;
    RK.side = b.dataset.rk; track("สถิติ/มอนยอดนิยม/" + (RK.side === "atk" ? "โจมตี" : "ตั้งรับ"));
    const y = window.scrollY; renderStats(); window.scrollTo(0, y);
  });
  function renderStats() {
    const BL = WGB ? "" : ` บ้าน ${state.base}★`; // ข้ามพิภพไม่มีบ้าน
    const defs = TEAMS.def.filter((t) => t.mus.length), atks = TEAMS.atk.filter((t) => t.mus.length);
    const latest = MUS.reduce((d, x) => ((x.date || "") > d ? x.date : d), "");
    const oldN = MUS.filter((x) => isOld(x.date)).length;
    $("#cnt").textContent = `สรุปจากข้อมูลทีมตีชนะ ${MUS.length} คู่`;
    const box = (n, l) => `<div class="st-box"><b>${n}</b><span>${l}</span></div>`;
    // เด็คที่มีทีมแก้มากสุด
    const most = [...defs].sort((a, b) => b.mus.length - a.mus.length || (a.rank ?? 1e9) - (b.rank ?? 1e9)).slice(0, 5);
    const decks = most.map((t) => `<a class="st-deck" href="#${esc(t.id)}"><span class="mons">${t.m.map((k, i) => monHTML(k, "", i === 0 && t.lead ? LEAD : "")).join("")}</span><span class="tag">${t.mus.length} ทีมแก้</span></a>`).join("");
    // เด็คที่ยังไม่มีทีมแก้ ย้ายไปอยู่ในสถิติส่วนตัว (stats.html) แล้ว
    // ข้อมูลตามปี
    const yrs = {};
    MUS.forEach((x) => { const y = x.date ? String(Number(x.date.slice(0, 4)) + 543) : "ไม่ระบุ"; yrs[y] = (yrs[y] || 0) + 1; });
    const ymax = Math.max(1, ...Object.values(yrs));
    const years = Object.entries(yrs).sort((a, b) => a[0].localeCompare(b[0])).map(([y, n]) => `<div class="st-bar"><span class="st-y">${y === "ไม่ระบุ" ? y : "พ.ศ. " + y}</span><span class="st-track"><span style="width:${Math.max(8, (n / ymax) * 100)}%"></span></span><b>${n}</b></div>`).join("");
    const deckRow = (t, tag) => `<a class="st-deck" href="#${esc(t.id)}"><span class="mons">${t.m.map((k, i) => monHTML(k, "", i === 0 && t.lead ? LEAD : "")).join("")}</span><span class="tag">${tag}</span></a>`;
    const pct = (w, n) => Math.round((w / n) * 100);
    const topSeen = TEAMS.def.filter((t) => t.base === state.base && t.hit).sort((a, b) => b.hitW - a.hitW || b.hit - a.hit).slice(0, 10)
      .map((t) => deckRow(t, `ตีแตก ${t.hitW} · ใช้ ${t.hit} ครั้ง${t.hit >= MIN_N ? ` · ${pct(t.hitW, t.hit)}%` : ""}${t.mus.length ? "" : " · ยังไม่มีทีมแก้"}`)).join("");
    const hardHTML = TEAMS.def.filter((t) => t.base === state.base && t.hard).sort((a, b) => a.hitW / a.hit - b.hitW / b.hit).map((t) => deckRow(t, `เราตีชนะ ${pct(t.hitW, t.hit)}% (${t.hitW}/${t.hit})`)).join("");
    const trustHTML = TEAMS.atk.filter((t) => t.base === state.base && t.use >= MIN_N && t.useW / t.use >= 0.7).sort((a, b) => b.useW / b.use - a.useW / a.use || b.use - a.use).slice(0, 10)
      .map((t) => deckRow(t, `ชนะ ${pct(t.useW, t.use)}% (${t.useW}/${t.use})`)).join("");
    // สรุปรายรอบของกิลด์ไม่แสดงบนเว็บ (สถิติส่วนตัว อยู่ใน tools/round_stats.json)
    $("#list").innerHTML = `
      ${topSeen ? `<h2 class="sec">เด็คที่ศัตรูวางบ่อยที่สุด${BL} (${RECENT_DAYS} วันล่าสุด)</h2><div class="st-list">${topSeen}</div>` : ""}
      ${trustHTML ? `<h2 class="sec">ทีมตีที่ไว้ใจได้${BL} (ใช้ตี ${MIN_N} ครั้งขึ้นไป ชนะ 70% ขึ้นไป)</h2><div class="st-list">${trustHTML}</div>` : ""}
      ${hardHTML ? `<h2 class="sec">🧱 ${WGB ? "เด็คแข็ง" : "บ้านแข็ง" + BL} (โดนตี 5 ครั้งขึ้นไป ชนะไม่ถึงครึ่ง)</h2><div class="st-list">${hardHTML}</div>` : ""}
      <h2 class="sec">ข้อมูลทีมแก้</h2>
      <div class="st-grid">${box(MUS.length, "คู่ทีมตีชนะ")}${box(defs.length, "เด็คตั้งรับที่มีทีมแก้")}${box(build.nRows || 0, "ไฟต์ที่บันทึกไว้")}${box(latest ? thDate(latest) : "-", "ข้อมูลล่าสุดตีเมื่อ")}</div>
      ${rankHTML()}
      <h2 class="sec">เด็คตั้งรับที่มีทีมแก้มากที่สุด</h2><div class="st-list">${decks}</div>
      ${WGB ? "" : `<h2 class="sec">มอนในเว็บแยกตามดาวโดยกำเนิด</h2>
      <div class="st-grid">${[5, 4, 3, 2, 1].map((n) => { const c = Object.values(MON).filter((v) => v.s === n).length; return c ? `<div class="st-box"><b>${c}</b><span>${n}★ โดยกำเนิด</span></div>` : ""; }).join("")}</div>
      <p class="hint">บ้าน 4★ = ฐานที่เกมกำหนดให้วางได้เฉพาะมอนไม่เกิน 4 ดาว (ข้อมูลจาก SWEX ใช้ประเภทฐานจริงจากเกม)</p>
      <h2 class="sec">จำนวนข้อมูลตามปีที่ตี</h2><div class="st-list">${years}</div>`}
      <p class="hint">${oldN ? `มี ${oldN} คู่ที่ตีไว้นานกว่า 1 ปี จะขึ้นป้าย "ข้อมูลเก่า" เพราะเกมอาจปรับสมดุลไปแล้ว · ` : ""}นับเฉพาะเกมที่ตีชนะ ไม่ใช่อัตราชนะ · ทีมตีทั้งหมด ${atks.length} ทีม</p>
      <a class="results-btn" href="${FORM_URL}" target="_blank" rel="noopener">📤 ช่วยส่งข้อมูลเพิ่ม</a>`;
  }

  // วาดใหม่เฉพาะการ์ดทีมเดียว ไม่แตะการ์ดอื่น (รูปรูนที่เปิดค้างไว้จะไม่กระพริบ)
  function rerenderTeam(id) {
    const t = BY_ID[id], el = document.getElementById("t-" + id);
    if (!t || !el) return; // การ์ดยังไม่ได้วาด (อยู่ช่วงล่าง) ไม่ต้องทำอะไร
    const focusedTeam = document.activeElement && document.activeElement.closest && document.activeElement.closest(".team") === el;
    const focusSel = focusedTeam && document.activeElement.dataset.runes ? `[data-runes="${CSS.escape(document.activeElement.dataset.runes)}"]` : "button.head";
    const tpl = document.createElement("template");
    tpl.innerHTML = teamHTML(t).trim();
    el.replaceWith(tpl.content.firstElementChild);
    if (focusedTeam) { const f = document.getElementById("t-" + id).querySelector(focusSel); if (f) f.focus({ preventScroll: true }); }
  }

  function renderChips() {
    $("#chips").innerHTML = state.pick.map((k) => `<span class="chip">${esc(monName(k))}<button type="button" data-unpick="${esc(k)}" aria-label="เอา ${esc(monName(k))} ออก">×</button></span>`).join("")
      + (state.pick.length ? '<button type="button" class="link-btn" data-unpick="*">ล้างทั้งหมด</button>' + monBtns(state.pick) : "");
    $("#pickCount").textContent = state.pick.length ? `(${state.pick.length}/${MAX_PICK})` : "";
  }

  let pickOrder = [];
  function pickCandidates() {
    if (!state.pick.length) {
      // เฉพาะมอนที่มีในแท็บ/บ้านปัจจุบัน เรียงตามจำนวนทีมที่ใช้ (ใช้บ่อยอยู่บนสุด)
      const f = {};
      for (const t of (TEAMS[state.mode] || [])) if (baseFilter(t, true)) t.m.forEach((k) => (f[k] = (f[k] || 0) + 1));
      return pickOrder.filter((k) => f[k]).sort((x, y) => f[y] - f[x]);
    }
    // เฉพาะตัวที่เคยอยู่ทีมเดียวกับทุกตัวที่เลือก (ในแท็บปัจจุบัน และตามตัวกรองอื่น)
    const co = new Set();
    for (const t of (TEAMS[state.mode] || [])) {
      if (!baseFilter(t, true)) continue;
      if (state.pick.every((k) => t.m.includes(k))) t.m.forEach((k) => co.add(k));
    }
    return [...state.pick, ...pickOrder.filter((k) => co.has(k) && !state.pick.includes(k))];
  }
  function renderPicker() {
    if ($("#picker").hidden) return; // แผงเลือกไอคอนปิดอยู่ ไม่ต้องวาด (วาดตอนเปิด) ประหยัดตอนสลับแท็บ
    const pq = state.pq, pel = state.pel;
    const list = pickCandidates().filter((k) => state.pick.includes(k) || ((!pq || monMatch(k, pq)) && (!pel || (MON[k] && MON[k].el === pel))));
    $("#pickGrid").innerHTML = list
      .map((k) => `<button type="button" data-pick="${esc(k)}" aria-pressed="${state.pick.includes(k)}" style="--c:${monColor(k)}">${dimg(k, 'alt="" width="44" height="44" loading="lazy" decoding="async"')}${esc(monName(k))}</button>`)
      .join("") || '<div class="hint">ไม่พบมอนที่ตรงกับตัวกรอง</div>';
    $("#pickHint").textContent = state.pick.length
      ? `แสดงเฉพาะตัวที่เคยอยู่ทีมเดียวกับ ${state.pick.map(monName).join(" + ")} (${list.length - state.pick.length} ตัว)`
      : "เลือกได้สูงสุด 3 ตัว เลือกแล้วไอคอนจะเหลือเฉพาะตัวที่เคยอยู่ทีมเดียวกัน";
  }

  /* ---------- actions ---------- */
  function setPressed(sel, attr, val) {
    document.querySelectorAll(sel).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[attr] === val)));
  }
  function setBase(b) {
    state.base = b === "4" ? "4" : "5"; setPressed("#baseSeg button", "b", state.base);
    try { if (!WGB) localStorage.setItem("base.v1", state.base); } catch (e) {}
    syncStar();
  }
  // ปุ่ม "ทีมตี 5★/4★ ลงไป" โชว์เฉพาะแท็บทีมโจมตี
  // บ้าน 4★ ทีมตีเป็นมอนไม่เกิน 4★ อยู่แล้ว (เช็กกับบันทึก 586 ไฟต์) → ไม่ต้องมีตัวกรองดาว
  function syncStar() { const s = $("#starSeg"); if (!s) return; const on = state.mode === "atk" && state.base !== "4"; s.hidden = !on; const d = s.previousElementSibling; if (d && d.classList.contains("divider")) d.hidden = !on; }
  function setMode(m) { state.mode = m; setPressed("#tabs button", "m", m); syncStar(); }

  function toast(msg) {
    const t = $("#toast");
    const bar = document.getElementById("planBar"); // ถ้ามีแถบแผนตีอยู่ล่างจอ ยกข้อความขึ้นเหนือแถบ ไม่ให้ถูกบัง
    t.style.bottom = bar ? `${bar.offsetHeight + 18}px` : "";
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2400);
  }

  async function share(id) {
    const url = location.origin + location.pathname + "#" + id;
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch (e) {
      const i = document.createElement("textarea");
      i.value = url; i.setAttribute("readonly", ""); i.style.position = "fixed"; i.style.opacity = "0";
      document.body.appendChild(i); i.select();
      try { ok = document.execCommand("copy"); } catch (e2) {}
      i.remove();
    }
    toast(ok ? "คัดลอกลิงก์แล้ว ส่งในไลน์ได้เลย" : url);
  }

  // ---------- 📅 ตัวกรองช่วงเวลา: เดือนไหนปีไหน ถึง เดือนไหนปีไหน ----------
  const addMonth = (ym, n) => { const t = +ym.slice(0, 4) * 12 + +ym.slice(5) - 1 + n; return Math.floor(t / 12) + "-" + String((t % 12) + 1).padStart(2, "0"); };
  const rngText = () => (!state.from && !state.to ? "ทุกช่วงเวลา" : state.from === state.to ? seasonOf(state.from) : `${seasonOf(state.from)} – ${seasonOf(state.to)}`);
  function rngBuild() {
    const y0 = +MONTHS[0].slice(0, 4), y1 = +MONTHS[MONTHS.length - 1].slice(0, 4), ys = []; for (let y = y1; y >= y0; y--) ys.push(y);
    const mo = TH_M.map((m, i) => `<option value="${String(i + 1).padStart(2, "0")}">${m}</option>`).join(""), yo = ys.map((y) => `<option value="${y}">พ.ศ. ${y + 543}</option>`).join("");
    const row = (l, k, aria) => `<div class="rng-row"><span>${l}</span><select data-rs="${k}m" aria-label="${aria} เดือน">${mo}</select><select data-rs="${k}y" aria-label="${aria} ปี">${yo}</select></div>`;
    $("#rng").innerHTML = `<div class="rng-q">${[["all", "ทั้งหมด"], ["1", "เดือนล่าสุด"], ["3", "3 เดือนล่าสุด"], ["6", "6 เดือนล่าสุด"], ["year", "ปีล่าสุด"]].map(([k, l]) => `<button type="button" data-rq="${k}" aria-pressed="false">${l}</button>`).join("")}</div>
      <div class="rng-rows">${row("ตั้งแต่", "f", "ตั้งแต่")}${row("ถึง", "t", "ถึง")}</div>`;
    rngSync();
  }
  function rngSync() {
    if (!MONTHS.length || !$("#rng").firstChild) return;
    const min = MONTHS[0], max = MONTHS[MONTHS.length - 1], a = state.from || min, b = state.to || max, on = !!(state.from || state.to);
    for (const [k, v] of [["fm", a.slice(5)], ["fy", a.slice(0, 4)], ["tm", b.slice(5)], ["ty", b.slice(0, 4)]]) $("#rng [data-rs=" + k + "]").value = v;
    const q = !on ? "all" : b === max ? (a === max ? "1" : a === addMonth(max, -2) ? "3" : a === addMonth(max, -5) ? "6" : a === max.slice(0, 4) + "-01" ? "year" : "") : "";
    setPressed("#rng [data-rq]", "rq", q);
    $("#rngBtn span").textContent = rngText(); $("#rngBtn").classList.toggle("on", on);
  }
  function setRange(a, b) {
    if (a && a <= MONTHS[0] && b >= MONTHS[MONTHS.length - 1]) a = b = ""; // ครอบทุกข้อมูล = ไม่ต้องกรอง
    state.from = a; state.to = b; rngSync(); render(); renderPicker();
    if (window.CNT) { const k = cntKey("ตัวกรอง/ช่วงเวลา/" + rngText()); window.CNT(k, k.replace(/\//g, " · "), false); }
  }

  function resetFilters() {
    Object.assign(state, { q: "", el: "", data: "", from: "", to: "", pick: [], pq: "", pel: "" });
    $("#q").value = ""; $("#pq").value = ""; rngSync();
    setPressed("#els button", "el", ""); setPressed("#pels button", "el", ""); setPressed("#dataSeg button", "d", "");
  }

  // ลิงก์เก่า: เด็คที่มีร่างคอลแลบ (เลข id เปลี่ยนหลังรวมร่าง) / การ์ดที่ถูกรวมเข้ากับการ์ดอื่น
  // ลิงก์เก่าจากตอนที่ยังใช้รายการอันดับภายนอก (ลบไปแล้ว 31 ธ.ค. 69) → id ใหม่ของการ์ดเดียวกัน
  const OLD_R = {"atk-r1":"atk-x-m1","atk-r11":"atk-x-m8-b4","atk-r11-b5":"atk-x-m8","atk-r12":"atk-x-m35","atk-r12-b5":"atk-x-m35-b5","atk-r14":"atk-x-m17","atk-r15":"atk-x-m564","atk-r16":"atk-x-m62","atk-r17":"atk-x-m76","atk-r19":"atk-x-m112","atk-r2":"atk-x-m42","atk-r23":"atk-x-m24","atk-r24":"atk-x-m131","atk-r26":"atk-x-m38","atk-r27":"atk-x-m66","atk-r28-b5":"atk-x-m462","atk-r3":"atk-x-m149","atk-r30":"atk-x-m320","atk-r30-b5":"atk-x-m320-b5","atk-r31":"atk-x-m78","atk-r33-b5":"atk-x-h5-16214-25411-11533-15713-23712-31311","atk-r38":"atk-x-m53","atk-r38-b5":"atk-x-m53-b5","atk-r4":"atk-x-m16","atk-r40":"atk-x-m211","atk-r41":"atk-x-h4-23915-13413-32613-22415-22413-13231","atk-r41-b5":"atk-x-h4-23915-13413-32613-22415-22413-13231-b5","atk-r45":"atk-x-m30","atk-r47":"atk-x-m240","atk-r49":"atk-x-m124","atk-r5":"atk-x-m206","atk-r5-b5":"atk-x-m206-b5","atk-r50":"atk-x-m147","atk-r51":"atk-x-m334","atk-r51-b5":"atk-x-m334-b5","atk-r52-b5":"atk-x-h5-22015-21912-21413-19314-14712-25213","atk-r54":"atk-x-m88","atk-r54-b5":"atk-x-m88-b5","atk-r56":"atk-x-m228","atk-r56-b4":"atk-x-m228-b4","atk-r57":"atk-x-m61","atk-r58":"atk-x-m199","atk-r59":"atk-x-h4-29715-14034-14711-29715-27011-27014","atk-r59-b5":"atk-x-h4-29715-14034-14711-29715-27011-27014-b5","atk-r6":"atk-x-m242","atk-r60":"atk-x-m27","atk-r60-b5":"atk-x-m27-b5","atk-r61":"atk-x-m109","atk-r62":"atk-x-m95","atk-r63":"atk-x-m394","atk-r7":"atk-x-m288","atk-r70":"atk-x-m350","atk-r71":"atk-x-m157","atk-r74":"atk-x-m4-b4","atk-r74-b5":"atk-x-m4","atk-r76":"atk-x-h5-22611-21211-25611-21813-26812-25911","atk-r8":"atk-x-m77","atk-r80":"atk-x-h5-27113-26112-26113-21814-32611-25613","atk-r84":"atk-x-m59","atk-r84-b5":"atk-x-m59-b5","atk-r87":"atk-x-m57","atk-r87-b5":"atk-x-m57-b5","atk-r9":"atk-x-m40","atk-r90":"atk-x-m226","atk-r92":"atk-x-m332","atk-r93":"atk-x-h4-16214-16315-25411-22712-20714-19615","atk-r97":"atk-x-m51","def-r1":"def-x-m17","def-r1-b5":"def-x-m17-b5","def-r10":"def-x-h4-19612-18011-28514-18311-31412-18813","def-r100":"def-x-m56","def-r13":"def-x-h4-22712-19615-18311-21313-14034-22911","def-r14":"def-x-m41","def-r16":"def-x-m448","def-r17":"def-x-m26","def-r19":"def-x-m11","def-r2":"def-x-m37","def-r20":"def-x-m146","def-r21":"def-x-m150","def-r22":"def-x-m576","def-r23":"def-x-h5-28012-14512-32413-24511-23513-21112","def-r24":"def-x-m441","def-r27":"def-x-m142","def-r28":"def-x-m249","def-r3":"def-x-m572","def-r30":"def-x-m50","def-r31":"def-x-m332","def-r34":"def-x-m2","def-r35":"def-x-m219","def-r37":"def-x-m169","def-r4":"def-x-m494","def-r40":"def-x-m383","def-r42":"def-x-m316","def-r43":"def-x-m248","def-r47":"def-x-m317","def-r49":"def-x-m78","def-r5":"def-x-m166","def-r50":"def-x-m503","def-r51":"def-x-h4-23915-32613-13911-22015-21912-21413","def-r52":"def-s11","def-r53":"def-s1","def-r54":"def-x-h5-18311-26113-13515-20412-20511-22613","def-r55":"def-x-m504","def-r56":"def-x-m495","def-r57":"def-x-h5-22015-21912-20511-21213-18611-16612","def-r58":"def-x-m1","def-r59":"def-x-m216","def-r6":"def-x-h5-32413-21012-34612-20115-21112-32913","def-r60":"def-x-m217-b4","def-r60-b5":"def-x-m217","def-r61":"def-x-m321","def-r62":"def-x-m338","def-r64":"def-x-m18","def-r68":"def-x-h5-28013-23711-25613-13912-23513-19211","def-r69":"def-x-m165","def-r7":"def-x-m211","def-r70-b5":"def-x-m218","def-r72":"def-x-m203","def-r73":"def-x-m323","def-r74":"def-x-h5-19611-14031-25114-17411-25913-14612","def-r75":"def-x-m306","def-r76":"def-x-m158","def-r79":"def-x-h4-14015-28515-25114-18311-19613-14034","def-r8":"def-x-m171","def-r8-b5":"def-x-m171-b5","def-r80":"def-x-m20","def-r81":"def-x-m447","def-r82":"def-x-m239","def-r83":"def-x-m354","def-r84":"def-x-h4-20113-20835-18311-31412-10635","def-r85":"def-x-h5-18311-29711-26811-29812-16811-28613","def-r87":"def-x-m387","def-r89":"def-x-h5-29111-35015-25913-24511-23513-19212","def-r9":"def-x-m379","def-r92":"def-x-m145","def-r94":"def-x-m373","def-r96":"def-x-m416"};
  function oldId(id) {
    if (OLD_R[id]) return OLD_R[id];
    let m = id.match(/^(atk|def)-x-(.+)$/);
    if (m && MU_ALIAS[m[2]]) return `${m[1]}-x-${MU_ALIAS[m[2]]}`;
    if (m && /^h\d-[\d-]+$/.test(m[2])) return `${m[1]}-x-` + m[2].replace(/\d{5,}/g, (n) => ID_ALIAS[n] || n);
    m = id.match(/^(atk|def)-h(\d)-([\d-]+)$/);
    if (m) return `${m[1]}-h${m[2]}-` + m[3].split("-").map((n) => ID_ALIAS[n] || n).sort().join("-");
    return "";
  }
  function openFromHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (/^mon-\d+$/.test(id)) { const k = build.byId && build.byId[id.slice(4)]; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} if (k) openMon(k); return; }
    if (id === "stats") { setMode("stats"); render(); window.scrollTo(0, 0); try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} return; }
    const t = BY_ID[id] || BY_ID[oldId(id)];
    if (!t) return;
    setMode(t.side); resetFilters(); setBase(t.base);
    state.open.add(t.id);
    render(); renderPicker(); ensureRendered(t.id);
    // เปิดจากลิงก์แล้วลบ #... ออกจากที่อยู่ เพื่อให้กดรีเฟรชแล้วกลับไปหน้าแรกตามปกติ
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    const el = document.getElementById("t-" + id);
    if (el) {
      el.scrollIntoView({ block: "start" });
      el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
    }
  }

  function elChips(sel, onPick) {
    const box = $(sel);
    box.innerHTML = [["", "ทั้งหมด"], ...Object.entries(EL).map(([k, v]) => [k, v[0]])]
      .map(([k, l]) => `<button type="button" data-el="${k}" aria-pressed="${k === ""}">${k ? `<img src="img/el/${k}.webp" alt="" width="22" height="22">` : ""}${l}</button>`).join("");
    box.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      setPressed(sel + " button", "el", b.dataset.el); onPick(b.dataset.el);
    });
  }

  function openLightbox(src, alt) {
    const lb = $("#lb"), img = lb.querySelector("img");
    img.src = src; img.alt = alt; lb.classList.remove("zoom"); lb.hidden = false;
    lb.querySelector(".lb-close").focus();
  }
  function closeLightbox() { const lb = $("#lb"); lb.hidden = true; lb.classList.remove("zoom"); }

  function bind() {
    setBase(state.base);
    elChips("#els", (v) => { state.el = v; render(); renderPicker(); });
    elChips("#pels", (v) => { state.pel = v; renderPicker(); });
    $("#tabs").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      setMode(b.dataset.m); render(); if (state.mode !== "stats") renderPicker();
      if (state.mode === "stats") track("ดูหน้าสถิติ");
    });
    $("#list").addEventListener("click", (e) => {
      const a = e.target.closest(".alt-btn"); if (!a) return;
      if (a.dataset.sq) { $("#q").value = a.dataset.sq; state.q = a.dataset.sq.trim().toLowerCase(); render(); renderPicker(); track("ค้นหา/แก้คำ/" + a.dataset.sq); return; }
      setMode(a.dataset.am); setBase(a.dataset.ab); render(); renderPicker(); goResults();
    });
    if ($("#baseSeg")) $("#baseSeg").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      setBase(b.dataset.b); render(); renderPicker();
    });
    const starSeg = $("#starSeg");
    if (starSeg) {
      setPressed("#starSeg button", "s", state.star); syncStar();
      starSeg.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-s]"); if (!b) return;
        state.star = b.dataset.s; try { localStorage.setItem("star.v1", state.star); } catch (err) {}
        setPressed("#starSeg button", "s", state.star); render(); renderPicker();
      });
    }
    $("#dataSeg").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.data = b.dataset.d; setPressed("#dataSeg button", "d", state.data); render(); renderPicker();
    });
    $("#rngBtn").addEventListener("click", () => { const p = $("#rng"); p.hidden = !p.hidden; $("#rngBtn").setAttribute("aria-expanded", String(!p.hidden)); rngSync(); });
    $("#rng").addEventListener("click", (e) => {
      const b = e.target.closest("[data-rq]"); if (!b) return;
      const last = MONTHS[MONTHS.length - 1], q = b.dataset.rq;
      if (q === "all") setRange("", ""); else if (q === "year") setRange(last.slice(0, 4) + "-01", last); else setRange(addMonth(last, 1 - q), last);
    });
    $("#rng").addEventListener("change", () => {
      const v = (k) => $("#rng [data-rs=" + k + "]").value;
      let a = v("fy") + "-" + v("fm"), b = v("ty") + "-" + v("tm"); if (a > b) [a, b] = [b, a]; // เลือกสลับกัน → เรียงให้เอง
      setRange(a, b);
    });
    let qt;
    $("#q").addEventListener("blur", flushSearch);
    // กดค้นหา/Enter: หุบคีย์บอร์ด แล้วเลื่อนให้เห็นผลลัพธ์ใต้แถบด้านบนพอดี (ไม่เจอก็แค่หุบคีย์บอร์ด)
    const goResults = () => {
      const c = $("#cnt"), st = document.querySelector(".sticky");
      if (!c || !$("#list .head")) return;
      const top = c.getBoundingClientRect().top + scrollY - (st ? st.offsetHeight : 0) - 6;
      scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    };
    // มือถือ: ตอนคำยังขีดเส้นใต้ (IME ยังไม่ยืนยันคำ) ปุ่มค้นหาบางเครื่องไม่ส่ง Enter ปกติ
    // เลยดักหลายทาง (submit ฟอร์ม / Enter / ขึ้นบรรทัดใหม่) แล้วใช้ค่าในช่องตอนนั้นเลย กันทำซ้ำด้วยเวลา
    let lastGo = 0;
    const doSearch = () => {
      const now = Date.now(); if (now - lastGo < 400) return; lastGo = now;
      const el = $("#q");
      clearTimeout(qt); state.q = el.value.trim().toLowerCase(); render(); renderPicker();
      flushSearch(); el.blur();
      setTimeout(() => { state.q = el.value.trim().toLowerCase(); render(); renderPicker(); goResults(); }, 350); // รอคีย์บอร์ดหุบ+คำถูกยืนยัน แล้วค่อยเลื่อน
    };
    $("#qForm").addEventListener("submit", (e) => { e.preventDefault(); doSearch(); });
    $("#q").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.keyCode === 13) { e.preventDefault(); doSearch(); } });
    $("#q").addEventListener("beforeinput", (e) => { if (e.inputType === "insertLineBreak" || e.inputType === "insertParagraph") { e.preventDefault(); doSearch(); } });
    document.addEventListener("visibilitychange", () => { if (document.hidden) flushSearch(); });
    $("#q").addEventListener("input", (e) => { clearTimeout(qt); qt = setTimeout(() => { state.q = e.target.value.trim().toLowerCase(); render(); renderPicker(); }, 120); });
    $("#pq").addEventListener("input", (e) => { state.pq = e.target.value.trim().toLowerCase(); renderPicker(); });
    $("#pickClear").addEventListener("click", () => { state.pick = []; render(); renderPicker(); });
    const setPicker = (open) => { $("#picker").hidden = !open; $("#pickToggle").setAttribute("aria-expanded", String(open)); if (open) renderPicker(); };
    $("#pickToggle").addEventListener("click", () => setPicker($("#picker").hidden));
    $("#pickDone").addEventListener("click", () => { setPicker(false); $("#cnt").scrollIntoView({ block: "start", behavior: "smooth" }); });
    $("#pickGrid").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-pick]"); if (!b) return;
      const k = b.dataset.pick;
      if (state.pick.includes(k)) state.pick = state.pick.filter((x) => x !== k);
      else if (state.pick.length < MAX_PICK) { state.pick.push(k); state.pq = ""; $("#pq").value = ""; }
      else { toast(`เลือกได้สูงสุด ${MAX_PICK} ตัว`); return; }
      render(); renderPicker();
    });
    $("#chips").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-unpick]"); if (!b) return;
      const k = b.dataset.unpick;
      state.pick = k === "*" ? [] : state.pick.filter((x) => x !== k); render(); renderPicker();
    });
    $("#list").addEventListener("click", async (e) => {
      const img = e.target.closest(".runes img");
      if (img) { openLightbox(img.src, img.alt); return; }
      const rb = e.target.closest("button[data-runes]");
      if (rb) {
        const r = rb.dataset.runes;
        if (state.runesOpen.has(r)) state.runesOpen.delete(r);
        else { if (!RS) { rb.textContent = "กำลังโหลดรูน…"; await loadRS(); } state.runesOpen.add(r); }
        rerenderTeam(r.split(":")[0]); return;
      }
      const mb = e.target.closest("button[data-more]");
      if (mb) { state.more.add(mb.dataset.more); rerenderTeam(mb.dataset.more); return; }
      const lb = e.target.closest("button[data-less]");
      if (lb) {
        const id = lb.dataset.less; state.more.delete(id); rerenderTeam(id);
        const card = document.getElementById("t-" + id);
        if (card) { const r = card.getBoundingClientRect(); if (r.top < 0) card.scrollIntoView({ block: "start" }); const h = card.querySelector("button.head"); if (h) h.focus({ preventScroll: true }); }
        return;
      }
      const sb = e.target.closest("button[data-share]");
      if (sb) { share(sb.dataset.share); return; }
      const hb = e.target.closest("button[data-team]");
      if (hb) {
        const id = hb.dataset.team, t = BY_ID[id];
        if (state.open.has(id)) state.open.delete(id);
        else { state.open.add(id); flushSearch(); if (t) track(`${t.mus.length ? "เปิดทีม" : "ไม่มีทีมแก้"}/${id}`, `${t.mus.length ? "เปิดทีม" : "ขอทีมแก้"}: ${teamLabel(t)}`); }
        rerenderTeam(id);
      }
    });
    $("#lb").addEventListener("click", (e) => {
      if (e.target.tagName === "IMG") { $("#lb").classList.toggle("zoom"); return; }
      closeLightbox();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#lb").hidden) closeLightbox(); });
    const top = $("#toTop");
    top.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { top.hidden = window.scrollY < 900; ticking = false; });
    }, { passive: true });
    window.addEventListener("hashchange", openFromHash);
    bindBox();
  }

  function renderBox() {
    const st = $("#boxStatus"), clr = $("#boxClear"), btn = $("#boxBtn");
    const mineBtn = document.querySelector('#dataSeg button[data-d="mine"]');
    if (BOX) {
      st.textContent = `${BOX.name ? BOX.name + " · " : ""}มอน ${BOX.n} ตัว · โหลดเมื่อ ${thDate(BOX.at)}`;
      clr.hidden = false; btn.classList.add("on"); mineBtn.hidden = false; document.body.classList.add("has-box");
    } else {
      st.textContent = "ยังไม่ได้โหลดไฟล์";
      clr.hidden = true; btn.classList.remove("on"); mineBtn.hidden = true; document.body.classList.remove("has-box");
      if (state.data === "mine") { state.data = ""; setPressed("#dataSeg button", "d", ""); }
    }
  }
  function bindBox() {
    const panel = $("#box"), btn = $("#boxBtn");
    const setOpen = (o) => { panel.hidden = !o; btn.setAttribute("aria-expanded", String(o)); };
    btn.addEventListener("click", () => setOpen(panel.hidden));
    $("#boxClose").addEventListener("click", () => setOpen(false));
    $("#boxFile").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!f) return;
      $("#boxStatus").textContent = "กำลังอ่านไฟล์…";
      const rd = new FileReader();
      rd.onerror = () => { toast("อ่านไฟล์ไม่ได้"); renderBox(); };
      rd.onload = () => {
        const txt = String(rd.result || "");
        // เลือกไฟล์ผิดประเภท → บอกตรงๆ ว่าไฟล์นี้คืออะไร
        if (/API Command:/.test(txt.slice(0, 300000))) {
          renderBox();
          $("#boxStatus").innerHTML = '⚠️ นี่คือไฟล์ <b>full_log.txt</b> (บันทึกรีเพลย์) <b>มีรหัสเข้าเกม ห้ามส่งให้ใคร</b> · ปุ่มนี้ใช้ไฟล์ <b>ชื่อในเกม-ตัวเลข.json</b> แทน';
          return;
        }
        try {
          const data = JSON.parse(txt);
          if (Array.isArray(data) && data[0] && data[0].atk && data[0].ref) {
            renderBox();
            $("#boxStatus").innerHTML = '📤 นี่คือไฟล์รีเพลย์ <b>siege_battles.json</b> ส่งให้แอดมินในไลน์ได้เลย (ปลอดภัย) เพื่อเพิ่มทีมขึ้นเว็บ · ปุ่มนี้ใช้ไฟล์ <b>ชื่อในเกม-ตัวเลข.json</b>';
            return;
          }
          saveBox(parseSwex(data));
          renderBox(); render(); setOpen(false);
          toast(`โหลดกล่องมอนแล้ว ${BOX.n} ตัว`);
          track("โหลดกล่องมอน");
        } catch (err) {
          renderBox();
          $("#boxStatus").textContent = "โหลดไม่สำเร็จ: " + (err instanceof SyntaxError ? "ไฟล์ไม่ใช่ JSON" : err.message);
        }
      };
      rd.readAsText(f);
    });
    $("#boxClear").addEventListener("click", () => { saveBox(null); renderBox(); render(); toast("ลบข้อมูลกล่องมอนแล้ว"); });
    renderBox();
  }

  async function load() {
    const get = (u) => fetch(u, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });
    try {
      const v = "?v=" + (window.APP_V || "");
      const [monsters, mu, sg, pt, hist, cb, nk, cl] = await Promise.all([get("data/monsters.json"), WGB ? { updated: "", alias: {}, matchups: [] } : get("data/mu.json"), WGB ? { decks: {} } : get("data/sightings.json").catch(() => ({ decks: {} })), get("data/patch.json").catch(() => null), get(WGB ? "data/wgb/history.json" + v : "data/history.json").catch(() => null), get("data/collab.json").catch(() => ({})), get("data/nick.json").catch(() => ({})), WGB ? [] : get("data/clips.json").catch(() => [])]);
      CLIPS = Array.isArray(cl) ? cl.filter((c) => c && c.y) : [];
      if (WGB && hist) mu.updated = hist.updated || "";
      COLLAB = Object.fromEntries(Object.entries(cb || {}).map(([a, b]) => [+a, +b]));
      NICK = nk || {}; NK = null; NORM.clear(); // ล้างแคชค้นหา เผื่อมีคนพิมพ์ก่อนข้อมูลโหลดเสร็จ
      if (pt && pt.m && !(pt.date && (Date.now() - Date.parse(pt.date)) / 864e5 > (pt.days || 75))) PATCH = pt; // ป้ายแพตช์หายเองเมื่อเกินกำหนด
      build(monsters, mu, sg, hist);
      PLAN = PLAN.filter((id) => BY_ID[id]); renderPlan();
    } catch (e) {
      $("#cnt").textContent = "";
      $("#list").innerHTML = '<div class="err">โหลดข้อมูลไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</div>'; $("#list").classList.remove("loading");
      console.error(e);
      return;
    }
    $("#list").classList.remove("loading");
    if (UPDATED) { $("#updated").textContent = `· อัปเดต ${thDate(UPDATED)}`; $("#updated").classList.remove("ph"); }
    if (MONTHS.length > 1) { rngBuild(); $("#rngBtn").hidden = false; }
    const freq = {};
    for (const side of ["def", "atk"]) for (const t of TEAMS[side]) for (const k of t.m) freq[k] = (freq[k] || 0) + 1;
    pickOrder = Object.keys(MON).filter((k) => freq[k]).sort((a, b) => freq[b] - freq[a] || monName(a).localeCompare(monName(b), "th"));
    const uq = new URLSearchParams(location.search).get("q"); // ลิงก์จากหน้ารายการชื่อเล่น: ./?q=ลิง
    if (uq) { $("#q").value = uq; state.q = uq.trim().toLowerCase(); }
    render(); renderPicker();
    if (uq && !$("#list .head")) { const b = [...document.querySelectorAll("#baseSeg button")].find((x) => x.getAttribute("aria-pressed") !== "true"); if (b) b.click(); } // บ้านนี้ไม่มี ลองอีกบ้าน
    if (location.hash) openFromHash();
    window.__swdbg = { boxSpd, oldId, has: (id) => !!BY_ID[id], ids: () => Object.keys(BY_ID) }; // ใช้กับ tools/audit.py
  }

  if (window.GC_CODE) {
    const g = document.createElement("script");
    g.async = true; g.src = "https://gc.zgo.at/count.js";
    g.dataset.goatcounter = `https://${window.GC_CODE}.goatcounter.com/count`;
    document.head.appendChild(g);
  }
  /* ---------- บังคับรีเฟรชเมื่อมีเวอร์ชันใหม่ ----------
     เช็ก version.json ตอนเปิดหน้าและทุกครั้งที่กลับมาที่แท็บ (เช่น สลับจากไลน์)
     ถ้าไม่ตรงกับเวอร์ชันที่เปิดอยู่ จะโหลดหน้าใหม่ด้วย ?v=ใหม่ เพื่อข้ามแคช (กันวนด้วย sessionStorage) */
  async function checkVersion() {
    try {
      const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) return;
      const v = String((await r.json()).v || "");
      if (!v || v === window.APP_V) return;
      // กันวน: โหลดใหม่ได้สูงสุด 3 ครั้งต่อเวอร์ชัน ห่างกันอย่างน้อย 45 วิ (เผื่อเซิร์ฟเวอร์ยังส่งหน้าเก่าอยู่ช่วงไม่กี่นาทีหลังอัป)
      let g = {};
      try { g = JSON.parse(sessionStorage.getItem("reloadedFor2") || "{}"); } catch (e) {}
      if (g.v === v && (g.n >= 3 || Date.now() - g.t < 45000)) return;
      g = { v, n: g.v === v ? g.n + 1 : 1, t: Date.now() };
      try { sessionStorage.setItem("reloadedFor2", JSON.stringify(g)); } catch (e) {}
      const u = new URL(location.href);
      u.searchParams.set("v", v + (g.n > 1 ? "-" + g.n : ""));
      location.replace(u.toString());
    } catch (e) {}
  }
  // เปิดค้างไว้นานก็ได้เวอร์ชันใหม่: เช็กทุก 2 นาทีขณะหน้าเว็บอยู่บนจอ
  setInterval(() => { if (document.visibilityState === "visible") checkVersion(); }, 120000);
  // กดรีเฟรชแล้วเริ่มที่บนสุดเสมอ (ไม่ค้างที่ตำแหน่งเดิม)
  try { history.scrollRestoration = "manual"; } catch (e) {}
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkVersion(); });
  checkVersion();

  bind();
  load();
})();
