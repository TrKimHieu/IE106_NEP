"""Explore, packs, feed, profile, settings, customization, quick tasks, assistant."""
import time

from capture import dump, find, sh


def reveal(r, label, frm):
    """Scroll until `label` is on screen. Returns the screen id that shows it (`frm`, or a scrolled variant)."""
    for step in range(6):
        node = find(dump(), label)
        in_bar = label in ("Thêm tác vụ", "Tổng quan", "Lịch trình", "Khám phá", "Hồ sơ")
        if node and (in_bar or node["rect"][1] + node["rect"][3] < 2300):
            if not step:
                r.at(frm, "")
                return frm
            sid = f"{frm}-scroll{step}"
            r.shot(sid, f"{r.screens[frm]['title']} (cuộn xuống {step})", label, family=frm)
            return sid
        if not step:
            prev = frm
        sh("input swipe 585 1800 585 900 500")
        time.sleep(0.6)
        r.links.append({"from": prev, "to": f"{frm}-scroll{step + 1}", "gesture": "swipe-up", "label": "nội dung", "rect": [60, 1500, 1050, 600]})
        prev = f"{frm}-scroll{step + 1}"
    raise SystemExit(f"'{label}' not found by scrolling {frm}")


def top():
    for _ in range(4):
        sh("input swipe 585 900 585 2100 200")
    time.sleep(0.8)


def branch(r, tab, root, label, sid, title, then=()):
    """From the top of a tab, open `label`, capture it, then walk the follow-up steps."""
    with r.optional(sid):
        r.guest()
        r.tap(tab)
        top()
        frm = reveal(r, label, root)
        r.act_from(frm, label, sid)
        r.shot(sid, title, "")
        for next_label, next_sid, next_title in then:
            r.act(next_label, next_sid)
            r.shot(next_sid, next_title, "")


def explore(r):
    r.guest()
    r.tap("Khám phá")
    r.shot("explore", "Khám phá: Gói nếp", "Gói nếp")
    branch(r, "Khám phá", "explore", "Tiếng Anh 15 phút", "pack", "Chi tiết gói nếp", [
        ("Bắt đầu gói", "pack-preview", "Xem trước lịch của gói"),
    ])
    with r.optional("pack-time"):
        r.act("Đổi giờ", "pack-time")
        r.shot("pack-time", "Gói: đổi giờ gợi ý", "")
    with r.optional("pack-added"):
        r.act("Xác nhận và thêm vào lịch", "pack-added")
        r.shot("pack-added", "Đã tham gia gói", "")
        r.act_from("pack-added", "Rời gói", "pack-leave")
        r.shot("pack-leave", "Xác nhận rời gói", "")
    branch(r, "Khám phá", "explore", "Tiếng Anh 15 phút", "pack", "Chi tiết gói nếp", [("Chia sẻ gói", "pack-share", "Chia sẻ gói")])
    r.guest()
    r.tap("Khám phá")
    top()
    r.at("explore", "Gói nếp")
    r.act("Bảng tin", "feed")
    r.shot("feed", "Khám phá: Bảng tin", "Đăng bài mới")
    r.link("Gói nếp", "explore")
    for label, sid, title in (("Đăng bài mới", "feed-compose", "Đăng bài mới"), ("Tùy chọn bài viết", "feed-menu", "Menu bài viết"),
                              ("Bình luận, ", "feed-comments", "Bình luận"), ("Chia sẻ", "feed-share", "Chia sẻ bài viết")):
        with r.optional(sid):
            r.guest()
            r.tap("Khám phá")
            top()
            r.tap("Bảng tin")
            r.act_from("feed", label, sid)
            r.shot(sid, title, "")


def profile(r):
    r.guest()
    r.tap("Hồ sơ")
    top()
    r.shot("profile", "Hồ sơ", "Đổi ảnh đại diện")
    for label, sid, title in (
        ("Đổi ảnh đại diện", "profile-photo", "Đổi ảnh đại diện"), ("Tên: ", "profile-name", "Đổi tên"),
        ("Khởi đầu. Đã mở", "profile-badge", "Chi tiết huy hiệu"), ("3 ngày liền", "profile-badge-progress", "Huy hiệu chưa mở"),
        ("Tối", "profile-dark", "Chọn giao diện Tối"), ("Giờ thức dậy", "profile-wake", "Chỉnh giờ thức dậy"),
        ("Giờ đi ngủ", "profile-sleep", "Chỉnh giờ đi ngủ"), ("Sinh nhật", "profile-birthday", "Sinh nhật"),
        ("Quản lý nhãn", "profile-tags", "Quản lý nhãn"), ("Đăng xuất", "profile-logout", "Xác nhận đăng xuất"),
    ):
        branch(r, "Hồ sơ", "profile", label, sid, title)
        if sid == "profile-dark":
            with r.optional("theme back"):
                r.tap("Tự động")


def extras(r):
    branch(r, "Hồ sơ", "profile", "Tác vụ nhanh", "quick-tasks", "Tác vụ nhanh")
    with r.optional("quick-edit"):
        r.act("Sửa", "quick-edit")
        r.shot("quick-edit", "Sửa tác vụ nhanh", "")
    branch(r, "Hồ sơ", "profile", "Màu nhấn và bố cục", "custom", "Màu nhấn và bố cục")
    for name, key in (("Cơ bản", "basic"), ("Tối giản", "minimal"), ("Đầy đủ", "full")):
        with r.optional(f"layout-{key}"):
            branch(r, "Hồ sơ", "profile", "Màu nhấn và bố cục", "custom", "Màu nhấn và bố cục")
            frm = reveal(r, name, "custom")
            r.act_from(frm, name, f"custom-{key}")
            r.shot(f"custom-{key}", f"Chọn bố cục {name}", "")
            r.guest()
            r.shot(f"day-{key}", f"Lịch trình: bố cục {name}", "")
            r.links.append({"from": f"custom-{key}", "to": f"day-{key}", "gesture": "tap", "label": "Lịch trình", "rect": None})
            r.link("Tổng quan", f"dashboard-{key}")
            r.tap("Tổng quan")
            r.shot(f"dashboard-{key}", f"Tổng quan: bố cục {name}", "")
    with r.optional("ai"):
        r.guest()
        r.at("day", "Mở Nếp AI")
        r.act("Mở Nếp AI", "ai")
        r.shot("ai", "Nếp AI", "")


def run(r):
    for part in (explore, profile, extras):
        if r.section(part.__name__):
            with r.optional(part.__name__):
                part(r)
