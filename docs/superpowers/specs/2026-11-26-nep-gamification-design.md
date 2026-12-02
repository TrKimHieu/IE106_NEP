# Nếp — huy hiệu, Nếp Wrapped (thiết kế ngắn)

Ngày: 2026-11-26 · Bổ sung cho `2026-11-26-nep-xay-nep-song-design.md` · Nhánh `nep-xay-nep-song`

## Ý định
Làm Nếp hấp dẫn hơn khi demo: có điểm gắn cảm xúc (vòng gỗ lớn dần), mục tiêu nhỏ để theo đuổi (huy hiệu), và một màn tổng kết đáng trình chiếu (Wrapped). Người dùng chọn 3 mục này trong 5 ý tưởng.

## Mục tiêu / không làm
- Chỉ tính từ dữ liệu đã có (`doneDates`, `streak`, `periodSummary`, `packProgress`). Không lưu thêm lịch sử.
- Chạy trên Expo Go, không thêm thư viện. Vòng gỗ vẽ bằng `react-native-svg` (đã có trong dự án).
- Không làm: âm thanh, thông báo đẩy khi mở huy hiệu, vòng gỗ cho từng gói.

## Các hướng đã cân nhắc
- **Hình thức:** người dùng xem 4 bản phác (cây minh hoạ, vòng gỗ, tấm vải dệt, chỉ số và chấm ngày) và **chọn vòng gỗ**. Lý do: cây minh hoạ trông "nhựa và giả"; vòng gỗ giữ ý lớn dần nhưng trừu tượng, cùng kiểu với các thanh tròn đồng tâm đã có trong app. **Cập nhật sau khi xem trên app:** người dùng chọn bỏ hẳn vòng gỗ, chỉ giữ ngọn lửa + số chuỗi ngày đã có ở thẻ đầu Tổng quan.
- **Huy hiệu:** (a) tính lại mỗi lần render từ dữ liệu; (b) lưu ngày mở khoá vào settings. **Chọn (a)** cho trạng thái mở khoá, thêm `settings.seenBadges` chỉ để biết huy hiệu nào mới mà hiện toast. Không phải migrate dữ liệu.
- **Wrapped:** (a) màn riêng `/wrapped` dạng trang vuốt (dùng lại cách làm của `/guide`); (b) sheet trong Tổng quan. **Chọn (a)** vì toàn màn hình mới có cảm giác "story" để trình chiếu.

## Quyết định (của người viết, chờ duyệt)
1. **Vòng gỗ:**
   - Thẻ ở đầu Tổng quan có số chuỗi ngày (`streak`) và một hình SVG gồm 6 vòng tròn đồng tâm.
   - Vòng trong cùng là tuần hiện tại, vẽ thành cung. Độ dài cung là số ngày đã làm việc trên 7.
   - 5 vòng ngoài là 5 tuần trước, càng ra ngoài càng cũ và càng mờ.
   - Độ dày mỗi vòng tỉ lệ với số phút đã làm trong tuần đó (khoảng 2–10 px, chuẩn hoá theo tuần nhiều nhất). Tuần trống thì vòng là một nét mảnh.
   - Màu nhấn theo theme sáng/tối. Khi hôm qua và hôm nay đều chưa xong việc nào, cung tuần hiện tại chuyển sang xám.
   - Một dòng chú thích bên dưới, vd "Mỗi vòng là một tuần · tuần này dày hơn tuần trước". Bấm vào thì mở sheet chuỗi ngày hiện có.
2. **Huy hiệu:** khoảng 10 huy hiệu, mỗi huy hiệu có `id, tên, mô tả, icon, check(state) => boolean`, gồm:
   - 3 / 7 / 30 ngày liền
   - việc xong đầu tiên, 50 việc, 200 việc
   - tham gia gói đầu tiên, hoàn thành một gói
   - "Cú đêm" (xong việc sau 22h)
   - "Chim sớm" (xong việc trước 7h)

   Lưới huy hiệu ở Hồ sơ: đã mở thì có màu, chưa mở thì mờ kèm tiến độ "12/50". Huy hiệu mới hiện toast một lần. Bấm vào một huy hiệu đã mở thì chia sẻ được qua `ShareSheet`.
3. **Nếp Wrapped:** nút "Xem Nếp Wrapped tháng này" ở Tổng quan, mở 5 trang vuốt:
   - tổng giờ đã làm
   - nhãn chăm nhất kèm % so với tháng trước
   - ngày đỉnh nhất
   - chuỗi dài nhất (ngọn lửa)
   - huy hiệu mở trong tháng

   Trang cuối có nút chia sẻ. Nền dùng màu nhấn, chữ lớn.

## Để lại cho người làm
Chi tiết vẽ SVG, nội dung chữ trên từng trang, danh sách huy hiệu chính xác (giữ khoảng 10).

## Kiểm thử
Test bằng `tsx --test` cho: `weekRings(tasks, today)` (độ dày, cung, trạng thái xám), `check` của từng huy hiệu kèm tiến độ, dữ liệu các trang Wrapped. Giao diện kiểm tra trên web preview cỡ điện thoại.
