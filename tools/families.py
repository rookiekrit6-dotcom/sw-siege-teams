"""เติมชื่อตระกูล (ชื่อก่อนอเวค) ให้มอนทุกตัวใน data/monsters.json: f = ชื่อไทย, fe = ชื่ออังกฤษ
ชื่อไทยมาจาก tools/family_th.json (แก้คำแปลที่ไฟล์นั้น แล้วรันสคริปต์นี้ใหม่) · มอนคอลแลบ/ตัวพิเศษที่ไม่มีชื่อตระกูล → ไม่ใส่ (เว็บใช้ชื่อเดิม)
  python tools/families.py"""
import json, os
T = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(os.path.dirname(T), "data")
sw = {r[0]: r for r in json.load(open(os.path.join(T, "swarfarm_monsters.json"), encoding="utf-8"))}
th = json.load(open(os.path.join(T, "family_th.json"), encoding="utf-8"))
p = os.path.join(D, "monsters.json"); mons = json.load(open(p, encoding="utf-8"))
n, miss = 0, set()
for k, v in mons.items():
    v.pop("f", None); v.pop("fe", None)
    i = v.get("id")
    r = sw.get((i // 100) * 100 + i % 10) if i else None
    if not r or r[3] == v.get("en"):
        continue
    if r[3] in th:
        v["f"], v["fe"] = th[r[3]], r[3]; n += 1
    elif r[3].isascii():
        miss.add(r[3])
open(p, "w", encoding="utf-8").write(json.dumps(mons, ensure_ascii=False, separators=(",", ":")))
json.dump(th, open(os.path.join(D, "family_th.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("ใส่ชื่อตระกูล", n, "ตัว จาก", len(mons), "· ตระกูลที่ยังไม่มีคำแปล:", sorted(miss) or "-")
