"""เปลี่ยนเลขเวอร์ชันเว็บ ให้มือถือที่เปิดค้าง/แคชไว้รีเฟรชเป็นเวอร์ชันใหม่เอง
ใช้ทุกครั้งที่แก้ app.js / style.css / index.html:  python tools/bump.py
"""
import json, os, re, subprocess, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
v = time.strftime("%Y%m%d%H%M%S")
for name in ("index.html", "guide.html", "games.html", "import.html", "rune.html", "check.html", "speed.html", "404.html"):
  p = os.path.join(ROOT, name)
  h = open(p, encoding="utf-8").read()
  h = re.sub(r'window\.APP_V = "[^"]*"', f'window.APP_V = "{v}"', h)
  h = re.sub(r'(app\.js|style\.css|i18n\.js|cnt\.js)\?v=[\w.]+', lambda m: f"{m.group(1)}?v={v}", h)
  open(p, "w", encoding="utf-8").write(h)
# หน้า ศึกกิลด์ข้ามพิภพ (wgb.html) สร้างจาก index.html ทุกครั้ง โค้ดชุดเดียวกัน (app.js อ่าน window.SITE)
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "make_wgb_page.py")], check=True)
json.dump({"v": v}, open(os.path.join(ROOT, "version.json"), "w"))
print("version", v)

# ไอคอนที่ยังเป็นลิงก์ภายนอก → เก็บในเว็บเป็น webp
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "localize_icons.py")])

# สร้าง data/mu.json + data/rs.json ใหม่ทุกครั้ง (หน้าเว็บโหลดไฟล์นี้แทน matchups.json)
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build_data.py")], check=True)
