/* ภาษาของหน้าเว็บ (ปุ่ม 🌐)
   - ภาษาไทย = ไม่ทำอะไรเลย (หน้าเว็บเหมือนเดิม 100%)
   - ภาษาอื่น: แปลข้อความไทยบนหน้าเว็บด้วยตาราง ENTRIES ด้านล่าง (ข้อความไทย → คำแปล) ทั้งตอนโหลดและตอนหน้าเปลี่ยน
     ชื่อมอนใช้ชื่ออังกฤษ (app.js · monName) · ชื่อชุดรูน/ออปชันอาร์ติแฟคใช้ภาษาอังกฤษ
   - เพิ่มคำแปล: ใส่แถวใน ENTRIES · {n} = ตัวเลข · {s} = ข้อความที่ไม่ใช่ภาษาไทย (เช่น ชื่อมอน) ใช้ซ้ำในคำแปลเป็น {1} {2} ... ตามลำดับ
   - ขึ้นต้นด้วย "=" = ต้องตรงทั้งข้อความ (ใช้กับคำสั้น ๆ ที่อาจไปซ้อนในคำอื่น)
   - ข้อความยาว/ประโยคเต็ม ให้ใส่ทั้งประโยค (ระบบจับข้อความยาวก่อนข้อความสั้นเสมอ)
   - ตรวจคำที่ยังไม่ได้แปล: เปิดหน้าเว็บแล้วพิมพ์ I18N.missing() ในคอนโซล */
(function () {
  const LANGS = [["th", "ไทย"], ["en", "English"]];
  const qs = new URLSearchParams(location.search).get("lang");
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  let lang = qs || saved || "th";
  if (!LANGS.some((l) => l[0] === lang)) lang = "th";
  if (qs) { try { localStorage.setItem("lang", lang); } catch (e) {} }

  // [ข้อความไทย, { en }]
  const ENTRIES = [
    // ---------- หัวเว็บ / ปุ่มหลัก ----------
    ["ทีมสงครามแห่งการยึดครอง", { en: "Siege Battle Teams" }],
    ["กดเด็คเพื่อดูทีมที่ตีชนะและรูน", { en: "Tap a deck to see winning teams and runes" }],
    ["อัปเดต", { en: "Updated" }],
    ["🎮 เกม", { en: "🎮 Games" }],
    ["📂 กล่องฉัน", { en: "📂 My box" }],
    ["📤 ส่งข้อมูล", { en: "📤 Submit" }],
    ["☕ สนับสนุน", { en: "☕ Support" }],
    ["=สนับสนุน", { en: "Support" }],
    ["ทีมตั้งรับ", { en: "Defense" }],
    ["ทีมโจมตี", { en: "Offense" }],
    ["📊 สถิติ", { en: "📊 Stats" }],
    ["=สถิติ", { en: "Stats" }],
    ["บ้าน {n}★", { en: "{1}★ base" }],
    ["เลือกบ้าน", { en: "Choose base" }],
    ["=โหมด", { en: "Mode" }],
    ["ค้นชื่อมอน (เด็คศัตรูหรือทีมตี) เช่น มิฮยาง", { en: "Search monster (enemy deck or attack team), e.g. Mihyang" }],
    ["ค้นหาชื่อมอนสเตอร์", { en: "Search monster name" }],
    ["🎯 ไอคอน", { en: "🎯 Icons" }],
    ["=ทั้งหมด", { en: "All" }],
    ["=น้ำ", { en: "Water" }], ["=ไฟ", { en: "Fire" }], ["=ลม", { en: "Wind" }], ["=แสง", { en: "Light" }], ["=มืด", { en: "Dark" }],
    ["(น้ำ)", { en: "(Water)" }], ["(ไฟ)", { en: "(Fire)" }], ["(ลม)", { en: "(Wind)" }], ["(แสง)", { en: "(Light)" }], ["(มืด)", { en: "(Dark)" }],
    ["กรองทีมตามธาตุ", { en: "Filter teams by element" }],
    ["กรองตามข้อมูลรูน", { en: "Filter by rune data" }],
    ["กรองไอคอนตามธาตุ", { en: "Filter icons by element" }],
    ["กรองไอคอนมอนสเตอร์", { en: "Filter monster icons" }],
    ["พิมพ์กรองไอคอน", { en: "Type to filter icons" }],
    ["ทุกทีม", { en: "All teams" }],
    ["=มีข้อมูล", { en: "Has data" }],
    ["=ยังไม่มี", { en: "No data" }],
    ["ตี {n}–{n} ตัว", { en: "{1}–{2} monsters" }],
    ["ทุกซีซั่น", { en: "All seasons" }],
    ["=ซีซั่น", { en: "Season" }],
    ["กลับขึ้นบนสุด", { en: "Back to top" }],
    ["=ปิด", { en: "Close" }],
    ["เอาออก", { en: "Remove" }],
    ["ล้างทั้งหมด", { en: "Clear all" }],
    ["ล้างที่เลือก", { en: "Clear selection" }],
    ["=ล้าง", { en: "Clear" }],
    ["ดูผลลัพธ์ ({n} ทีม)", { en: "Show results ({1} teams)" }],
    ["เลือกได้สูงสุด {n} ตัว เลือกแล้วไอคอนจะเหลือเฉพาะตัวที่เคยอยู่ทีมเดียวกัน", { en: "Pick up to {1}. After picking, only monsters that appeared in the same team remain" }],
    ["แสดงเฉพาะตัวที่เคยอยู่ทีมเดียวกับ", { en: "Showing only monsters that were in a team with" }],
    ["({n} ตัว)", { en: "({1})" }],
    ["เลือกได้สูงสุด {n} ตัว", { en: "Up to {1} monsters" }],
    ["ไม่พบมอนที่ตรงกับตัวกรอง", { en: "No monsters match the filter" }],
    ["ไม่พบทีมที่ตรงกับตัวกรอง ลองล้างช่องค้นหา ตัวที่เลือก หรือเลือกธาตุอื่น", { en: "No teams match. Try clearing the search, the picked monsters, or choose another element" }],
    ["กำลังโหลดข้อมูล…", { en: "Loading data…" }],
    ["กำลังโหลด…", { en: "Loading…" }],
    ["โหลดข้อมูลไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง", { en: "Failed to load data. Please refresh the page" }],

    // ---------- ตัวนับบนหัวรายการ ----------
    ["แสดง {n} จาก {n} ทีม (บ้าน {n}★) · มีข้อมูล {n} ทีม (มีรูน {n})", { en: "Showing {1} of {2} teams ({3}★ base) · {4} with data ({5} with runes)" }],
    ["ทั้งหมด {n} ทีม (บ้าน {n}★) · มีข้อมูล {n} ทีม (มีรูน {n})", { en: "{1} teams total ({2}★ base) · {3} with data ({4} with runes)" }],

    // ---------- การ์ดเด็ค ----------
    ["⚔️ ตีด้วย", { en: "⚔️ Beat with" }],
    ["🛡️ ชนะ", { en: "🛡️ Beats" }],
    ["มีทีมแก้ {n} ทีม", { en: "{1} counters" }],
    ["ตีได้ {n} ทีม", { en: "Beats {1} decks" }],
    ["ยังไม่มีทีมแก้", { en: "No counter yet" }],
    ["👀 ตีแตก {n} เด็ค · ใช้ {n} ครั้ง", { en: "👀 Broke {1} · {2} tries" }],
    ["🔥 ตีแตก {n} เด็ค · ใช้ {n} ครั้ง", { en: "🔥 Broke {1} · {2} tries" }],
    ["👀 ตีแตก {n} เด็ค", { en: "👀 Broke {1}" }],
    ["🔥 ตีแตก {n} เด็ค", { en: "🔥 Broke {1}" }],
    ["👀 เจอในสงคราม {n} ครั้ง", { en: "👀 Seen in siege {1}×" }],
    ["🧱 บ้านแข็ง · เราตีชนะ {n}% ({n}/{n})", { en: "🧱 Tough base · we win {1}% ({2}/{3})" }],
    ["เราตีชนะ {n}% ({n}/{n})", { en: "We win {1}% ({2}/{3})" }],
    ["เราตีชนะ {n}/{n} ครั้ง", { en: "We won {1}/{2}" }],
    ["ทีมนี้ชนะ {n}% ({n}/{n})", { en: "This team wins {1}% ({2}/{3})" }],
    ["🏆 ชนะ {n}/{n} ครั้ง", { en: "🏆 Won {1}/{2}" }],
    ["ชนะ {n}% ({n}/{n})", { en: "Win {1}% ({2}/{3})" }],
    ["ชนะ {n}/{n} ครั้ง", { en: "Won {1}/{2}" }],
    ["มาแรง: รอบล่าสุดเจอมากกว่ารอบก่อน", { en: "Trending: seen more in the latest round than before" }],
    ["✓ คุณมีครบ", { en: "✓ You have all" }],
    ["✓ ฉันมีครบ", { en: "✓ I have all" }],
    ["คุณทำได้ {n}", { en: "You can do {1}" }],
    ["✓ มีครบ", { en: "✓ Have all" }],
    ["ขาด {n} ตัว", { en: "Missing {1}" }],
    ["ใช้ {n} ตัว", { en: "Uses {1}" }],
    ["=ว่าง", { en: "Empty" }],
    ["ช่องว่าง (ไม่ใช้มอน)", { en: "Empty slot (no monster)" }],
    ["ทีมตีที่ชนะเด็คนี้ {n} ทีม", { en: "{1} teams beat this deck" }],
    ["ตีชนะทีมตั้งรับ {n} ทีม", { en: "Beat {1} defense decks" }],
    ["ดูอีก {n} ทีม ▾", { en: "Show {1} more ▾" }],
    ["ตีเมื่อ", { en: "Fought" }],
    ["ข้อมูลเก่า", { en: "Old data" }],
    ["ตีไว้นานกว่า {n} ปี เกมอาจปรับสมดุลไปแล้ว", { en: "Over {1} year old — the game may have been rebalanced" }],
    ["=ใหม่", { en: "New" }],
    ["ดูรูนทีมตี", { en: "Show runes" }],
    ["ซ่อนรูน", { en: "Hide runes" }],
    ["กำลังโหลดรูน…", { en: "Loading runes…" }],
    ["ยังไม่มีรูน", { en: "No runes yet" }],
    ["แตะรูปเพื่อขยาย", { en: "Tap image to enlarge" }],
    ["แตะรูปเพื่อซูม · แตะพื้นหลังหรือ ✕ เพื่อปิด", { en: "Tap image to zoom · tap background or ✕ to close" }],
    ["ภาพรูนขนาดใหญ่", { en: "Large rune image" }],
    ["=รูน", { en: "Runes" }],
    ["📋 ใส่แผนตี", { en: "📋 Add to plan" }],
    ["✓ อยู่ในแผนตี", { en: "✓ In plan" }],
    ["🔗 คัดลอกลิงก์ทีมนี้", { en: "🔗 Copy link to this team" }],
    ["🔗 คัดลอกลิงก์", { en: "🔗 Copy link" }],
    ["📤 ส่งข้อมูลทีมนี้", { en: "📤 Submit data for this team" }],
    ["ยังไม่มีทีมแก้เด็คนี้ ถ้าเคยตีชนะ ส่งภาพหน้าจอมาได้เลย", { en: "No counter for this deck yet. If you've beaten it, please send a screenshot" }],
    ["ยังไม่มีข้อมูลว่าทีมนี้ตีชนะเด็คไหน ถ้าเคยตีชนะ ส่งภาพหน้าจอมาได้เลย", { en: "No data on which decks this team beats yet. If you've won with it, please send a screenshot" }],
    ["คัดลอกลิงก์แล้ว ส่งในไลน์ได้เลย", { en: "Link copied — share it anywhere" }],
    ["SPD ทีมตี:", { en: "Team SPD:" }],
    ["SPD จริงจากรูนของคนที่ตีชนะ (ยังไม่นับสกิลผู้นำ/บัฟ)", { en: "Actual SPD from the winner's runes (leader skill/buffs not included)" }],
    ["ของคุณ:", { en: "Yours:" }],
    ["=ไม่มี", { en: "None" }],
    ["คุณ +{n}", { en: "You +{1}" }],
    ["ขาด {n}", { en: "Need {1}" }],
    ["🎯 เทิร์นแรกกดสกิลอะไร", { en: "🎯 First-turn skills" }],
    ["(จาก {n} เกม)", { en: "(from {1} games)" }],
    ["{n}/{n} เกม", { en: "{1}/{2} games" }],
    ["ใส่รูน {n}/{n}", { en: "{1}/{2} runes" }],
    ["ใส่", { en: "on " }],
    ["ไม่ครบชุด", { en: "Broken set" }],
    ["ช่อง {n}/{n}/{n}:", { en: "Slots {1}/{2}/{3}:" }],
    ["ช่อง {n} · ว่าง", { en: "Slot {1} · empty" }],
    ["ช่อง {n} ·", { en: "Slot {1} ·" }],
    ["ค่าที่บวกจากรูน", { en: "Bonus from runes" }],
    ["=ต้านทาน", { en: "RES" }],
    ["=แม่นยำ", { en: "ACC" }],
    ["ออปชันอาร์ติแฟค", { en: "Artifact options" }],
    ["โดนเนิฟ", { en: "nerfed" }],
    ["ได้บัพ", { en: "buffed" }],
    ["ถูกปรับ", { en: "changed" }],
    ["แพตช์ปรับสมดุล", { en: "Balance patch" }],
    ["ผู้ดูแล: นำเข้า SWEX", { en: "Admin: import SWEX" }],
    ["พญาวานร น้ำ: ตี {n}→{n} ครั้ง ดาเมจรวมลด ~{n}%", { en: "Monkey King (Water): {1}→{2} hits, total DMG ~{3}% lower" }],
    ["สตาร์ค/ชูปอร์เท ไฟ: S{n} ได้ Threat + คูลดาวน์ {n}→{n} แต่ Threat ทั่วไปทำงานยากขึ้น (HP {n}%→{n}%)", { en: "Stark (Fire): S{1} gains Threat + cooldown {2}→{3}, but general Threat triggers less (HP {4}%→{5}%)" }],

    // ---------- แผนตี ----------
    ["📋 แผนตี {n} เด็ค", { en: "📋 Plan: {1} decks" }],
    ["📋 แผนตีสงคราม", { en: "📋 Siege plan" }],
    ["คัดลอกไปวางไลน์", { en: "Copy text" }],
    ["คัดลอกข้อความนี้", { en: "Copy this text" }],
    ["✓ คัดลอกแล้ว", { en: "✓ Copied" }],
    ["=ซ่อน", { en: "Hide" }],
    ["=ดู", { en: "Show" }],
    ["ยังไม่มีทีมแก้ในเว็บ", { en: "No counter on the site yet" }],
    ["รายละเอียดรูน:", { en: "Rune details:" }],
    ["=เด็ค", { en: "Deck" }],
    ["{n}) เด็ค", { en: "{1}) Deck" }],
    ["(ชนะ {n})", { en: "(won {1})" }],

    // ---------- กล่องมอน ----------
    ["📂 กล่องมอนของฉัน", { en: "📂 My monster box" }],
    ["กล่องมอนของฉัน", { en: "My monster box" }],
    ["โหลดไฟล์ JSON จากโปรแกรม SWEX แล้วเว็บจะบอกว่าทีมตีไหนคุณมีมอนครบ และ SPD จากรูนของคุณพอหรือยัง", { en: "Load the JSON file from SWEX and the site will show which attack teams you can build and whether your rune SPD is enough" }],
    ["📁 ไฟล์อยู่ที่ Desktop →", { en: "📁 The file is in Desktop →" }],
    ["→ ไฟล์ที่ชื่อเป็น", { en: "→ the file named after" }],
    ["ชื่อในเกมของคุณ", { en: "your in-game name" }],
    ["=เช่น", { en: "e.g." }],
    ["ชื่อ-{n}.json", { en: "name-{1}.json" }],
    ["(เลือกผิดไฟล์ เว็บจะบอกให้)", { en: "(the site warns you if it's the wrong file)" }],
    ["🔒 ไฟล์อ่านในเครื่องคุณเท่านั้น ไม่ได้ส่งขึ้นเว็บ เว็บจำไว้แค่รายชื่อมอนกับ SPD", { en: "🔒 The file is read on your device only and never uploaded. The site only remembers your monster list and SPD" }],
    ["📂 เลือกไฟล์ ชื่อในเกม.json", { en: "📂 Choose file ingame-name.json" }],
    ["วิธีทำไฟล์ SWEX", { en: "How to make the SWEX file" }],
    ["ลบข้อมูล", { en: "Delete data" }],
    ["ยังไม่ได้โหลดไฟล์", { en: "No file loaded" }],
    ["กำลังอ่านไฟล์…", { en: "Reading file…" }],
    ["อ่านไฟล์ไม่ได้", { en: "Can't read the file" }],
    ["โหลดกล่องมอนแล้ว {n} ตัว", { en: "Box loaded: {1} monsters" }],
    ["มอน {n} ตัว · โหลดเมื่อ", { en: "{1} monsters · loaded" }],
    ["ลบข้อมูลกล่องมอนแล้ว", { en: "Box data deleted" }],
    ["โหลดไม่สำเร็จ:", { en: "Load failed:" }],
    ["ไฟล์ไม่ใช่ JSON", { en: "not a JSON file" }],
    ["ไม่ใช่ไฟล์ SWEX (ไม่พบรายชื่อมอน unit_list)", { en: "Not a SWEX file (no unit_list found)" }],
    ["ไม่พบมอนที่ปลุกแล้วในไฟล์", { en: "No awakened monsters found in the file" }],
    ["· SPD คำนวณจากรูน อาจคลาดจากในเกม ±{n} · ถ้าเปิดในไลน์แล้วเลือกไฟล์ไม่ได้ ให้เปิดใน Chrome ·", { en: "· SPD is calculated from runes and may differ from the game by ±{1} · If you can't pick a file inside LINE, open the site in Chrome ·" }],
    ["นี่คือไฟล์", { en: "This is the file" }],
    ["(บันทึกรีเพลย์)", { en: "(replay log)" }],
    ["มีรหัสเข้าเกม ห้ามส่งให้ใคร", { en: "it contains your login keys — never share it" }],

    // ---------- สนับสนุน ----------
    ["สนับสนุนค่าเว็บ", { en: "Support the site" }],
    ["☕ สนับสนุนค่าเว็บ", { en: "☕ Support the site" }],
    ["ช่วยค่าโดเมนและค่าดูแลเว็บ ตามศรัทธาครับ", { en: "Help cover the domain and upkeep — any amount you like" }],
    ["ธนาคารออมสิน", { en: "Government Savings Bank (GSB), Thailand" }],
    ["นาย กฤตเมธ มาฆทาน", { en: "Mr. Kritamet Makhathan" }],
    ["📋 คัดลอกเลขบัญชี", { en: "📋 Copy account number" }],
    ["คัดลอกเลขบัญชี", { en: "Copy account number" }],
    ["ขอบคุณทุกการสนับสนุนครับ 🙏", { en: "Thank you for your support 🙏" }],

    // ---------- หมายเหตุท้ายหน้า ----------
    ["ทีมตั้งรับเรียงตามเด็คที่กิลด์เราเจอและตีแตกบ่อยก่อน ทีมโจมตีเรียงตามจำนวนครั้งที่ชนะ ที่เหลือเรียงตามอันดับ SWLens เปอร์เซ็นต์ชนะขึ้นเมื่อมีข้อมูลครบ {n} ครั้ง ธาตุกำหนดจากสีกรอบไอคอนโดยอัตโนมัติ อาจผิดได้บ้าง ข้อมูลทีมตีและรูนมาจากสมาชิกกิลด์ ตัดชื่อผู้เล่นออกทุกครั้ง ไอคอนมอนสเตอร์เป็นลิขสิทธิ์ของ Com{n}uS",
      { en: "Defense decks are sorted by how often our guild meets and breaks them; attack teams by number of wins; the rest by SWLens rank. Win % appears after {1} games. Elements are detected from the icon frame color and may occasionally be wrong. Team and rune data come from guild members with player names removed. Monster icons © Com{2}uS" }],

    // ---------- หน้าสถิติ ----------
    ["สรุปจากข้อมูลทีมตีชนะ {n} คู่", { en: "Based on {1} winning matchups" }],
    ["เด็คที่ศัตรูวางบ่อยที่สุด บ้าน {n}★ ({n} วันล่าสุด)", { en: "Most common enemy decks · {1}★ base (last {2} days)" }],
    ["ตีแตก {n} · ใช้ {n} ครั้ง · {n}%", { en: "Broke {1} · {2} tries · {3}%" }],
    ["ตีแตก {n} · ใช้ {n} ครั้ง", { en: "Broke {1} · {2} tries" }],
    ["· ยังไม่มีทีมแก้", { en: "· no counter yet" }],
    ["ทีมตีที่ไว้ใจได้ บ้าน {n}★ (ใช้ตี {n} ครั้งขึ้นไป ชนะ {n}% ขึ้นไป)", { en: "Reliable attack teams · {1}★ base ({2}+ uses, {3}%+ win rate)" }],
    ["🧱 บ้านแข็ง บ้าน {n}★ (โดนตี {n} ครั้งขึ้นไป ชนะไม่ถึงครึ่ง)", { en: "🧱 Tough bases · {1}★ ({2}+ attacks, under half won)" }],
    ["ข้อมูลทีมแก้", { en: "Counter data" }],
    ["คู่ทีมตีชนะ", { en: "Winning matchups" }],
    ["เด็คตั้งรับที่มีทีมแก้มากที่สุด", { en: "Defense decks with the most counters" }],
    ["เด็คตั้งรับที่มีทีมแก้", { en: "Defense decks with counters" }],
    ["เด็คอันดับ SWLens ที่มีทีมแก้", { en: "SWLens-ranked decks with counters" }],
    ["ข้อมูลล่าสุดตีเมื่อ", { en: "Latest fight" }],
    ["มอนที่ใช้ตีบ่อยที่สุด", { en: "Most used attackers" }],
    ["{n} ทีมแก้", { en: "{1} counters" }],
    ["🙏 เด็คที่ยังไม่มีทีมแก้ (บ้าน {n}★) ใครเคยตีชนะช่วยส่งหน่อย", { en: "🙏 Decks without a counter ({1}★ base) — please send one if you've won" }],
    ["ตี {n} ครั้ง ยังไม่แตก", { en: "{1} attacks, not broken yet" }],
    ["ตี {n} ครั้ง", { en: "{1} attacks" }],
    ["ยังไม่แตก", { en: "not broken yet" }],
    ["เอา {s} ออก", { en: "Remove {1}" }],
    ["=ยอดนิยม", { en: "Popular" }],
    ["เจอ {n} ครั้ง", { en: "Seen {1}×" }],
    ["มอนในเว็บแยกตามดาวโดยกำเนิด", { en: "Monsters on the site by natural stars" }],
    ["{n}★ โดยกำเนิด", { en: "Natural {1}★" }],
    ["บ้าน {n}★ = ฐานที่เกมกำหนดให้วางได้เฉพาะมอนไม่เกิน {n} ดาว (ข้อมูลจาก SWEX ใช้ประเภทฐานจริงจากเกม)", { en: "{1}★ base = a base that only allows monsters up to {2}★ (SWEX data uses the real base type from the game)" }],
    ["จำนวนข้อมูลตามปีที่ตี", { en: "Data by year" }],
    ["=ไม่ระบุ", { en: "Unknown" }],
    ["มี {n} คู่ที่ตีไว้นานกว่า {n} ปี จะขึ้นป้าย \"ข้อมูลเก่า\" เพราะเกมอาจปรับสมดุลไปแล้ว", { en: "{1} matchups are over {2} year old and are tagged \"Old data\" because the game may have been rebalanced" }],
    ["นับเฉพาะเกมที่ตีชนะ ไม่ใช่อัตราชนะ", { en: "counts wins only, not win rate" }],
    ["ทีมตีทั้งหมด {n} ทีม", { en: "{1} attack teams in total" }],
    ["📤 ช่วยส่งข้อมูลเพิ่ม", { en: "📤 Help by submitting data" }],

    // ---------- มินิเกม ----------
    ["=มินิเกม", { en: "Mini-games" }],
    ["🎮 มินิเกมสงคราม", { en: "🎮 Siege mini-games" }],
    ["← กลับหน้าทีม", { en: "← Back to teams" }],
    ["⚔️ ทายทีมแก้", { en: "⚔️ Guess the counter" }],
    ["⚡ ใครออกก่อน", { en: "⚡ Who moves first" }],
    ["ถูก {n} / {n}", { en: "Correct {1} / {2}" }],
    ["เด็คศัตรูนี้ ทีมไหนเคยตีชนะ?", { en: "Which team has beaten this enemy deck?" }],
    ["🆕 รอบล่าสุด", { en: "🆕 Latest round" }],
    ["🛡️ เด็คศัตรู", { en: "🛡️ Enemy deck" }],
    ["⚔️ เลือกทีมตี", { en: "⚔️ Pick the attack team" }],
    ["ข้อต่อไป ▶", { en: "Next ▶" }],
    ["✅ ถูกต้อง!", { en: "✅ Correct!" }],
    ["❌ ยังไม่ใช่", { en: "❌ Not quite" }],
    ["ทีมนี้ตีเด็คนี้ชนะ", { en: "This team beat this deck" }],
    ["ครั้ง · กิลด์เราเคยตีเด็คนี้ชนะด้วย {n} ทีม", { en: "times · our guild has beaten this deck with {1} teams" }],
    ["ไปดูทีมแก้ทั้งหมดในหน้าหลัก", { en: "See all counters on the main page" }],
    ["ทีมนี้ใครได้ออกตาก่อน? แตะเรียง {n} → {n}", { en: "Who in this team moves first? Tap in order {1} → {2}" }],
    ["ลำดับจริง:", { en: "Actual order:" }],
    ["กำลังโหลดข้อมูลรูน…", { en: "Loading rune data…" }],

    // ---------- คำทั่วไป (ไว้ท้าย ใช้เมื่อไม่มีประโยคที่ตรงกว่า) ----------
    ["=ครั้ง", { en: "times" }],
    ["=ทีม", { en: "teams" }],
    ["=ตัว", { en: "" }],
    ["=ชนะ", { en: "Win" }],
    ["=โจมตี", { en: "Attack" }],
    ["=ป้องกัน", { en: "Defense" }],
  ];

  const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  const MONTH_OUT = { en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const MRE = MONTHS.map(esc).join("|");
  const TH = /[฀-๿]/;

  let RULES = null, EXACT = null;
  function compile() {
    EXACT = new Map(ENTRIES.filter((e) => e[0][0] === "=" && e[1][lang] != null).map((e) => [e[0].slice(1), e[1][lang]]));
    RULES = ENTRIES.filter((e) => e[0][0] !== "=" && e[1][lang] != null)
      .sort((a, b) => b[0].length - a[0].length)
      .map(([th, tr]) => {
        const parts = th.split(/\{[ns]\}/), kinds = th.match(/\{[ns]\}/g) || [];
        const re = new RegExp(parts.map(esc).reduce((acc, p, i) => acc + (i ? (kinds[i - 1] === "{s}" ? "([^\\u0E00-\\u0E7F]+?)" : "(\\d[\\d,.]*)") : "") + p, ""), "g");
        const key = parts.reduce((x, y) => (y.length > x.length ? y : x), "");
        const out = tr[lang];
        return { re, key, out };
      });
  }
  const cache = new Map();
  function t(s) {
    if (lang === "th" || !s || !TH.test(s)) return s;
    const hit = cache.get(s);
    if (hit !== undefined) return hit;
    if (!RULES) compile();
    if (EXACT.has(s)) return EXACT.get(s);
    let r = s;
    // วันที่: "16 ธ.ค. 69" · "ธ.ค. 69" · "พ.ศ. 2569"
    const mo = MONTH_OUT[lang] || MONTH_OUT.en;
    r = r.replace(new RegExp(`(\\d{1,2}) (${MRE}) (\\d{2,4})`, "g"), (_, d, m, y) => `${mo[MONTHS.indexOf(m)]} ${d}, ${by(y)}`);
    r = r.replace(new RegExp(`(${MRE}) (\\d{2,4})`, "g"), (_, m, y) => `${mo[MONTHS.indexOf(m)]} ${by(y)}`);
    r = r.replace(/พ\.ศ\. (\d{4})/g, (_, y) => String(+y - 543));
    for (const x of RULES) {
      if (!TH.test(r)) break;
      if (x.key && r.indexOf(x.key) < 0) continue;
      r = r.replace(x.re, (...m) => x.out.replace(/\{(\d)\}/g, (_, i) => m[+i]));
    }
    if (EXACT.has(r.trim())) r = EXACT.get(r.trim());
    r = r.replace(/ {2,}/g, " ");
    if (cache.size > 5000) cache.clear();
    cache.set(s, r);
    return r;
  }
  const by = (y) => (y.length === 2 ? String(2500 + +y - 543) : String(+y - 543));

  const ATTRS = ["placeholder", "title", "aria-label", "alt"];
  const setA = (el, a) => { const v = el.getAttribute(a); if (v && TH.test(v)) { const o = t(v); if (o !== v) el.setAttribute(a, o); } };
  function trNode(n) {
    if (n.nodeType === 3) {
      const v = n.nodeValue;
      if (TH.test(v)) { const o = v.replace(/\S[\s\S]*\S|\S/, (m) => t(m)); if (o !== v) n.nodeValue = o; }
      return;
    }
    if (n.nodeType !== 1 || n.tagName === "SCRIPT" || n.tagName === "STYLE") return;
    for (const a of ATTRS) setA(n, a);
    
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let c;
    while ((c = w.nextNode())) {
      if (c.nodeType === 3) trNode(c);
      else if (c.tagName === "SCRIPT" || c.tagName === "STYLE") continue;
      else for (const a of ATTRS) setA(c, a);
    }
  }

  // ---------- ปุ่ม 🌐 ----------
  function picker() {
    const wrap = document.createElement("div");
    wrap.className = "lang-wrap";
    const cur = LANGS.find((l) => l[0] === lang);
    wrap.innerHTML = `<button type="button" class="box-btn lang-btn" aria-haspopup="true" aria-expanded="false" aria-label="Language / ภาษา">🌐 <span>${lang.toUpperCase()}</span></button>
      <div class="lang-menu" hidden>${LANGS.map(([k, n]) => `<button type="button" data-lang="${k}" aria-pressed="${k === lang}">${n}</button>`).join("")}</div>`;
    const btn = wrap.querySelector(".lang-btn"), menu = wrap.querySelector(".lang-menu");
    const show = (o) => { menu.hidden = !o; btn.setAttribute("aria-expanded", String(o)); };
    btn.addEventListener("click", (e) => { e.stopPropagation(); show(menu.hidden); });
    document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) show(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") show(false); });
    menu.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lang]"); if (!b) return;
      try { localStorage.setItem("lang", b.dataset.lang); } catch (err) {}
      const u = new URL(location.href); u.searchParams.delete("lang"); location.href = u.toString();
    });
    void cur;
    return wrap;
  }
  function mountPicker() {
    const slot = [...document.querySelectorAll("[data-lang-slot]")].find((x) => !x.closest("[hidden]")) || document.querySelector(".hdr-btns");
    if (slot && !slot.querySelector(".lang-wrap")) slot.appendChild(picker());
  }

  function start() {
    const blocks = document.querySelectorAll("[data-lang-only]");
    if (blocks.length) {
      const has = (k) => [...blocks].some((b) => b.dataset.langOnly === k);
      const want = has(lang) ? lang : "en";
      blocks.forEach((b) => { b.hidden = b.dataset.langOnly !== want; });
    }
    mountPicker();
    if (lang === "th") return;
    document.documentElement.lang = lang;
    document.title = t(document.title);
    trNode(document.body);
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === "characterData") trNode(m.target);
        else if (m.type === "attributes") setA(m.target, m.attributeName);
        else m.addedNodes.forEach(trNode);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  window.I18N = {
    lang, t, langs: LANGS,
    missing() { // ข้อความไทยที่ยังเหลือบนหน้า (ไว้เติมตาราง)
      const out = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n; while ((n = w.nextNode())) if (TH.test(n.nodeValue) && !n.parentElement.closest("script,style,[hidden]")) out.add(n.nodeValue.trim());
      document.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(",")).forEach((e) => ATTRS.forEach((a) => { const v = e.getAttribute(a); if (v && TH.test(v)) out.add("@" + a + ": " + v); }));
      return [...out].filter((x) => !/^(ไทย|@aria-label: Language \/ ภาษา)$/.test(x));
    },
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
