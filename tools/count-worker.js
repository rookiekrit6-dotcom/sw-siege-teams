// Cloudflare Worker "siege-count" (https://siege-count.rookiekrit6.workers.dev)
// นับว่าคนเปิดเด็คไหน / ค้นหาอะไร — ไม่เก็บตัวตน ไม่เก็บ IP ไม่ใช้คุกกี้
// ผูก D1 database "siege-stats" ไว้ที่ตัวแปร DB
//   GET /hit?k=<คีย์>&t=<ชื่อที่อ่านได้>  → นับ +1 ของวันนี้ (เวลาไทย)
//   GET /top?key=<รหัส>&days=7&p=<ขึ้นต้นด้วย>&limit=100 → ยอดรวมตามหมวด + รายวัน + อันดับ (limit สูงสุด 1000)
//   GET /del?key=<รหัส>&k=<คีย์>           → ลบคีย์นั้นทุกวัน
//   GET /pub?days=1                          → สรุปยอดรวมเว็บหลัก (ไม่ต้องใช้รหัส ไม่มีข้อมูล VIP/คำค้นหา)
//   POST /guild   body = รหัสผ่านหน้าสถิติกิลด์ (text/plain) → ข้อมูลสถิติกิลด์ (JSON) ถ้ารหัสถูก
//   PUT  /guild?key=<รหัส>  body = JSON สถิติกิลด์          → เก็บข้อมูลใหม่ (เจ้าของเว็บเท่านั้น)
// รหัสผ่านหน้าสถิติกิลด์อยู่ใน secret GUILD_PW (ตั้งใน Cloudflare เท่านั้น ไม่อยู่ในโค้ดหรือ GitHub)
// หน้า VIP: นับครั้งที่เข้าสำเร็จ/ใส่รหัสผิด ต่อวัน แยกตามประเทศ (จาก Cloudflare) + ชนิดเครื่อง — ไม่เก็บ IP
// ใส่รหัสผิดเกิน 20 ครั้งใน 10 นาที → ปิดรับ 10 นาที (นับรวม ไม่เก็บ IP)
// เก็บแค่ SHA-256 ของรหัส (รหัสจริงอยู่กับเจ้าของเว็บเท่านั้น)
const KEY_HASH = "25ea4804e542c98e4505de8f6a38446739a5ba796036333ec942cd70f7808a52";
const sha = async (x) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const CORS = { "access-control-allow-origin": "*" };
const GCORS = { "access-control-allow-origin": "https://siege.thaimapgame.com", "cache-control": "no-store", vary: "origin" };
// เทียบรหัสแบบใช้เวลาเท่ากันทุกครั้ง
const same = async (a, b) => { const x = await sha(a), y = await sha(b); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; };
const today = (back = 0) => new Date(Date.now() + 7 * 3600e3 - back * 864e5).toISOString().slice(0, 10);
// ชนิดเครื่องแบบหยาบ ๆ จาก User-Agent (ไม่เก็บ User-Agent เต็ม)
const devOf = (ua) => /iPad|Tablet/i.test(ua) ? "แท็บเล็ต" : /iPhone/i.test(ua) ? "iPhone" : /Android/i.test(ua) ? "มือถือ Android" : /Windows/i.test(ua) ? "คอม Windows" : /Macintosh|Mac OS/i.test(ua) ? "Mac" : /bot|crawl|spider|curl|python|wget/i.test(ua) ? "บอท/สคริปต์" : "อื่น ๆ";
const vipLog = (db, req, kind) => db.prepare("INSERT INTO vip (day, kind, cc, dev, n) VALUES (?1, ?2, ?3, ?4, 1) ON CONFLICT(day, kind, cc, dev) DO UPDATE SET n = n + 1")
  .bind(today(), kind, String((req.cf && req.cf.country) || "??").slice(0, 4), devOf(req.headers.get("user-agent") || "")).run();
let ready = false;
async function init(db) {
  if (ready) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS hits (k TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, t TEXT, PRIMARY KEY (k, day))").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS blobs (name TEXT PRIMARY KEY, body TEXT NOT NULL, at TEXT NOT NULL)").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS fails (slot INTEGER PRIMARY KEY, n INTEGER NOT NULL)").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS vip (day TEXT NOT NULL, kind TEXT NOT NULL, cc TEXT NOT NULL, dev TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, kind, cc, dev))").run();
  ready = true;
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    await init(env.DB);
    if (u.pathname === "/hit") {
      const from = req.headers.get("origin") || req.headers.get("referer") || "";
      if (!/thaimapgame\.com|localhost/.test(from)) return new Response(null, { status: 204, headers: CORS });
      const k = (u.searchParams.get("k") || "").slice(0, 150);
      const t = (u.searchParams.get("t") || "").slice(0, 200);
      if (!k) return new Response(null, { status: 204, headers: CORS });
      await env.DB.prepare("INSERT INTO hits (k, day, n, t) VALUES (?1, ?2, 1, ?3) ON CONFLICT(k, day) DO UPDATE SET n = n + 1, t = ?3").bind(k, today(), t).run();
      return new Response(null, { status: 204, headers: CORS });
    }
    if (u.pathname === "/guild") {
      const origin = req.headers.get("origin") || "";
      const h = /^https:\/\/siege\.thaimapgame\.com$|^http:\/\/localhost(:\d+)?$/.test(origin) ? { ...GCORS, "access-control-allow-origin": origin } : GCORS;
      if (req.method === "PUT") {
        if ((await sha(u.searchParams.get("key") || "")) !== KEY_HASH) return new Response("ต้องใส่รหัส", { status: 403, headers: h });
        const body = await req.text();
        try { JSON.parse(body); } catch (e) { return new Response("JSON ไม่ถูกต้อง", { status: 400, headers: h }); }
        if (body.length > 1800000) return new Response("ข้อมูลใหญ่เกิน", { status: 413, headers: h });
        await env.DB.prepare("INSERT INTO blobs (name, body, at) VALUES ('guild', ?1, ?2) ON CONFLICT(name) DO UPDATE SET body = ?1, at = ?2").bind(body, new Date().toISOString()).run();
        return Response.json({ ok: true, bytes: body.length }, { headers: h });
      }
      if (req.method !== "POST") return new Response(null, { status: 405, headers: h });
      if (!env.GUILD_PW) return new Response("ยังไม่ได้ตั้งรหัสผ่าน", { status: 503, headers: h });
      const slot = Math.floor(Date.now() / 600000);
      const f = await env.DB.prepare("SELECT n FROM fails WHERE slot = ?1").bind(slot).first();
      if (f && f.n >= 20) return new Response("ใส่รหัสผิดหลายครั้ง ลองใหม่ในอีก 10 นาที", { status: 429, headers: h });
      const pw = (await req.text()).slice(0, 200);
      if (!(await same(pw, env.GUILD_PW))) {
        await env.DB.prepare("INSERT INTO fails (slot, n) VALUES (?1, 1) ON CONFLICT(slot) DO UPDATE SET n = n + 1").bind(slot).run();
        await env.DB.prepare("DELETE FROM fails WHERE slot < ?1").bind(slot - 6).run();
        await vipLog(env.DB, req, "fail");
        return new Response("รหัสไม่ถูกต้อง", { status: 403, headers: h });
      }
      await vipLog(env.DB, req, "ok");
      const row = await env.DB.prepare("SELECT body FROM blobs WHERE name = 'guild'").first();
      if (!row) return new Response("ยังไม่มีข้อมูล", { status: 404, headers: h });
      return new Response(row.body, { headers: { ...h, "content-type": "application/json; charset=utf-8" } });
    }
    // สรุปการใช้งานเว็บหลักแบบไม่ต้องใช้รหัส (ให้ Claude/เจ้าของเว็บเปิดดูได้) — ยอดรวมเท่านั้น ไม่มีข้อมูลหน้า VIP ไม่มีคำค้นหา
    if (u.pathname === "/pub") {
      const days = Math.min(30, Math.max(1, parseInt(u.searchParams.get("days") || "1", 10) || 1)), since = today(days - 1);
      const s = await env.DB.prepare("SELECT substr(k, 1, instr(k || '/', '/') - 1) AS cat, SUM(n) AS n, COUNT(DISTINCT k) AS items FROM hits WHERE day >= ?1 GROUP BY cat ORDER BY n DESC").bind(since).all();
      const d = await env.DB.prepare("SELECT day, SUM(n) AS n FROM hits WHERE day >= ?1 GROUP BY day ORDER BY day").bind(since).all();
      const t = await env.DB.prepare("SELECT MAX(t) AS t, SUM(n) AS n FROM hits WHERE day >= ?1 AND k LIKE 'เปิดทีม/%' GROUP BY k ORDER BY n DESC LIMIT 15").bind(since).all();
      return Response.json({ days, since, total: s.results, byDay: d.results, topTeams: t.results }, { headers: { ...CORS, "cache-control": "no-store" } });
    }
    if ((u.pathname === "/top" || u.pathname === "/del") && (await sha(u.searchParams.get("key") || "")) !== KEY_HASH) return new Response("ต้องใส่รหัส", { status: 403, headers: CORS });
    if (u.pathname === "/del") {
      const r = await env.DB.prepare("DELETE FROM hits WHERE k = ?1").bind(u.searchParams.get("k") || "").run();
      return Response.json({ deleted: r.meta.changes }, { headers: CORS });
    }
    if (u.pathname === "/top") {
      const days = Math.min(90, Math.max(1, parseInt(u.searchParams.get("days") || "7", 10) || 7));
      const lim = Math.min(1000, Math.max(1, parseInt(u.searchParams.get("limit") || "100", 10) || 100));
      const p = (u.searchParams.get("p") || "") + "%", since = today(days - 1);
      const r = await env.DB.prepare("SELECT k, MAX(t) AS t, SUM(n) AS n FROM hits WHERE day >= ?1 AND k LIKE ?2 GROUP BY k ORDER BY n DESC LIMIT ?3").bind(since, p, lim).all();
      // ยอดรวมทุกรายการ แยกตามหมวด (ส่วนก่อน "/" แรก เช่น เปิดทีม, ค้นหา, ไม่มีทีมแก้)
      const s = await env.DB.prepare("SELECT substr(k, 1, instr(k || '/', '/') - 1) AS cat, SUM(n) AS n, COUNT(DISTINCT k) AS items FROM hits WHERE day >= ?1 GROUP BY cat ORDER BY n DESC").bind(since).all();
      const d = await env.DB.prepare("SELECT day, SUM(n) AS n FROM hits WHERE day >= ?1 GROUP BY day ORDER BY day").bind(since).all();
      const v = await env.DB.prepare("SELECT day, kind, cc, dev, n FROM vip WHERE day >= ?1 ORDER BY day").bind(since).all();
      return Response.json({ days, since, total: s.results, byDay: d.results, top: r.results, vip: v.results }, { headers: CORS });
    }
    return new Response("siege-count ok", { headers: CORS });
  },
};
