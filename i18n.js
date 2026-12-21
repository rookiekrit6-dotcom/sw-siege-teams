/* ภาษาของหน้าเว็บ (ปุ่ม 🌐)
   - ภาษาไทย = ไม่ทำอะไรเลย (หน้าเว็บเหมือนเดิม 100%)
   - ภาษาอื่น: แปลข้อความไทยบนหน้าเว็บด้วยตาราง ENTRIES ด้านล่าง (ข้อความไทย → คำแปล) ทั้งตอนโหลดและตอนหน้าเปลี่ยน
     ชื่อมอนใช้ชื่ออังกฤษ (app.js · monName) · ชื่อชุดรูน/ออปชันอาร์ติแฟคใช้ภาษาอังกฤษ
   - เพิ่มคำแปล: ใส่แถวใน ENTRIES · {n} = ตัวเลข · {s} = ข้อความที่ไม่ใช่ภาษาไทย (เช่น ชื่อมอน) ใช้ซ้ำในคำแปลเป็น {1} {2} ... ตามลำดับ
   - ขึ้นต้นด้วย "=" = ต้องตรงทั้งข้อความ (ใช้กับคำสั้น ๆ ที่อาจไปซ้อนในคำอื่น)
   - ข้อความยาว/ประโยคเต็ม ให้ใส่ทั้งประโยค (ระบบจับข้อความยาวก่อนข้อความสั้นเสมอ)
   - ตรวจคำที่ยังไม่ได้แปล: เปิดหน้าเว็บแล้วพิมพ์ I18N.missing() ในคอนโซล */
(function () {
  const LANGS = [["th", "ไทย"], ["en", "English"], ["zh", "中文"], ["ja", "日本語"], ["ko", "한국어"]];
  const qs = new URLSearchParams(location.search).get("lang");
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch (e) {}
  let lang = qs || saved || "th";
  if (!LANGS.some((l) => l[0] === lang)) lang = "th";
  if (qs) { try { localStorage.setItem("lang", lang); } catch (e) {} }

  // [ข้อความไทย, { en, zh, ja, ko }] — เรียงตามหน้าเว็บ: หัวเว็บ → การ์ด → แผนตี → กล่องมอน → สนับสนุน → สถิติ → มินิเกม → คำสั้น
  const ENTRIES = [
    ["🔗 คัดลอกลิงก์ PayPal", { en: "🔗 Copy PayPal link", zh: "🔗 复制 PayPal 链接", ja: "🔗 PayPal リンクをコピー", ko: "🔗 PayPal 링크 복사" }],
    ["หรือ PayPal (สำหรับต่างประเทศ)", { en: "PayPal (international)", zh: "PayPal（海外）", ja: "PayPal（海外の方）", ko: "PayPal (해외)" }],
    ["สแกนด้วยกล้องมือถือ (ไม่ใช่แอปธนาคาร)", { en: "Scan with your phone camera", zh: "用手机相机扫描", ja: "スマホのカメラで読み取り", ko: "휴대폰 카메라로 스캔" }],
    ["หรือโอนเข้าบัญชีธนาคารไทย", { en: "Or transfer to a Thai bank account", zh: "或转账到泰国银行账户", ja: "またはタイの銀行口座へ振込", ko: "또는 태국 은행 계좌로 이체" }],
    ["ศึกกิลด์ข้ามพิภพ", { en: "World Guild Battle", zh: "跨服公会战", ja: "ワールドギルドバトル", ko: "월드 길드 배틀" }],
    ["🌍 ศึกกิลด์ข้ามพิภพ", { en: "🌍 World Guild Battle", zh: "🌍 跨服公会战", ja: "🌍 ワールドギルドバトル", ko: "🌍 월드 길드 배틀" }],
    ["🏰 สงครามยึดครอง", { en: "🏰 Siege Battle", zh: "🏰 占领战", ja: "🏰 占領戦", ko: "🏰 점령전" }],
    ["=ใหม่", { en: "NEW", zh: "新", ja: "NEW", ko: "NEW" }],
    ["เลือกโหมด", { en: "Choose mode", zh: "选择模式", ja: "モード選択", ko: "모드 선택" }],
    ["กดเด็คศัตรูเพื่อดูทีมที่เราตีชนะ", { en: "Tap an enemy deck to see the teams that beat it", zh: "点击敌方阵容查看击败它的队伍", ja: "敵の編成をタップすると勝ったチームを表示", ko: "적 덱을 누르면 이긴 팀을 보여줍니다" }],
    ["เด็คศัตรู", { en: "Enemy decks", zh: "敌方阵容", ja: "敵の編成", ko: "적 덱" }],
    ["=ทีมตี", { en: "Attacks", zh: "进攻", ja: "攻撃", ko: "공격" }],
    ["ทีมตีของเรา", { en: "Our attacks", zh: "我方进攻", ja: "味方の攻撃", ko: "우리 공격" }],
    ["แสดง {n} จาก {n} ทีม · มีข้อมูล {n} ทีม", { en: "Showing {1} of {2} teams · {3} with data", zh: "显示{1}/{2}队 · 有数据{3}队", ja: "{2}チーム中{1}を表示 · データあり{3}", ko: "{2}팀 중 {1}팀 표시 · 데이터 있음 {3}" }],
    ["ทั้งหมด {n} ทีม · มีข้อมูล {n} ทีม", { en: "{1} teams total · {2} with data", zh: "共{1}队 · 有数据{2}队", ja: "全{1}チーム · データあり{2}", ko: "총 {1}팀 · 데이터 있음 {2}" }],
    ["เจอในทีมตีของเรา {n} ทีม · กดดู", { en: "Found {1} in Our attacks · Tap to view", zh: "在我方进攻中找到{1}队 · 点击查看", ja: "味方の攻撃に{1}件あり · タップで表示", ko: "우리 공격에서 {1}팀 발견 · 눌러서 보기" }],
    ["เจอในเด็คศัตรู {n} ทีม · กดดู", { en: "Found {1} in Enemy decks · Tap to view", zh: "在敌方阵容中找到{1}队 · 点击查看", ja: "敵の編成に{1}件あり · タップで表示", ko: "적 덱에서 {1}팀 발견 · 눌러서 보기" }],
    ["เด็คที่ศัตรูวางบ่อยที่สุด ({n} วันล่าสุด)", { en: "Most common enemy decks (last {1} days)", zh: "敌方最常见阵容（最近{1}天）", ja: "敵のよくある編成（直近{1}日）", ko: "가장 흔한 적 덱 (최근 {1}일)" }],
    ["ทีมตีที่ไว้ใจได้ (ใช้ตี {n} ครั้งขึ้นไป ชนะ {n}% ขึ้นไป)", { en: "Reliable attack teams ({1}+ uses, {2}%+ win rate)", zh: "可靠的进攻队伍（使用{1}次以上，胜率{2}%以上）", ja: "信頼できる攻撃編成（{1}回以上・勝率{2}%以上）", ko: "믿을 만한 공격 팀 ({1}회 이상, 승률 {2}% 이상)" }],
    ["🧱 เด็คแข็ง (โดนตี {n} ครั้งขึ้นไป ชนะไม่ถึงครึ่ง)", { en: "🧱 Tough decks ({1}+ attacks, under half won)", zh: "🧱 难打阵容（被攻击{1}次以上，胜率不到一半）", ja: "🧱 堅い編成（{1}回以上攻撃・勝率半分未満）", ko: "🧱 단단한 덱 ({1}회 이상 공격, 승률 절반 미만)" }],
    ["🙏 เด็คที่ยังไม่มีทีมแก้ ใครเคยตีชนะช่วยส่งหน่อย", { en: "🙏 Decks without a counter — please send one if you've won", zh: "🙏 暂无克制队伍的阵容——赢过的请发送", ja: "🙏 カウンター未登録の編成 — 勝った方は送ってください", ko: "🙏 카운터가 없는 덱 — 이겨 본 분은 보내 주세요" }],
    ["ไฟต์ที่บันทึกไว้", { en: "Battles recorded", zh: "已记录战斗", ja: "記録した戦闘", ko: "기록된 전투" }],
    ["📋 แผนตีศึกกิลด์ข้ามพิภพ", { en: "📋 World Guild Battle plan", zh: "📋 跨服公会战计划", ja: "📋 ワールドギルドバトルの作戦", ko: "📋 월드 길드 배틀 작전" }],
    ["ดูทีมแก้:", { en: "Counters:", zh: "克制队伍：", ja: "カウンター:", ko: "카운터:" }],
    ["ทีมสงครามแห่งการยึดครอง", { en: "Siege Battle Teams", zh: "占领战队伍", ja: "占領戦チーム", ko: "점령전 팀" }],
    ["กดเด็คเพื่อดูทีมที่ตีชนะและรูน", { en: "Tap a deck to see winning teams and runes", zh: "点击防守阵容查看获胜队伍和符文", ja: "防衛編成をタップすると勝利チームとルーンを表示", ko: "방어 덱을 누르면 승리 팀과 룬을 볼 수 있어요" }],
    ["อัปเดต", { en: "Updated", zh: "更新", ja: "更新", ko: "업데이트" }],
    ["🎮 เกม", { en: "🎮 Games", zh: "🎮 小游戏", ja: "🎮 ミニゲーム", ko: "🎮 미니게임" }],
    ["📂 กล่องฉัน", { en: "📂 My box", zh: "📂 我的箱子", ja: "📂 マイボックス", ko: "📂 내 박스" }],
    ["📤 ส่งข้อมูล", { en: "📤 Submit", zh: "📤 提交", ja: "📤 投稿", ko: "📤 제보" }],
    ["☕ สนับสนุน", { en: "☕ Support", zh: "☕ 支持", ja: "☕ 支援", ko: "☕ 후원" }],
    ["=สนับสนุน", { en: "Support", zh: "支持", ja: "支援", ko: "후원" }],
    ["ทีมตั้งรับ", { en: "Defense", zh: "防守", ja: "防衛", ko: "방어" }],
    ["ทีมโจมตี", { en: "Offense", zh: "进攻", ja: "攻撃", ko: "공격" }],
    ["📊 สถิติ", { en: "📊 Stats", zh: "📊 统计", ja: "📊 統計", ko: "📊 통계" }],
    ["=สถิติ", { en: "Stats", zh: "统计", ja: "統計", ko: "통계" }],
    ["บ้าน {n}★", { en: "{1}★ base", zh: "{1}★据点", ja: "{1}★拠点", ko: "{1}★ 거점" }],
    ["เลือกบ้าน", { en: "Choose base", zh: "选择据点", ja: "拠点を選択", ko: "거점 선택" }],
    ["=โหมด", { en: "Mode", zh: "模式", ja: "モード", ko: "모드" }],
    ["ค้นชื่อมอนในทีม เช่น มิฮยาง หรือชื่อเล่น", { en: "Search a monster in the team, e.g. Mihyang", zh: "搜索队伍中的怪物，如 Mihyang", ja: "チーム内のモンスターを検索 例: Mihyang", ko: "팀에 있는 몬스터 검색 예: Mihyang" }],
    ["ค้นหาชื่อมอนสเตอร์", { en: "Search monster name", zh: "搜索怪物名称", ja: "モンスター名を検索", ko: "몬스터 이름 검색" }],
    ["🎯 ไอคอน", { en: "🎯 Icons", zh: "🎯 图标", ja: "🎯 アイコン", ko: "🎯 아이콘" }],
    ["=ทั้งหมด", { en: "All", zh: "全部", ja: "すべて", ko: "전체" }],
    ["=น้ำ", { en: "Water", zh: "水", ja: "水", ko: "물" }],
    ["=ไฟ", { en: "Fire", zh: "火", ja: "火", ko: "불" }],
    ["=ลม", { en: "Wind", zh: "风", ja: "風", ko: "바람" }],
    ["=แสง", { en: "Light", zh: "光", ja: "光", ko: "빛" }],
    ["=มืด", { en: "Dark", zh: "暗", ja: "闇", ko: "어둠" }],
    ["(น้ำ)", { en: "(Water)", zh: "(水)", ja: "(水)", ko: "(물)" }],
    ["(ไฟ)", { en: "(Fire)", zh: "(火)", ja: "(火)", ko: "(불)" }],
    ["(ลม)", { en: "(Wind)", zh: "(风)", ja: "(風)", ko: "(바람)" }],
    ["(แสง)", { en: "(Light)", zh: "(光)", ja: "(光)", ko: "(빛)" }],
    ["(มืด)", { en: "(Dark)", zh: "(暗)", ja: "(闇)", ko: "(어둠)" }],
    ["กรองทีมตามธาตุ", { en: "Filter teams by element", zh: "按属性筛选队伍", ja: "属性でチームを絞り込み", ko: "속성별 팀 필터" }],
    ["กรองตามข้อมูลรูน", { en: "Filter by rune data", zh: "按符文数据筛选", ja: "ルーンデータで絞り込み", ko: "룬 데이터로 필터" }],
    ["กรองไอคอนตามธาตุ", { en: "Filter icons by element", zh: "按属性筛选图标", ja: "属性でアイコンを絞り込み", ko: "속성별 아이콘 필터" }],
    ["กรองไอคอนมอนสเตอร์", { en: "Filter monster icons", zh: "筛选怪物图标", ja: "モンスターアイコンを絞り込み", ko: "몬스터 아이콘 필터" }],
    ["พิมพ์กรองไอคอน", { en: "Type to filter icons", zh: "输入以筛选图标", ja: "入力してアイコンを絞り込み", ko: "입력해서 아이콘 필터" }],
    ["ทุกทีม", { en: "All teams", zh: "全部队伍", ja: "全チーム", ko: "모든 팀" }],
    ["กรองทีมตีตามดาวโดยกำเนิด", { en: "Filter attack teams by natural stars", zh: "按初始星级筛选进攻队伍", ja: "攻撃チームを初期星で絞り込み", ko: "공격 팀을 기본 성급으로 필터" }],
    ["{n}★ ลงไป", { en: "{1}★ & below", zh: "{1}★及以下", ja: "{1}★以下", ko: "{1}★ 이하" }],
    ["ซ่อน ▴", { en: "Hide ▴", zh: "收起 ▴", ja: "閉じる ▴", ko: "접기 ▴" }],
    ["=มีข้อมูล", { en: "Has data", zh: "有数据", ja: "データあり", ko: "데이터 있음" }],
    ["=ยังไม่มี", { en: "No data", zh: "暂无数据", ja: "データなし", ko: "데이터 없음" }],
    ["ตี {n}–{n} ตัว", { en: "{1}–{2} monsters", zh: "{1}–{2}只出战", ja: "{1}–{2}体で攻撃", ko: "{1}–{2}마리 공격" }],
    ["ทุกซีซั่น", { en: "All seasons", zh: "全部赛季", ja: "全シーズン", ko: "모든 시즌" }],
    ["=ซีซั่น", { en: "Season", zh: "赛季", ja: "シーズン", ko: "시즌" }],
    ["กลับขึ้นบนสุด", { en: "Back to top", zh: "返回顶部", ja: "トップへ戻る", ko: "맨 위로" }],
    ["=ปิด", { en: "Close", zh: "关闭", ja: "閉じる", ko: "닫기" }],
    ["เอาออก", { en: "Remove", zh: "移除", ja: "外す", ko: "제거" }],
    ["ล้างทั้งหมด", { en: "Clear all", zh: "全部清除", ja: "すべてクリア", ko: "모두 지우기" }],
    ["ล้างที่เลือก", { en: "Clear selection", zh: "清除所选", ja: "選択をクリア", ko: "선택 지우기" }],
    ["=ล้าง", { en: "Clear", zh: "清除", ja: "クリア", ko: "지우기" }],
    ["ดูผลลัพธ์ ({n} ทีม)", { en: "Show results ({1} teams)", zh: "查看结果（{1}队）", ja: "結果を見る（{1}チーム）", ko: "결과 보기 ({1}팀)" }],
    ["เลือกได้สูงสุด {n} ตัว เลือกแล้วไอคอนจะเหลือเฉพาะตัวที่เคยอยู่ทีมเดียวกัน", { en: "Pick up to {1}. After picking, only monsters that appeared in the same team remain", zh: "最多选择{1}只。选择后只显示曾在同一队伍中的怪物", ja: "最大{1}体まで選択。選ぶと同じチームにいたモンスターだけが残ります", ko: "최대 {1}마리 선택. 선택하면 같은 팀에 있었던 몬스터만 남아요" }],
    ["แสดงเฉพาะตัวที่เคยอยู่ทีมเดียวกับ", { en: "Showing only monsters that were in a team with", zh: "仅显示曾与以下怪物同队的：", ja: "次と同じチームにいたモンスターのみ表示:", ko: "다음과 같은 팀이었던 몬스터만 표시:" }],
    ["({n} ตัว)", { en: "({1})", zh: "（{1}只）", ja: "（{1}体）", ko: "({1}마리)" }],
    ["เลือกได้สูงสุด {n} ตัว", { en: "Up to {1} monsters", zh: "最多{1}只", ja: "最大{1}体まで", ko: "최대 {1}마리" }],
    ["ไม่พบมอนที่ตรงกับตัวกรอง", { en: "No monsters match the filter", zh: "没有符合条件的怪物", ja: "条件に合うモンスターがいません", ko: "조건에 맞는 몬스터가 없어요" }],
    ["เจอในทีมโจมตี บ้าน {n}★ {n} ทีม · กดดู", { en: "Found {2} in Attack teams ({1}★ base) · Tap to view", zh: "在进攻队伍（{1}★据点）找到{2}队 · 点击查看", ja: "攻撃チーム（{1}★拠点）に{2}件あり · タップで表示", ko: "공격 팀({1}★ 거점)에서 {2}팀 발견 · 눌러서 보기" }],
    ["เจอในทีมตั้งรับ บ้าน {n}★ {n} ทีม · กดดู", { en: "Found {2} in Defense teams ({1}★ base) · Tap to view", zh: "在防守队伍（{1}★据点）找到{2}队 · 点击查看", ja: "防衛チーム（{1}★拠点）に{2}件あり · タップで表示", ko: "방어 팀({1}★ 거점)에서 {2}팀 발견 · 눌러서 보기" }],
    ["ไม่มีทีมที่มีครบทุกตัวที่พิมพ์ ลองลบออกทีละตัว", { en: "No team has all of these monsters. Try removing one.", zh: "没有同时包含这些怪物的队伍，试着删掉一个", ja: "これらを全て含むチームはありません。1体ずつ消してみてください", ko: "이 몬스터를 모두 가진 팀이 없습니다. 하나씩 지워 보세요" }],
    ["ไม่พบทีมที่ตรงกับตัวกรอง ลองล้างช่องค้นหา ตัวที่เลือก หรือเลือกธาตุอื่น", { en: "No teams match. Try clearing the search, the picked monsters, or choose another element", zh: "没有符合条件的队伍。请清除搜索、已选怪物，或选择其他属性", ja: "条件に合うチームがありません。検索・選択したモンスターをクリアするか、別の属性を選んでください", ko: "조건에 맞는 팀이 없어요. 검색어나 선택한 몬스터를 지우거나 다른 속성을 골라 보세요" }],
    ["กำลังโหลดข้อมูล…", { en: "Loading data…", zh: "正在加载数据…", ja: "データを読み込み中…", ko: "데이터 불러오는 중…" }],
    ["กำลังโหลด…", { en: "Loading…", zh: "加载中…", ja: "読み込み中…", ko: "불러오는 중…" }],
    ["โหลดข้อมูลไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง", { en: "Failed to load data. Please refresh the page", zh: "数据加载失败，请刷新页面", ja: "データを読み込めませんでした。ページを再読み込みしてください", ko: "데이터를 불러오지 못했어요. 새로고침해 주세요" }],
    ["แสดง {n} จาก {n} ทีม (บ้าน {n}★) · มีข้อมูล {n} ทีม (มีรูน {n})", { en: "Showing {1} of {2} teams ({3}★ base) · {4} with data ({5} with runes)", zh: "显示{1}/{2}队（{3}★据点）· 有数据{4}队（有符文{5}）", ja: "{2}チーム中{1}を表示（{3}★拠点）· データあり{4}（ルーンあり{5}）", ko: "{2}팀 중 {1}팀 표시 ({3}★ 거점) · 데이터 있음 {4}팀 (룬 있음 {5})" }],
    ["ทั้งหมด {n} ทีม (บ้าน {n}★) · มีข้อมูล {n} ทีม (มีรูน {n})", { en: "{1} teams total ({2}★ base) · {3} with data ({4} with runes)", zh: "共{1}队（{2}★据点）· 有数据{3}队（有符文{4}）", ja: "全{1}チーム（{2}★拠点）· データあり{3}（ルーンあり{4}）", ko: "전체 {1}팀 ({2}★ 거점) · 데이터 있음 {3}팀 (룬 있음 {4})" }],
    ["⚔️ ตีด้วย", { en: "⚔️ Beat with", zh: "⚔️ 可用", ja: "⚔️ 攻略編成", ko: "⚔️ 공략 팀" }],
    ["🛡️ ชนะ", { en: "🛡️ Beats", zh: "🛡️ 战胜", ja: "🛡️ 勝利", ko: "🛡️ 승리" }],
    ["มีทีมแก้ {n} ทีม", { en: "{1} counters", zh: "{1}个克制队伍", ja: "カウンター{1}編成", ko: "카운터 {1}팀" }],
    ["ตีได้ {n} ทีม", { en: "Beats {1} decks", zh: "可击败{1}个阵容", ja: "{1}編成に勝利", ko: "{1}개 덱 격파" }],
    ["ยังไม่มีทีมแก้", { en: "No counter yet", zh: "暂无克制队伍", ja: "カウンターなし", ko: "카운터 없음" }],
    ["👀 ตีแตก {n} เด็ค · ใช้ {n} ครั้ง", { en: "👀 Broke {1} · {2} tries", zh: "👀 攻破{1} · 尝试{2}次", ja: "👀 突破{1} · {2}回挑戦", ko: "👀 격파 {1} · {2}회 시도" }],
    ["🔥 ตีแตก {n} เด็ค · ใช้ {n} ครั้ง", { en: "🔥 Broke {1} · {2} tries", zh: "🔥 攻破{1} · 尝试{2}次", ja: "🔥 突破{1} · {2}回挑戦", ko: "🔥 격파 {1} · {2}회 시도" }],
    ["👀 ตีแตก {n} เด็ค", { en: "👀 Broke {1}", zh: "👀 攻破{1}", ja: "👀 突破{1}", ko: "👀 격파 {1}" }],
    ["🔥 ตีแตก {n} เด็ค", { en: "🔥 Broke {1}", zh: "🔥 攻破{1}", ja: "🔥 突破{1}", ko: "🔥 격파 {1}" }],
    ["👀 เจอในสงคราม {n} ครั้ง", { en: "👀 Seen in siege {1}×", zh: "👀 战斗中遇到{1}次", ja: "👀 占領戦で{1}回遭遇", ko: "👀 점령전에서 {1}회 만남" }],
    ["🧱 เด็คแข็ง · เราตีชนะ {n}% ({n}/{n})", { en: "🧱 Tough deck · we win {1}% ({2}/{3})", zh: "🧱 难打阵容 · 我们胜率{1}%（{2}/{3}）", ja: "🧱 堅い編成 · 勝率{1}%（{2}/{3}）", ko: "🧱 단단한 덱 · 승률 {1}% ({2}/{3})" }],
    ["🧱 บ้านแข็ง · เราตีชนะ {n}% ({n}/{n})", { en: "🧱 Tough base · we win {1}% ({2}/{3})", zh: "🧱 硬据点 · 我们胜率{1}%（{2}/{3}）", ja: "🧱 堅い拠点 · 勝率{1}%（{2}/{3}）", ko: "🧱 단단한 거점 · 승률 {1}% ({2}/{3})" }],
    ["เราตีชนะ {n}% ({n}/{n})", { en: "We win {1}% ({2}/{3})", zh: "我们胜率{1}%（{2}/{3}）", ja: "勝率{1}%（{2}/{3}）", ko: "우리 승률 {1}% ({2}/{3})" }],
    ["เราตีชนะ {n}/{n} ครั้ง", { en: "We won {1}/{2}", zh: "我们赢了{1}/{2}次", ja: "{1}/{2}回勝利", ko: "{1}/{2}회 승리" }],
    ["ทีมนี้ชนะ {n}% ({n}/{n})", { en: "This team wins {1}% ({2}/{3})", zh: "此队胜率{1}%（{2}/{3}）", ja: "この編成の勝率{1}%（{2}/{3}）", ko: "이 팀 승률 {1}% ({2}/{3})" }],
    ["🏆 ชนะ {n}/{n} ครั้ง", { en: "🏆 Won {1}/{2}", zh: "🏆 胜{1}/{2}", ja: "🏆 {1}/{2}勝", ko: "🏆 {1}/{2}승" }],
    ["ชนะ {n}% ({n}/{n})", { en: "Win {1}% ({2}/{3})", zh: "胜率{1}%（{2}/{3}）", ja: "勝率{1}%（{2}/{3}）", ko: "승률 {1}% ({2}/{3})" }],
    ["ชนะ {n}/{n} ครั้ง", { en: "Won {1}/{2}", zh: "胜{1}/{2}", ja: "{1}/{2}勝", ko: "{1}/{2}승" }],
    ["มาแรง: รอบล่าสุดเจอมากกว่ารอบก่อน", { en: "Trending: seen more in the latest round than before", zh: "热门：最近一轮出现次数比之前多", ja: "急上昇: 前回より最新回で多く遭遇", ko: "급상승: 지난번보다 최근 회차에 더 많이 등장" }],
    ["✓ คุณมีครบ", { en: "✓ You have all", zh: "✓ 你都有", ja: "✓ 全員所持", ko: "✓ 모두 보유" }],
    ["✓ ฉันมีครบ", { en: "✓ I have all", zh: "✓ 我都有", ja: "✓ 全員所持", ko: "✓ 모두 보유" }],
    ["คุณทำได้ {n}", { en: "You can do {1}", zh: "你可组{1}队", ja: "{1}編成可能", ko: "{1}팀 가능" }],
    ["✓ มีครบ", { en: "✓ Have all", zh: "✓ 都有", ja: "✓ 全員所持", ko: "✓ 모두 보유" }],
    ["ขาด {n} ตัว", { en: "Missing {1}", zh: "缺{1}只", ja: "{1}体不足", ko: "{1}마리 부족" }],
    ["ใช้ {n} ตัว", { en: "Uses {1}", zh: "{1}只出战", ja: "{1}体で攻撃", ko: "{1}마리 사용" }],
    ["=ว่าง", { en: "Empty", zh: "空", ja: "空き", ko: "비어 있음" }],
    ["ช่องว่าง (ไม่ใช้มอน)", { en: "Empty slot (no monster)", zh: "空位（未上阵）", ja: "空き枠（モンスターなし）", ko: "빈 자리 (몬스터 없음)" }],
    ["ทีมตีที่ชนะเด็คนี้ {n} ทีม", { en: "{1} teams beat this deck", zh: "{1}个队伍击败过此阵容", ja: "この編成に勝った攻撃編成 {1}", ko: "이 덱을 이긴 팀 {1}개" }],
    ["ตีชนะทีมตั้งรับ {n} ทีม", { en: "Beat {1} defense decks", zh: "击败过{1}个防守阵容", ja: "{1}防衛編成に勝利", ko: "방어 덱 {1}개 격파" }],
    ["ดูอีก {n} ทีม ▾", { en: "Show {1} more ▾", zh: "再显示{1}队 ▾", ja: "さらに{1}件表示 ▾", ko: "{1}팀 더 보기 ▾" }],
    ["ตีเมื่อ", { en: "Fought", zh: "战斗于", ja: "戦闘日", ko: "전투일" }],
    ["ข้อมูลเก่า", { en: "Old data", zh: "旧数据", ja: "古いデータ", ko: "오래된 데이터" }],
    ["ตีไว้นานกว่า {n} ปี เกมอาจปรับสมดุลไปแล้ว", { en: "Over {1} year old — the game may have been rebalanced", zh: "超过{1}年前的数据，游戏可能已调整平衡", ja: "{1}年以上前のデータ。バランス調整済みの可能性あり", ko: "{1}년 이상 지난 데이터예요. 밸런스가 바뀌었을 수 있어요" }],
    ["=ใหม่", { en: "New", zh: "新", ja: "NEW", ko: "NEW" }],
    ["ดูรูนทีมตี", { en: "Show runes", zh: "查看符文", ja: "ルーンを見る", ko: "룬 보기" }],
    ["ซ่อนรูน", { en: "Hide runes", zh: "隐藏符文", ja: "ルーンを隠す", ko: "룬 숨기기" }],
    ["กำลังโหลดรูน…", { en: "Loading runes…", zh: "正在加载符文…", ja: "ルーン読み込み中…", ko: "룬 불러오는 중…" }],
    ["ยังไม่มีรูน", { en: "No runes yet", zh: "暂无符文", ja: "ルーンなし", ko: "룬 정보 없음" }],
    ["แตะรูปเพื่อขยาย", { en: "Tap image to enlarge", zh: "点击图片放大", ja: "画像をタップで拡大", ko: "이미지를 눌러 확대" }],
    ["แตะรูปเพื่อซูม · แตะพื้นหลังหรือ ✕ เพื่อปิด", { en: "Tap image to zoom · tap background or ✕ to close", zh: "点击图片缩放 · 点击背景或 ✕ 关闭", ja: "画像をタップでズーム · 背景か ✕ で閉じる", ko: "이미지를 눌러 확대 · 배경이나 ✕ 를 눌러 닫기" }],
    ["ภาพรูนขนาดใหญ่", { en: "Large rune image", zh: "符文大图", ja: "ルーン拡大画像", ko: "룬 큰 이미지" }],
    ["=รูน", { en: "Runes", zh: "符文", ja: "ルーン", ko: "룬" }],
    ["📋 ใส่แผนตี", { en: "📋 Add to plan", zh: "📋 加入计划", ja: "📋 作戦に追加", ko: "📋 작전에 추가" }],
    ["✓ อยู่ในแผนตี", { en: "✓ In plan", zh: "✓ 已在计划中", ja: "✓ 作戦に追加済み", ko: "✓ 작전에 있음" }],
    ["🔗 คัดลอกลิงก์ทีมนี้", { en: "🔗 Copy link to this team", zh: "🔗 复制此队链接", ja: "🔗 この編成のリンクをコピー", ko: "🔗 이 팀 링크 복사" }],
    ["🔗 คัดลอกลิงก์", { en: "🔗 Copy link", zh: "🔗 复制链接", ja: "🔗 リンクをコピー", ko: "🔗 링크 복사" }],
    ["📤 ส่งข้อมูลทีมนี้", { en: "📤 Submit data for this team", zh: "📤 提交此队数据", ja: "📤 この編成のデータを投稿", ko: "📤 이 팀 데이터 제보" }],
    ["ยังไม่มีทีมแก้เด็คนี้ ถ้าเคยตีชนะ ส่งภาพหน้าจอมาได้เลย", { en: "No counter for this deck yet. If you've beaten it, please send a screenshot", zh: "此阵容暂无克制队伍。如果你赢过，欢迎发送截图", ja: "この編成のカウンターはまだありません。勝ったことがあればスクショを送ってください", ko: "이 덱의 카운터가 아직 없어요. 이긴 적이 있다면 스크린샷을 보내 주세요" }],
    ["ยังไม่มีข้อมูลว่าทีมนี้ตีชนะเด็คไหน ถ้าเคยตีชนะ ส่งภาพหน้าจอมาได้เลย", { en: "No data on which decks this team beats yet. If you've won with it, please send a screenshot", zh: "暂无此队击败过哪些阵容的数据。如果你赢过，欢迎发送截图", ja: "この編成が勝った防衛のデータはまだありません。勝ったことがあればスクショを送ってください", ko: "이 팀이 이긴 덱 데이터가 아직 없어요. 이긴 적이 있다면 스크린샷을 보내 주세요" }],
    ["คัดลอกลิงก์แล้ว ส่งในไลน์ได้เลย", { en: "Link copied — share it anywhere", zh: "链接已复制，可直接分享", ja: "リンクをコピーしました", ko: "링크를 복사했어요" }],
    ["SPD ทีมตี:", { en: "Team SPD:", zh: "队伍 SPD：", ja: "編成の SPD:", ko: "팀 SPD:" }],
    ["SPD จริงจากรูนของคนที่ตีชนะ (ยังไม่นับสกิลผู้นำ/บัฟ)", { en: "Actual SPD from the winner's runes (leader skill/buffs not included)", zh: "获胜者符文的实际 SPD（未计队长技能/增益）", ja: "勝者のルーンの実 SPD（リーダースキル・バフ除く）", ko: "승자의 룬 기준 실제 SPD (리더 스킬/버프 제외)" }],
    ["ของคุณ:", { en: "Yours:", zh: "你的：", ja: "あなた:", ko: "내 몬스터:" }],
    ["=ไม่มี", { en: "None", zh: "没有", ja: "なし", ko: "없음" }],
    ["คุณ +{n}", { en: "You +{1}", zh: "你 +{1}", ja: "あなた +{1}", ko: "내 +{1}" }],
    ["ขาด {n}", { en: "Need {1}", zh: "差{1}", ja: "{1}不足", ko: "{1} 부족" }],
    ["🎯 เทิร์นแรกกดสกิลอะไร", { en: "🎯 First-turn skills", zh: "🎯 第一回合用什么技能", ja: "🎯 1ターン目のスキル", ko: "🎯 첫 턴 스킬" }],
    ["(จาก {n} เกม)", { en: "(from {1} games)", zh: "（来自{1}场）", ja: "（{1}戦より）", ko: "({1}게임 기준)" }],
    ["{n}/{n} เกม", { en: "{1}/{2} games", zh: "{1}/{2}场", ja: "{1}/{2}戦", ko: "{1}/{2}게임" }],
    ["ใส่รูน {n}/{n}", { en: "{1}/{2} runes", zh: "符文 {1}/{2}", ja: "ルーン {1}/{2}", ko: "룬 {1}/{2}" }],
    ["ใส่", { en: "on ", zh: "→ ", ja: "→ ", ko: "→ " }],
    ["ไม่ครบชุด", { en: "Broken set", zh: "非完整套装", ja: "セット不成立", ko: "세트 미완성" }],
    ["ช่อง {n}/{n}/{n}:", { en: "Slots {1}/{2}/{3}:", zh: "{1}/{2}/{3}号位：", ja: "{1}/{2}/{3}番:", ko: "{1}/{2}/{3}번:" }],
    ["ช่อง {n} · ว่าง", { en: "Slot {1} · empty", zh: "{1}号位 · 空", ja: "{1}番 · 空き", ko: "{1}번 · 비어 있음" }],
    ["ช่อง {n} ·", { en: "Slot {1} ·", zh: "{1}号位 ·", ja: "{1}番 ·", ko: "{1}번 ·" }],
    ["ค่าที่บวกจากรูน", { en: "Bonus from runes", zh: "符文加成", ja: "ルーンによる上昇値", ko: "룬 추가 수치" }],
    ["=ต้านทาน", { en: "RES", zh: "RES", ja: "RES", ko: "RES" }],
    ["=แม่นยำ", { en: "ACC", zh: "ACC", ja: "ACC", ko: "ACC" }],
    ["ออปชันอาร์ติแฟค", { en: "Artifact options", zh: "神器属性", ja: "アーティファクトのオプション", ko: "아티팩트 옵션" }],
    ["โดนเนิฟ", { en: "nerfed", zh: "被削弱", ja: "下方修正", ko: "너프" }],
    ["ได้บัพ", { en: "buffed", zh: "被加强", ja: "上方修正", ko: "버프" }],
    ["ถูกปรับ", { en: "changed", zh: "被调整", ja: "調整", ko: "조정" }],
    ["แพตช์ปรับสมดุล", { en: "Balance patch", zh: "平衡调整", ja: "バランス調整", ko: "밸런스 패치" }],
    ["ผู้ดูแล: นำเข้า SWEX", { en: "Admin: import SWEX", zh: "管理员：导入 SWEX", ja: "管理者: SWEX 取り込み", ko: "관리자: SWEX 가져오기" }],
    ["พญาวานร น้ำ: ตี {n}→{n} ครั้ง ดาเมจรวมลด ~{n}%", { en: "Monkey King (Water): {1}→{2} hits, total DMG ~{3}% lower", zh: "美猴王（水）：攻击次数 {1}→{2}，总伤害约降低{3}%", ja: "Monkey King（水）: 攻撃回数 {1}→{2}、総ダメージ約{3}%減", ko: "Monkey King(물): 타격 {1}→{2}회, 총 피해 약 {3}% 감소" }],
    ["สตาร์ค/ชูปอร์เท ไฟ: S{n} ได้ Threat + คูลดาวน์ {n}→{n} แต่ Threat ทั่วไปทำงานยากขึ้น (HP {n}%→{n}%)", { en: "Stark (Fire): S{1} gains Threat + cooldown {2}→{3}, but general Threat triggers less (HP {4}%→{5}%)", zh: "Stark（火）：S{1} 获得 Threat，冷却 {2}→{3}，但普通 Threat 更难触发（HP {4}%→{5}%）", ja: "Stark（火）: S{1} に Threat 付与・CT {2}→{3}、ただし通常の Threat は発動しにくく（HP {4}%→{5}%）", ko: "Stark(불): S{1}에 Threat 추가, 쿨타임 {2}→{3}, 일반 Threat 발동은 어려워짐 (HP {4}%→{5}%)" }],
    ["📋 แผนตี {n} เด็ค", { en: "📋 Plan: {1} decks", zh: "📋 计划：{1}个阵容", ja: "📋 作戦: {1}編成", ko: "📋 작전: {1}개 덱" }],
    ["📋 แผนตีสงคราม", { en: "📋 Siege plan", zh: "📋 占领战计划", ja: "📋 占領戦の作戦", ko: "📋 점령전 작전" }],
    ["คัดลอกไปวางไลน์", { en: "Copy text", zh: "复制文字", ja: "テキストをコピー", ko: "텍스트 복사" }],
    ["คัดลอกข้อความนี้", { en: "Copy this text", zh: "复制这段文字", ja: "このテキストをコピー", ko: "이 텍스트를 복사하세요" }],
    ["✓ คัดลอกแล้ว", { en: "✓ Copied", zh: "✓ 已复制", ja: "✓ コピーしました", ko: "✓ 복사됨" }],
    ["=ซ่อน", { en: "Hide", zh: "隐藏", ja: "隠す", ko: "숨기기" }],
    ["=ดู", { en: "Show", zh: "查看", ja: "表示", ko: "보기" }],
    ["ยังไม่มีทีมแก้ในเว็บ", { en: "No counter on the site yet", zh: "网站上暂无克制队伍", ja: "サイトにカウンターなし", ko: "사이트에 카운터 없음" }],
    ["รายละเอียดรูน:", { en: "Rune details:", zh: "符文详情：", ja: "ルーン詳細:", ko: "룬 상세:" }],
    ["=เด็ค", { en: "Deck", zh: "阵容", ja: "編成", ko: "덱" }],
    ["{n}) เด็ค", { en: "{1}) Deck", zh: "{1}) 阵容", ja: "{1}) 編成", ko: "{1}) 덱" }],
    ["(ชนะ {n})", { en: "(won {1})", zh: "（胜{1}）", ja: "（{1}勝）", ko: "({1}승)" }],
    ["📂 กล่องมอนของฉัน", { en: "📂 My monster box", zh: "📂 我的怪物箱", ja: "📂 マイモンスターボックス", ko: "📂 내 몬스터 박스" }],
    ["กล่องมอนของฉัน", { en: "My monster box", zh: "我的怪物箱", ja: "マイモンスターボックス", ko: "내 몬스터 박스" }],
    ["โหลดไฟล์ JSON จากโปรแกรม SWEX แล้วเว็บจะบอกว่าทีมตีไหนคุณมีมอนครบ และ SPD จากรูนของคุณพอหรือยัง", { en: "Load the JSON file from SWEX and the site will show which attack teams you can build and whether your rune SPD is enough", zh: "载入 SWEX 导出的 JSON 文件，网站会告诉你哪些进攻队伍你能组成，以及你的符文 SPD 是否足够", ja: "SWEX の JSON ファイルを読み込むと、組める攻撃編成とルーンの SPD が足りるかを表示します", ko: "SWEX의 JSON 파일을 불러오면 만들 수 있는 공격 팀과 룬 SPD가 충분한지 알려 줘요" }],
    ["📁 ไฟล์อยู่ที่ Desktop →", { en: "📁 The file is in Desktop →", zh: "📁 文件在 Desktop →", ja: "📁 ファイルの場所: Desktop →", ko: "📁 파일 위치: Desktop →" }],
    ["→ ไฟล์ที่ชื่อเป็น", { en: "→ the file named after", zh: "→ 以你的", ja: "→ ファイル名は", ko: "→ 파일 이름은" }],
    ["ชื่อในเกมของคุณ", { en: "your in-game name", zh: "游戏昵称命名的文件", ja: "ゲーム内の名前", ko: "게임 닉네임" }],
    ["=เช่น", { en: "e.g.", zh: "如", ja: "例:", ko: "예:" }],
    ["ชื่อ-{n}.json", { en: "name-{1}.json", zh: "昵称-{1}.json", ja: "名前-{1}.json", ko: "닉네임-{1}.json" }],
    ["(เลือกผิดไฟล์ เว็บจะบอกให้)", { en: "(the site warns you if it's the wrong file)", zh: "（选错文件时网站会提示）", ja: "（違うファイルを選ぶとお知らせします）", ko: "(잘못된 파일이면 알려 줘요)" }],
    ["🔒 ไฟล์อ่านในเครื่องคุณเท่านั้น ไม่ได้ส่งขึ้นเว็บ เว็บจำไว้แค่รายชื่อมอนกับ SPD", { en: "🔒 The file is read on your device only and never uploaded. The site only remembers your monster list and SPD", zh: "🔒 文件只在你的设备上读取，不会上传。网站只记住怪物列表和 SPD", ja: "🔒 ファイルはあなたの端末内でのみ読み込み、アップロードしません。記憶するのはモンスター一覧と SPD だけです", ko: "🔒 파일은 내 기기에서만 읽고 업로드하지 않아요. 몬스터 목록과 SPD만 기억해요" }],
    ["📂 เลือกไฟล์ ชื่อในเกม.json", { en: "📂 Choose file ingame-name.json", zh: "📂 选择文件 昵称.json", ja: "📂 ファイルを選択 名前.json", ko: "📂 파일 선택 닉네임.json" }],
    ["วิธีทำไฟล์ SWEX", { en: "How to make the SWEX file", zh: "如何制作 SWEX 文件", ja: "SWEX ファイルの作り方", ko: "SWEX 파일 만드는 법" }],
    ["ลบข้อมูล", { en: "Delete data", zh: "删除数据", ja: "データを削除", ko: "데이터 삭제" }],
    ["ยังไม่ได้โหลดไฟล์", { en: "No file loaded", zh: "尚未载入文件", ja: "ファイル未読み込み", ko: "불러온 파일 없음" }],
    ["กำลังอ่านไฟล์…", { en: "Reading file…", zh: "正在读取文件…", ja: "ファイルを読み込み中…", ko: "파일 읽는 중…" }],
    ["อ่านไฟล์ไม่ได้", { en: "Can't read the file", zh: "无法读取文件", ja: "ファイルを読み込めません", ko: "파일을 읽을 수 없어요" }],
    ["โหลดกล่องมอนแล้ว {n} ตัว", { en: "Box loaded: {1} monsters", zh: "已载入怪物箱：{1}只", ja: "ボックス読み込み完了: {1}体", ko: "박스 불러옴: {1}마리" }],
    ["มอน {n} ตัว · โหลดเมื่อ", { en: "{1} monsters · loaded", zh: "{1}只怪物 · 载入于", ja: "{1}体 · 読み込み日", ko: "몬스터 {1}마리 · 불러온 날" }],
    ["ลบข้อมูลกล่องมอนแล้ว", { en: "Box data deleted", zh: "已删除怪物箱数据", ja: "ボックスのデータを削除しました", ko: "박스 데이터를 삭제했어요" }],
    ["โหลดไม่สำเร็จ:", { en: "Load failed:", zh: "载入失败：", ja: "読み込み失敗:", ko: "불러오기 실패:" }],
    ["ไฟล์ไม่ใช่ JSON", { en: "not a JSON file", zh: "不是 JSON 文件", ja: "JSON ファイルではありません", ko: "JSON 파일이 아니에요" }],
    ["ไม่ใช่ไฟล์ SWEX (ไม่พบรายชื่อมอน unit_list)", { en: "Not a SWEX file (no unit_list found)", zh: "不是 SWEX 文件（找不到 unit_list）", ja: "SWEX ファイルではありません（unit_list がありません）", ko: "SWEX 파일이 아니에요 (unit_list 없음)" }],
    ["ไม่พบมอนที่ปลุกแล้วในไฟล์", { en: "No awakened monsters found in the file", zh: "文件中没有觉醒的怪物", ja: "覚醒済みモンスターが見つかりません", ko: "각성한 몬스터가 없어요" }],
    ["· SPD คำนวณจากรูน อาจคลาดจากในเกม ±{n} · ถ้าเปิดในไลน์แล้วเลือกไฟล์ไม่ได้ ให้เปิดใน Chrome ·", { en: "· SPD is calculated from runes and may differ from the game by ±{1} · If you can't pick a file inside LINE, open the site in Chrome ·", zh: "· SPD 由符文计算，可能与游戏相差 ±{1} · 若在 LINE 内无法选择文件，请用 Chrome 打开 ·", ja: "· SPD はルーンから計算、ゲームと ±{1} ずれることがあります · LINE 内でファイルを選べない場合は Chrome で開いてください ·", ko: "· SPD는 룬으로 계산해서 게임과 ±{1} 차이 날 수 있어요 · LINE에서 파일을 못 고르면 Chrome으로 여세요 ·" }],
    ["นี่คือไฟล์", { en: "This is the file", zh: "这是", ja: "これは", ko: "이 파일은" }],
    ["(บันทึกรีเพลย์)", { en: "(replay log)", zh: "（回放记录）", ja: "（リプレイ記録）", ko: "(리플레이 기록)" }],
    ["มีรหัสเข้าเกม ห้ามส่งให้ใคร", { en: "it contains your login keys — never share it", zh: "含有登录密钥，绝不要发给任何人", ja: "ログイン情報を含むので誰にも渡さないでください", ko: "로그인 키가 들어 있으니 절대 공유하지 마세요" }],
    ["สนับสนุนค่าเว็บ", { en: "Support the site", zh: "支持本站", ja: "サイトを支援", ko: "사이트 후원" }],
    ["☕ สนับสนุนค่าเว็บ", { en: "☕ Support the site", zh: "☕ 支持本站", ja: "☕ サイトを支援", ko: "☕ 사이트 후원" }],
    ["ช่วยค่าโดเมนและค่าดูแลเว็บ ตามศรัทธาครับ", { en: "Help cover the domain and upkeep — any amount you like", zh: "帮忙支付域名和维护费用，金额随意", ja: "ドメインと運営費の支援です。金額はお気持ちで", ko: "도메인과 운영비 후원이에요. 금액은 자유롭게" }],
    ["ธนาคารออมสิน", { en: "Government Savings Bank (GSB), Thailand", zh: "泰国政府储蓄银行（GSB）", ja: "タイ政府貯蓄銀行（GSB）", ko: "태국 정부저축은행 (GSB)" }],
    ["นาย กฤตเมธ มาฆทาน", { en: "Mr. Kritamet Makhathan", zh: "Mr. Kritamet Makhathan", ja: "Mr. Kritamet Makhathan", ko: "Mr. Kritamet Makhathan" }],
    ["📋 คัดลอกเลขบัญชี", { en: "📋 Copy account number", zh: "📋 复制账号", ja: "📋 口座番号をコピー", ko: "📋 계좌번호 복사" }],
    ["คัดลอกเลขบัญชี", { en: "Copy account number", zh: "复制账号", ja: "口座番号をコピー", ko: "계좌번호 복사" }],
    ["ขอบคุณทุกการสนับสนุนครับ 🙏", { en: "Thank you for your support 🙏", zh: "感谢你的支持 🙏", ja: "ご支援ありがとうございます 🙏", ko: "후원해 주셔서 감사합니다 🙏" }],
    ["ทีมตั้งรับเรียงตามเด็คที่กิลด์เราเจอและตีแตกบ่อยก่อน ทีมโจมตีเรียงตามจำนวนครั้งที่ชนะ ที่เหลือเรียงตามอันดับ SWLens เปอร์เซ็นต์ชนะขึ้นเมื่อมีข้อมูลครบ {n} ครั้ง ธาตุกำหนดจากสีกรอบไอคอนโดยอัตโนมัติ อาจผิดได้บ้าง ข้อมูลทีมตีและรูนมาจากสมาชิกกิลด์ ตัดชื่อผู้เล่นออกทุกครั้ง ไอคอนมอนสเตอร์เป็นลิขสิทธิ์ของ Com{n}uS", { en: "Defense decks are sorted by how often our guild meets and breaks them; attack teams by number of wins; the rest by SWLens rank. Win % appears after {1} games. Elements are detected from the icon frame color and may occasionally be wrong. Team and rune data come from guild members with player names removed. Monster icons © Com{2}uS", zh: "防守阵容按我们公会遇到并攻破的次数排序；进攻队伍按胜利次数排序；其余按 SWLens 排名。满{1}场后显示胜率。属性根据图标边框颜色自动判断，偶尔可能有误。队伍和符文数据来自公会成员，已移除玩家名称。怪物图标版权归 Com{2}uS 所有", ja: "防衛編成はギルドが遭遇・突破した回数順、攻撃編成は勝利数順、その他は SWLens ランク順です。勝率は{1}戦以上で表示。属性はアイコン枠の色から自動判定のため、まれに誤りがあります。編成とルーンのデータはギルドメンバー提供で、プレイヤー名は削除済み。モンスターアイコンの著作権は Com{2}uS に帰属します", ko: "방어 덱은 우리 길드가 만나고 격파한 횟수 순, 공격 팀은 승리 횟수 순, 나머지는 SWLens 순위 순이에요. 승률은 {1}게임 이상일 때 표시돼요. 속성은 아이콘 테두리 색으로 자동 판단해서 가끔 틀릴 수 있어요. 팀과 룬 데이터는 길드원이 제공했고 플레이어 이름은 지웠어요. 몬스터 아이콘 저작권은 Com{2}uS에 있어요" }],
    ["สรุปจากข้อมูลทีมตีชนะ {n} คู่", { en: "Based on {1} winning matchups", zh: "基于{1}组获胜对战", ja: "勝利データ{1}件より集計", ko: "승리 데이터 {1}건 기준" }],
    ["เด็คที่ศัตรูวางบ่อยที่สุด บ้าน {n}★ ({n} วันล่าสุด)", { en: "Most common enemy decks · {1}★ base (last {2} days)", zh: "敌方最常见防守 · {1}★据点（最近{2}天）", ja: "敵のよくある防衛 · {1}★拠点（直近{2}日）", ko: "적이 자주 쓰는 방어 덱 · {1}★ 거점 (최근 {2}일)" }],
    ["ตีแตก {n} · ใช้ {n} ครั้ง · {n}%", { en: "Broke {1} · {2} tries · {3}%", zh: "攻破{1} · 尝试{2}次 · {3}%", ja: "突破{1} · {2}回挑戦 · {3}%", ko: "격파 {1} · {2}회 시도 · {3}%" }],
    ["ตีแตก {n} · ใช้ {n} ครั้ง", { en: "Broke {1} · {2} tries", zh: "攻破{1} · 尝试{2}次", ja: "突破{1} · {2}回挑戦", ko: "격파 {1} · {2}회 시도" }],
    ["· ยังไม่มีทีมแก้", { en: "· no counter yet", zh: "· 暂无克制队伍", ja: "· カウンターなし", ko: "· 카운터 없음" }],
    ["ทีมตีที่ไว้ใจได้ บ้าน {n}★ (ใช้ตี {n} ครั้งขึ้นไป ชนะ {n}% ขึ้นไป)", { en: "Reliable attack teams · {1}★ base ({2}+ uses, {3}%+ win rate)", zh: "可靠的进攻队伍 · {1}★据点（使用{2}次以上，胜率{3}%以上）", ja: "信頼できる攻撃編成 · {1}★拠点（{2}回以上使用・勝率{3}%以上）", ko: "믿을 만한 공격 팀 · {1}★ 거점 ({2}회 이상 사용, 승률 {3}% 이상)" }],
    ["🧱 บ้านแข็ง บ้าน {n}★ (โดนตี {n} ครั้งขึ้นไป ชนะไม่ถึงครึ่ง)", { en: "🧱 Tough bases · {1}★ ({2}+ attacks, under half won)", zh: "🧱 硬据点 · {1}★（被攻击{2}次以上，胜率不到一半）", ja: "🧱 堅い拠点 · {1}★（{2}回以上攻撃、勝率5割未満）", ko: "🧱 단단한 거점 · {1}★ ({2}회 이상 공격, 승률 절반 미만)" }],
    ["ข้อมูลทีมแก้", { en: "Counter data", zh: "克制数据", ja: "カウンターデータ", ko: "카운터 데이터" }],
    ["คู่ทีมตีชนะ", { en: "Winning matchups", zh: "获胜对战", ja: "勝利データ", ko: "승리 데이터" }],
    ["เด็คตั้งรับที่มีทีมแก้มากที่สุด", { en: "Defense decks with the most counters", zh: "克制队伍最多的防守阵容", ja: "カウンターが最も多い防衛編成", ko: "카운터가 가장 많은 방어 덱" }],
    ["เด็คตั้งรับที่มีทีมแก้", { en: "Defense decks with counters", zh: "有克制队伍的防守阵容", ja: "カウンターがある防衛編成", ko: "카운터가 있는 방어 덱" }],
    ["เด็คอันดับ SWLens ที่มีทีมแก้", { en: "SWLens-ranked decks with counters", zh: "有克制队伍的 SWLens 排名阵容", ja: "カウンターがある SWLens ランク編成", ko: "카운터가 있는 SWLens 순위 덱" }],
    ["ข้อมูลล่าสุดตีเมื่อ", { en: "Latest fight", zh: "最新战斗", ja: "最新の戦闘", ko: "최근 전투" }],
    ["มอนที่ใช้ตีบ่อยที่สุด", { en: "Most used attackers", zh: "最常用的进攻怪物", ja: "よく使われる攻撃モンスター", ko: "가장 많이 쓴 공격 몬스터" }],
    ["{n} ทีมแก้", { en: "{1} counters", zh: "{1}个克制队伍", ja: "カウンター{1}", ko: "카운터 {1}" }],
    ["🙏 เด็คที่ยังไม่มีทีมแก้ (บ้าน {n}★) ใครเคยตีชนะช่วยส่งหน่อย", { en: "🙏 Decks without a counter ({1}★ base) — please send one if you've won", zh: "🙏 暂无克制队伍的阵容（{1}★据点）——赢过的话请提交", ja: "🙏 カウンターがない防衛編成（{1}★拠点）勝ったことがあれば投稿をお願いします", ko: "🙏 카운터가 없는 덱 ({1}★ 거점) 이긴 적 있으면 제보해 주세요" }],
    ["ตี {n} ครั้ง ยังไม่แตก", { en: "{1} attacks, not broken yet", zh: "攻击{1}次，尚未攻破", ja: "{1}回攻撃、未突破", ko: "{1}회 공격, 아직 격파 못 함" }],
    ["ตี {n} ครั้ง", { en: "{1} attacks", zh: "攻击{1}次", ja: "{1}回攻撃", ko: "{1}회 공격" }],
    ["ยังไม่แตก", { en: "not broken yet", zh: "尚未攻破", ja: "未突破", ko: "아직 격파 못 함" }],
    ["เอา {s} ออก", { en: "Remove {1}", zh: "移除 {1}", ja: "{1} を外す", ko: "{1} 제거" }],
    ["=ยอดนิยม", { en: "Popular", zh: "热门", ja: "人気", ko: "인기" }],
    ["เจอ {n} ครั้ง", { en: "Seen {1}×", zh: "遇到{1}次", ja: "{1}回遭遇", ko: "{1}회 만남" }],
    ["มอนในเว็บแยกตามดาวโดยกำเนิด", { en: "Monsters on the site by natural stars", zh: "网站怪物按初始星级", ja: "サイトのモンスター（初期星別）", ko: "사이트 몬스터 (기본 등급별)" }],
    ["{n}★ โดยกำเนิด", { en: "Natural {1}★", zh: "初始{1}★", ja: "初期{1}★", ko: "기본 {1}★" }],
    ["บ้าน {n}★ = ฐานที่เกมกำหนดให้วางได้เฉพาะมอนไม่เกิน {n} ดาว (ข้อมูลจาก SWEX ใช้ประเภทฐานจริงจากเกม)", { en: "{1}★ base = a base that only allows monsters up to {2}★ (SWEX data uses the real base type from the game)", zh: "{1}★据点 = 只能放置{2}星以下怪物的据点（SWEX 数据使用游戏中的真实据点类型）", ja: "{1}★拠点 = {2}★以下のモンスターだけ配置できる拠点（SWEX データはゲーム内の実際の拠点タイプを使用）", ko: "{1}★ 거점 = {2}★ 이하 몬스터만 배치할 수 있는 거점 (SWEX 데이터는 게임의 실제 거점 종류 사용)" }],
    ["จำนวนข้อมูลตามปีที่ตี", { en: "Data by year", zh: "按年份的数据量", ja: "年別データ数", ko: "연도별 데이터 수" }],
    ["=ไม่ระบุ", { en: "Unknown", zh: "未知", ja: "不明", ko: "알 수 없음" }],
    ["มี {n} คู่ที่ตีไว้นานกว่า {n} ปี จะขึ้นป้าย \"ข้อมูลเก่า\" เพราะเกมอาจปรับสมดุลไปแล้ว", { en: "{1} matchups are over {2} year old and are tagged \"Old data\" because the game may have been rebalanced", zh: "有{1}组对战超过{2}年，标记为“旧数据”，因为游戏可能已调整平衡", ja: "{2}年以上前のデータ{1}件は、バランス調整の可能性があるため「古いデータ」と表示", ko: "{2}년 이상 지난 데이터 {1}건은 밸런스가 바뀌었을 수 있어서 '오래된 데이터'로 표시돼요" }],
    ["นับเฉพาะเกมที่ตีชนะ ไม่ใช่อัตราชนะ", { en: "counts wins only, not win rate", zh: "只计算胜场，不是胜率", ja: "勝利数のみで勝率ではありません", ko: "승리 횟수만 센 것으로 승률이 아니에요" }],
    ["ทีมตีทั้งหมด {n} ทีม", { en: "{1} attack teams in total", zh: "共{1}个进攻队伍", ja: "攻撃編成 全{1}", ko: "공격 팀 총 {1}개" }],
    ["📤 ช่วยส่งข้อมูลเพิ่ม", { en: "📤 Help by submitting data", zh: "📤 帮忙提交数据", ja: "📤 データ投稿で協力", ko: "📤 데이터 제보하기" }],
    ["มินิเกม ·", { en: "Mini-games ·", zh: "小游戏 ·", ja: "ミニゲーム ·", ko: "미니게임 ·" }],
    ["=มินิเกม", { en: "Mini-games", zh: "小游戏", ja: "ミニゲーム", ko: "미니게임" }],
    ["🎮 มินิเกมสงคราม", { en: "🎮 Siege mini-games", zh: "🎮 占领战小游戏", ja: "🎮 占領戦ミニゲーム", ko: "🎮 점령전 미니게임" }],
    ["← กลับหน้าทีม", { en: "← Back to teams", zh: "← 返回队伍", ja: "← チーム一覧へ", ko: "← 팀 목록으로" }],
    ["⚔️ ทายทีมแก้", { en: "⚔️ Guess the counter", zh: "⚔️ 猜克制队伍", ja: "⚔️ カウンター当て", ko: "⚔️ 카운터 맞히기" }],
    ["⚡ ใครออกก่อน", { en: "⚡ Who moves first", zh: "⚡ 谁先行动", ja: "⚡ 誰が先に動く", ko: "⚡ 누가 먼저 움직일까" }],
    ["ถูก {n} / {n}", { en: "Correct {1} / {2}", zh: "答对 {1} / {2}", ja: "正解 {1} / {2}", ko: "정답 {1} / {2}" }],
    ["เด็คศัตรูนี้ ทีมไหนเคยตีชนะ?", { en: "Which team has beaten this enemy deck?", zh: "哪个队伍击败过这个敌方阵容？", ja: "この敵編成に勝ったのはどのチーム？", ko: "이 적 덱을 이긴 팀은?" }],
    ["🆕 รอบล่าสุด", { en: "🆕 Latest round", zh: "🆕 最新一轮", ja: "🆕 最新回", ko: "🆕 최근 회차" }],
    ["🛡️ เด็คศัตรู", { en: "🛡️ Enemy deck", zh: "🛡️ 敌方阵容", ja: "🛡️ 敵の編成", ko: "🛡️ 적 덱" }],
    ["⚔️ เลือกทีมตี", { en: "⚔️ Pick the attack team", zh: "⚔️ 选择进攻队伍", ja: "⚔️ 攻撃編成を選ぶ", ko: "⚔️ 공격 팀 선택" }],
    ["ข้อต่อไป ▶", { en: "Next ▶", zh: "下一题 ▶", ja: "次へ ▶", ko: "다음 ▶" }],
    ["✅ ถูกต้อง!", { en: "✅ Correct!", zh: "✅ 答对了！", ja: "✅ 正解！", ko: "✅ 정답!" }],
    ["❌ ยังไม่ใช่", { en: "❌ Not quite", zh: "❌ 不对哦", ja: "❌ 不正解", ko: "❌ 아쉬워요" }],
    ["ทีมนี้ตีเด็คนี้ชนะ", { en: "This team beat this deck", zh: "此队击败此阵容", ja: "この編成がこの防衛に勝った回数", ko: "이 팀이 이 덱을 이긴 횟수" }],
    ["ครั้ง · กิลด์เราเคยตีเด็คนี้ชนะด้วย {n} ทีม", { en: "times · our guild has beaten this deck with {1} teams", zh: "次 · 我们公会用{1}个队伍赢过此阵容", ja: "回 · ギルドはこの防衛に{1}編成で勝利", ko: "회 · 우리 길드는 이 덱을 {1}개 팀으로 이겼어요" }],
    ["ไปดูทีมแก้ทั้งหมดในหน้าหลัก", { en: "See all counters on the main page", zh: "在主页查看全部克制队伍", ja: "メインページで全カウンターを見る", ko: "메인 페이지에서 모든 카운터 보기" }],
    ["ทีมนี้ใครได้ออกตาก่อน? แตะเรียง {n} → {n}", { en: "Who in this team moves first? Tap in order {1} → {2}", zh: "这个队伍谁先行动？按顺序点击 {1} → {2}", ja: "この編成で先に動くのは？ {1} → {2} の順にタップ", ko: "이 팀에서 누가 먼저 움직일까요? {1} → {2} 순서로 누르세요" }],
    ["ลำดับจริง:", { en: "Actual order:", zh: "实际顺序：", ja: "正しい順番:", ko: "실제 순서:" }],
    ["กำลังโหลดข้อมูลรูน…", { en: "Loading rune data…", zh: "正在加载符文数据…", ja: "ルーンデータ読み込み中…", ko: "룬 데이터 불러오는 중…" }],
    ["=ครั้ง", { en: "times", zh: "次", ja: "回", ko: "회" }],
    ["=ทีม", { en: "teams", zh: "队", ja: "チーム", ko: "팀" }],
    ["=ตัว", { en: "", zh: "", ja: "", ko: "" }],
    ["=ชนะ", { en: "Win", zh: "胜", ja: "勝利", ko: "승리" }],
    ["=โจมตี", { en: "Attack", zh: "攻击", ja: "攻撃", ko: "공격" }],
    ["=ป้องกัน", { en: "Defense", zh: "防御", ja: "防御", ko: "방어" }],
  ];

  const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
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
    const mi = (m) => MONTHS.indexOf(m) + 1, EN_M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const dmy = { en: (d, m, y) => `${EN_M[mi(m) - 1]} ${d}, ${y}`, zh: (d, m, y) => `${y}年${mi(m)}月${d}日`, ja: (d, m, y) => `${y}年${mi(m)}月${d}日`, ko: (d, m, y) => `${y}년 ${mi(m)}월 ${d}일` }[lang];
    const my = { en: (m, y) => `${EN_M[mi(m) - 1]} ${y}`, zh: (m, y) => `${y}年${mi(m)}月`, ja: (m, y) => `${y}年${mi(m)}月`, ko: (m, y) => `${y}년 ${mi(m)}월` }[lang];
    r = r.replace(new RegExp(`(\\d{1,2}) (${MRE}) (\\d{2,4})`, "g"), (_, d, m, y) => dmy(d, m, by(y)));
    r = r.replace(new RegExp(`(${MRE}) (\\d{2,4})`, "g"), (_, m, y) => my(m, by(y)));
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
      if (lang !== "th" && TH.test(document.title)) out.add("@title: " + document.title);
      document.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(",")).forEach((e) => ATTRS.forEach((a) => { const v = e.getAttribute(a); if (v && TH.test(v)) out.add("@" + a + ": " + v); }));
      return [...out].filter((x) => !/^(ไทย|@aria-label: Language \/ ภาษา)$/.test(x));
    },
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
