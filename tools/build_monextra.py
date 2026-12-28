"""สร้างข้อมูลเสริมของหน้าต่างมอน (สกิล ลีดสกิล รูนที่เจอในสงคราม) → data/mon/<id>.json
ข้อมูลสกิล/ลีด: SWARFARM (tools/cache/sf_*.json) · รูน: data/rs.json (เฉพาะ Lv40 6★) · รวมร่างคอลแลบกับร่างปกติ (data/collab.json)
รัน: python3 tools/build_monextra.py"""
import json, os, statistics, collections
R = os.path.dirname(os.path.abspath(__file__)) + "/.."
J = lambda p: json.load(open(f"{R}/{p}", encoding="utf-8"))
sf = J("tools/cache/sf_monsters.json"); sf = sf if isinstance(sf, list) else list(sf.values())
SK = {s["id"]: s for s in J("tools/cache/sf_skills.json")}
BY = {m["com2us_id"]: m for m in sf}
rc = J("data/runecalc.json"); RC = {x["id"]: x for x in rc}
ms = J("data/monsters.json"); ms = list(ms.values()) if isinstance(ms, dict) else ms
col = {int(k): int(v) for k, v in J("data/collab.json").items()}
FX = {n: c for c, n in [("atk","Increase ATK"),("def","Increase DEF"),("spd","Increase ATK SPD"),("cr","Increase CRI Rate"),("imm","Immunity"),("shd","Shield"),("inv","Invincible"),("end","Endure"),("rec","Recovery"),("ctr","Counter"),("crr","Increase CRI Resist"),("rfl","Reflect DMG"),("dfd","Defend"),("sp","Soul Protection"),("thr","Threat"),
  ("bdef","Decrease DEF"),("batk","Decrease ATK"),("slow","Decrease ATK SPD"),("stun","Stun"),("slp","Sleep"),("frz","Freeze"),("prv","Provoke"),("sil","Silence"),("obl","Oblivion"),("dot","Continuous DMG"),("brd","Brand"),("unr","Unrecoverable"),("blk","Beneficial Effects Blocked"),("gl","Increase Glancing Hit Chance"),("bmb","Bomb"),("seal","Seal"),
  ("up","Increase ATB"),("down","Decrease ATB"),("abs","Absorb ATB"),("strip","Remove Buff"),("steal","Steal Buff"),("heal","Heal"),("cls","Cleanse"),("rev","Revive"),("cdr","Reduce Cooltime"),("cdu","Increase Cooltime"),("turn","Additional Turn"),("ign","Ignore DEF"),("dhp","Destroy HP"),("anti","Anti-Revive")]}
def canon(i):
    f, e = divmod(i, 100)
    if f in col: i = col[f] * 100 + e
    return i
name2id = {}
for x in rc: name2id[x["n"]] = x["id"]
for x in ms: name2id.setdefault(x["n"], x["id"])
# รูนจากสงคราม (รวมตาม id ร่างปกติ)
builds = collections.defaultdict(list); fromnames = collections.defaultdict(set); seen = set()
for mid, v in J("data/rs.json").items():
    for n, b in v.items():
        if n not in name2id or b.get("lv") != 40 or b.get("cls") != 6 or not b.get("st"): continue
        c = canon(name2id[n])
        sig = (c, tuple(b["st"].get(k, 0) for k in ["hp","atk","def","spd","cr","cd","res","acc"]), tuple(b["sets"]), tuple(b["main"]))
        if sig in seen: continue  # รูนชุดเดียวกันที่เจอซ้ำหลายรอบ (คนเดิม) นับครั้งเดียว
        seen.add(sig); builds[c].append(b); fromnames[c].add(n)
def q(vals):
    v = sorted(vals); n = len(v)
    if n == 1: return [v[0], v[0], v[0]]
    qs = statistics.quantiles(v, n=4, method="inclusive")
    return [round(qs[0]), round(statistics.median(v)), round(qs[2])]
def runeinfo(c):
    B = builds.get(c, [])
    if not B: return None
    n = len(B)
    combos = collections.Counter(" + ".join(b["sets"]) if b["sets"] else "ไม่ครบเซ็ต" for b in B)
    mains = [collections.Counter(b["main"][i] for b in B if len(b["main"]) == 3) for i in range(3)]
    st = {k: q([b["st"].get(k, 0) for b in B]) for k in ["hp","atk","def","spd","cr","cd","res","acc"]}  # ค่าที่ได้เพิ่ม (เลขสีเขียวในเกม) ไม่รวมค่าพื้นฐาน
    return {"n": n, "sets": combos.most_common(4), "mains": [m.most_common(3) for m in mains], "st": st}
AREA = {"General": "ทุกที่", "Guild": "สงครามกิลด์", "Arena": "อารีน่า", "Dungeon": "ดันเจี้ยน", "Element": "ธาตุ"}
EL = {"Fire": "ไฟ", "Water": "น้ำ", "Wind": "ลม", "Light": "แสง", "Dark": "มืด"}
ATT = {"Attack Speed": "SPD", "Attack Power": "ATK", "Defense": "DEF", "HP": "HP", "Critical Rate": "CRI Rate", "Critical DMG": "CRI Dmg", "Resistance": "ต้านทาน", "Accuracy": "แม่นยำ"}
os.makedirs(f"{R}/data/mon", exist_ok=True)
want = {x["id"] for x in ms}
made = 0
for i in want:
    c = canon(i); m = BY.get(c) or BY.get(i)
    if not m: continue
    ls = m.get("leader_skill")
    lead = None
    if ls: lead = {"s": ATT.get(ls["attribute"], ls["attribute"]), "v": ls["amount"], "a": AREA.get(ls["area"], ls["area"]) + (" " + EL.get(ls.get("element") or "", "") if ls["area"] == "Element" else "")}
    sk = []
    for sid in m["skills"]:
        s = SK.get(sid)
        if not s: continue
        fx = []
        for e in s["effects"]:
            cc = FX.get(e["effect"]["name"])
            if cc and cc not in fx: fx.append(cc)
        sk.append({"n": s["name"], "cd": s["cooltime"], "p": s["passive"], "fx": fx, "d": s["description"], "i": s["icon_filename"]})
    rcn = RC.get(c, {}).get("n")
    bb = RC.get(c, {}).get("b")
    out = {"id": i, "rc": rcn, "base": dict(zip(["hp","atk","def","spd","cr","cd","res","acc"], bb)) if bb else None, "lead": lead, "sk": sk, "rune": runeinfo(c), "from": sorted(fromnames.get(c, []))}
    json.dump(out, open(f"{R}/data/mon/{i}.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    made += 1
print("เขียน", made, "ไฟล์ · มีข้อมูลรูน", sum(1 for i in want if builds.get(canon(i))))
