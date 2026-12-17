"""ไอคอนมอนที่ยังเป็นลิงก์ภายนอก (เช่นจากหน้า import / swarfarm) → โหลดมาเก็บในเว็บเป็น webp 96px
เว็บโหลดไวขึ้น ไม่ต้องพึ่งเซิร์ฟเวอร์อื่น · ถูกเรียกอัตโนมัติจาก tools/bump.py
"""
import io, json, os, re, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, "data", "monsters.json")
def main():
  from PIL import Image
  M = json.load(open(P, encoding="utf-8")); n = 0
  for k, v in M.items():
    u = v.get("img", "")
    if not u.startswith("http"): continue
    m = re.search(r"unit_icon_(\d+_\d+_\d+)", u)
    name = ("s" + m.group(1)) if m else ("x%03d" % (abs(hash(u)) % 1000))
    out = f"img/mon/{name}.webp"
    r = subprocess.run(["curl", "-sf", u], capture_output=True)
    if r.returncode != 0: print("โหลดไอคอนไม่ได้ (ใช้ลิงก์เดิมไปก่อน):", k); continue
    im = Image.open(io.BytesIO(r.stdout)).convert("RGBA"); bg = Image.new("RGB", im.size, (40, 40, 48)); bg.paste(im, mask=im.split()[3])
    bg.resize((96, 96), Image.LANCZOS).save(os.path.join(ROOT, out), "WEBP", quality=82, method=6)
    v["img"] = out; n += 1
  if n:
    open(P, "w", encoding="utf-8").write(json.dumps(M, ensure_ascii=False, separators=(",", ":")))
    print("เก็บไอคอนในเว็บ", n, "ตัว")
if __name__ == "__main__": main()
