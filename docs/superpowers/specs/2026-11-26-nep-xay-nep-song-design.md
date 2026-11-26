# Nếp — nâng cấp "xây nếp sống" (thiết kế)

Ngày: 2026-11-26 · Ứng dụng: `nep/` (Expo SDK 58, expo-router, AsyncStorage, không có server)

## 1. Ý định và lý do

Người dùng thử nhận xét Nếp "quá ít, đơn điệu, không khác gì calendar". Mục tiêu bản nâng cấp: biến Nếp từ app ghi lịch thành app **giúp xây nếp sống**: gợi ý lộ trình thói quen (ngoại ngữ, khoá học, sách, tập luyện), theo dõi tiến độ và chuỗi ngày, tổng kết có so sánh giữa các kỳ, và chia sẻ thành quả. Đồng thời sửa các góp ý nhỏ.

Bối cảnh: bản này để **demo môn IE106**. Không có người dùng thật, không có server.

## 2. Mục tiêu / không làm / phản mục tiêu

**Mục tiêu**
- Có điểm khác biệt rõ với calendar, thấy được ngay trên thanh tab.
- Xử lý hết các góp ý trong feedback (xem mục 5).
- Mọi tính năng chạy hoàn toàn trên máy, demo được khi không có mạng.

**Không làm**
- Không làm backend, tài khoản thật, đồng bộ nhiều máy, bảng tin thật giữa người dùng.
- Không gọi API ngoài cho gợi ý (sách/khoá học là dữ liệu viết sẵn).

**Phản mục tiêu** (chạy được vẫn coi là hỏng)
- Tính năng mới bị giấu sâu, người xem demo không thấy.
- Làm hỏng dữ liệu đang lưu `nep:v1` của người đã dùng app (phải migrate, không xoá).
- Giao diện mới lệch phong cách hiện có (theme, `Txt`, `Press`, `Sheet`, accent, dark mode).

## 3. Ràng buộc

- Giữ kiến trúc hiện tại: store reducer trong `src/store/index.tsx`, kiểu trong `src/store/types.ts`, seed trong `src/store/seed.ts`, component UI chung trong `src/components/ui`.
- **Demo chạy bằng Expo Go trước** (người dùng chốt). Chỉ dùng module có sẵn trong Expo Go SDK 58. Chia sẻ ảnh dùng `react-native-view-shot` + `expo-sharing`, cả hai đều có trong Expo Go; cài bằng `npx expo install`. Nếu module nào lỗi trên Expo Go thì quay về `Share` của React Native và chỉ gửi chữ.
- Không thêm dependency nào khác trừ khi bắt buộc.
- Tiếng Việt toàn bộ giao diện.

## 4. Các hướng đã cân nhắc (Approaches)

Câu hỏi: đặt tính năng mới (gói nếp, bảng tin) ở đâu trong điều hướng 4 tab (Tổng quan, Lịch, Tìm kiếm, Hồ sơ).

- **A. Thêm tab thứ 5 "Khám phá".** Không phải dời gì, nhưng thanh tab chật và Tìm kiếm vẫn chiếm một tab dù ít dùng.
- **B. Đổi tab Tìm kiếm thành "Khám phá"; tìm kiếm thành nút kính lúp ở đầu màn Lịch.** Vẫn 4 tab, tính năng đặc sắc nằm trên thanh tab. Phải dời màn tìm kiếm.
- **C. Không thêm tab** (gói nếp trong Tổng quan, bảng tin trong Hồ sơ). Ít đụng điều hướng nhất nhưng phần đặc sắc bị chìm, trái mục tiêu.

**Đã chọn: B** (người dùng chọn), vì giữ 4 tab gọn mà điểm khác biệt hiện ngay.

## 5. Phạm vi đã chốt

### 5.1 Sửa nhanh theo feedback
- **Hộp chờ** (Tổng quan): đổi tiêu đề thành "Hộp chờ · chưa xếp ngày", hiện số lượng, thêm 1 dòng mô tả. Khi trống: câu hướng dẫn + nút thêm việc. Nút "Xếp lịch" mở thẳng bộ chọn ngày/giờ.
- **Nút lịch góc trên phải** (màn Lịch): thay nút chỉ có icon bằng nút chữ hiện ngày đang xem (vd "26/11 ▾"), bấm mở bảng chọn ngày. Gộp với nút "Hôm nay" thành một cụm.
- **Switch "Nhắc nhở"** ở Hồ sơ bị lệch và sai màu: căn giữa, dùng màu accent.
- **"Sắp tới" ở Tìm kiếm** gây khó hiểu: khi dời tìm kiếm, đặt tên rõ (vd "Sắp tới · 7 ngày tới") hoặc bỏ.

### 5.2 Nhãn
- Thêm `tag: string` cho `Task`. Bộ nhãn mặc định: Học, Tập luyện, Công việc, Cá nhân, Nghỉ ngơi. Người dùng được thêm và đổi tên nhãn (lưu trong `Settings.tags`).
- Chọn nhãn trong form tạo/sửa việc. Mẫu "Việc nhanh" có nhãn sẵn.
- Tìm kiếm có hàng lọc theo nhãn kèm số lượng (vd "Học · 12").
- Migrate: việc cũ không có nhãn nhận "Cá nhân", riêng việc ngủ/dậy nhận "Nghỉ ngơi".

### 5.3 Khám phá (tab mới, thay tab Tìm kiếm)
- **Gói nếp**: thư viện lộ trình viết sẵn, chia theo chủ đề (Ngoại ngữ, Đọc sách, Khoá học/kỹ năng, Sức khoẻ). Mỗi gói gồm: tên, mô tả, số ngày, nhãn, các việc hằng ngày (tên, icon, thời lượng, ngày trong tuần) và **tài liệu gợi ý** (tên sách / khoá học / app kèm mô tả ngắn, có thể có link mở bằng `expo-web-browser`).
- **Tham gia gói**: app tạo các việc lặp của gói, gắn `packId` và nhãn, tự đặt giờ vào khung trống trong khoảng thức–ngủ (`settings.wake`–`settings.sleep`). Người dùng xem trước và chỉnh giờ trước khi xác nhận.
- **Tiến độ gói**: "ngày X/N", % hoàn thành, chuỗi ngày liên tục. Có thể rời gói (xoá các việc của gói).
- **Bảng tin**: danh sách bài mẫu tĩnh (người dùng giả, thẻ thành quả, bài chia sẻ mẹo). Bài do người dùng "đăng" (thẻ tổng kết/hoàn thành gói) được thêm vào đầu bảng tin, lưu trên máy.

### 5.4 Sửa lịch đã xếp
- Sửa một việc lặp: hỏi "chỉ hôm nay" hay "từ nay về sau".
- Sửa giờ/ngày hàng loạt các việc thuộc một gói từ màn chi tiết gói.

### 5.5 Tổng quan có so sánh
- Chuyển đổi Tuần / Tháng. Hiển thị tổng thời gian hoàn thành theo nhãn, kỳ này so với kỳ trước (vd "Học 5h20 · +40% so với tuần trước").
- Số việc hoàn thành, tỉ lệ hoàn thành, ngày hiệu quả nhất, chuỗi dài nhất.
- Một dòng nhận xét tự sinh từ dữ liệu (vd "Tuần này bạn tập luyện ít hơn 2 buổi").
- Tính từ `doneDates` và `duration` hiện có, không cần lưu thêm dữ liệu lịch sử.
- Nút "Chia sẻ tổng kết": tạo thẻ ảnh, mở bảng chia sẻ của hệ điều hành, tuỳ chọn đăng lên Bảng tin.

### 5.6 Đăng nhập / đăng xuất giả lập
- Màn đăng nhập (email + mật khẩu, hoặc nút "Dùng thử"). Không kiểm tra thật: bất kỳ email hợp lệ nào cũng vào được. Lưu `session` trong AsyncStorage.
- Hồ sơ hiện email/tên, có nút Đăng xuất. Đăng xuất quay về màn đăng nhập, **giữ dữ liệu** trên máy.
- Thứ tự lần đầu mở app: đăng nhập, rồi onboarding hiện có, rồi hướng dẫn.

### 5.7 Hướng dẫn sử dụng
- Vài trang giới thiệu (swipe) sau onboarding: Lịch, Hộp chờ, Gói nếp, Tổng quan.
- Xem lại được từ Hồ sơ ("Hướng dẫn sử dụng").

## 6. Quyết định của người viết (người dùng chưa xác nhận riêng)
- Nhãn: bộ mặc định + cho tự thêm/đổi tên.
- "Thiếu giao diện" trong feedback được hiểu là thiếu màn hình (Khám phá, đăng nhập, hướng dẫn), không phải thiếu theme.
- "Khi có nhu cầu sửa các lịch này" được hiểu như mục 5.4.
- Thứ tự làm: 5.1 → 5.2 → 5.5 → 5.3 → 5.4 → 5.6 → 5.7.
- **Thời hạn gói**: thêm `until?: string` (YYYY-MM-DD) cho `Task`. `occursOn` không trả về ngày sau `until`. Gói N ngày thì `until = ngày bắt đầu + N − 1`.
- **Sửa việc lặp (5.4)** áp dụng cho mọi việc lặp:
  - "Chỉ hôm nay": tạo một bản sao một lần cho ngày đó, và thêm ngày đó vào `skipDates?: string[]` của chuỗi gốc.
  - "Từ nay về sau": đặt `until` của chuỗi cũ là hôm qua, rồi tạo chuỗi mới bắt đầu từ hôm nay. `doneDates` cũ ở lại chuỗi cũ.
- **Chuỗi ngày của gói**: một ngày được tính khi mọi việc của gói có lịch ngày đó đều xong. Ngày không có lịch thì bỏ qua, không làm đứt chuỗi. Chuỗi toàn app (`streak` hiện có) giữ nguyên.
- **Tìm kiếm**: thành route riêng `/search` (ngoài nhóm tab), mở từ nút kính lúp ở đầu màn Lịch. Hàng lọc nhãn đi theo. Mục "Sắp tới" đổi tên thành "7 ngày tới".
- **Đăng nhập khi nâng cấp**: người dùng đã `onboarded` được coi là đã đăng nhập (tài khoản "Khách"), không bị chặn bởi màn đăng nhập.

## 7. Để lại cho người làm
- Nội dung cụ thể của các gói nếp và bài mẫu (khoảng 6–8 gói, 8–10 bài), viết bằng tiếng Việt, hợp sinh viên.
- Thuật toán xếp giờ vào khung trống (đơn giản là đủ).
- Thiết kế chi tiết từng màn, theo phong cách hiện có.
- Cách migrate `nep:v1` (thêm trường, giữ dữ liệu cũ).
