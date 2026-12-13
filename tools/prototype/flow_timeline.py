"""Day, week and month views, task sheet and its menu, gestures, and the create/edit form."""
import time

from capture import sh


def sheet(r):
    r.guest()
    r.shot("day", "Lịch trình: ngày", "Mở Nếp AI", "Dòng thời gian của hôm nay.")

    # Task sheet and its menu.
    r.act("Ăn trưa và nghỉ, 12:00", "task-sheet")
    r.shot("task-sheet", "Chi tiết việc", "Thao tác khác", family="sheet")
    r.act("Thao tác khác", "task-menu")
    r.shot("task-menu", "Chi tiết việc: menu ba chấm", "Nhân bản tác vụ")
    r.link("Đóng menu tác vụ", "task-sheet")
    r.act("Xóa tác vụ", "task-delete-confirm")
    r.shot("task-delete-confirm", "Xác nhận xóa việc", "Xóa việc")
    r.link("Hủy", "day")
    r.act("Xóa việc", "task-deleted-toast")
    r.shot("task-deleted-toast", "Đã xóa việc: thông báo có Hoàn tác", "Hoàn tác", quick=True)
    r.link("Hoàn tác", "day", rect=[870, 2050, 190, 90])
    r.guest()
    r.at("day", "Mở Nếp AI")

    r.act("Ăn trưa và nghỉ, 12:00", "task-sheet")
    time.sleep(2)  # the sheet is still sliding in
    r.tap("Thao tác khác")
    time.sleep(2)
    r.at("task-menu", "Nhân bản tác vụ")
    r.act("Nhân bản tác vụ", "task-duplicated")
    r.shot("task-duplicated", "Sau khi nhân bản việc", "Mở Nếp AI")


def toggle(r):
    # Ticking off.
    r.guest()
    r.at("day", "Mở Nếp AI")
    r.act("Hoàn thành: Đi bộ hoặc tập thể dục", "day-done-toast")
    r.shot("day-done-toast", "Đánh dấu xong: thông báo có Hoàn tác", "Hoàn tác", quick=True)
    r.link("Hoàn tác", "day", rect=[870, 2050, 190, 90])
    r.guest()


def swipe(r):
    # Gestures on a timeline row.
    r.guest()
    r.at("day", "Mở Nếp AI")
    r.act("Dành thời gian cho gia đình, 13:10", "day-swipe-confirm", "swipe-left")
    r.shot("day-swipe-confirm", "Vuốt trái một việc: xác nhận xóa", "Xóa việc")
    r.link("Hủy", "day")
    r.tap("Hủy")
    r.at("day", "Mở Nếp AI")


def calendar(r):
    # Week strip and the month calendar sheet.
    r.guest()
    r.at("day", "Mở Nếp AI")
    r.act("T5 ngày 10", "day-other")
    r.shot("day-other", "Lịch trình: ngày khác", "Về hôm nay")
    r.act("Về hôm nay", "day")
    r.at("day", "Mở Nếp AI")
    r.act("Mở lịch tháng", "day-calendar")
    r.shot("day-calendar", "Chọn ngày trên lịch tháng", "Tháng sau", family="cal")
    r.act("Tháng sau", "day-calendar-next")
    r.shot("day-calendar-next", "Lịch chọn ngày: tháng sau", "Tháng 1, 2027", family="cal")
    r.act("Tháng trước", "day-calendar")
    r.at("day-calendar", "Tháng 12, 2026")
    r.act("Tháng 12, 2026", "day-calendar-picker")
    r.shot("day-calendar-picker", "Chọn nhanh tháng và năm", "Năm sau", family="cal")
    r.back("day")


def week(r):
    # Week and month.
    r.guest()
    r.at("day", "Mở Nếp AI")
    r.act("Xem theo tuần", "week")
    r.shot("week", "Lịch trình: tuần", "Tuần trước", family="week")
    r.act("Tuần trước", "week-previous")
    r.shot("week-previous", "Tuần trước", "Tuần sau", family="week")
    r.act("Tuần sau", "week")
    r.at("week", "Tuần trước")
    r.link("Mở Nếp AI", "ai")
    r.act("Xem theo tháng", "month")
    r.shot("month", "Lịch trình: tháng", "Tháng trước", family="month")
    r.act("Tháng sau", "month-next")
    r.shot("month-next", "Tháng sau", "Tháng 1", family="month")
    r.act("Tháng trước", "month")
    r.at("month", "Tháng 12")
    r.act("Ngày 15, ", "month-day")
    r.shot("month-day", "Tháng: chọn một ngày", "Mở dòng thời gian của ngày này", family="month")
    r.act("Mở dòng thời gian của ngày này", "day-other")


def create(r):
    # Create a task.
    r.guest()
    r.at("day", "Mở Nếp AI")
    r.act("Thêm tác vụ", "create")
    r.shot("create", "Tạo việc: đặt tên", "Sửa tác vụ nhanh", family="create")
    r.link("Đóng form", "day")
    r.act("Tiếp tục", "create-empty")
    r.shot("create-empty", "Tạo việc: chưa nhập tên", "Nhập tên tác vụ", family="create")
    r.act("Chọn icon", "create-icons")
    r.shot("create-icons", "Chọn icon", "Đóng")
    r.back("create")
    r.at("create", "Sửa tác vụ nhanh")
    r.link("Tên việc", "create-named")
    r.type("Tên việc", "Tap the duc")
    r.shot("create-named", "Tạo việc: đã nhập tên", "Tiếp tục", family="create")
    r.act("Tiếp tục", "create-form")
    r.shot("create-form", "Tạo việc: ngày, giờ, thời lượng", "Chọn giờ kết thúc", family="form")
    r.link("Đóng form", "create-discard")
    r.act("Chọn ngày khác", "create-date")
    r.shot("create-date", "Tạo việc: chọn ngày", "Tháng sau")
    r.tap("Chọn ngày khác")
    r.at("create-form", "Chọn giờ kết thúc")
    r.link("Ngày mai", "create-form")
    r.act("Hộp chờ", "create-inbox")
    r.shot("create-inbox", "Tạo việc: cho vào Hộp chờ", "Thời lượng", family="form")
    r.act("Hôm nay", "create-form")
    r.at("create-form", "Thời lượng")
    r.act("Chọn giờ kết thúc", "create-end-time")
    r.shot("create-end-time", "Tạo việc: chọn giờ kết thúc", "Tạo việc", family="form")
    r.swipe_up("create-form", "create-form-more")
    r.shot("create-form-more", "Tạo việc: lặp lại, nhắc nhở, nhãn", "+ Nhãn", family="form")
    r.act("Chọn thứ", "create-weekdays")
    r.shot("create-weekdays", "Tạo việc: lặp theo thứ", "T2", family="form")
    r.act("Một lần", "create-form-more")
    r.at("create-form-more", "+ Nhãn")
    r.act("+ Nhãn", "create-new-tag")
    r.shot("create-new-tag", "Thêm nhãn mới", "Đóng")
    sh("input keyevent 111")  # the new-tag field is inline: just drop the keyboard
    r.swipe_up("create-new-tag", "create-form-end")
    r.shot("create-form-end", "Tạo việc: màu, việc con, ghi chú", "Thêm việc con", family="form")
    r.link("Đóng form", "create-discard")
    r.act("Đóng form", "create-discard")
    r.shot("create-discard", "Bỏ thay đổi?", "Tiếp tục sửa")
    r.act("Tiếp tục sửa", "create-form-end")
    r.at("create-form-end", "Thêm việc con")
    r.link("Bỏ thay đổi", "day", frm="create-discard", rect=r.clickable("create-discard", "Bỏ thay đổi"))
    r.act("Tạo việc", "create-saved")
    r.shot("create-saved", "Đã tạo việc: quay về lịch", "Mở Nếp AI")

    r.drag("Tap the duc, ", "day-dragged", -250)
    r.shot("day-dragged", "Giữ và kéo để đổi giờ", "Mở Nếp AI", "Thả việc xuống giờ mới.")


def edit(r):
    # Edit an existing task.
    r.guest()
    r.at("day", "Mở Nếp AI")
    r.act("Ăn trưa và nghỉ, 12:00", "task-sheet")
    r.at("task-sheet", "Sửa tác vụ")
    r.act("Sửa tác vụ", "task-edit")
    r.shot("task-edit", "Sửa việc", "Đóng form")
    r.link("Đóng form", "day")


def run(r):
    for part in (sheet, toggle, swipe, calendar, week, create, edit):
        if r.section(part.__name__):
            part(r)
