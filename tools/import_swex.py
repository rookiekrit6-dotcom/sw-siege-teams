"""นำเข้าข้อมูลจากไฟล์บันทึก SWEX (FullLogger: full_log.txt) หน้า "ทดลองต่อสู้กิลด์"

  python tools/import_swex.py path/to/full_log.txt [--dry]

อ่านคำสั่ง:
  GetGuildTestDeckDetail  -> เด็คตั้งรับ + รายการรีเพลย์ที่ตีชนะ (ทีมตี + วันที่)
  GetGuildTestReplayData  -> รูนของทีมตี (ได้เมื่อกดดูรูน/กด ▶ ในเกม)
เก็บเฉพาะคู่ที่มีรูนทีมตีครบ 3 ตัว (ตามกติกาเว็บ) ไม่เก็บชื่อผู้เล่น/ชื่อกิลด์
ไฟล์บันทึกมีรหัสเข้าระบบของผู้ใช้ — ห้าม commit ไฟล์นี้ขึ้น repo
"""
import argparse, base64, datetime, json, os, re, subprocess, sys, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, "data")
SET = {1: "Energy", 2: "Guard", 3: "Swift", 4: "Blade", 5: "Rage", 6: "Focus", 7: "Endure", 8: "Fatal", 10: "Despair",
       11: "Vampire", 13: "Violent", 14: "Nemesis", 15: "Will", 16: "Shield", 17: "Revenge", 18: "Destroy", 19: "Fight",
       20: "Determination", 21: "Enhance", 22: "Accuracy", 23: "Tolerance", 24: "Seal", 25: "Intangible", 99: "Immemorial"}
FOUR = {3, 5, 8, 10, 11, 13, 17, 18}  # ชุด 4 ชิ้น
EFF = {1: "HP", 2: "HP%", 3: "ATK", 4: "ATK%", 5: "DEF", 6: "DEF%", 8: "SPD", 9: "CR", 10: "CD", 11: "RES", 12: "ACC"}
try:
    BASE_CR_ACC = json.load(open(os.path.join(D, "base_cr_acc.json")))
except Exception:
    BASE_CR_ACC = {}
BKK = datetime.timezone(datetime.timedelta(hours=7))


def blocks(text):
    for b in re.split(r"\nAPI Command: ", "\n" + text):
        name = b.split(" ", 1)[0].strip()
        if not (name.startswith("GetGuildTest") or name.startswith("GetGuildSiege")):
            continue
        i, j = b.find("Request:"), b.find("Response:")
        try:
            yield name, json.loads(b[i + 8:j].strip()), json.loads(b[j + 9:].strip())
        except Exception:
            continue


def fam(mid):
    return f"h{mid // 100}-{mid % 10}" if mid >= 1000000 else f"{mid // 100}-{mid % 10}"


def rune_summary(unit):
    """สรุปรูน: ชุด, ค่าหลักช่อง 2/4/6, ค่าที่บวกจากรูน (เหมือนเลขสีเขียวในเกม)"""
    runes = unit.get("runes") or []
    if isinstance(runes, dict):
        runes = list(runes.values())
    tot = {}
    sets = {}
    mains = {}
    for r in runes:
        sets[r["set_id"]] = sets.get(r["set_id"], 0) + 1
        effs = [r.get("pri_eff") or [0, 0], r.get("prefix_eff") or [0, 0]] + [[s[0], s[1] + (s[3] if len(s) > 3 else 0)] for s in r.get("sec_eff") or []]
        for t, v in effs:
            if t in EFF:
                tot[t] = tot.get(t, 0) + v
        if r["slot_no"] in (2, 4, 6) and r["pri_eff"][0] in EFF:
            mains[r["slot_no"]] = EFF[r["pri_eff"][0]]
    full = []
    left = dict(sets)
    intang = left.pop(25, 0)
    for sid, n in sorted(left.items(), key=lambda kv: -kv[1]):
        need = 4 if sid in FOUR else 2
        k = n // need
        if k == 0 and intang and n + intang >= need:
            intang -= need - n; k = 1
        full += [sid] * k
    base_hp, base_atk, base_def, base_spd = unit.get("con", 0) * 15, unit.get("atk", 0), unit.get("def", 0), unit.get("spd", 0)
    pct = lambda base, p: -(-base * p // 100)  # ปัดขึ้น
    hp_p = tot.get(2, 0) + 15 * full.count(1)
    atk_p = tot.get(4, 0) + 35 * full.count(8)
    def_p = tot.get(6, 0) + 15 * full.count(2)
    st = {
        "hp": tot.get(1, 0) + pct(base_hp, hp_p),
        "atk": tot.get(3, 0) + pct(base_atk, atk_p),
        "def": tot.get(5, 0) + pct(base_def, def_p),
        "spd": tot.get(8, 0) + (pct(base_spd, 25) if 3 in full else 0),
        "cr": tot.get(9, 0) + 12 * full.count(4),
        "cd": tot.get(10, 0) + 40 * full.count(5),
        "res": tot.get(11, 0) + 20 * full.count(7),
        "acc": tot.get(12, 0) + 20 * full.count(6),
    }
    # อาร์ติแฟค: ค่าหลัก (HP/ATK/DEF) นับรวมในเลขสีเขียวเหมือนในเกม · ออปชันรองเก็บเป็น [รหัส, ค่า]
    arts = []
    for a in sorted(unit.get("artifacts") or [], key=lambda a: a.get("slot", 0)):
        pe = a.get("pri_effect") or [0, 0]
        k = {100: "hp", 101: "atk", 102: "def"}.get(pe[0])
        if k:
            st[k] += pe[1]
        arts.append({"t": "el" if a.get("type") == 1 else "ar", "k": a.get("attribute") if a.get("type") == 1 else a.get("unit_style"),
                     "main": (k or "").upper(), "v": pe[1], "sub": [[e[0], e[1]] for e in a.get("sec_effects") or []]})
    slots = [None] * 6
    for r in runes:
        if 1 <= r["slot_no"] <= 6:
            slots[r["slot_no"] - 1] = SET.get(r["set_id"], str(r["set_id"]))
    cra = BASE_CR_ACC.get(str(unit.get("unit_master_id")))
    base = {"hp": base_hp, "atk": base_atk, "def": base_def, "spd": base_spd, "res": unit.get("resist", 15), "cd": 50}
    if cra:  # CRI Rate / แม่นยำพื้นฐาน เกมไม่ส่งมาในรีเพลย์ ใช้ตาราง data/base_cr_acc.json (ไม่มี = แสดงเฉพาะค่าที่บวก)
        base["cr"], base["acc"] = cra
    return {"sets": [SET.get(s, str(s)) for s in full], "main": [mains.get(2, "-"), mains.get(4, "-"), mains.get(6, "-")], "st": st, "n": len(runes),
            "slots": slots, "base": base, "lv": unit.get("unit_level"), "cls": unit.get("class"), "art": arts, "sk": unit.get("skills") or []}


SKILL_NOTE = "action_data: [ลำดับ, ชนิด(0=กดสกิล), สกิล(0=S1), ตัวเรา(0-2 ตามช่อง), เป้า(0-2 ฝั่งเรา, 3-5 ศัตรูตามช่อง), ?, สุ่ม]"


def first_moves(j, atk_keys, def_keys):
    """เทิร์นแรกของทีมตีแต่ละตัว (รวมเทิร์นพิเศษที่ได้ต่อทันที) เรียงตามลำดับที่ได้เล่น"""
    steps, order, done, cur = {}, [], set(), None
    for a in j.get("action_data") or []:
        if len(a) < 5 or a[1] != 0 or not (0 <= a[3] < 3):
            continue
        u = a[3]
        if u != cur and cur is not None:
            done.add(cur)
        cur = u
        if u in done:
            continue
        if u not in steps:
            steps[u] = []; order.append(u)
        steps[u].append({"s": a[2] + 1, "t": def_keys[a[4] - 3] if 3 <= a[4] < 6 else None})
    return [{"m": atk_keys[u], "steps": steps[u]} for u in order]


ICON_URL = "https://raw.githubusercontent.com/PeteAndersen/swarfarm/master/herders/static/herders/images/monsters/unit_icon_{}.png"
ELEM = {"Water": "water", "Fire": "fire", "Wind": "wind", "Light": "light", "Dark": "dark"}


def add_monster(mid, mons, dry):
    """มอนที่เว็บยังไม่มี: ดึงชื่อ/ธาตุจากรายการ SWARFARM (tools/swarfarm_monsters.json) + ไอคอนจาก GitHub
    ชื่อไทยเอาจาก tools/th_names.json ถ้าไม่มีจะใช้ชื่ออังกฤษไปก่อน (th_pending) แล้วค่อยแก้"""
    sw = {r[0]: r for r in json.load(open(os.path.join(ROOT, "tools", "swarfarm_monsters.json"), encoding="utf-8"))}
    r = sw.get(mid)
    if not r:
        return None
    th = json.load(open(os.path.join(ROOT, "tools", "th_names.json"), encoding="utf-8")) if os.path.exists(os.path.join(ROOT, "tools", "th_names.json")) else {}
    name = th.get(str(mid)) or r[3]
    key = name if name not in mons else f"{name} ({ELEM.get(r[4], r[4])})"
    n = 1 + max([int(re.sub(r"\D", "", os.path.basename(v["img"])) or 0) for v in mons.values() if os.path.basename(v["img"]).startswith("a")] or [0])
    img = f"img/mon/a{n:03d}.webp"
    if not dry:
        tmp = os.path.join(ROOT, ".icon.png")
        if subprocess.run(["curl", "-sf", "-o", tmp, ICON_URL.format(r[1])]).returncode == 0:
            from PIL import Image
            im = Image.open(tmp).convert("RGBA"); bg = Image.new("RGB", im.size, (40, 40, 48)); bg.paste(im, mask=im.split()[3])
            bg.resize((96, 96), Image.LANCZOS).save(os.path.join(ROOT, img), "WEBP", quality=82, method=6); os.remove(tmp)
    mons[key] = {"n": key, "el": ELEM.get(r[4], "light"), "img": img, "id": mid, "en": r[3], "s": r[2]}
    if str(mid) not in th:
        mons[key]["th_pending"] = True
    return key


def guide_add(g, moves):
    """รวมสถิติเทิร์นแรกหลายเกม: นับลำดับสกิลของแต่ละตัว แล้วเลือกแบบที่เจอบ่อยสุด"""
    g = g or {"games": 0, "order": [], "seqs": {}}
    if "seqs" not in g:  # รูปแบบเก่า (เกมเดียว)
        old = g.get("first") or []
        g = {"games": g.get("games", 1), "order": [f["m"] for f in old],
             "seqs": {f["m"]: {json.dumps(f.get("steps") or [{"s": f["s"], "t": f.get("t")}], ensure_ascii=False): g.get("games", 1)} for f in old}}
    g["games"] += 1
    for f in moves:
        if f["m"] not in g["order"]:
            g["order"].append(f["m"])
        k = json.dumps(f["steps"], ensure_ascii=False)
        g["seqs"].setdefault(f["m"], {})[k] = g["seqs"].get(f["m"], {}).get(k, 0) + 1
    g["first"] = []
    for m in g["order"]:
        if m in g["seqs"]:
            k, c = max(g["seqs"][m].items(), key=lambda kv: kv[1])
            g["first"].append({"m": m, "steps": json.loads(k), "n": c})
    return g


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("logs", nargs="+")
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--refresh", action="store_true", help="คำนวณข้อมูลรูนของคู่ที่มีอยู่แล้วใหม่จาก log (ใช้เมื่อเพิ่มช่องข้อมูล)")
    ap.add_argument("--practice", action="store_true", help="นำเข้ารีเพลย์หน้าทดลองต่อสู้ด้วย (ปกติข้าม)")
    a = ap.parse_args()
    mons = json.load(open(os.path.join(D, "monsters.json"), encoding="utf-8"))
    by_fam = {}
    for k, v in mons.items():
        if v.get("id"):
            by_fam.setdefault(fam(v["id"]), k)
    replays = {}   # replay_info_ref -> {atk ids, def ids, date}
    runes = {}     # replay_info_ref -> [summary x3] (ตามลำดับทีมตี)
    base_type, rid_base = {}, {}
    for path in a.logs:
        text = open(path, encoding="utf-8", errors="replace").read()
        for name, req, resp in blocks(text):
            # ประเภทฐานจริงจากเกม: base_type 3 = บ้าน 4★ / รีเพลย์ผูกกับฐานผ่านบันทึกการต่อสู้
            for x in resp.get("base_list") or []:
                base_type[(x.get("siege_id"), x.get("base_number"))] = x.get("base_type")
            if name == "GetGuildSiegeBattleLog":
                for L in resp.get("log_list") or []:
                    for e in (L.get("battle_log_list") or []) if isinstance(L, dict) else []:
                        if e.get("replay_rid_ref"):
                            rid_base["s%s" % e["replay_rid_ref"]] = (e.get("siege_id"), e.get("base_number"), e.get("log_timestamp"))
            if name in ("GetGuildTestDeckDetail", "GetGuildTestDeckList"):
                det = resp if name == "GetGuildTestDeckDetail" else resp.get("detail_info") or {}
                for rp in det.get("replay_list") or []:
                    bi = rp.get("battle_info") or {}
                    if not bi.get("unit_list") or not bi.get("opp_unit_list"):
                        continue
                    replays[rp["replay_info_ref"]] = {
                        "atk": bi["unit_list"][0], "def": bi["opp_unit_list"][0],
                        "date": datetime.datetime.fromtimestamp(bi.get("end_time") or rp.get("battle_key") or 0, BKK).date().isoformat(),
                    }
            elif name in ("GetGuildTestReplayData", "GetGuildSiegeBattleReplayData"):
                siege = name == "GetGuildSiegeBattleReplayData"
                ref = ("s%s" % req.get("replay_rid_ref")) if siege else req.get("replay_info_ref")
                raw = resp.get("replay_data")
                for rd in ([{"data": raw}] if isinstance(raw, str) else raw or []):
                    try:
                        j = json.loads(zlib.decompress(base64.b64decode(rd["data"])))
                    except Exception:
                        continue
                    users = (j.get("battle_info") or {}).get("battle_users") or []
                    if not users:
                        continue
                    units = sorted(users[0].get("battle_units") or [], key=lambda u: u.get("pos_id", 0))
                    runes[ref] = [(u["unit"]["unit_master_id"], rune_summary(u["unit"])) for u in units]
                    if ref not in replays and len(users) > 1:
                        dunits = [u["unit"]["unit_master_id"] for u in sorted(users[1].get("battle_units") or [], key=lambda u: u.get("pos_id", 0))]
                        replays[ref] = {"atk": [m for m, _ in runes[ref]], "def": dunits, "date": None}
                    if siege:
                        win = (j.get("win_lose_data") or j.get("win_lose"))
                        replays[ref].update(siege=True, win=win, j=j,
                                            date=datetime.datetime.fromtimestamp(resp.get("tvalue") or 0, BKK).date().isoformat())
    data = json.load(open(os.path.join(D, "matchups.json"), encoding="utf-8"))
    refreshed = 0
    if a.refresh:
        for x in data["matchups"]:
            ref = x.get("ref")
            if x.get("src") != "swex" or ref not in runes:
                continue
            summ = {by_fam.get(fam(mid)): s for mid, s in runes[ref]}
            for r in x.get("runes") or []:
                if r.get("rs") and r["m"] in summ:
                    r["rs"], r["spd"] = summ[r["m"]], summ[r["m"]]["st"]["spd"]
            refreshed += 1
        print("คำนวณรูนใหม่", refreshed, "คู่")
    have = {r for x in data["matchups"] for r in ([x.get("ref")] + (x.get("refs") or [])) if r}
    n = 1 + max([int(x["id"][1:]) for x in data["matchups"] if x["id"][1:].isdigit()] or [0])
    today = datetime.date.today().isoformat()
    missing, added, skipped, new_mons = set(), 0, 0, []
    merged = 0
    for ref, rp in sorted(replays.items(), key=lambda kv: str(kv[0])):
        if ref in have:
            continue
        if not rp.get("siege") and not a.practice:
            continue
        na = len(rp["atk"])
        if ref not in runes or na not in (1, 2, 3) or len(runes[ref]) != na or not rp["def"]:
            skipped += 1
            continue
        keys = []
        for mid in rp["atk"] + rp["def"]:
            k = by_fam.get(fam(mid))
            if not k:
                k = add_monster(mid, mons, a.dry)
                if k:
                    by_fam[fam(mid)] = k; new_mons.append(k)
                else:
                    missing.add(mid)
            keys.append(k)
        if None in keys:
            skipped += 1
            continue
        atk, dfn = keys[:na], keys[na:]
        if na < 3 and rp.get("siege"):  # ทีมตี 1–2 ตัว: ยังไม่ทำไกด์เทิร์นแรก (ลำดับช่องในรีเพลย์ไม่แน่นอน)
            rp["j"] = {"action_data": []}
        if rp.get("siege") and rp.get("win") != 1:
            skipped += 1
            continue
        # บ้านที่ตีจริง: จาก base_type ของเกม ถ้าไม่มีข้อมูล → เดาจากดาวมอนตั้งรับ (bauto)
        rb = rid_base.get(ref)
        bty = base_type.get(rb[:2]) if rb else None
        if bty is not None:
            base, bauto = ("4" if bty == 3 else "5"), False
        else:
            base, bauto = ("4" if all((mons[k].get("s") or 9) <= 4 for k in dfn) else "5"), True
        if rb and rb[2]:
            rp["date"] = datetime.datetime.fromtimestamp(rb[2], BKK).date().isoformat()
        same = next((x for x in data["matchups"] if x.get("guide") and sorted(x["atk"]) == sorted(atk) and sorted(x["def"]) == sorted(dfn) and (x.get("b") or "5") == base), None)
        # ซ้ำกับทีมที่ขึ้นเว็บแล้วจากรูป/คลิป (ทีมตี+ตั้งรับเดียวกัน): ไม่เพิ่มใหม่ เติมไกด์เทิร์นแรก + บ้านจริงให้ของเดิม
        dup = None if same else next((x for x in data["matchups"] if not x.get("guide") and sorted(x["atk"]) == sorted(atk) and sorted(x["def"]) == sorted(dfn)), None)
        if rp.get("siege") and dup:
            dup["guide"] = guide_add(None, first_moves(rp["j"], atk, dfn))
            dup.setdefault("refs", []).append(ref)
            if not dup.get("runes"):  # ของเดิมมาจากบันทึกการตี (ไม่มีรูน) → เติมรูนให้
                summ = {by_fam[fam(mid)]: s for mid, s in runes[ref]}
                dup["runes"] = [dict(m=k, spd=summ[k]["st"]["spd"], rs=summ[k]) for k in atk]
                dup["src"], dup["ref"], dup["atk"] = "swex", ref, atk
            if not bauto:
                dup["b"] = base; dup.pop("bauto", None)
            have.add(ref); merged += 1
            continue
        if rp.get("siege") and same:
            same["guide"] = guide_add(same["guide"], first_moves(rp["j"], atk, dfn))
            same.setdefault("refs", []).append(ref)
            if (rp["date"] or "") > (same.get("date") or ""):
                same["date"] = rp["date"]
            have.add(ref); added += 1
            continue
        summ = {by_fam[fam(mid)]: s for mid, s in runes[ref]}
        mu = {
            "id": f"m{n}", "ref": ref, "src": "swex", "atk": atk, "def": dfn, "date": rp["date"], "added": today,
            "season": None, "note": "",
            "runes": [dict(m=k, spd=summ[k]["st"]["spd"], rs=summ[k]) for k in atk],
        }
        mu["b"] = base
        if bauto:
            mu["bauto"] = 1
        if rp.get("siege"):
            mu["guide"] = guide_add(None, first_moves(rp["j"], atk, dfn))
        data["matchups"].append(mu)
        n += 1; added += 1; have.add(ref)
    print(f"รีเพลย์ {len(replays)} · มีรูนทีมตี {len(runes)} · เพิ่มใหม่ {added} · ซ้ำกับของเดิม (เติมไกด์ให้) {merged} · ข้าม {skipped}")
    if missing:
        print("มอนที่ยังไม่มีในเว็บ (unit_master_id):", sorted(missing))
    if new_mons:
        print("เพิ่มมอนใหม่:", ", ".join(f"{k} ({mons[k]['en']}){' ← ยังไม่มีชื่อไทย' if mons[k].get('th_pending') else ''}" for k in new_mons))
        if not a.dry:
            open(os.path.join(D, "monsters.json"), "w", encoding="utf-8").write(json.dumps(mons, ensure_ascii=False, separators=(",", ":")))
    if (added or refreshed) and not a.dry:
        data["updated"] = today
        json.dump(data, open(os.path.join(D, "matchups.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
