"""ตรวจหน้าเว็บก่อนอัปทุกครั้ง (ไม่ผ่าน = ห้ามอัป)
ใช้:  python3 tools/audit.py          (เปิดเซิร์ฟเวอร์ชั่วคราวจากโฟลเดอร์โปรเจกต์เอง)
ตรวจ:
- เปิดทุกเด็คทุกแท็บ (ตั้งรับ/โจมตี × บ้าน 5★/4★) กด "ดูอีก" จนสุด
- เด็คหรือทีมซ้ำในหน้า · มอนซ้ำในทีม · การ์ดทีมแก้ซ้ำในเด็ค · เลข "มีทีมแก้ N ทีม" ตรงกับการ์ดจริง
- หน้าสถิติไม่มีเด็คซ้ำ · ไม่มี error ในหน้า
- กล่องฉันแบบเก่า (บันทึกด้วยเลขร่างคอลแลบ) ยังหาตัวต้นฉบับเจอ
- ลิงก์เก่า (เด็คที่มีร่างคอลแลบ / การ์ดที่ถูกรวม) ยังเปิดเด็คที่ถูกต้อง
- มินิเกม (games.html) เปิดและเล่นได้ ไม่มีชื่ออังกฤษหลุด
- กันผ่านหลอก: ถ้าเจอทีม/การ์ดน้อยผิดปกติ ถือว่าตรวจไม่ได้ = ไม่ผ่าน"""
import asyncio, json, os, socket, subprocess, sys, time
from collections import Counter
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MIN_TEAMS, MIN_CARDS = 50, 100  # ต่ำกว่านี้ = ตัวเลือก DOM น่าจะเปลี่ยน ตรวจไม่ได้จริง

HEAD_JS = """() => { const MKEY = (m) => [...m.querySelectorAll('img')].map(i => i.getAttribute('src')).join('+'); return [...document.querySelectorAll('#list article.team')].map(a => ({
  id: a.id, mons: [...a.querySelector('.head').querySelectorAll('.m')].map(MKEY).filter(Boolean)})); }"""
OPEN_JS = """(id) => { const MKEY = (m) => [...m.querySelectorAll('img')].map(i => i.getAttribute('src')).join('+'); const a = document.getElementById(id); const head = a.querySelector('.head').innerText;
  const cards = [...a.querySelectorAll('.mu')].map(c => { const ms = c.querySelector('.mons');
    return ms ? [...ms.querySelectorAll('.m, img')].filter(e => !e.closest('.m') || e.classList.contains('m')).map(e => e.classList.contains('m') ? MKEY(e) : e.getAttribute('src')).sort().join('|') : ''; });
  return { head: head.replace(/\\n/g, ' ').slice(0, 70), n: (head.match(/มีทีมแก้ (\\d+)/) || [])[1], cards }; }"""


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


async def run(url):
    probs, total_cards = [], 0
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 412, "height": 900})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(url + "/?audit=1")
        await pg.wait_for_function("window.__swdbg", timeout=20000)
        for side in ["ทีมตั้งรับ", "ทีมโจมตี"]:
            for base in ["บ้าน 5★", "บ้าน 4★"]:
                await pg.click(f"button:has-text('{side}')"); await pg.click(f"button:has-text('{base}')")
                await pg.wait_for_timeout(500)
                arts = await pg.evaluate(HEAD_JS)
                if len(arts) < MIN_TEAMS and base == "บ้าน 5★":
                    probs.append(f"{side} {base}: เจอทีมแค่ {len(arts)} (ตรวจไม่ได้จริง?)")
                for k, c in Counter(tuple(sorted(a["mons"])) for a in arts).items():
                    if c > 1: probs.append(f"{side} {base}: เด็ค/ทีมซ้ำ {k} ×{c}")
                for a in arts:
                    ms = [s for s in a["mons"] if not s.startswith("data:")]  # ช่องว่าง (ทีม 1–2 ตัว) ไม่นับ
                    if len(set(ms)) < len(ms): probs.append(f"{side} {base}: มอนซ้ำในทีม {a['mons']}")
                for a in arts:
                    sel = f"#{a['id']}"
                    await pg.click(sel + " .head")
                    for _ in range(5):
                        if not await pg.query_selector(sel + " .more-btn"): break
                        await pg.click(sel + " .more-btn")
                    info = await pg.evaluate(OPEN_JS, a["id"])
                    total_cards += len(info["cards"])
                    d = [k for k, c in Counter(info["cards"]).items() if c > 1 and k]
                    if d: probs.append(f"{side} {base}: การ์ดซ้ำใน [{info['head']}] {d}")
                    if info["n"] and int(info["n"]) != len(info["cards"]):
                        probs.append(f"{side} {base}: เลขทีมแก้ {info['n']} ≠ การ์ด {len(info['cards'])} [{info['head']}]")
                    await pg.click(sel + " .head")
                print(f"  {side} {base}: {len(arts)} ทีม ตรวจครบ", flush=True)
        if total_cards < MIN_CARDS:
            probs.append(f"เจอการ์ดทีมแก้แค่ {total_cards} (ตรวจไม่ได้จริง?)")
        # หน้าสถิติ
        await pg.click("button:has-text('สถิติ')")
        for base in ["บ้าน 5★", "บ้าน 4★"]:
            await pg.click(f"button:has-text('{base}')"); await pg.wait_for_timeout(400)
            lists = await pg.evaluate("""() => { const MKEY = (m) => [...m.querySelectorAll('img')].map(i => i.getAttribute('src')).join('+'); return [...document.querySelectorAll('.st-list')].map(l => [l.previousElementSibling ? l.previousElementSibling.innerText : '',
              [...l.querySelectorAll('.st-deck')].map(r => [...r.querySelectorAll('.m')].map(MKEY).sort().join('|'))]); }""")
            if not lists: probs.append(f"สถิติ {base}: ไม่เจอหัวข้อเลย (ตรวจไม่ได้จริง?)")
            for h, rows in lists:
                d = [k for k, c in Counter(rows).items() if c > 1]
                if d: probs.append(f"สถิติ {base}: เด็คซ้ำใน '{h[:30]}' {d}")
        # ข้อมูลสำหรับเช็กกล่อง/ลิงก์เก่า
        mons = json.load(open(os.path.join(ROOT, "data/monsters.json"), encoding="utf-8"))
        collab = {int(k): int(v) for k, v in json.load(open(os.path.join(ROOT, "data/collab.json"))).items()}
        by_id = {v["id"]: k for k, v in mons.items() if v.get("id")}
        pairs = [(v["id"], by_id[collab[v["id"] // 100] * 100 + v["id"] % 100]) for v in mons.values()
                 if v.get("id") and collab.get(v["id"] // 100) and (collab[v["id"] // 100] * 100 + v["id"] % 100) in by_id]
        if not pairs: probs.append("ไม่เจอคู่คอลแลบเลย (ตรวจกล่อง/ลิงก์ไม่ได้)")
        # กล่องแบบเก่า: บันทึกด้วยเลขตระกูลคอลแลบ
        cid, twin = pairs[0]
        box = {"name": "audit", "at": 0, "n": 1, "u": {f"{cid // 100}-{cid % 10}": 123}}
        await pg.evaluate("(b) => localStorage.setItem('mybox.v1', JSON.stringify(b))", box)
        await pg.reload(); await pg.wait_for_function("window.__swdbg", timeout=20000)
        got = await pg.evaluate("(k) => window.__swdbg.boxSpd(k)", twin)
        if got != 123: probs.append(f"กล่องแบบเก่า: {twin} ควรได้ SPD 123 แต่ได้ {got}")
        await pg.evaluate("() => localStorage.removeItem('mybox.v1')")
        # ลิงก์เก่า: เด็คจากบันทึกการตีที่มีมอนร่างต้นฉบับ → สร้างลิงก์แบบเลขคอลแลบ
        ids = await pg.evaluate("() => window.__swdbg.ids()")
        twin_ids = {str(mons[t]["id"]): str(c) for c, t in pairs}
        tested = 0
        for tid in ids:
            parts = tid.split("-")
            if len(parts) < 3 or not parts[1].startswith("h"): continue
            nums = parts[2:]
            hit = [n for n in nums if n in twin_ids]
            if not hit: continue
            old = "-".join(parts[:2] + [twin_ids.get(n, n) for n in nums])
            res = await pg.evaluate("(o) => window.__swdbg.oldId(o)", old)
            if res != tid: probs.append(f"ลิงก์เก่า {old} → {res} (ควรเป็น {tid})")
            tested += 1
        alias = json.load(open(os.path.join(ROOT, "data/mu.json"), encoding="utf-8")).get("alias") or {}
        for lose, win in alias.items():
            for side in ("atk", "def"):
                res = await pg.evaluate("(o) => window.__swdbg.oldId(o)", f"{side}-x-{lose}")
                if res != f"{side}-x-{win}": probs.append(f"ลิงก์การ์ดที่ถูกรวม {lose} → {res}")
        print(f"  กล่องแบบเก่า ตรวจ 1 คู่ · ลิงก์เด็คเก่า ตรวจ {tested} · ลิงก์การ์ดที่ถูกรวม ตรวจ {len(alias)}", flush=True)
        # มินิเกม: เปิดได้ เล่นได้เกมละ 10 ข้อ ไม่มีชื่ออังกฤษหลุด
        await pg.goto(url + "/games.html")
        await pg.wait_for_selector(".opt", timeout=20000)
        import re as _re
        for g in ("counter", "speed"):
            await pg.click(f"button[data-g={g}]")
            for _ in range(10):
                await pg.wait_for_selector(".opt, .pickable", timeout=20000)
                if _re.search(r"\b[A-Z][a-z]{2,}", await pg.inner_text("#game")): probs.append(f"มินิเกม {g}: มีชื่ออังกฤษหลุด")
                if g == "speed":
                    for i in range(3): await pg.click(f".pickable >> nth={i}")
                else:
                    await pg.click(".opt >> nth=0")
                await pg.click("#next")
        print("  มินิเกม 2 เกม เล่นเกมละ 10 ข้อ", flush=True)
        # หน้า ศึกกิลด์ข้ามพิภพ: เปิดได้ มีการ์ด ไม่มีปุ่มบ้าน ทุกแท็บใช้ได้ ไม่มีคำว่า บ้าน X★ / undefined / NaN หลุด
        await pg.goto(url + "/wgb.html?audit=1")
        await pg.wait_for_selector("#list .head", timeout=20000)
        n_w = await pg.locator("#list .head").count()
        if n_w < 50: probs.append(f"wgb: การ์ดน้อยผิดปกติ ({n_w})")
        if await pg.locator("#baseSeg").count(): probs.append("wgb: ยังมีปุ่มบ้าน 4★/5★")
        for m in ("def", "atk", "stats"):
            await pg.click(f"#tabs [data-m={m}]"); await pg.wait_for_timeout(400)
            if m != "stats":
                await pg.click("#list .head >> nth=0"); await pg.wait_for_timeout(300)
            txt = await pg.inner_text("main")
            if _re.search(r"บ้าน \d★|undefined|NaN", txt): probs.append(f"wgb {m}: มีข้อความไม่ควรมี (บ้าน★/undefined/NaN)")
        print(f"  หน้าข้ามพิภพ การ์ด {n_w} · 3 แท็บ", flush=True)
        if errs: probs += [f"error ในหน้า: {e}" for e in errs[:5]]
        await b.close()
    return probs


def main():
    port = free_port()
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1)
        probs = asyncio.run(run(f"http://127.0.0.1:{port}"))
    finally:
        srv.terminate()
    if probs:
        print(f"❌ ไม่ผ่าน {len(probs)} จุด — ห้ามอัป")
        for x in probs[:50]: print("  -", x)
        sys.exit(1)
    print("✅ ผ่านทุกข้อ")


if __name__ == "__main__":
    main()
