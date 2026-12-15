"""อัปเดตทุกอย่างจาก full_log.txt ในคำสั่งเดียว:  python tools/update.py path/to/full_log.txt
1) ทีมตีชนะ+รูน+ไกด์จากรีเพลย์  2) เด็คศัตรูที่กดดูฐาน  3) สมุดบันทึกการตี (แพ้/ชนะทุกครั้ง)"""
import subprocess, sys, os
T = os.path.dirname(os.path.abspath(__file__))
for s in ("import_swex.py", "import_siege.py", "import_history.py", "families.py", "round_stats.py"):
    print("==", s); subprocess.run([sys.executable, os.path.join(T, s)] + ([] if s in ("families.py", "round_stats.py") else sys.argv[1:]), check=True)
