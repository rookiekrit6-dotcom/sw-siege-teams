"""สร้างไฟล์ที่หน้าเว็บโหลดจริงจาก data/matchups.json (ไฟล์หลักที่สคริปต์นำเข้าเขียน)
- data/mu.json  : ข้อมูลทีมแบบเบา (ไม่มีรายละเอียดรูน) โหลดทุกครั้งที่เปิดเว็บ
- data/rs.json  : รายละเอียดรูนแต่ละตัว โหลดตอนกด "ดูรูนทีมตี" ครั้งแรกเท่านั้น
- tools/rune_stats.json : สถิติแนวรูนที่ใช้ชนะ (ใช้เอง ไม่ขึ้นเว็บ)
เรียกอัตโนมัติจาก tools/bump.py

กฎรวมร่างคอลแลบ: ตาราง data/collab.json (ใช้ตารางเดียวกับหน้าเว็บ)
การ์ดที่ทีมตี + เด็คเดียวกันหลังรวมร่าง → เหลือใบเดียว เลือกชุดรูนตามลำดับ
  มีรูนครบกว่า → แนวรูนชนะบ่อยกว่า (สถิติ) → ตีล่าสุด → นำเข้าทีหลัง
ไกด์เทิร์นแรกของทุกใบรวมกัน · วันที่/ป้ายใหม่ใช้ค่าล่าสุด"""
import json, os, re
from collections import defaultdict, Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
load = lambda p: json.load(open(os.path.join(D, p), encoding="utf-8"))
d = load("matchups.json")
mons = load("monsters.json")
collab = {int(k): int(v) for k, v in load("collab.json").items()}

# ---------- ชื่อร่างต้นฉบับ (ตรรกะเดียวกับ mergeCollab ใน app.js) ----------
by_id = {v["id"]: k for k, v in mons.items() if v.get("id")}
AL = {}
for k, v in mons.items():
    i = v.get("id") or 0
    tf = collab.get(i // 100)
    tk = tf and by_id.get(tf * 100 + i % 100)
    if tk and tk != k:
        AL[k] = tk
canon = lambda n: AL.get(n, n)


# ---------- สถิติแนวรูน (เซ็ต + ค่าหลักช่อง 2/4/6) รายมอน ----------
def style(rs):
    return "+".join(sorted(rs.get("sets") or [])) + " | " + "/".join(rs.get("main") or [])


stats = defaultdict(Counter)
for x in d["matchups"]:
    for r in x.get("runes") or []:
        if r.get("rs"):
            stats[canon(r["m"])][style(r["rs"])] += 1


def score(x):
    rr = [r for r in x.get("runes") or [] if r.get("rs")]
    num = int((re.search(r"\d+$", str(x["id"])) or [0])[0] or 0)
    return (len(rr), sum(stats[canon(r["m"])][style(r["rs"])] for r in rr), x.get("date") or "", num)


# ---------- รวมไกด์เทิร์นแรก ----------
def guide_full(g):
    if not g:
        return None
    if "seqs" not in g:  # รูปแบบเก่า (เกมเดียว)
        old = g.get("first") or []
        g = {"games": g.get("games", 1), "order": [f["m"] for f in old],
             "seqs": {f["m"]: {json.dumps(f.get("steps") or [{"s": f["s"], "t": f.get("t")}], ensure_ascii=False): g.get("games", 1)} for f in old}}
    return g


def canon_steps(k):
    st = json.loads(k)
    for s in st:
        if s.get("t"):
            s["t"] = canon(s["t"])
    return json.dumps(st, ensure_ascii=False)


def guide_merge(gs):
    out = {"games": 0, "order": [], "seqs": {}}
    for g in filter(None, map(guide_full, gs)):
        out["games"] += g.get("games", 1)
        for m in g.get("order") or list(g["seqs"]):
            if canon(m) not in out["order"]:
                out["order"].append(canon(m))
        for m, seq in g["seqs"].items():
            tgt = out["seqs"].setdefault(canon(m), {})
            for k, c in seq.items():
                k2 = canon_steps(k)
                tgt[k2] = tgt.get(k2, 0) + c
    if not out["games"]:
        return None
    out["first"] = []
    for m in out["order"]:
        if out["seqs"].get(m):
            k, c = max(out["seqs"][m].items(), key=lambda kv: kv[1])
            out["first"].append({"m": m, "steps": json.loads(k), "n": c})
    return out


# ---------- ตัดการ์ดซ้ำหลังรวมร่าง ----------
groups = defaultdict(list)
for x in d["matchups"]:
    key = (x.get("b") or "", tuple(sorted(map(canon, x["atk"]))), tuple(sorted(map(canon, x["def"]))))
    groups[key].append(x)

alias, kept, picks = {}, [], []
for key, xs in groups.items():
    if len(xs) == 1:
        kept.append(xs[0])
        continue
    xs = sorted(xs, key=score, reverse=True)
    win = dict(xs[0])
    win["date"] = max((y.get("date") or "") for y in xs) or win.get("date")
    win["added"] = max((y.get("added") or "") for y in xs) or win.get("added")
    g = guide_merge([y.get("guide") for y in xs])
    if g:
        win["guide"] = g
    for y in xs[1:]:
        alias[y["id"]] = win["id"]
    kept.append(win)
    picks.append({"เลือก": xs[0]["id"], "คะแนน": [list(score(y)) for y in xs], "การ์ด": [y["id"] for y in xs],
                  "ทีมตี": list(key[1]), "เด็ค": list(key[2])})
order = {x["id"]: i for i, x in enumerate(d["matchups"])}
kept.sort(key=lambda x: order[x["id"]])

# ---------- ไฟล์ที่เว็บโหลด ----------
rs, out = {}, []
for x in kept:
    y = dict(x)
    y.pop("refs", None)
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
dump = lambda o, p: open(p, "w", encoding="utf-8").write(json.dumps(o, ensure_ascii=False, separators=(",", ":")))
dump({"updated": d.get("updated", ""), "alias": alias, "matchups": out}, os.path.join(D, "mu.json"))
dump(rs, os.path.join(D, "rs.json"))
json.dump({"หมายเหตุ": "สถิติแนวรูนที่ใช้ตีชนะ (เซ็ต | ค่าหลักช่อง 2/4/6) นับรวมร่างคอลแลบ · ใช้เลือกชุดรูนของการ์ดที่ซ้ำ ไม่ขึ้นเว็บ",
           "มอน": {m: dict(c.most_common()) for m, c in sorted(stats.items(), key=lambda kv: -sum(kv[1].values()))},
           "การเลือกการ์ดซ้ำ": picks},
          open(os.path.join(ROOT, "tools", "rune_stats.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("mu.json", os.path.getsize(os.path.join(D, "mu.json")), "bytes · rs.json", os.path.getsize(os.path.join(D, "rs.json")),
      "bytes · การ์ดซ้ำที่รวม", len(alias))
