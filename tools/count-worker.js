// Cloudflare Worker "siege-count" (https://siege-count.rookiekrit6.workers.dev)
// นับว่าคนเปิดเด็คไหน / ค้นหาอะไร — ไม่เก็บตัวตน ไม่เก็บ IP ไม่ใช้คุกกี้
// ผูก D1 database "siege-stats" ไว้ที่ตัวแปร DB
//   GET /hit?k=<คีย์>&t=<ชื่อที่อ่านได้>  → นับ +1 ของวันนี้ (เวลาไทย)
//   GET /top?key=<รหัส>&days=7&p=<ขึ้นต้นด้วย>&limit=100 → ยอดรวมตามหมวด + รายวัน + อันดับ (limit สูงสุด 1000)
//   GET /del?key=<รหัส>&k=<คีย์>           → ลบคีย์นั้นทุกวัน
// เก็บแค่ SHA-256 ของรหัส (รหัสจริงอยู่กับเจ้าของเว็บเท่านั้น)
const KEY_HASH = "25ea4804e542c98e4505de8f6a38446739a5ba796036333ec942cd70f7808a52";
const sha = async (x) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)))].map((b) => b.toString(16).padStart(2, "0")).join("");
const CORS = { "access-control-allow-origin": "*" };
const today = (back = 0) => new Date(Date.now() + 7 * 3600e3 - back * 864e5).toISOString().slice(0, 10);
let ready = false;
async function init(db) {
  if (ready) return;
  await db.prepare("CREATE TABLE IF NOT EXISTS hits (k TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, t TEXT, PRIMARY KEY (k, day))").run();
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
      return Response.json({ days, since, total: s.results, byDay: d.results, top: r.results }, { headers: CORS });
    }
    return new Response("siege-count ok", { headers: CORS });
  },
};
