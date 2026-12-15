"""สรุปสงครามรายรอบของกิลด์ — สถิติส่วนตัว ไม่ขึ้นเว็บ
รัน: python3 tools/round_stats.py  → เขียน tools/round_stats.json และพิมพ์ตาราง"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rows = json.load(open(os.path.join(R, "data/history.json")))["rows"]
out = []
for sid in sorted({r[1] for r in rows}, reverse=True):
    rs = [r for r in rows if r[1] == sid]
    w = sum(1 for r in rs if r[5])
    out.append({"รอบ": sid, "วันที่": max(r[0] for r in rs), "ตี": len(rs), "ชนะ": w,
                "ชนะ%": round(w * 100 / len(rs)), "เจอเด็ค": len({(r[2], tuple(sorted(r[4]))) for r in rs})})
json.dump(out, open(os.path.join(R, "tools/round_stats.json"), "w"), ensure_ascii=False, indent=1)
for o in out: print(f"{o['วันที่']}  ตี {o['ตี']} · ชนะ {o['ชนะ']} ({o['ชนะ%']}%) · เจอ {o['เจอเด็ค']} เด็ค")
