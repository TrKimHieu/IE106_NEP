"""Focus mode, dashboard and search. Each block starts from the calendar and may fail on its own."""
import time

from capture import sh

# Fixed positions on the focus screen: its running timer keeps the tree from settling.
BACK, STOP = [36, 168, 144, 144], [990, 168, 144, 144]
PLUS, PAUSE, DONE = [105, 2200, 230, 230], [441, 2170, 288, 288], [834, 2200, 230, 230]


def poke(rect):
    x, y, w, h = rect
    sh(f"input tap {x + w // 2} {y + h // 2}")
    time.sleep(1)


def focus(r):
    r.guest()
    r.at("day", "Mở Nếp AI")
    r.act("Tập trung vào", "focus")
    r.shot("focus", "Tập trung toàn màn hình", "", quick=True)
    for label, rect, to in (("Thu nhỏ", BACK, "focus-pill"), ("Dừng", STOP, "day"), ("+5 phút", PLUS, "focus"),
                            ("Tạm dừng", PAUSE, "focus-paused"), ("Xong", DONE, "day-done-toast")):
        r.link(label, to, rect=rect)
    poke(PAUSE)
    r.shot("focus-paused", "Tập trung: tạm dừng", "", quick=True)
    r.link("Tiếp tục", "focus", rect=PAUSE)
    r.link("Thu nhỏ", "focus-pill", rect=BACK)
    poke(BACK)
    r.shot("focus-pill", "Đang tập trung: ô nổi trên lịch", "")
    r.link("2:", "focus", rect=[550, 2030, 450, 150])
    poke([1010, 2060, 100, 100])


def dashboard(r):
    def open_it():
        r.guest()
        r.tap("Tổng quan")
        r.at("dashboard", "Hôm nay")

    r.guest()
    r.tap("Tổng quan")
    r.shot("dashboard", "Tổng quan", "Hôm nay")
    for label, sid, title in (("Xếp lại 1 việc trễ", "dash-reschedule", "Xếp lại việc trễ"),
                              ("Chuỗi ", "dash-streak", "Chuỗi ngày liên tiếp"),
                              ("Xem thêm", "dash-all", "Tổng quan: xem hết việc còn lại")):
        with r.optional(sid):
            open_it()
            r.act(label, sid)
            r.shot(sid, title, "")
    open_it()
    r.swipe_up("dashboard", "dash-trend")
    r.shot("dash-trend", "Tổng quan: xu hướng", "")
    with r.optional("dash-compare"):
        r.act("So sánh tuần và tháng", "dash-compare")
        r.shot("dash-compare", "So sánh tuần và tháng", "So sánh theo tuần")
        r.act("So sánh theo tháng", "dash-compare-month")
        r.shot("dash-compare-month", "So sánh theo tháng", "")
    with r.optional("wrapped"):
        r.swipe_up("dash-trend", "dash-bottom")
        r.shot("dash-bottom", "Tổng quan: cuối trang", "")
        r.act("Nếp Wrapped", "wrapped")
        r.shot("wrapped", "Nếp Wrapped", "")


def search(r):
    r.guest()
    r.act_from("day", "Tìm kiếm việc", "search")
    r.shot("search", "Tìm kiếm", "Lọc theo nhãn")
    r.link("Quay lại", "day")
    for label, sid, title in (("Hôm nay", "search-today", "Lọc: hôm nay"), ("Đã qua", "search-past", "Lọc: đã qua"),
                              ("Hộp chờ", "search-inbox", "Lọc: hộp chờ")):
        with r.optional(sid):
            r.at("search", "Lọc theo nhãn")
            r.act(label, sid)
            r.shot(sid, title, "")
    r.tap("Tất cả")
    r.at("search", "Lọc theo nhãn")
    r.act("Lọc theo nhãn", "search-tags")
    r.shot("search-tags", "Lọc theo nhãn", "Nhãn Học")
    r.back("search")
    r.tap("Tìm tác vụ")
    r.type_text("zzz")
    r.links.append({"from": "search", "to": "search-none", "gesture": "tap", "label": "Tìm tác vụ", "rect": [200, 180, 750, 130]})
    r.shot("search-none", "Tìm kiếm: không có kết quả", "")
    r.link("Xóa ô tìm kiếm", "search")


def run(r):
    for part in (focus, dashboard, search):
        if r.section(part.__name__):
            with r.optional(part.__name__):
                part(r)
