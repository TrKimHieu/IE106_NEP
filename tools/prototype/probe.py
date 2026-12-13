"""Drive the emulator by hand while writing a flow: probe.py [tap LABEL | type TEXT | back | restart] ..."""
import sys
import time

import capture as c

sys.stdout.reconfigure(encoding="utf-8")
args = sys.argv[1:]
while args:
    verb = args.pop(0)
    if verb == "restart":
        c.restart()
        time.sleep(4)
    elif verb == "back":
        c.sh("input keyevent 4")
    elif verb == "type":
        c.sh(f"input text '{args.pop(0)}'")
        c.sh("input keyevent 111")
    else:
        label = args.pop(0)
        node = c.find(c.dump(), label)
        if not node:
            print("not found:", label)
            break
        x, y, w, h = node["rect"]
        c.sh(f"input tap {x + w // 2} {y + h // 2}")
    time.sleep(1.5)
print(" | ".join(("*" if n["clickable"] else "") + (n["desc"] or n["text"]) for n in c.dump() if n["desc"] or n["text"]))
