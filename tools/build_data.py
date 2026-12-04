"""สร้างไฟล์ที่หน้าเว็บโหลดจริงจาก data/matchups.json (ไฟล์หลักที่สคริปต์นำเข้าเขียน)
- data/mu.json  : ข้อมูลทีมแบบเบา (ไม่มีรายละเอียดรูน) โหลดทุกครั้งที่เปิดเว็บ
- data/rs.json  : รายละเอียดรูนแต่ละตัว โหลดตอนกด "ดูรูนทีมตี" ครั้งแรกเท่านั้น
เรียกอัตโนมัติจาก tools/bump.py"""
import json, os
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
d = json.load(open(os.path.join(D, "matchups.json"), encoding="utf-8"))
rs, out = {}, []
for x in d["matchups"]:
    y = dict(x)
    if x.get("runes"):
        y["runes"] = []
        for r in x["runes"]:
            r2 = {k: v for k, v in r.items() if k != "rs"}
            if r.get("rs"):
                rs.setdefault(x["id"], {})[r["m"]] = r["rs"]
                r2["hasrs"] = 1
            y["runes"].append(r2)
    if x.get("guide"):  # หน้าเว็บใช้แค่ลำดับเทิร์นแรกที่สรุปแล้ว
        y["guide"] = {"games": x["guide"].get("games", 1), "first": x["guide"].get("first") or []}
    out.append(y)
dump = lambda o, p: open(os.path.join(D, p), "w", encoding="utf-8").write(json.dumps(o, ensure_ascii=False, separators=(",", ":")))
dump({"updated": d.get("updated", ""), "matchups": out}, "mu.json")
dump(rs, "rs.json")
print("mu.json", os.path.getsize(os.path.join(D, "mu.json")), "bytes · rs.json", os.path.getsize(os.path.join(D, "rs.json")), "bytes")
