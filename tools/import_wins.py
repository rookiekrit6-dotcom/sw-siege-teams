"""เพิ่ม "ทีมตีที่ชนะ" จากบันทึกการต่อสู้ของกิลด์ใน full_log.txt (ไม่มีรูน มีแค่มอน 3 ตัว + ผลแพ้ชนะ + ฐานจริง)

  python tools/import_wins.py path/to/full_log.txt [--dry]

คู่ที่มีบนเว็บแล้ว (ทีมตี+ตั้งรับ+บ้านเดียวกัน) ไม่เพิ่มซ้ำ แค่บวกจำนวนชนะ/แพ้ให้ · ไม่เก็บชื่อผู้เล่น/กิลด์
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
    mp = os.path.join(D, "matchups.json"); data = json.load(open(mp, encoding="utf-8"))
    seen = set(data.get("logseen") or [])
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
                        if e.get("log_type") == 1 and len(v) == 2 and len(v[0]) == 3 and len(v[1]) == 3:
                            logs[e["log_id"]] = e
    def names(ids):
        out = []
        for mid in ids:
            k = by_fam.get(fam(mid)) or add_monster(mid, mons, a.dry)
            if k: by_fam[fam(mid)] = k
            out.append(k)
        return out
    agg = {}
    for lid, e in logs.items():
        if lid in seen: continue
        atk, dfn = names(e["view_battle_deck_info"][0]), names(e["view_battle_deck_info"][1])
        if None in atk or None in dfn: continue
        bt = btype.get((e.get("siege_id"), e.get("base_number")), btype.get(e.get("base_number")))
        base = ("4" if bt == 3 else "5") if bt is not None else ("4" if all((mons[k].get("s") or 9) <= 4 for k in dfn) else "5")
        g = agg.setdefault((base, tuple(sorted(atk)), tuple(sorted(dfn))), {"atk": atk, "def": dfn, "w": 0, "l": 0, "date": ""})
        if e.get("win_lose") == 1:
            g["w"] += 1; g["date"] = max(g["date"], datetime.datetime.fromtimestamp(e.get("log_timestamp") or 0, BKK).date().isoformat())
        else: g["l"] += 1
        seen.add(lid)
    def b_of(x):
        return x.get("b") or ("4" if all((mons.get(k, {}).get("s") or 9) <= 4 for k in x["def"]) else "5")
    n = 1 + max([int(x["id"][1:]) for x in data["matchups"] if x["id"][1:].isdigit()] or [0])
    today, added, upd = datetime.date.today().isoformat(), 0, 0
    for (base, ak, dk), g in agg.items():
        ex = next((x for x in data["matchups"] if tuple(sorted(x["atk"])) == ak and tuple(sorted(x["def"])) == dk and b_of(x) == base), None)
        if ex:
            ex["w"] = ex.get("w", 0) + g["w"]; ex["l"] = ex.get("l", 0) + g["l"]; upd += 1
        elif g["w"]:
            data["matchups"].append({"id": f"m{n}", "src": "log", "atk": g["atk"], "def": g["def"], "date": g["date"], "added": today, "season": None, "note": "", "b": base, "w": g["w"], "l": g["l"]}); n += 1; added += 1
    print(f"บันทึกการตี {len(logs)} · คู่ใหม่ที่ชนะ (ไม่มีรูน) {added} · บวกสถิติให้คู่เดิม {upd}")
    if not a.dry:
        data["logseen"] = sorted(seen); data["updated"] = today
        json.dump(data, open(mp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        open(os.path.join(D, "monsters.json"), "w", encoding="utf-8").write(json.dumps(mons, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
