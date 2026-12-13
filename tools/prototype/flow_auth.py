"""Welcome, social sign-in, email sign-in, sign-up and password reset."""


def run(r):
    r.shot("auth-welcome", "Màn chào", "Đăng nhập bằng email", "Màn đầu tiên khi chưa đăng nhập.")

    # Social providers: each opens a consent sheet.
    for key, name in (("apple", "Apple"), ("google", "Gmail"), ("facebook", "Facebook")):
        sid = f"auth-sheet-{key}"
        r.act(f"Đăng nhập bằng {name}", sid)
        r.shot(sid, f"Xác nhận đăng nhập {name}", f"Tiếp tục với {name}?", "Nếp cho biết sẽ nhận thông tin gì.")
        r.link(f"Tiếp tục với {name}", "onboard-wake", index=-1)
        r.link("Đóng", "auth-welcome")  # tapping the dimmed backdrop
        r.act("Hủy", "auth-welcome")
        r.at("auth-welcome", "Đăng nhập bằng email")

    # Email sign-in.
    r.act("Đăng nhập bằng email", "auth-login")
    r.shot("auth-login", "Đăng nhập", "Quên mật khẩu?", family="login")
    r.act("Hiện mật khẩu", "auth-login-password-shown")
    r.shot("auth-login-password-shown", "Đăng nhập: hiện mật khẩu", "Ẩn mật khẩu", "Con mắt mở: mật khẩu đọc được.", family="login")
    r.act("Ẩn mật khẩu", "auth-login")
    r.at("auth-login", "Quên mật khẩu?")
    r.act("Đăng nhập", "auth-login-errors", index=-1)
    r.shot("auth-login-errors", "Đăng nhập: báo lỗi", "Email chưa đúng", "Bấm Đăng nhập khi còn thiếu thông tin.", family="login")
    r.link("Dùng thử không cần tài khoản", "onboard-wake")
    r.link("Quay lại", "auth-welcome")
    r.link("Đăng ký", "auth-register")

    # Password reset.
    r.act("Quên mật khẩu?", "auth-forgot-email")
    r.shot("auth-forgot-email", "Quên mật khẩu: email", "Xem mã demo", family="f-email")
    r.link("Quay lại", "auth-login")
    r.act("Xem mã demo", "auth-forgot-email-error")
    r.shot("auth-forgot-email-error", "Quên mật khẩu: email sai", "Email chưa đúng", family="f-email")
    r.type("Email", "an@vidu.com")
    r.act("Xem mã demo", "auth-forgot-code")
    r.shot("auth-forgot-code", "Quên mật khẩu: mã xác nhận", "Mã 6 số", family="f-code")
    r.link("Quay lại", "auth-forgot-email")
    r.act("Tiếp tục", "auth-forgot-code-error")
    r.shot("auth-forgot-code-error", "Quên mật khẩu: mã sai", "Mã gồm 6 chữ số", family="f-code")
    r.type("Mã 6 số", "123456")
    r.act("Tiếp tục", "auth-forgot-new")
    r.shot("auth-forgot-new", "Quên mật khẩu: mật khẩu mới", "Mật khẩu mới", family="f-new")
    r.link("Quay lại", "auth-forgot-code")
    for field, sid in (("mật khẩu mới", "auth-forgot-new-shown"), ("nhập lại mật khẩu", "auth-forgot-confirm-shown")):
        r.act(f"Hiện {field}", sid)
        r.shot(sid, f"Mật khẩu mới: hiện {field}", f"Ẩn {field}", family="f-new")
        r.act(f"Ẩn {field}", "auth-forgot-new")
        r.at("auth-forgot-new", "Hoàn tất")
    r.act("Hoàn tất", "auth-forgot-new-error")
    r.shot("auth-forgot-new-error", "Quên mật khẩu: mật khẩu chưa hợp lệ", "Mật khẩu từ 6 ký tự", family="f-new")
    r.type("Mật khẩu mới", "123456")
    r.type("Nhập lại mật khẩu", "123456")
    r.act("Hoàn tất", "auth-forgot-done")
    r.shot("auth-forgot-done", "Đổi mật khẩu xong", "Đã hoàn tất thử đổi mật khẩu", "Quay về đăng nhập, email điền sẵn.", family="login")
    r.link("Quay lại", "auth-welcome")

    # Sign-up.
    r.tap("Quay lại")
    r.at("auth-welcome", "Đăng nhập bằng email")
    r.act("Đăng ký", "auth-register")
    r.shot("auth-register", "Đăng ký", "Tạo tài khoản", family="register")
    r.link("Quay lại", "auth-welcome")
    r.link("Đăng nhập", "auth-login", index=-1)
    r.act("Tạo tài khoản", "auth-register-errors", index=-1)
    r.shot("auth-register-errors", "Đăng ký: báo lỗi", "Nhập tên của bạn", family="register")
    for field, sid in (("mật khẩu", "auth-register-password-shown"), ("nhập lại mật khẩu", "auth-register-confirm-shown")):
        r.act(f"Hiện {field}", sid)
        r.shot(sid, f"Đăng ký: hiện {field}", f"Ẩn {field}", family="register")
        r.act(f"Ẩn {field}", "auth-register-errors")
        r.at("auth-register-errors", "Nhập tên của bạn")
    r.link("Tên", "auth-register-filled")  # filling the form
    r.type("Tên", "An")
    r.type("Email", "an@vidu.com")
    r.type("Mật khẩu", "123456")
    r.type("Nhập lại mật khẩu", "123456")
    r.shot("auth-register-filled", "Đăng ký: đã điền", "Tạo tài khoản", family="register")
    r.act("Tạo tài khoản", "onboard-wake", index=-1)
    r.shot("onboard-wake", "Onboarding: giờ thức dậy", "Giờ thức dậy", "Bước 1 trong 3.")
