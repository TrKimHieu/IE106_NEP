"""Dark-theme pictures of the main screens only (same ids as the light capture; adds no links)."""
from flow_social import reveal, top


def run(r):
    def main(sid, *taps, quick=False):
        with r.optional(sid):
            r.guest()
            for label in taps:
                r.tap(label)
            r.shot(sid, sid, "", quick=quick)

    main("day")
    main("week", "Xem theo tuần")
    main("month", "Xem theo tháng")
    main("task-sheet", "Ăn trưa và nghỉ, 12:00")
    main("create", "Thêm tác vụ")
    main("dashboard", "Tổng quan")
    main("search", "Tìm kiếm việc")
    main("explore", "Khám phá")
    main("pack", "Khám phá", "Tiếng Anh 15 phút")
    main("feed", "Khám phá", "Bảng tin")
    main("profile", "Hồ sơ")
    main("ai", "Mở Nếp AI")
    for label, sid in (("Màu nhấn và bố cục", "custom"), ("Tác vụ nhanh", "quick-tasks")):
        with r.optional(sid):
            r.guest()
            r.tap("Hồ sơ")
            top()
            r.shot("profile", "profile", "")
            reveal(r, label, "profile")
            r.tap(label)
            r.shot(sid, sid, "")
    main("focus", "Tập trung vào", quick=True)
