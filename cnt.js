/* ตัวนับการใช้งานกลาง (ทุกหน้าสาธารณะ) → Worker siege-count · ไม่เก็บตัวตน ไม่ใช้คุกกี้ ไม่ส่งรหัสประจำเครื่อง
   1) คนเปิดหน้า: หน้าไหน · เป็นครั้งแรกของวันนี้ในเครื่องนี้ไหม (เช็กในเครื่องเอง ส่งแค่ 1/0) · มาจากไหน (เฉพาะหน้าแรกของแท็บ) · ภาษาเว็บ/ภาษาเครื่อง
      ประเทศ ชนิดเครื่อง และชั่วโมง Worker ดูเองจากการเชื่อมต่อ (ไม่เก็บ IP)
   2) error ที่เกิดในเครื่องคนใช้ (สูงสุด 5 ครั้งต่อการเปิดหน้า ตัดลิงก์ออก)
   3) window.CNT(คีย์, ชื่อ, ครั้งเดียว=true) ให้หน้าอื่นนับเหตุการณ์ (ปุ่ม ตัวกรอง มินิเกม ฯลฯ)
   ไม่นับ: หน้าที่ถูกเปิดซ่อนใน iframe (หน้าสถิติ) · เปิดจากไฟล์ในเครื่อง/localhost */
(function () {
  "use strict";
  const API = "https://siege-count.rookiekrit6.workers.dev";
  const live = location.protocol === "https:" && /thaimapgame\.com$/.test(location.hostname);
  let embed = false; try { embed = window.top !== window || /[?&]embed=1/.test(location.search); } catch (e) { embed = true; }
  let bot = false; try { bot = navigator.webdriver === true || /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|mediapartners|adsbot|google-inspectiontool|preview|facebookexternalhit|bingpreview|yandex|baidu|petalbot|semrush|ahrefs/i.test(navigator.userAgent || ""); } catch (e) { bot = false; }
  const on = live && !embed && !bot; // บอท/เบราว์เซอร์อัตโนมัติไม่นับ
  const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const NAMES = { "index.html": "หน้าหลัก", index: "หน้าหลัก", "wgb.html": "ข้ามพิภพ", wgb: "ข้ามพิภพ", "games.html": "มินิเกม", games: "มินิเกม", "guide.html": "คู่มือ", guide: "คู่มือ", "import.html": "นำเข้า SWEX", import: "นำเข้า SWEX", "rune.html": "ตั้งเป้ารูน", rune: "ตั้งเป้ารูน", "check.html": "เช็กรูน", check: "เช็กรูน", "speed.html": "จูนสปีด", speed: "จูนสปีด", "404.html": "ไม่พบหน้า" };
  const pageName = () => (window.NOTFOUND ? "ไม่พบหน้า" : window.SITE === "wgb" ? "ข้ามพิภพ" : NAMES[file] || "");
  const ping = (path) => { try { fetch(API + path, { mode: "no-cors", keepalive: true, credentials: "omit", referrerPolicy: "origin" }).catch(() => {}); } catch (e) { /* เบราว์เซอร์เก่า */ } };

  // ---------- 3) นับเหตุการณ์ ----------
  const once = new Set(); let multi = 0;
  window.CNT = function (k, t, onlyOnce) {
    if (!on || !k) return;
    k = String(k).slice(0, 150);
    if (onlyOnce !== false) { if (once.has(k)) return; once.add(k); } else if (++multi > 300) return; // กันส่งรัว ๆ
    ping(`/hit?k=${encodeURIComponent(k)}&t=${encodeURIComponent(String(t || k).slice(0, 200))}`);
  };
  if (!on || !pageName()) return;
  var bgStart = document.visibilityState !== "visible";

  // ---------- 2) error ในเครื่องคนใช้ ----------
  let errN = 0; const errSeen = new Set();
  const base = (u) => { try { return new URL(u, location.href).pathname.split("/").pop() || "หน้าเว็บ"; } catch (e) { return ""; } };
  const clean = (s) => String(s || "").replace(/(?:https?|blob|data):\/\/?\S+/g, (u) => base(u) || "ลิงก์").replace(/\s+/g, " ").trim().slice(0, 160);
  const sendErr = (msg, src) => {
    msg = clean(msg);
    if (!msg || errN >= 5 || errSeen.has(msg + src)) return;
    if (/^Script error\.?$|ResizeObserver loop|AbortError|The operation was aborted|extension|zaloJSV2|Java object is gone|webkit\.messageHandlers|__gCrWeb/i.test(msg)) return; // ข้อความไร้ประโยชน์/มาจากส่วนเสริมเบราว์เซอร์
    errSeen.add(msg + src); errN++;
    ping(`/err?p=${encodeURIComponent(pageName())}&m=${encodeURIComponent(msg)}&s=${encodeURIComponent(src)}`);
  };
  window.addEventListener("error", (e) => {
    if (!e || (e.target && e.target !== window)) return; // รูป/ไฟล์โหลดไม่ขึ้น ไม่ใช่ error ของโค้ด
    const f = e.filename || "";
    if (/^(chrome|moz|safari|ms-browser)-extension:/.test(f)) return;
    sendErr(e.message || (e.error && e.error.message), f ? `${base(f)}:${e.lineno || 0}` : "");
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e && e.reason;
    sendErr(r && (r.message || r.name) ? `${r.name || "Error"}: ${r.message || ""}` : String(r), "promise");
  });

  // ---------- 1) คนเปิดหน้า ----------
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* โหมดส่วนตัว */ } } };
  const ssGet = (k) => { try { return sessionStorage.getItem(k); } catch (e) { return "x"; } };
  const ssSet = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* โหมดส่วนตัว */ } };
  function refOf() {
    const ua = navigator.userAgent || "";
    let h = ""; try { h = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ""; } catch (e) { h = ""; }
    if (h && h === location.hostname) return "";
    if (/(^|\.)line\.(me|naver)|linecorp|naver\.line/.test(h) || (!h && / Line\//i.test(ua))) return "line";
    if (/facebook\.com|com\.facebook|fb\.(com|me)|messenger\.com|(^|\.)m\.me$/.test(h) || (!h && /FBAN|FBAV|FB_IAB|FBIOS/.test(ua))) return "facebook";
    if (/(^|\.)google\./.test(h)) return "google";
    if (/youtube\.com|youtu\.be/.test(h)) return "youtube";
    if (/discord(app)?\.(com|gg)/.test(h)) return "discord";
    if (/tiktok\.com/.test(h)) return "tiktok";
    if (/reddit\.com/.test(h)) return "reddit";
    if (/(^|\.)(x|twitter)\.com$|(^|\.)t\.co$/.test(h)) return "x";
    if (/bing\.com/.test(h)) return "bing";
    return h ? "อื่น ๆ" : "ตรง/ไม่ทราบ";
  }
  function visit() {
    const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
    const first = ls.get("cnt.day") !== day; if (first) ls.set("cnt.day", day);
    const entry = !ssGet("cnt.tab"); if (entry) ssSet("cnt.tab", "1");
    const lang = (window.I18N && window.I18N.lang) || "th"; // หน้าที่ไม่มีปุ่มภาษา (รูน/เช็กรูน/จูนสปีด) แสดงไทยเสมอ
    const bl = String((navigator.languages && navigator.languages[0]) || navigator.language || "").split("-")[0].toLowerCase().slice(0, 3);
    const r = entry ? refOf() : "";
    var nav = null; try { nav = performance.getEntriesByType("navigation")[0]; } catch (e) { nav = null; }
    var ld = !bgStart && nav && nav.loadEventEnd > 0 ? Math.round(nav.loadEventEnd) : 0; // เปิดในแท็บพื้นหลังไม่นับความเร็ว (เบราว์เซอร์หน่วงเอง)
    ping(`/visit?p=${encodeURIComponent(pageName())}${first ? "&u=1" : ""}${r ? `&r=${encodeURIComponent(r)}` : ""}&l=${encodeURIComponent(lang)}&bl=${encodeURIComponent(bl)}${ld ? `&ld=${ld}` : ""}`);
    if (pageName() === "ไม่พบหน้า") window.CNT("ไม่พบหน้า/" + decodeURIComponent(location.pathname).slice(0, 80), "ลิงก์เสีย: " + location.pathname.slice(0, 80)); // ลิงก์เสียที่คนกดเข้ามา
  }

  // ---------- อยู่นานแค่ไหน (นับเฉพาะเวลาที่หน้าเปิดให้เห็นจริง ส่งครั้งเดียวตอนออก/สลับแอป) ----------
  var shown = document.visibilityState === "visible" ? Date.now() : 0, active = 0, staySent = false;
  function staySend() {
    if (staySent) return; if (shown) { active += Date.now() - shown; shown = 0; }
    if (active < 300) return; // ยังไม่เคยเห็นหน้าเลย ไม่นับ
    staySent = true;
    var s = active / 1000, b = s < 10 ? "ไม่ถึง 10 วิ" : s < 30 ? "10–30 วิ" : s < 120 ? "30 วิ–2 นาที" : s < 600 ? "2–10 นาที" : "เกิน 10 นาที";
    ping("/stay?p=" + encodeURIComponent(pageName()) + "&b=" + encodeURIComponent(b));
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { if (!shown) shown = Date.now(); } else staySend(); });
  window.addEventListener("pagehide", staySend);
  // ส่งหลังหน้าโหลดเสร็จและเครื่องว่าง ไม่แย่งเวลาตอนแสดงผล
  const later = () => (window.requestIdleCallback ? requestIdleCallback(visit, { timeout: 4000 }) : setTimeout(visit, 1500));
  if (document.readyState === "complete") later(); else window.addEventListener("load", later, { once: true });
})();
