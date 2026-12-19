"""สร้าง wgb.html (หน้า ศึกกิลด์ข้ามพิภพ) จาก index.html — อย่าแก้ wgb.html ตรง ๆ ให้แก้ index.html แล้วรัน bump.py
ต่างจาก index.html: ชื่อหน้า · ปุ่มสลับโหมดชี้หน้านี้ · ไม่มีปุ่มบ้าน 4★/5★ · ชื่อแท็บ · window.SITE = "wgb"
"""
import os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
h = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()

def rep(a, b, count=1):
    global h
    n = h.count(a)
    if n != count:
        raise SystemExit(f"make_wgb_page: หา '{a[:50]}' เจอ {n} ครั้ง (ต้อง {count})")
    h = h.replace(a, b)

rep("<title>ทีมสงครามแห่งการยึดครอง</title>", "<title>ศึกกิลด์ข้ามพิภพ</title>")
h = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="ทีมตีที่ชนะเด็คศัตรูในศึกกิลด์ข้ามพิภพ Summoners War จากผลการต่อสู้จริง">', h)
rep('<meta property="og:title" content="ทีมสงครามแห่งการยึดครอง">', '<meta property="og:title" content="ศึกกิลด์ข้ามพิภพ">')
h = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="ทีมตีที่ชนะเด็คศัตรูในศึกกิลด์ข้ามพิภพ">', h)
rep("<h1>ทีมสงครามแห่งการยึดครอง</h1>", "<h1>ศึกกิลด์ข้ามพิภพ</h1>")
rep("กดเด็คเพื่อดูทีมที่ตีชนะและรูน", "กดเด็คศัตรูเพื่อดูทีมที่เราตีชนะ")
rep('<a href="./" aria-current="page">🏰 สงครามยึดครอง</a><a href="wgb.html">🌍 ศึกกิลด์ข้ามพิภพ<span class="mnew">ใหม่</span></a>',
    '<a href="./">🏰 สงครามยึดครอง</a><a href="wgb.html" aria-current="page">🌍 ศึกกิลด์ข้ามพิภพ</a>')
h, n = re.subn(r'\s*<div class="basetabs" id="baseSeg".*?</div>', "", h, flags=re.S)
if n != 1:
    raise SystemExit("make_wgb_page: ไม่เจอปุ่มบ้าน")
rep('alt="">ทีมตั้งรับ</button>', 'alt="">เด็คศัตรู</button>')
rep('alt="">ทีมโจมตี</button>', 'alt="">ทีมตีของเรา</button>')
rep('window.APP_V = ', 'window.SITE = "wgb"; window.APP_V = ')
h = h.replace("<!-- generated -->", "")
h = h.replace("<html lang=\"th\">", "<html lang=\"th\">\n<!-- สร้างอัตโนมัติจาก index.html โดย tools/make_wgb_page.py ห้ามแก้ไฟล์นี้ตรง ๆ -->", 1)
open(os.path.join(ROOT, "wgb.html"), "w", encoding="utf-8").write(h)
print("wgb.html สร้างแล้ว")
