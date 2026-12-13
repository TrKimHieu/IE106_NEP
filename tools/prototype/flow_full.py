"""The rest of the original plan: every popup and state the reduced pass left out."""
import json
import time

from capture import DATA, dump, find, sh
from flow_social import reveal, top

TAB = {"dashboard": "Tổng quan", "explore": "Khám phá", "profile": "Hồ sơ"}


def base(r, root, *path):
    """Stand on a tab root (or the calendar), then replay already-recorded taps."""
    r.guest()
    if root in TAB:
        r.tap(TAB[root])
        top()
    r.at(root, "")
    for label, sid in path:
        here = reveal(r, label, r.current)
        r.act_from(here, label, sid)
        r.at(sid, "")


def grab(r, root, label, sid, title, *path, quick=False):
    """Tap `label` on the screen reached by `path`, and capture what opens."""
    with r.optional(sid):
        base(r, root, *path)
        here = reveal(r, label, r.current)
        r.act_from(here, label, sid)
        r.shot(sid, title, "", quick=quick)


def packs(r):
    for i, name in enumerate(("Luyện nói IELTS", "Đọc 1 cuốn sách mỗi tháng", "Học cách học", "Lập trình căn bản",
                              "Chạy bộ cho người mới", "Giãn cơ buổi sáng"), 2):
        grab(r, "explore", name, f"pack-{i}", f"Gói nếp: {name}")


def customize(r):
    custom = ("Màu nhấn và bố cục", "custom")
    for name, key in (("Cam", "cam"), ("Trời", "troi"), ("Hồng", "hong"), ("Bạc hà", "bacha"), ("Oải hương", "tim")):
        grab(r, "profile", f"Màu nhấn {name}", f"custom-accent-{key}", f"Màu nhấn {name}", custom)
    grab(r, "profile", "Màu nhấn Chanh", "custom-accent-chanh", "Màu nhấn Chanh", custom)


def layouts(r):
    """The task form and the calendar views under the two reduced layouts, then back to full."""
    for name, key in (("Cơ bản", "basic"), ("Tối giản", "minimal"), ("Đầy đủ", "full")):
        with r.optional(f"layout {key}"):
            base(r, "profile", ("Màu nhấn và bố cục", "custom"), (name, f"custom-{key}"))
            r.guest()
            if key == "full":
                return
            r.tap("Thêm tác vụ")
            r.shot(f"create-{key}", f"Tạo việc: bố cục {name}", "")
            r.links.append({"from": f"day-{key}", "to": f"create-{key}", "gesture": "tap", "label": "Thêm tác vụ", "rect": [465, 2290, 240, 190]})
            r.act("Mẫu: Chạy bộ", f"create-form-{key}")
            r.shot(f"create-form-{key}", f"Biểu mẫu tạo việc: bố cục {name}", "")
            r.guest()
            r.tap("Ăn trưa và nghỉ, 12:00")
            r.shot(f"task-sheet-{key}", f"Chi tiết việc: bố cục {name}", "")
            r.links.append({"from": f"day-{key}", "to": f"task-sheet-{key}", "gesture": "tap", "label": "Ăn trưa và nghỉ", "rect": [60, 1180, 1050, 240]})


def creating(r):
    start = ("Thêm tác vụ", "create")
    grab(r, "day", "Sửa tác vụ nhanh", "create-quick-tasks", "Tạo việc: sửa tác vụ nhanh", start)
    for name, key in (("Trả lời email", "email"), ("Xem phim", "film"), ("Gặp bạn bè", "friends"), ("Chạy bộ", "run")):
        grab(r, "day", f"Mẫu: {name}", f"create-template-{key}", f"Tạo việc từ mẫu {name}", start)
    form = (start, ("Mẫu: Chạy bộ", "create-template-run"))
    grab(r, "day", "Khác", "create-duration-other", "Tạo việc: thời lượng khác", *form)
    grab(r, "day", "Chọn ngày khác", "create-date-other", "Tạo việc: chọn ngày khác", *form)
    grab(r, "day", "Thêm màu", "create-color-more", "Tạo việc: thêm màu", *form)
    grab(r, "day", "Thêm việc con", "create-subtask", "Tạo việc: thêm việc con", *form)
    grab(r, "day", "Ghi chú", "create-note", "Tạo việc: ghi chú", *form)


def lists(r):
    grab(r, "day", "Tìm kiếm việc", "search", "Tìm kiếm")
    grab(r, "day", "7 ngày tới", "search-week", "Lọc: 7 ngày tới", ("Tìm kiếm việc", "search"))
    grab(r, "day", "Hộp chờ", "search-inbox", "Lọc: hộp chờ", ("Tìm kiếm việc", "search"))
    grab(r, "day", "Đọc một chương sách", "search-task", "Tìm kiếm: mở một việc", ("Tìm kiếm việc", "search"))
    grab(r, "dashboard", "Hộp chờ, ", "dash-inbox", "Tổng quan: mở Hộp chờ")
    grab(r, "dashboard", "So sánh tuần và tháng", "dash-compare", "So sánh tuần và tháng")
    grab(r, "dashboard", "Tháng", "dash-compare-month", "So sánh theo tháng", ("So sánh tuần và tháng", "dash-compare"))
    grab(r, "dashboard", "Thanh toán hóa đơn điện", "dash-task", "Tổng quan: mở việc quá hạn")
    with r.optional("wrapped pages"):
        base(r, "dashboard", ("Nếp Wrapped", "wrapped"))
        for i in range(2, 8):
            if not find(dump(), "Tiếp"):
                break
            r.act("Tiếp", f"wrapped-{i}")
            r.shot(f"wrapped-{i}", f"Nếp Wrapped: trang {i}", "")


def assistant(r):
    open_ai = ("Mở Nếp AI", "ai")
    for label, key in (("Gợi ý hôm nay", "today"), ("Xếp Hộp chờ", "inbox"), ("Sắp việc trễ", "late"), ("Ôn bài + tập gym", "study")):
        with r.optional(f"ai-{key}"):
            base(r, "day", open_ai)
            r.tap("Làm mới cuộc trò chuyện")
            r.act(label, f"ai-{key}")
            time.sleep(2)
            r.shot(f"ai-{key}", f"Nếp AI: {label}", "")


def feed(r):
    tab = ("Bảng tin", "feed")
    grab(r, "explore", "Thích, ", "feed-liked", "Bảng tin: đã thích", tab)
    grab(r, "explore", "Gói", "feed-compose-pack", "Đăng bài: chọn gói", tab, ("Đăng bài mới", "feed-compose"))
    with r.optional("feed-own"):
        base(r, "explore", tab, ("Đăng bài mới", "feed-compose"))
        r.type("Bạn đang nghĩ gì", "Hom nay hoc deu")
        r.shot("feed-compose-typed", "Đăng bài: đã nhập", "")
        r.links.append({"from": "feed-compose", "to": "feed-compose-typed", "gesture": "tap", "label": "Nội dung bài đăng", "rect": None})
        r.act("Đăng", "feed-posted")
        r.shot("feed-posted", "Bảng tin: bài vừa đăng", "")
        r.act("Tùy chọn bài viết", "feed-menu")
        r.shot("feed-menu", "Menu bài viết", "")
        r.act("Xóa bài", "feed-delete")
        r.shot("feed-delete", "Xác nhận xóa bài", "")


def settings(r):
    for i, label in enumerate(("Nếp đã thành. Đã mở", "200 việc. Đã mở", "Bắt đầu một nếp", "Về đích", "Cú đêm", "Chim sớm", "Quay lại. Hoàn thành"), 2):
        grab(r, "profile", label, f"profile-badge-{i}", f"Huy hiệu: {label.split('.')[0]}")
    grab(r, "profile", "Nhắc nhở", "profile-reminder-on", "Bật nhắc nhở")
    grab(r, "profile", "Nút Nếp AI", "profile-ai-off", "Tắt nút Nếp AI")
    with r.optional("ai on again"):
        r.tap("Nút Nếp AI")
    grab(r, "profile", "Xoá nhãn Học", "profile-tag-delete", "Xác nhận xoá nhãn", ("Quản lý nhãn", "profile-tags"))
    quick = ("Tác vụ nhanh", "quick-tasks")
    grab(r, "profile", "Thêm tác vụ nhanh", "quick-add", "Thêm tác vụ nhanh", quick)
    grab(r, "profile", "Trả lời email, ", "quick-edit", "Sửa tác vụ nhanh", quick)
    grab(r, "profile", "Xóa Chạy bộ", "quick-delete", "Xóa tác vụ nhanh", quick)


def borrow(r):
    """Screens other flows captured are starting points here; they stay owned by those flows."""
    r.borrowed = {s["id"]: s for f in ("auth", "onboard", "timeline", "more", "social")
                  for s in json.loads((DATA / f"{f}.json").read_text(encoding="utf-8"))["screens"]}
    r.screens = {**r.borrowed, **r.screens}


def run(r):
    borrow(r)
    for part in (packs, customize, creating, lists, assistant, feed, settings, layouts):
        if r.section(part.__name__):
            with r.optional(part.__name__):
                part(r)
