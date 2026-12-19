"""นำเข้าบันทึกศึกกิลด์ข้ามพิภพ (World Guild Battle) จาก full_log.txt ของ SWEX → data/wgb/history.json

วิธีเก็บข้อมูล: ในเกมเปิดหน้า ศึกกิลด์ข้ามพิภพ → บันทึกการต่อสู้ (ไม่ต้องกดดูรีเพลย์)
คำสั่งในล็อก: GetServerGuildWarBattleLogByGuild (ได้ 5 แมตช์ล่าสุด ครั้งละ 5 รอบต่อการตี)

ไฟล์ผลลัพธ์ใช้รูปแบบเดียวกับ data/history.json ของสงครามยึดครอง
  rows: [วันที่ (เวลาไทย), date_id ของแมตช์, "5", id ทีมตี 3 ตัว, id เด็คศัตรู 3 ตัว, ชนะ 1/0]
  seen: "log_id-รอบ" ที่นำเข้าแล้ว (นำเข้าซ้ำได้ ไม่นับซ้ำ)
ไม่เก็บชื่อผู้เล่น ชื่อกิลด์ หรือ wizard_id ใด ๆ

ใช้:  python3 tools/import_wgb.py <full_log.txt> [--dry]
"""
import json, os, sys, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "wgb", "history.json")
CMD = '"command":"GetServerGuildWarBattleLogByGuild"'


def responses(path):
    with open(path, encoding="utf-8", errors="replace") as f:
        for line in f:
            if CMD not in line or '"ret_code"' not in line:
                continue
            i = line.find("{")
            try:
                j = json.loads(line[i:])
            except Exception:
                continue
            if j.get("ret_code") == 0 and j.get("log_type") == 1:
                yield j


def bkk_date(ts):
    return datetime.datetime.fromtimestamp(ts, datetime.timezone(datetime.timedelta(hours=7))).strftime("%Y-%m-%d")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry" in sys.argv
    if not args:
        print(__doc__); sys.exit(1)
    try:
        cur = json.load(open(OUT, encoding="utf-8"))
    except FileNotFoundError:
        cur = {"updated": "", "rows": [], "seen": []}
    seen = set(cur["seen"])
    add = []
    matches = set()
    for j in responses(args[0]):
        for ml in j.get("match_log_list", []):
            for b in ml.get("battle_log_list", []):
                if b.get("log_type") != 1:
                    continue  # 1 = กิลด์เราเป็นฝ่ายตี · 2 = ฝั่งตั้งรับ (เด็คกิลด์เรา) ไม่เอาตามที่ตกลงไว้
                info = b.get("view_battle_deck_info") or []
                if len(info) != 2:
                    continue
                atk, dfn = info
                res = b.get("win_lose_list") or []
                for r, (a, d, w) in enumerate(zip(atk, dfn, res)):
                    k = f"{b['log_id']}-{r}"
                    a = [int(x) for x in a if x]  # 0 = ช่องว่าง (ตีด้วย 1–2 ตัว)
                    d = [int(x) for x in d if x]
                    if k in seen or not a or not d or w not in (1, 2, 3):
                        continue
                    seen.add(k)
                    add.append([bkk_date(b["log_ts"]), int(b.get("date_id") or ml.get("date_id")), "5", a, d, 1 if w == 1 else 0])
                    matches.add(b.get("match_id"))
    print(f"ไฟต์ใหม่ {len(add)} (ชนะ {sum(r[5] for r in add)}) จาก {len(matches)} แมตช์ · เดิม {len(cur['rows'])}")
    if dry or not add:
        return
    cur["rows"] += add
    cur["rows"].sort(key=lambda r: (r[0], r[1]))
    cur["seen"] = sorted(seen)
    cur["updated"] = max(r[0] for r in cur["rows"])
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(cur, f, ensure_ascii=False, separators=(",", ":"))
    print("บันทึก", OUT, len(cur["rows"]), "ไฟต์")


if __name__ == "__main__":
    main()
