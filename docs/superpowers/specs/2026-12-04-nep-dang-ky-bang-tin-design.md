# Nếp — Đăng ký, Quên mật khẩu, chia sẻ/thêm gói, Bảng tin (thiết kế ngắn)

Ngày: 2026-12-04 · Phần việc của Kim Hiệu · Mascot làm sau

## Ý định
Làm đủ các luồng còn thiếu để demo môn IE106 (môn giao diện). Mọi thứ đều là giả lập trên máy, không có máy chủ.

## Mục tiêu / không làm
- **Làm:** Đăng ký, Quên mật khẩu, chia sẻ gói lên Bảng tin và thêm gói từ bài đăng. Bảng tin có thích, bình luận, đăng bài kèm ảnh hoặc gói.
- **Không làm:**
  - tài khoản thật hay kiểm tra mật khẩu
  - theo dõi / "Đồng nếp"
  - thông báo
  - chia nhóm bảng tin
  - mascot
- **Không được hỏng:** đăng nhập và "Dùng thử" hiện có, dữ liệu cũ trong `nep:v1` (bài cũ không có trường mới vẫn hiện đúng).

## Các hướng đã cân nhắc
- **Mức giả lập tài khoản:**
  - (A) Lưu tài khoản trên máy và kiểm tra mật khẩu.
  - (B) Chỉ giả lập giao diện: email nào cũng vào, Đăng ký chỉ mở phiên dùng, Quên mật khẩu đi đủ 3 bước nhưng không đổi gì.

  **Người dùng chọn B.**
- **Phạm vi Bảng tin:** người dùng chọn thích, bình luận, đăng bài kèm ảnh hoặc gói. Bỏ theo dõi và thông báo.
- **Cách làm:** mở rộng code đã có (`Post`, reducer, `Feed.tsx`, `ShareSheet`, `expo-image-picker`), không dựng module mới. Đây là hướng duy nhất hợp lý vì Bảng tin và chia sẻ đã có sẵn khung.

## Quyết định
1. **Đăng ký** (`/register`, mở từ Đăng nhập):
   - Ô nhập: Tên, Email, Mật khẩu, Nhập lại mật khẩu.
   - Báo lỗi ngay dưới ô: tên trống, email sai dạng, mật khẩu dưới 6 ký tự, nhập lại không khớp.
   - Bấm "Tạo tài khoản" thì mở phiên dùng `{ email, name }` rồi vào Onboarding, hoặc vào app nếu đã qua Onboarding.
   - Màn Đăng nhập thêm 2 link: "Quên mật khẩu?" và "Chưa có tài khoản? Đăng ký".
2. **Quên mật khẩu** (`/forgot`), 3 bước trên cùng một màn:
   1. Nhập email đúng dạng.
   2. Báo "Đã gửi mã tới …" và cho nhập mã 6 số. Bản demo nhận mã 6 số bất kỳ và hiện dòng gợi ý "Mã demo: 123456". Có nút "Gửi lại mã".
   3. Nhập mật khẩu mới (từ 6 ký tự) và nhập lại cho khớp. Xong thì hiện thông báo "Đã đổi mật khẩu" và quay về Đăng nhập, ô email điền sẵn.
3. **Bài đăng:**
   - `Post` thêm các trường `image?: string` (URI ảnh), `packId?: string`, `likes?: number`, `liked?: boolean`, `comments?: { id, author, text }[]`.
   - Bài mẫu được thêm vài lượt thích và bình luận sẵn.
   - Thích và bình luận vào bài mẫu được lưu riêng trong `settings`, vì bài mẫu nằm trong code.
4. **Bảng tin:**
   - Đầu bảng tin có ô "Bạn đang nghĩ gì…". Bấm vào mở trang soạn bài (Sheet) gồm: ô chữ, nút đính kèm ảnh (thư viện ảnh qua `expo-image-picker`), nút đính kèm gói (chọn từ danh sách `PACKS`), và nút Đăng.
   - Mỗi bài có: nút tim kèm số lượt (bấm lần nữa để bỏ), nút bình luận kèm số lượt, và nút chia sẻ ra ngoài qua `Share`.
   - Bấm bình luận thì mở danh sách bình luận và ô nhập ngay dưới bài.
5. **Chia sẻ / thêm gói:**
   - Trang gói có nút "Chia sẻ gói". Nút này hiện cả khi chưa tham gia, và mở trang soạn bài với gói đính kèm sẵn.
   - Bài có gói hiện thẻ gói (tên, số ngày, số việc) kèm nút "Thêm gói này".
   - Bấm "Thêm gói này" thì mở trang gói. Ở đó người dùng xem trước rồi tham gia theo luồng đã có. Nếu đang theo gói đó rồi thì nút ghi "Đang theo".

## Để lại cho người làm
Bố cục chi tiết, chữ trên nút, ảnh bị cắt/thu nhỏ trong bài, số lượt thích và bình luận mẫu.

## Kiểm thử
- Dùng `tsx --test` cho các action mới của reducer: thích/bỏ thích, thêm bình luận, đăng bài kèm ảnh hoặc gói, bài cũ thiếu trường mới. Thêm test cho các hàm kiểm tra form (email, mật khẩu, nhập lại).
- Giao diện kiểm tra trên web preview cỡ điện thoại, ở cả chế độ sáng và tối.
