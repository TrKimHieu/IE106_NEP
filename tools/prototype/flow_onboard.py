"""The three setup questions, then every step of the guided tour (read from the app's own step list)."""
import re
from pathlib import Path

SOURCE = Path(__file__).resolve().parents[2] / "nep/src/components/tour/steps.ts"
STEPS = re.findall(r"title: '([^']+)', text: '([^']+)'", SOURCE.read_text(encoding="utf-8"))

# What the learner touches at each step, in order. None = a read-only step with a "Tiếp" button.
ACTIONS = [
    None, "T2 ngày", "Về hôm nay", "Mở lịch tháng", "Ngày 10", "Về hôm nay", "Xem theo tuần", None, None,
    "Xem theo tháng", None, "Xem theo ngày", "Thêm tác vụ", "Tiếp tục", "Hôm nay", "Chọn ngày khác", "Ngày 15",
    "Đặt giờ", None, "Hộp chờ", "Hôm nay", "15p", None, None, "Màu #6DB892", None, "Tạo việc",
    "Hoàn thành: Doc sach", "Tìm kiếm việc", "Doc sach, ", "Đóng chi tiết", "Quay lại", "Tổng quan", None,
    "Khám phá", "Tiếng Anh 15 phút", "Bắt đầu gói", "Quay lại", "Bảng tin", "Hồ sơ", None, None,
]


def run(r):
    assert len(STEPS) == len(ACTIONS), (len(STEPS), len(ACTIONS))
    r.at("auth-welcome", "Đăng nhập bằng email")
    r.tap("Đăng nhập bằng email")
    r.at("auth-login", "Quên mật khẩu?")
    r.tap("Dùng thử không cần tài khoản")
    r.shot("onboard-wake", "Onboarding: giờ thức dậy", "Giờ thức dậy", "Bước 1 trong 3.")
    r.link("Bỏ qua thiết lập", "tour-01")
    r.act("Tiếp tục", "onboard-sleep")
    r.shot("onboard-sleep", "Onboarding: giờ đi ngủ", "Giờ đi ngủ", "Bước 2 trong 3.")
    r.link("Quay lại", "onboard-wake")
    r.link("Bỏ qua thiết lập", "tour-01")
    r.act("Tiếp tục", "onboard-reminder")
    r.shot("onboard-reminder", "Onboarding: nhắc nhở", "Bật nhắc nhở", "Bước 3 trong 3.")
    r.link("Quay lại", "onboard-sleep")
    r.link("Bỏ qua thiết lập", "tour-01")
    r.link("Bật nhắc nhở", "tour-01")
    r.act("Không bật", "tour-01")

    for number, ((title, text), action) in enumerate(zip(STEPS, ACTIONS), start=1):
        sid = f"tour-{number:02}"
        after = f"tour-{number + 1:02}" if number < len(STEPS) else "tour-end"
        r.shot(sid, f"Hướng dẫn {number}/{len(STEPS)}: {title}", text[:30], text, coverage=False)
        r.link("Bỏ qua", "tour-end")
        if number == 14:  # name the task before "Tiếp tục" does anything
            r.tap("Tên việc")
            r.type_text("Doc sach")
        if number == 30:  # the result only appears after searching
            box = r.rect_of("Tìm tác vụ")
            r.tap("Tìm tác vụ")
            r.type_text("Doc")
            r.shot(f"{sid}-typed", f"Hướng dẫn {number}/{len(STEPS)}: đã nhập từ khóa", "kết quả", text, coverage=False)
            r.links.append({"from": sid, "to": f"{sid}-typed", "gesture": "tap", "label": "Tìm tác vụ", "rect": box})
            r.link("Bỏ qua", "tour-end")
        if action is None:
            r.act("Hoàn tất" if number == len(STEPS) else "Tiếp", after)
        else:
            r.act(action, after)

    r.shot("tour-end", "Xong hướng dẫn: lịch trình", "Thêm tác vụ", "Hướng dẫn đóng lại, lịch trở về dữ liệu thật.", coverage=False)
    r.link("Lịch trình", "day", rect=[270, 2290, 240, 190])  # on to the real calendar
