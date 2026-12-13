"""Capture Nếp on an Android emulator and build the manifest of the static prototype.

Usage:  python tools/prototype/capture.py [flow ...] [--theme light|dark]
Every step verifies that the expected text is on screen, so a wrong screen stops the run
instead of being saved under the wrong name.
"""
import argparse
import contextlib
import importlib
import json
import os
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

import uiautomator2 as u2
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / "prototype-site"
DATA = Path(__file__).parent / "data"  # one JSON per flow, merged into site/manifest.json
ADB = os.path.join(os.environ["LOCALAPPDATA"], "Android", "Sdk", "platform-tools", "adb.exe")
PKG = "com.ie106.nep"
SIZE = (1170, 2532)  # 19.5:9, 390x844 dp at density 480
FLOWS = ["auth", "onboard", "timeline", "more", "social", "full", "retry"]
GROUPS = {"auth": "Chào và đăng nhập", "onboard": "Thiết lập và hướng dẫn", "timeline": "Lịch trình và chi tiết việc", "more": "Tập trung, Tổng quan, Tìm kiếm", "social": "Khám phá, Hồ sơ, tùy biến", "full": "Trạng thái bổ sung", "retry": "Trạng thái bổ sung"}

# Controls that behave the same wherever they show up: (label pattern, screen they open).
EVERYWHERE = [
    (r"^Lịch trình$", "day"), (r"^Tổng quan$", "dashboard"), (r"^Khám phá$", "explore"), (r"^Hồ sơ$", "profile"),
    (r"^Thêm tác vụ$", "create"), (r"^Tìm kiếm việc$", "search"), (r"^Mở Nếp AI$", "ai"),
    (r"^Xem theo ngày$", "day"), (r"^Xem theo tuần$", "week"), (r"^Xem theo tháng$", "month"),
    (r"^(T\d|CN) ngày \d+", "day-other"), (r"^Đang xem .*Mở lịch tháng$", "day-calendar"), (r"^Về hôm nay$", "day"),
    (r"^Hoàn thành: ", "day-done-toast"), (r", \d\d:\d\d", "task-sheet"), (r"^Chi tiết ", "task-sheet"),
    (r"^Tập trung vào ", "focus"),
]


def adb(*args, binary=False):
    out = subprocess.run([ADB, *args], capture_output=True, check=True).stdout
    return out if binary else out.decode("utf-8", "replace")


def sh(command):
    return adb("shell", command)


def setup(theme):
    sh(f"wm size {SIZE[0]}x{SIZE[1]}")
    sh("wm density 480")
    for scale in ("window_animation_scale", "transition_animation_scale", "animator_duration_scale"):
        sh(f"settings put global {scale} 1")  # with animations off some content never appears
    sh("cmd uimode night " + ("yes" if theme == "dark" else "no"))
    for ime in sh("ime list -s").split():  # no keyboard: it covers buttons and leaks clipboard suggestions
        sh(f"ime disable {ime}")
    sh("settings put global sysui_demo_allowed 1")
    demo = "am broadcast -a com.android.systemui.demo -e command "
    sh(demo + "clock -e hhmm 0941")
    sh(demo + "battery -e level 100 -e plugged false")
    sh(demo + "network -e wifi show -e level 4 -e mobile show -e datatype none -e level 4")
    sh(demo + "notifications -e visible false")


def restart(clear=True):
    # A fixed clock: the calendar, "now" line and sample data look the same on every run.
    sh('settings put global auto_time 0; cmd alarm set-time $(date -d "2026-12-13 09:41:00" +%s)000')
    if clear:
        sh(f"pm clear {PKG}")
    else:
        sh(f"am force-stop {PKG}")
    sh(f"monkey -p {PKG} -c android.intent.category.LAUNCHER 1")


_device = None


def dump():
    """Visible nodes of the current window: label, bounds, clickable."""
    global _device
    _device = _device or u2.connect()  # honours ANDROID_SERIAL; needs `pip install uiautomator2`
    raw = _device.dump_hierarchy()
    if not raw.startswith("<?xml"):
        return []  # still animating; callers that wait will ask again
    nodes = []
    for n in ET.fromstring(raw.encode("utf-8")).iter("node"):
        x1, y1, x2, y2 = map(int, re.findall(r"-?\d+", n.get("bounds", "[0,0][0,0]")))
        nodes.append({
            "text": n.get("text", ""), "desc": n.get("content-desc", ""),
            "rect": [x1, y1, x2 - x1, y2 - y1], "clickable": n.get("clickable") == "true",
        })
    return nodes


def find(nodes, label, index=0):
    """A node by exact label, else by substring; clickable ones win."""
    want = label.lower()  # Android's own dialogs shout their buttons
    for match in (lambda v: v == want, lambda v: want in v):
        hits = [n for n in nodes if match(n["desc"].lower()) or match(n["text"].lower())]
        hits = [n for n in hits if n["clickable"]] or hits
        if hits:
            return hits[index]
    return None


def wait_for(label, timeout=60):  # a cold start on a tired emulator is slow
    end = time.time() + timeout
    while True:
        nodes = dump()
        if find(nodes, label):
            return nodes
        if time.time() > end:
            seen = sorted({n["desc"] or n["text"] for n in nodes if n["desc"] or n["text"]})
            raise SystemExit(f"'{label}' is not on screen. Visible: {seen}")
        time.sleep(0.7)


class Recorder:
    def __init__(self, flow, theme):
        self.flow, self.theme = flow, theme
        self.screens, self.links = {}, []
        self.nodes = []
        (SITE / "shots" / theme).mkdir(parents=True, exist_ok=True)

    def shot(self, sid, title, expect, note="", family=None, coverage=True, quick=False):
        """Save the current screen under `sid` once `expect` is visible."""
        png = SITE / "shots" / self.theme / f"{sid}.png"
        if quick:  # toasts vanish by themselves and a tree dump takes longer than they last: picture only
            time.sleep(1.8)
            frame = adb("exec-out", "screencap", "-p", binary=True)
            self.nodes = []
        else:
            wait_for(expect)
            time.sleep(1.0)  # let sheet fades settle
            self.nodes = dump()
            frame = adb("exec-out", "screencap", "-p", binary=True)
        png.write_bytes(frame)
        with Image.open(png) as image:
            assert image.size == SIZE, f"{sid}: {image.size}"
            image.convert("RGB").save(png.with_suffix(".webp"), "WEBP", quality=82)
        png.unlink()
        clickables = [{"label": n["desc"] or n["text"], "rect": n["rect"]} for n in self.nodes if n["clickable"] and coverage]
        self.screens[sid] = {"id": sid, "title": title, "note": note, "group": self.flow, "family": family, "clickables": clickables}
        self.current = sid
        self.save()
        print("  shot", self.theme, sid)

    def at(self, sid, expect):
        """Back on a screen that is already captured: re-read it so links start from there."""
        time.sleep(1.5)  # let the previous transition finish before reading
        self.nodes, self.current = wait_for(expect), sid

    def link(self, label, to, gesture="tap", frm=None, index=0, rect=None):
        """Record a hotspot on the current screen without touching the device."""
        if rect is None:
            node = find(self.nodes, label, index)
            if not node:
                raise SystemExit(f"{self.current}: no element '{label}'")
            rect = node["rect"]
        self.links.append({"from": frm or self.current, "to": to, "gesture": gesture, "label": label, "rect": rect})
        return rect

    def act(self, label, to, gesture="tap", index=0):
        """Perform a gesture on an element of the current screen and record where it leads."""
        x, y, w, h = self.link(label, to, gesture, index=index)
        cx, cy = x + w // 2, y + h // 2
        if gesture == "swipe-left":  # a long, unhurried swipe across the row, or the app ignores it
            sh(f"input swipe 900 {cy} 150 {cy} 600")
        elif gesture == "tap":
            sh(f"input tap {cx} {cy}")
        elif gesture == "doubletap":
            sh(f"input tap {cx} {cy} && input tap {cx} {cy}")
        elif gesture == "longpress":
            sh(f"input swipe {cx} {cy} {cx} {cy} 900")
        elif gesture in ("swipe-left", "swipe-right", "swipe-up", "swipe-down"):
            dx, dy = {"left": (-600, 0), "right": (600, 0), "up": (0, -900), "down": (0, 900)}[gesture.split("-")[1]]
            sh(f"input swipe {cx} {cy} {cx + dx} {cy + dy} 250")
        else:
            raise ValueError(gesture)
        time.sleep(0.8)

    @contextlib.contextmanager
    def optional(self, what):
        """Skip this branch when an element is missing, keep the rest of the run."""
        try:
            yield
        except (SystemExit, KeyError, IndexError) as error:
            print("  FAILED", what, str(error)[:300])

    def act_from(self, sid, label, to):
        self.at(sid, "")
        self.act(label, to)

    def section(self, name):
        """True when this section of the flow should run (all of them, or from --from on)."""
        if self.start == name:
            self.start = ""
        if not self.start:
            print("  section", name)
        return not self.start

    def guest(self):
        """The sample calendar, signed in as guest. Walks back to it; installs fresh only when not signed in."""
        for _ in range(6):
            nodes = dump()
            tab = find(nodes, "Lịch trình")
            if find(nodes, "Đăng nhập bằng email"):
                break
            if tab and tab["clickable"]:
                for label in ("Lịch trình", "Xem theo ngày", "Về hôm nay"):
                    node = find(dump(), label)
                    if node and node["clickable"]:
                        self.tap(label)
                if find(dump(), "Mở Nếp AI") and find(dump(), "Xem theo ngày"):
                    return
            else:
                sh("input keyevent 4")
                time.sleep(0.8)
        restart()
        for label, expect in (("Đăng nhập bằng email", "Đăng nhập bằng email"), ("Dùng thử không cần tài khoản", "Quên mật khẩu?"),
                              ("Bỏ qua thiết lập", "Giờ thức dậy"), ("Bỏ qua", "một việc trong ngày")):
            wait_for(expect)
            time.sleep(1)
            self.tap(label)
        wait_for("Mở Nếp AI")

    def drag(self, label, to, dy, gesture="drag"):
        x, y, w, h = self.link(label, to, gesture)
        sh(f"input draganddrop {x + w // 2} {y + h // 2} {x + w // 2} {y + h // 2 + dy} 1500")
        time.sleep(0.8)

    def clickable(self, sid, label):
        return next(c["rect"] for c in self.screens[sid]["clickables"] if label in c["label"])

    def swipe_up(self, frm, to):
        """Scroll the form; recorded as a swipe up on the lower half of the screen."""
        self.links.append({"from": frm, "to": to, "gesture": "swipe-up", "label": "nội dung", "rect": [60, 1500, 1050, 600]})
        sh("input swipe 585 2000 585 700 600")
        time.sleep(0.8)

    def tap(self, label, index=0):
        """Tap without recording a link (getting back to a screen already linked)."""
        node = find(dump(), label, index)
        if not node:
            raise SystemExit(f"no element '{label}'")
        x, y, w, h = node["rect"]
        sh(f"input tap {x + w // 2} {y + h // 2}")
        time.sleep(0.8)

    def rect_of(self, label):
        node = find(dump(), label)
        if not node:
            raise SystemExit(f"no element '{label}'")
        return node["rect"]

    def type(self, field, text):
        self.tap(field)
        self.type_text(text)

    def type_text(self, text):
        text = text.replace(" ", "%s")
        sh(f"input text '{text}'")
        time.sleep(0.6)

    def back(self, to=None):
        if to:
            self.links.append({"from": self.current, "to": to, "gesture": "back", "label": "Nút back", "rect": None})
        sh("input keyevent 4")
        time.sleep(0.8)

    def save(self):
        DATA.mkdir(exist_ok=True)
        own = [s for sid, s in self.screens.items() if s is not getattr(self, "borrowed", {}).get(sid)]
        if self.theme == "light":  # positions are the same in both themes
            (DATA / f"{self.flow}.json").write_text(
                json.dumps({"screens": own, "links": self.links}, ensure_ascii=False, indent=1),
                encoding="utf-8")


# Elements that do not lead to another screen.
SKIP = {
    "": "vùng chứa, không phải nút",
    **{f"{n:02}": "bánh xe giờ" for n in range(60)},
    **{f"{h:02}:{m:02}": "bánh xe giờ" for h in range(24) for m in range(0, 60, 5)},
    "Email": "ô nhập liệu", "Mật khẩu": "ô nhập liệu", "Tên": "ô nhập liệu",
    "Mã 6 số": "ô nhập liệu", "Mật khẩu mới": "ô nhập liệu", "Nhập lại mật khẩu": "ô nhập liệu",
}


# Buttons that return to the screen which opened this one.
EVERYWHERE += [
    ('^Màu nhấn và bố cục', 'custom'),
    ('^Màu nhấn Chanh$', 'custom-accent-chanh'),
    ('^Màu nhấn Cam$', 'custom-accent-cam'),
    ('^Màu nhấn Trời$', 'custom-accent-troi'),
    ('^Màu nhấn Hồng$', 'custom-accent-hong'),
    ('^Màu nhấn Bạc hà$', 'custom-accent-bacha'),
    ('^Màu nhấn Oải hương$', 'custom-accent-tim'),
    ('^Đầy đủ$', 'custom-full'),
    ('^Cơ bản$', 'custom-basic'),
    ('^Tối giản$', 'custom-minimal'),
    ('^Chọn icon$', 'create-icons'),
    ('^Tạo việc$', 'create-saved'),
    ('^Khác$', 'create-duration-other'),
    ('^Chọn ngày khác', 'create-date-other'),
    ('^Chọn giờ kết thúc', 'create-end-time'),
    ('^\\+ Nhãn', 'create-new-tag'),
    ('^Thêm màu', 'create-color-more'),
    ('^Chia sẻ gói', 'pack-share'),
    ('^Mở chế độ tập trung', 'focus'),
    ('^Tạm dừng đếm giờ', 'focus-paused'),
    ('^Tiếp tục đếm giờ', 'focus'),
    ('^Xem thêm', 'dash-all'),
    ('^Thanh toán hóa đơn', 'dash-task'),
    ('^Hộp chờ, ', 'dash-inbox'),
    ('^Chuỗi .*liên tiếp', 'dash-streak'),
    ('^Bắt đầu gói', 'pack-preview'),
    ('^Xác nhận và thêm', 'pack-added'),
    ('^Xem gói ', 'pack'),
    ('^Gói nếp$', 'explore'),
    ('^Bảng tin$', 'feed'),
    ('^Đăng bài mới', 'feed-compose'),
    ('^Bình luận, ', 'feed-comments'),
    ('^Chia sẻ$', 'feed-share'),
    ('^Khởi đầu', 'profile-badge'),
    ('^Nếp đã thành', 'profile-badge-2'),
    ('^\\d+ việc\\. ', 'profile-badge-3'),
    ('^Bắt đầu một nếp', 'profile-badge-4'),
    ('^Về đích', 'profile-badge-5'),
    ('^Cú đêm', 'profile-badge-6'),
    ('^Chim sớm', 'profile-badge-7'),
    ('^Quay lại. Hoàn', 'profile-badge-8'),
    ('^Sinh nhật', 'profile-birthday'),
    ('^Tác vụ nhanh$', 'quick-tasks'),
    ('^Quản lý nhãn', 'profile-tags'),
    ('^Đổi ảnh đại diện', 'profile-photo'),
    ('^Tên: ', 'profile-name'),
    ('^Nhắc nhở$', 'profile-reminder-on'),
    ('^Nút Nếp AI', 'profile-ai-off'),
    ('^Thêm tác vụ nhanh', 'quick-add'),
    ('^Xóa (Trả lời|Xem phim|Gặp bạn|Chạy bộ)', 'quick-delete'),
    ('^(Trả lời email|Xem phim|Gặp bạn bè|Chạy bộ), ', 'quick-edit'),
    ('^Mẫu: Trả lời', 'create-template-email'),
    ('^Mẫu: Xem phim', 'create-template-film'),
    ('^Mẫu: Gặp bạn', 'create-template-friends'),
    ('^Mẫu: Chạy bộ', 'create-template-run'),
    ('^Sửa tác vụ nhanh', 'create-quick-tasks'),
    ('^Lọc theo nhãn', 'search-tags'),
    ('^\\d+ ngày tới', 'search-week'),
    ('^Đã qua$', 'search-past'),
    ('^Tất cả$', 'search'),
    ('^So sánh tuần và tháng', 'dash-compare'),
    ('^So sánh theo tháng', 'dash-compare-month'),
    ('^So sánh theo tuần', 'dash-compare'),
    ('^Bỏ thích, ', 'feed'),
    ('^Thích, ', 'feed-liked'),
    ('^(Đọc một chương|Mua thêm kem)', 'search-task'),
    ('^Xếp lịch ', 'task-edit'),
    ('^Đổi giờ ', 'pack-time'),
    ('^Xếp lại \\d+ việc', 'dash-reschedule'),
    ('^Thêm việc con', 'create-subtask'),
    ('^Ghi chú$', 'create-note'),
    ('^Mở dòng thời gian', 'day-other'),
    ('^Xóa mẫu', 'quick-delete'),
    ('^Chưa đặt tên', 'quick-add'),
    ('^Tập trung$', 'focus'),
    ('^So sánh chi tiết', 'dash-compare'),
    ('^Gọi điện cho mẹ', 'task-sheet'),
    ('^Tiếp tục$', 'create-form'),
]

CLOSE = re.compile(r"^(Đóng|Quay lại$|Hủy$|HỦY$|Đã hiểu$|Giữ bài$|Đóng form|Đóng menu|Tiếp tục sửa|Allow$|Don’t allow)")
# Controls that only change something on the screen they are on.
IN_PLACE = [
    (r"^(Ngày \d|T\d$|T\d ngày|CN|Th \d|Tháng (trước|sau|\d)|Năm (trước|sau))", "chọn ngày hoặc tháng ngay trên lịch"),
    (r"^(Thứ \S+|Chủ Nhật)(,|:| ngày)", "mở hoặc xem số liệu của một ngày trong tuần"),
    (r"^(Use voice typing|Delete|Show emoji|More stylus|Next|Done)", "nút của bàn phím hệ thống"),
    (r"^(Màu #|Mã màu|Tên nhãn|Nhãn |Số giờ|Số phút|Tên việc|Tên hiển thị|Ngày sinh|Nhắn kế hoạch|Tìm icon|Tìm tác vụ|Bạn đang nghĩ)", "nhập liệu hoặc chọn giá trị"),
    (r"^(Không|\d+p|\d+(,\d)?g|Tắt|Đúng giờ|Trước \d+ phút|Một lần|Hằng ngày|Chọn thứ|Sáng|Tối|Tự động|Học$|Tập luyện$|Công việc$|Cá nhân$|Nghỉ ngơi$|Hôm nay|Ngày mai|Hộp chờ$)", "đổi lựa chọn tại chỗ"),
    (r"^(báo|ngủ|giường|tắm|ăn|cà|nước|thuốc|dọn|nhà|mua|thú|học|trường|máy|công|email|thư|gọi|họp|tiền|viết)$", "chọn icon trong lưới"),
]


def overlaps(a, b):
    """True when the centre of `b` lies inside `a` and they are of similar size."""
    cx, cy = b[0] + b[2] / 2, b[1] + b[3] / 2
    return a[0] <= cx <= a[0] + a[2] and a[1] <= cy <= a[1] + a[3] and a[2] * a[3] >= b[2] * b[3] / 4


def build_manifest():
    screens, links, skipped, missing = {}, [], [], []
    for path in sorted(DATA.glob("*.json"), key=lambda p: FLOWS.index(p.stem) if p.stem in FLOWS else 99):
        data = json.loads(path.read_text(encoding="utf-8"))
        for screen in data["screens"]:
            screens[screen["id"]] = screen
        links += data["links"]
    for sid, screen in screens.items():
        if sid.startswith("onboard-"):  # the auth flow reaches step 1 first, but all three belong together
            screen["group"] = "onboard"
        if sid.startswith("custom-accent-"):  # next to the customization screen they belong to
            screen["group"] = "social"
    order = ["chanh", "cam", "troi", "hong", "bacha", "tim"]  # as the app lists the accent colours
    for name in order:
        screens[f"custom-accent-{name}"] = screens.pop(f"custom-accent-{name}")
    # A state variant (same family) behaves like its siblings: copy their links onto what it also shows.
    # Then every clickable element must be linked or have a stated reason.
    families = {sid: screen.pop("family", None) for sid, screen in screens.items()}
    for sid, screen in screens.items():
        siblings = {s for s, f in families.items() if families[sid] and f == families[sid]}
        for item in screen.pop("clickables"):
            if any(l["from"] == sid and l["rect"] and (l["label"] == item["label"] or overlaps(l["rect"], item["rect"])) for l in links):
                continue
            twin = next((l for l in links if l["from"] in siblings and l["label"] == item["label"] and l["rect"]), None)
            if twin:
                links.append({**twin, "from": sid, "rect": item["rect"]})
            elif target := next((to for pattern, to in EVERYWHERE if re.search(pattern, item["label"]) and to in screens), None):
                if target != sid:
                    links.append({"from": sid, "to": target, "gesture": "tap", "label": item["label"], "rect": item["rect"]})
                else:
                    skipped.append((sid, item["label"], "đang ở màn này"))
            elif CLOSE.match(item["label"]) and (parent := next((l["from"] for l in links if l["to"] == sid and l["from"] != sid), None)):
                links.append({"from": sid, "to": parent, "gesture": "tap", "label": item["label"], "rect": item["rect"]})
            elif reason := next((why for pattern, why in IN_PLACE if re.search(pattern, item["label"])), None):
                skipped.append((sid, item["label"], reason))
            elif item["label"] in SKIP:
                skipped.append((sid, item["label"], SKIP[item["label"]]))
            elif re.search(r"(App|Sách|Khoá học) · ", item["label"]):
                skipped.append((sid, item["label"], "mở liên kết ngoài app"))
            elif re.search(r"^(XÓA|XOÁ|RỜI|ĐĂNG XUẤT|Cập nhật|Lưu|Copy|Đặt lại|Hoàn tác|Thu gọn)", item["label"]):
                skipped.append((sid, item["label"], "hoàn tất thao tác rồi quay về màn trước"))
            else:
                missing.append((sid, item["label"]))
    # Links into screens not captured yet are dropped (they come back once that flow runs).
    pending = sorted({l["to"] for l in links if l["to"] not in screens})
    if pending:
        print("  not captured yet:", pending)
    links = [l for l in links if l["to"] in screens and l["from"] in screens]
    links = list({(l["from"], l["to"], l["gesture"], l["label"], str(l["rect"])): l for l in links}.values())
    (DATA / "coverage.txt").write_text(
        "".join(f"THIẾU {s}: {l}\n" for s, l in missing) + "".join(f"bỏ qua {s}: {l} ({r})\n" for s, l, r in skipped),
        encoding="utf-8")
    (SITE / "manifest.json").write_text(
        json.dumps({"size": SIZE, "groups": GROUPS, "screens": list(screens.values()), "links": links}, ensure_ascii=False),
        encoding="utf-8")
    print(f"manifest: {len(screens)} screens, {len(links)} links, {len(skipped)} skipped, {len(missing)} MISSING")
    for sid, label in missing:
        print("  missing", sid, repr(label))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser()
    parser.add_argument("flows", nargs="*", default=FLOWS)
    parser.add_argument("--theme", choices=["light", "dark"])
    parser.add_argument("--from", dest="start", default="", help="resume at a section of the flow")
    args = parser.parse_args()
    sys.path.insert(0, str(Path(__file__).parent))
    for theme in [args.theme] if args.theme else ["light", "dark"]:
        setup(theme)
        for name in args.flows or FLOWS:
            recorder = Recorder(name, theme)
            recorder.start = args.start
            if args.start:  # keep what earlier sections captured
                old = json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))
                recorder.screens = {s["id"]: s for s in old["screens"]}
                recorder.links = old["links"]
            restart()
            importlib.import_module(f"flow_{name}").run(recorder)
            recorder.save()
    build_manifest()
