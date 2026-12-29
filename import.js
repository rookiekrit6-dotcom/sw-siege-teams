"use strict";
/* นำเข้าข้อมูลจากไฟล์บันทึก SWEX (full_log.txt) ในเบราว์เซอร์
   - อ่านไฟล์ในเครื่องเท่านั้น ไม่ส่งไฟล์ไปที่ไหน (ไฟล์มีรหัสเข้าเกม ห้ามแชร์)
   - รีเพลย์สงครามที่ "ตีชนะ" → data/matchups.json (ทีมตี ทีมตั้งรับ รูน SPD และเทิร์นแรกกดสกิลอะไร)
   - เด็คตั้งรับของกิลด์ศัตรูที่กดดู → data/sightings.json (นับจำนวนครั้งที่เจอ)
   - หน้าบันทึกการต่อสู้ของกิลด์ → data/history.json (สมุดบันทึกการตี แพ้/ชนะทุกครั้ง ใช้เรียงลำดับและทำสถิติ)
   - มอนที่เว็บยังไม่มี → data/monsters.json (ชื่ออังกฤษ + ไอคอนจาก SWARFARM, ชื่อไทยใส่ใน data/th_names.json)
   ไม่เก็บชื่อผู้เล่นหรือชื่อกิลด์ ไม่นำเข้าเด็คของกิลด์ตัวเองและหน้าทดลองต่อสู้ */
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ICON = (code) => `https://raw.githubusercontent.com/PeteAndersen/swarfarm/master/herders/static/herders/images/monsters/unit_icon_${code}.png`;
  const ELEM = { Water: "water", Fire: "fire", Wind: "wind", Light: "light", Dark: "dark" };
  const SET = { 1: "Energy", 2: "Guard", 3: "Swift", 4: "Blade", 5: "Rage", 6: "Focus", 7: "Endure", 8: "Fatal", 10: "Despair", 11: "Vampire", 13: "Violent", 14: "Nemesis", 15: "Will", 16: "Shield", 17: "Revenge", 18: "Destroy", 19: "Fight", 20: "Determination", 21: "Enhance", 22: "Accuracy", 23: "Tolerance", 24: "Seal", 25: "Intangible", 99: "Immemorial" };
  const FOUR = new Set([3, 5, 8, 10, 11, 13, 17, 18]);
  const EFF = { 1: "HP", 2: "HP%", 3: "ATK", 4: "ATK%", 5: "DEF", 6: "DEF%", 8: "SPD", 9: "CR", 10: "CD", 11: "RES", 12: "ACC" };
  const bkkDate = (t) => new Date((Number(t) || 0) * 1000 + 7 * 3600e3).toISOString().slice(0, 10);
  const today = () => bkkDate(Date.now() / 1000);
  const fam = (mid) => (mid >= 1000000 ? `h${Math.floor(mid / 100)}-${mid % 10}` : `${Math.floor(mid / 100)}-${mid % 10}`);
  const log = (h) => { $("#out").insertAdjacentHTML("beforeend", `<div>${h}</div>`); };

  /* ---------- อ่านไฟล์บันทึก ---------- */
  function* blocks(text) {
    for (const b of ("\n" + text).split(/\nAPI Command: /)) {
      const name = b.split(" ", 1)[0].trim();
      if (!name.startsWith("GetGuildSiege")) continue;
      const i = b.indexOf("Request:"), j = b.indexOf("Response:");
      if (i < 0 || j < 0) continue;
      try { yield [name, JSON.parse(b.slice(i + 8, j).trim()), JSON.parse(b.slice(j + 9).trim())]; } catch (e) { /* บรรทัดเสีย ข้าม */ }
    }
  }
  async function inflate(b64) {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const ds = new Blob([bin]).stream().pipeThrough(new DecompressionStream("deflate"));
    return JSON.parse(await new Response(ds).text());
  }
  function* walk(o) {
    if (Array.isArray(o)) { for (const v of o) yield* walk(v); }
    else if (o && typeof o === "object") { yield o; for (const v of Object.values(o)) yield* walk(v); }
  }

  let BASE_CR_ACC = {}, FAM_TH = {};
  /* ---------- รูน (เหมือนเลขสีเขียวในเกม) ---------- */
  function runeSummary(unit) {
    let runes = unit.runes || [];
    if (!Array.isArray(runes)) runes = Object.values(runes);
    const tot = {}, sets = {}, mains = {};
    for (const r of runes) {
      sets[r.set_id] = (sets[r.set_id] || 0) + 1;
      const effs = [r.pri_eff || [0, 0], r.prefix_eff || [0, 0], ...(r.sec_eff || []).map((s) => [s[0], s[1] + (s.length > 3 ? s[3] : 0)])];
      for (const [t, v] of effs) if (EFF[t]) tot[t] = (tot[t] || 0) + v;
      if ([2, 4, 6].includes(r.slot_no) && r.pri_eff && EFF[r.pri_eff[0]]) mains[r.slot_no] = EFF[r.pri_eff[0]];
    }
    const left = { ...sets };
    let intang = left[25] || 0; delete left[25];
    const full = [];
    for (const [sid, n] of Object.entries(left).sort((a, b) => b[1] - a[1])) {
      const need = FOUR.has(+sid) ? 4 : 2;
      let k = Math.floor(n / need);
      if (k === 0 && intang && n + intang >= need) { intang -= need - n; k = 1; }
      for (let i = 0; i < k; i++) full.push(+sid);
    }
    const cnt = (s) => full.filter((x) => x === s).length;
    const pct = (base, p) => Math.ceil((base * p) / 100);
    const bHp = (unit.con || 0) * 15, bAtk = unit.atk || 0, bDef = unit.def || 0, bSpd = unit.spd || 0;
    const st = {
      hp: (tot[1] || 0) + pct(bHp, (tot[2] || 0) + 15 * cnt(1)),
      atk: (tot[3] || 0) + pct(bAtk, (tot[4] || 0) + 35 * cnt(8)),
      def: (tot[5] || 0) + pct(bDef, (tot[6] || 0) + 15 * cnt(2)),
      spd: (tot[8] || 0) + (full.includes(3) ? pct(bSpd, 25) : 0),
      cr: (tot[9] || 0) + 12 * cnt(4),
      cd: (tot[10] || 0) + 40 * cnt(5),
      res: (tot[11] || 0) + 20 * cnt(7),
      acc: (tot[12] || 0) + 20 * cnt(6),
    };
    // อาร์ติแฟค: ค่าหลัก (HP/ATK/DEF) นับรวมในเลขที่บวกเหมือนในเกม · ออปชันรองเก็บเป็น [รหัส, ค่า]
    const art = [...(unit.artifacts || [])].sort((a, b) => (a.slot || 0) - (b.slot || 0)).map((a) => {
      const pe = a.pri_effect || [0, 0], k = { 100: "hp", 101: "atk", 102: "def" }[pe[0]];
      if (k) st[k] += pe[1];
      return { t: a.type === 1 ? "el" : "ar", k: a.type === 1 ? a.attribute : a.unit_style, main: (k || "").toUpperCase(), v: pe[1], sub: (a.sec_effects || []).map((e) => [e[0], e[1]]) };
    });
    const slots = [null, null, null, null, null, null];
    for (const r of runes) if (r.slot_no >= 1 && r.slot_no <= 6) slots[r.slot_no - 1] = SET[r.set_id] || String(r.set_id);
    const base = { hp: bHp, atk: bAtk, def: bDef, spd: bSpd, res: unit.resist ?? 15, cd: 50 };
    const cra = BASE_CR_ACC[String(unit.unit_master_id)]; // CRI Rate/แม่นยำพื้นฐาน เกมไม่ส่งมาในรีเพลย์ (ไม่มีในตาราง = การ์ดแสดงเฉพาะค่าที่บวก)
    if (cra) { base.cr = cra[0]; base.acc = cra[1]; }
    return { sets: full.map((s) => SET[s] || String(s)), main: [mains[2] || "-", mains[4] || "-", mains[6] || "-"], st, n: runes.length, slots, base, lv: unit.unit_level, cls: unit.class, art, sk: unit.skills || [] };
  }

  /* ---------- เทิร์นแรกของทีมตี (รวมเทิร์นพิเศษที่ได้ต่อทันที) ----------
     action_data: [ลำดับ, ชนิด(0=กดสกิล), สกิล(0=S1), ตัวเรา(0-2), เป้า(0-2 ฝั่งเรา, 3-5 ศัตรู), ?, สุ่ม] */
  function firstMoves(j, atk, def) {
    const steps = {}, order = [], done = new Set();
    let cur = null;
    for (const a of j.action_data || []) {
      if (a.length < 5 || a[1] !== 0 || !(a[3] >= 0 && a[3] < 3)) continue;
      const u = a[3];
      if (u !== cur && cur !== null) done.add(cur);
      cur = u;
      if (done.has(u)) continue;
      if (!steps[u]) { steps[u] = []; order.push(u); }
      steps[u].push({ s: a[2] + 1, t: a[4] >= 3 && a[4] < 6 ? def[a[4] - 3] : null });
    }
    return order.map((u) => ({ m: atk[u], steps: steps[u] }));
  }
  // คีย์รูปแบบเดียวกับสคริปต์ Python (json.dumps) จะได้นับรวมกันได้
  const seqKey = (steps) => "[" + steps.map((s) => `{"s": ${s.s}, "t": ${JSON.stringify(s.t)}}`).join(", ") + "]";
  function guideAdd(g, moves) {
    g = g && g.seqs ? g : { games: 0, order: [], seqs: {} };
    g.games += 1;
    for (const f of moves) {
      if (!g.order.includes(f.m)) g.order.push(f.m);
      const k = seqKey(f.steps);
      g.seqs[f.m] = g.seqs[f.m] || {};
      g.seqs[f.m][k] = (g.seqs[f.m][k] || 0) + 1;
    }
    g.first = g.order.filter((m) => g.seqs[m]).map((m) => {
      const [k, c] = Object.entries(g.seqs[m]).sort((a, b) => b[1] - a[1])[0];
      return { m, steps: JSON.parse(k), n: c };
    });
    return g;
  }

  /* ---------- ข้อมูลเว็บ ---------- */
  const get = (u, fb) => fetch(u + "?t=" + Date.now(), { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + " " + r.status)))).catch((e) => { if (fb !== undefined) return fb; throw e; });

  async function run(files) {
    $("#out").innerHTML = ""; $("#dl").innerHTML = "";
    let mons, mu, sg, sw, th, hist;
    try {
      [BASE_CR_ACC, hist, FAM_TH] = await Promise.all([get("data/base_cr_acc.json", {}), get("data/history.json", { rows: [], seen: [] }), get("data/family_th.json", {})]);
      [mons, mu, sg, sw, th] = await Promise.all([get("data/monsters.json"), get("data/matchups.json", { updated: "", matchups: [] }), get("data/sightings.json", { seen: [], decks: {} }), get("data/swarfarm.json"), get("data/th_names.json", {})]);
    } catch (e) {
      log(`<b class="bad">โหลดข้อมูลเว็บไม่ได้ (${esc(e.message)})</b> — ต้องเปิดหน้านี้จากเว็บที่ขึ้น GitHub แล้ว ไม่ใช่ดับเบิลคลิกไฟล์ในเครื่อง`);
      return;
    }
    const swBy = new Map(sw.map((r) => [r[0], r]));
    const byFam = new Map();
    for (const [k, v] of Object.entries(mons)) if (v.id && !byFam.has(fam(v.id))) byFam.set(fam(v.id), k);
    const newMons = [], missing = new Set();
    const nameOf = (mid) => {
      let k = byFam.get(fam(mid));
      if (k) return k;
      const r = swBy.get(mid);
      if (!r) { missing.add(mid); return null; }
      const nm = th[String(mid)] || r[3];
      k = mons[nm] ? `${nm} (${ELEM[r[4]] || r[4]})` : nm;
      mons[k] = { n: k, el: ELEM[r[4]] || "light", img: ICON(r[1]), id: mid, en: r[3], s: r[2] };
      const fr = swBy.get(Math.floor(mid / 100) * 100 + (mid % 10)); // ชื่อตระกูล (ก่อนอเวค)
      if (fr && fr[3] !== r[3] && FAM_TH[fr[3]]) { mons[k].f = FAM_TH[fr[3]]; mons[k].fe = fr[3]; }
      if (!th[String(mid)]) mons[k].th_pending = true;
      byFam.set(fam(mid), k); newMons.push(k);
      return k;
    };
    const stars = (mid) => (swBy.get(mid) || [])[2] || 5;

    const baseType = new Map(), ridBase = new Map();
    const own = new Set();
    const battleLogs = new Map(); // log_id → บันทึกการตีของกิลด์เรา (สำหรับสมุดบันทึก history.json)
    const replays = []; // {ref, atk ids, def ids, runes, j, date, win}
    const found = [];   // เด็คศัตรู {s, did, b, g, ms, date}
    let siegeId = null, nBlocks = 0;
    for (const f of files) {
      log(`อ่าน <b>${esc(f.name)}</b> (${(f.size / 1048576).toFixed(1)} MB)…`);
      const text = await f.text();
      // ไฟล์ siege_battles.json จาก SWEX Reader (สมาชิกส่งมา ไม่มีรหัสเข้าเกม)
      if (/^\s*\[/.test(text)) {
        let arr = null;
        try { arr = JSON.parse(text); } catch (e) { /* ไม่ใช่ JSON */ }
        if (Array.isArray(arr) && arr.length && arr[0].atk && arr[0].ref) {
          for (const r of arr) {
            if (!Array.isArray(r.atk) || r.atk.length !== 3 || !Array.isArray(r.def) || r.def.length !== 3) continue;
            const an = r.atk.map((m) => m.name), dn = r.def.map((m) => m.name);
            replays.push({
              ref: r.ref, win: r.win ? 1 : 0, date: r.date, runes: r.runes || [],
              atk: r.atk.map((m) => m.id), def: r.def.map((m) => m.id),
              moves: (ak, dk) => (r.first || []).map((f) => ({ m: ak[an.indexOf(f.m)], steps: (f.steps || []).map((s) => ({ s: s.s, t: s.t == null ? null : dk[dn.indexOf(s.t)] ?? null })) })).filter((f) => f.m),
            });
          }
          log(`ไฟล์รีเพลย์จาก SWEX Reader: ${arr.length} เกม`);
          continue;
        }
        if (arr && arr.unit_list) { log('<b class="bad">ไฟล์นี้คือกล่องมอน (โปรไฟล์)</b> ใช้กับปุ่ม 📂 กล่องฉัน ที่หน้าแรก ไม่ใช่หน้านี้'); continue; }
      }
      for (const [name, req, resp] of blocks(text)) {
        nBlocks++;
        // ประเภทฐานจริงจากเกม: base_type 3 = บ้าน 4★ · รีเพลย์ผูกกับฐานผ่านบันทึกการต่อสู้
        for (const x of resp.base_list || []) baseType.set(x.siege_id + "|" + x.base_number, x.base_type);
        if (name === "GetGuildSiegeBattleLog") for (const L of resp.log_list || []) for (const e of (L && L.battle_log_list) || []) {
          if (e.replay_rid_ref) ridBase.set("s" + e.replay_rid_ref, [e.siege_id + "|" + e.base_number, e.log_timestamp]);
          const v = e.view_battle_deck_info || [];
          if (e.log_type === 1 && v.length === 2) battleLogs.set(e.log_id, e);
        }
        const pi = resp.participation_info || {};
        if (pi.guild_id) own.add(pi.guild_id);
        if (pi.siege_id) siegeId = pi.siege_id;
        if (name === "GetGuildSiegeBattleReplayData") {
          const raw = resp.replay_data;
          for (const rd of typeof raw === "string" ? [{ data: raw }] : raw || []) {
            let j;
            try { j = await inflate(rd.data); } catch (e) { continue; }
            const users = (j.battle_info || {}).battle_users || [];
            if (users.length < 2) continue;
            const sortPos = (us) => [...(us || [])].sort((a, b) => (a.pos_id || 0) - (b.pos_id || 0));
            const au = sortPos(users[0].battle_units), du = sortPos(users[1].battle_units);
            replays.push({
              ref: "s" + req.replay_rid_ref, j, win: j.win_lose_data ?? j.win_lose,
              atk: au.map((u) => u.unit.unit_master_id), def: du.map((u) => u.unit.unit_master_id),
              runes: au.map((u) => runeSummary(u.unit)), date: bkkDate(resp.tvalue),
            });
          }
          continue;
        }
        const units = resp.defense_unit_list, assign = resp.defense_deck_assign_list;
        if (!units || !assign) continue;
        const guildOf = new Map((resp.wizard_info_list || []).map((w) => [w.wizard_id, w.guild_id]));
        const wizOf = new Map((resp.defense_deck_list || []).map((x) => [x.deck_id, x.wizard_id]));
        const baseOf = new Map(assign.map((x) => [x.deck_id, x.base_number]));
        const decks = new Map();
        for (const u of units) { if (!decks.has(u.deck_id)) decks.set(u.deck_id, []); decks.get(u.deck_id).push([u.pos_id || 0, u.unit_info.unit_master_id]); }
        const date = bkkDate(resp.tvalue);
        for (const [did, us] of decks) {
          if (!baseOf.has(did) || us.length !== 3) continue;
          found.push({ s: siegeId || date, did, b: baseOf.get(did), g: guildOf.get(wizOf.get(did)), ms: us.sort((a, b) => a[0] - b[0]).map((x) => x[1]), date });
        }
      }
    }
    if (!nBlocks && !replays.length) {
      log('<b class="bad">ไม่เจอข้อมูลสงครามในไฟล์นี้</b> — เช็กว่าเลือก full_log.txt, เปิดปลั๊กอิน FullLogger แล้ว และกดดูรีเพลย์/ฐานศัตรูตอนที่ SWEX เปิด Proxy อยู่');
      return;
    }

    /* รีเพลย์ที่ตีชนะ → matchups */
    const have = new Set(mu.matchups.flatMap((x) => [x.ref, ...(x.refs || [])]).filter(Boolean));
    let n = 1 + Math.max(0, ...mu.matchups.map((x) => parseInt(String(x.id).slice(1), 10)).filter((v) => !isNaN(v)));
    let addM = 0, addG = 0, lost = 0, dup = 0, nReal = 0;
    const same = (a, b) => [...a].sort().join("|") === [...b].sort().join("|");
    const seenRef = new Set();
    for (const rp of replays) {
      if (have.has(rp.ref) || seenRef.has(rp.ref)) { dup++; continue; }
      seenRef.add(rp.ref);
      if (rp.win !== 1) { lost++; continue; }
      const keys = [...rp.atk, ...rp.def].map(nameOf);
      const na = rp.atk.length;
      if (keys.includes(null) || na < 2 || na > 3 || rp.def.length < 1 || rp.runes.length !== na) continue;
      const atk = keys.slice(0, na), def = keys.slice(na);
      if (na < 3) rp.moves = () => []; // ทีมตี 2 ตัว: ยังไม่ทำไกด์เทิร์นแรก (ลำดับช่องในรีเพลย์ไม่แน่นอน)
      const sel = ($("#baseSel") || {}).value || "auto";
      const rb = ridBase.get(rp.ref), bty = rb ? baseType.get(rb[0]) : undefined;
      const real = bty !== undefined && sel === "auto";
      const base = sel === "4" || sel === "5" ? sel : real ? (bty === 3 ? "4" : "5") : rp.def.every((m) => stars(m) <= 4) ? "4" : "5";
      if (real) nReal++;
      if (rb && rb[1]) rp.date = bkkDate(rb[1]);
      // ซ้ำกับทีมที่ขึ้นเว็บแล้วจากรูป/คลิป: ไม่เพิ่มใหม่ เติมไกด์เทิร์นแรก + บ้านจริงให้ของเดิม
      const dupImg = mu.matchups.find((x) => !x.guide && same(x.atk, atk) && same(x.def, def));
      if (dupImg) {
        dupImg.guide = guideAdd(null, (rp.moves ? rp.moves(atk, def) : firstMoves(rp.j, atk, def)));
        (dupImg.refs = dupImg.refs || []).push(rp.ref);
        if (real) { dupImg.b = base; delete dupImg.bauto; }
        have.add(rp.ref); addG++;
        continue;
      }
      const old = mu.matchups.find((x) => x.guide && same(x.atk, atk) && same(x.def, def) && (x.b || "5") === base);
      if (old) {
        old.guide = guideAdd(old.guide, (rp.moves ? rp.moves(atk, def) : firstMoves(rp.j, atk, def)));
        (old.refs = old.refs || []).push(rp.ref);
        if ((rp.date || "") > (old.date || "")) old.date = rp.date;
        have.add(rp.ref); addG++;
        continue;
      }
      const x = {
        id: "m" + n++, ref: rp.ref, src: "swex", atk, def, date: rp.date, added: today(), season: null, note: "",
        runes: atk.map((k, i) => ({ m: k, spd: rp.runes[i].st.spd, rs: rp.runes[i] })),
        guide: guideAdd(null, (rp.moves ? rp.moves(atk, def) : firstMoves(rp.j, atk, def))),
      };
      x.b = base; if (sel === "auto" && !real) x.bauto = 1;
      mu.matchups.push(x); have.add(rp.ref); addM++;
    }

    /* เด็คศัตรู → sightings (ไม่นับกิลด์ตัวเอง) */
    const perBase = new Map();
    for (const d of found) { const k = `${d.s}|${d.g}|${d.b}`; perBase.set(k, (perBase.get(k) || []).concat(d.ms)); }
    const seen = new Set(sg.seen || []);
    sg.decks = sg.decks || {};
    let addS = 0, ownN = 0;
    for (const d of found) {
      if (own.has(d.g)) { ownN++; continue; }
      const key = `${d.s}-${d.did}`;
      if (seen.has(key)) continue;
      const names = d.ms.map(nameOf);
      if (names.includes(null)) continue;
      seen.add(key);
      const dk = [...names].sort().join("|");
      const e = (sg.decks[dk] = sg.decks[dk] || { m: names, n: 0, b: "5", last: "" });
      e.n += 1;
      if (perBase.get(`${d.s}|${d.g}|${d.b}`).every((m) => stars(m) <= 4)) e.b = "4";
      if (d.date > e.last) e.last = d.date;
      addS++;
    }

    /* บันทึกการตีของกิลด์ (แพ้/ชนะทุกครั้ง) → history.json: [วันที่, รอบ, บ้าน, id ทีมตี, id ตั้งรับ, ชนะ] ไม่เก็บชื่อ */
    const hSeen = new Set(hist.seen || []);
    hist.rows = hist.rows || [];
    let addH = 0;
    for (const [lid, e] of [...battleLogs].sort((a, b) => a[0] - b[0])) {
      if (hSeen.has(lid)) continue;
      // ช่องว่าง (0) ตัดทิ้ง · ทีมตี 2 ตัวเก็บ · ทีมตีตัวเดียว = เข้าไปโยน ไม่เก็บ
      const am = e.view_battle_deck_info[0].filter(Boolean), dm = e.view_battle_deck_info[1].filter(Boolean);
      if (am.length < 2 || !dm.length) continue;
      const ak = am.map(nameOf), dk = dm.map(nameOf);
      if (ak.includes(null) || dk.includes(null)) continue;
      const bty = baseType.get(e.siege_id + "|" + e.base_number);
      const base = bty !== undefined ? (bty === 3 ? "4" : "5") : dm.every((m) => stars(m) <= 4) ? "4" : "5";
      hist.rows.push([bkkDate(e.log_timestamp), e.siege_id, base, ak.map((k) => mons[k].id), dk.map((k) => mons[k].id), e.win_lose === 1 ? 1 : 0]);
      hSeen.add(lid); addH++;
    }
    hist.rows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : (a[1] || 0) - (b[1] || 0)));

    /* สรุป */
    log(`รีเพลย์สงครามในไฟล์ <b>${replays.length}</b> · <b class="good">เพิ่มทีมตีใหม่ ${addM}</b> · นับเกมเพิ่มให้ทีมเดิม ${addG} · แพ้ (ไม่เก็บ) ${lost} · มีอยู่แล้ว ${dup}`);
    log(`เด็คตั้งรับที่เจอ <b>${found.length}</b> · <b class="good">นับเพิ่ม ${addS}</b> · ของกิลด์ตัวเอง (ไม่เก็บ) ${ownN}`);
    log(`บันทึกการตีของกิลด์ในไฟล์ <b>${battleLogs.size}</b> ครั้ง · <b class="good">เพิ่มเข้าสมุดบันทึก ${addH}</b> · สะสมทั้งหมด ${hist.rows.length} ครั้ง`);
    if (addM || addG) log(`บ้านที่ตี: ${(($("#baseSel") || {}).value || "auto") === "auto" ? `อัตโนมัติ (รู้บ้านจริงจากเกม ${nReal} เกม · ที่เหลือดูจากดาวมอนตั้งรับ)` : "บ้าน " + $("#baseSel").value + "★ ทุกเกม"}`);
    if (newMons.length) log(`มอนใหม่ ${newMons.length} ตัว: ${newMons.map((k) => esc(k) + (mons[k].th_pending ? " <small>(ยังไม่มีชื่อไทย)</small>" : "")).join(", ")}`);
    if (missing.size) log(`<b class="bad">ไม่รู้จักมอนรหัส</b> ${[...missing].join(", ")} — มอนใหม่มาก อัปเดต data/swarfarm.json ก่อน`);
    if (!replays.length && !found.length && !battleLogs.size) log('<b class="bad">ไม่มีรีเพลย์หรือเด็คศัตรูเลย</b> — ในเกมต้องกด ▶ ดูรีเพลย์ หรือกดเข้าไปดูฐานศัตรู ตอนที่ SWEX เปิด Proxy อยู่');

    const out = [];
    if (addM || addG) { mu.updated = today(); out.push(["matchups.json", JSON.stringify(mu, null, 1)]); }
    if (addS) { sg.seen = [...seen].sort(); sg.updated = today(); out.push(["sightings.json", JSON.stringify(sg, null, 1)]); }
    if (addH) {
      hist.seen = [...hSeen].sort((a, b) => a - b); hist.updated = today();
      out.push(["history.json", `{"updated":${JSON.stringify(hist.updated)},\n"rows":[\n${hist.rows.map((r) => JSON.stringify(r)).join(",\n")}\n],\n"seen":${JSON.stringify(hist.seen)}}\n`]);
    }
    if (newMons.length) out.push(["monsters.json", JSON.stringify(mons)]);
    try { if (window.CNT) window.CNT("นำเข้า/อ่านไฟล์สำเร็จ", "นำเข้า SWEX: อ่านไฟล์สำเร็จ"); } catch (e) { /* นับไม่ได้ก็ไม่เป็นไร */ }
    if (!out.length) { log("ไม่มีอะไรใหม่ ไม่ต้องอัปโหลด"); return; }
    $("#dl").innerHTML = `<p><b>ขั้นต่อไป:</b> กดดาวน์โหลดทุกไฟล์ด้านล่าง แล้วอัปโหลดเข้าโฟลเดอร์ <code>data</code> ใน GitHub ทับไฟล์เดิม</p>` +
      out.map(([nm, txt]) => {
        const url = URL.createObjectURL(new Blob([txt], { type: "application/json" }));
        return `<a class="results-btn" download="${nm}" href="${url}">⬇️ ${nm}</a>`;
      }).join(" ") +
      `<p class="hint">ชื่อไฟล์ต้องตรงเป๊ะ ถ้าเครื่องตั้งชื่อเป็น <code>matchups (1).json</code> ให้เปลี่ยนชื่อก่อนอัปโหลด</p>`;
  }

  $("#file").addEventListener("change", (e) => {
    const fs = [...(e.target.files || [])];
    e.target.value = "";
    if (!fs.length) return;
    if (!("DecompressionStream" in window)) { log('<b class="bad">เบราว์เซอร์นี้เก่าเกินไป</b> ใช้ Chrome หรือ Edge เวอร์ชันล่าสุดบนคอม'); return; }
    run(fs).catch((err) => { log(`<b class="bad">ผิดพลาด:</b> ${esc(err.message)}`); console.error(err); });
  });
})();
