"""สมุดบันทึกการตี: เก็บ "รายการดิบ" ทุกครั้งที่กิลด์เราไปตีในสงครามแห่งการยึดครอง สะสมทุกรอบ

  python tools/import_history.py path/to/full_log.txt [--dry]

ที่มา: หน้า "บันทึกการต่อสู้" ของกิลด์ (GetGuildSiegeBattleLog) — เกมส่งผลแพ้/ชนะมาให้ทุกบรรทัด ไม่ต้องกดดูทีละอัน
เก็บลง data/history.json หนึ่งแถวต่อการตีหนึ่งครั้ง: [วันที่, รหัสรอบ, บ้าน "4"/"5", [id มอนทีมตี x3], [id มอนตั้งรับ x3], ชนะ 1/แพ้ 0]
ไม่เก็บชื่อผู้เล่น/ชื่อกิลด์ · การตีครั้งเดียวกันนับครั้งเดียว (ดูจาก log_id) · สถิติบนเว็บทั้งหมดคำนวณจากไฟล์นี้
ไฟล์บันทึกมีรหัสเข้าระบบ — ห้าม commit
"""
import argparse, datetime, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from import_swex import D, BKK, fam, add_monster  # noqa: E402
from import_siege import blocks, walk  # noqa: E402


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("logs", nargs="+"); ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    mons = json.load(open(os.path.join(D, "monsters.json"), encoding="utf-8"))
    by_fam = {fam(v["id"]): k for k, v in mons.items() if v.get("id")}
    hp = os.path.join(D, "history.json")
    H = json.load(open(hp, encoding="utf-8")) if os.path.exists(hp) else {"rows": [], "seen": []}
    seen = set(H["seen"])
    btype, logs = {}, {}
    for p in a.logs:
        for name, req, resp in blocks(open(p, encoding="utf-8", errors="replace").read()):
            for d in walk(resp):
                if "base_number" in d and "base_type" in d:
                    btype[(d.get("siege_id"), d["base_number"])] = d["base_type"]; btype[d["base_number"]] = d["base_type"]
            if name == "GetGuildSiegeBattleLog":
                for L in resp.get("log_list") or []:
                    for e in (L.get("battle_log_list") or []) if isinstance(L, dict) else []:
                        v = e.get("view_battle_deck_info") or []
                        if e.get("log_type") == 1 and len(v) == 2:
                            logs[e["log_id"]] = e
    new_mons = []
    def ids(ms):  # แปลงเป็น id หลักของมอนในเว็บ (ตัวเดียวกันทั้งร่างตื่น/ไม่ตื่น)
        out = []
        for mid in ms:
            k = by_fam.get(fam(mid))
            if not k:
                k = add_monster(mid, mons, a.dry)
                if k: by_fam[fam(mid)] = k; new_mons.append(k)
            out.append(mons[k]["id"] if k else None)
        return out
    added = 0
    for lid, e in sorted(logs.items()):
        if lid in seen: continue
        # ช่องว่าง (0) ตัดทิ้ง · ทีมตี 2 ตัวเก็บ · ทีมตีตัวเดียวเก็บเฉพาะที่ชนะ (แพ้ตัวเดียว = เข้าไปโยน ไม่นับ)
        am, dm = [m for m in e["view_battle_deck_info"][0] if m], [m for m in e["view_battle_deck_info"][1] if m]
        if not am or not dm or (len(am) == 1 and e.get("win_lose") != 1): continue
        atk, dfn = ids(am), ids(dm)
        if None in atk or None in dfn: continue
        bt = btype.get((e.get("siege_id"), e.get("base_number")), btype.get(e.get("base_number")))
        stars = {v["id"]: v.get("s") or 9 for v in mons.values()}
        base = ("4" if bt == 3 else "5") if bt is not None else ("4" if all(stars[i] <= 4 for i in dfn) else "5")
        date = datetime.datetime.fromtimestamp(e.get("log_timestamp") or 0, BKK).date().isoformat()
        H["rows"].append([date, e.get("siege_id"), base, atk, dfn, 1 if e.get("win_lose") == 1 else 0])
        seen.add(lid); added += 1
    H["rows"].sort(key=lambda r: (r[0], r[1] or 0))
    w = sum(r[5] for r in H["rows"])
    print(f"บันทึกการตีใน log {len(logs)} · เพิ่มใหม่ {added} · สะสมทั้งหมด {len(H['rows'])} ครั้ง (ชนะ {w}) · {len({r[1] for r in H['rows']})} รอบ")
    if new_mons: print("มอนใหม่ (ชื่ออังกฤษ รอชื่อไทย):", ", ".join(new_mons))
    if not a.dry and (added or new_mons):
        H["seen"] = sorted(seen); H["updated"] = datetime.date.today().isoformat()
        with open(hp, "w", encoding="utf-8") as f:
            f.write('{"updated":%s,\n"rows":[\n%s\n],\n"seen":%s}\n' % (json.dumps(H["updated"]), ",\n".join(json.dumps(r, separators=(",", ":")) for r in H["rows"]), json.dumps(H["seen"], separators=(",", ":"))))
        if new_mons:
            open(os.path.join(D, "monsters.json"), "w", encoding="utf-8").write(json.dumps(mons, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
