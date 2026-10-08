# Rong · Lên kế hoạch du lịch nhóm

Đồ án IE106. React Native + **Expo SDK 57** (React Native 0.86), chạy bằng **Expo Go**. Đặc tả: [`../docs/superpowers/specs/2026-10-08-rong-design.md`](../docs/superpowers/specs/2026-10-08-rong-design.md).

## Chạy trên điện thoại

1. Cài **Expo Go** (bản hỗ trợ SDK 57) trên điện thoại.
2. Trên máy tính, trong thư mục này:
   ```bash
   npm install
   npx expo start
   ```
3. Quét mã QR:
   - Android: quét bằng Expo Go.
   - iPhone: quét bằng Camera. Expo Go trên iOS yêu cầu **đăng nhập cùng tài khoản Expo** với máy tính (`npx expo login`).
4. Nếu điện thoại không cùng mạng Wi-Fi với máy tính, chạy `npx expo start --tunnel`.

Xem nhanh trên trình duyệt: `npx expo start --web`. Trên web, bản đồ được thay bằng danh sách vì `react-native-maps` chỉ chạy trên điện thoại.

## Kiểm tra trước khi nộp hoặc gộp code

```bash
npm test             # logic lịch trình thông minh, tất toán, độ tương phản màu
npx tsc --noEmit     # kiểu
npx expo lint        # lint
npx expo-doctor      # phiên bản thư viện khớp SDK
```

## Màn hình

| Route | Màn |
|---|---|
| `/onboarding` | Giới thiệu 1 trang và tên của bạn (chỉ lần đầu) |
| `/` | Trang chủ: chuyến đang đi, sắp tới, đã đi |
| `/create` | Tạo chuyến 4 bước: điểm đến, ngày & số người, sở thích & nhịp độ, mời bạn. App tự tạo lịch gợi ý. |
| `/join/[code]` | Tham gia qua link, không cần đăng ký |
| `/profile` | Hồ sơ, cài đặt, công cụ demo |
| `/trip` | **Lịch trình**: tự xếp lịch, so sánh trước/sau, sửa giờ, xoá, đổi thứ tự, bản đồ, cảnh báo đóng cửa |
| `/trip/explore` | **Khám phá**: tìm kiếm, lọc, Muốn đi, bình chọn, thêm vào lịch theo khung giờ trống |
| `/trip/budget` | **Quỹ nhóm** (đi một mình: **Chi tiêu**): ngân sách, ai nợ ai, chia đều hoặc theo phần |
| `/trip/group` | **Nhóm** (đi một mình: **Chuẩn bị**): phân công, đồ cần mang, nhóm con (phòng, xe), thành viên, mời bạn, phó đoàn |
| `/trip/today` | **Hôm nay** khi đang đi: điểm tiếp theo, chỉ đường, đã tới nơi, dời phần còn lại khi trễ |
| `/trip/recap` | **Tổng kết** sau chuyến |
| `/trip/activity` | Thông báo hoạt động của nhóm |

**App thích nghi theo:**
- **Số người:** 1 người, 2–10 người, hoặc trên 10 người.
- **Vai trò:**
  - Trưởng đoàn và phó đoàn: sửa lịch, chốt bình chọn.
  - Thành viên: đề xuất, bỏ phiếu.
- **Giai đoạn:** mở chuyến sẽ vào Lịch trình, Hôm nay hoặc Tổng kết tuỳ thời điểm.

## Demo nhanh cho buổi chấm

Vào **Hồ sơ → Công cụ demo** để:
- **Giả lập thời gian**: đang đi Ngày 1, đang trễ, hoặc sau chuyến. Dùng để xem màn Hôm nay và Tổng kết.
- **Xem với vai trò** của một thành viên khác.

Ở tab Nhóm, bấm **Mời bạn → Thử mở link như một người bạn** để thử luồng tham gia. **Đặt lại dữ liệu mẫu** cũng nằm trong Hồ sơ.

**Dữ liệu mẫu có 3 chuyến:**
- Đà Lạt: 4 người, sắp đi.
- **Lớp IE106 đi Hội An**: 14 người, chia Phòng 1–3 và Xe 1–2, dùng để xem cách app thích nghi với nhóm đông.
- Sa Pa: đã đi, đã tất toán.

**Nhắc giờ xuất phát:**
- App gửi thông báo cục bộ 30 phút trước mỗi điểm dừng, tự lên lịch lại khi lịch trình đổi.
- Thông báo cục bộ chạy được trong Expo Go. Thông báo đẩy từ máy chủ thì cần bản build riêng.
- Muốn thử ngay, vào **Hồ sơ → Gửi thử thông báo**.

## Cấu trúc code

| Thư mục | Nội dung |
|---|---|
| `src/app/` | Màn hình (Expo Router) |
| `src/theme/` | Token: màu, chữ, khoảng cách, bo góc, độ nổi. **Màn hình chỉ dùng token, không gõ mã màu hay cỡ chữ trực tiếp.** |
| `src/components/` | Thành phần dùng chung: Button, IconButton, Chip, OptionRow, TextField, Stepper, SwitchRow, QR, Sheet, AppHeader, TabBar, Dock, thẻ… |
| `src/features/itinerary/smart.ts` | Thời gian di chuyển, giờ mở cửa, mức độ kín, Tự xếp lịch, gợi ý khung giờ, dời khi trễ, đổi thứ tự, tạo lịch gợi ý |
| `src/features/budget/` | Tất toán (chia đều hoặc theo phần) và sheet Thêm khoản chi |
| `src/features/trip/` | Vai trò, chế độ một mình/nhóm đông, đồng hồ và giai đoạn, thẻ mời |
| `src/data/` | Kiểu dữ liệu, 29 địa điểm thật (Đà Lạt, Hội An, Sa Pa), dữ liệu mẫu 2 chuyến |
| `src/lib/dates.ts` | Ngày tháng, đồng hồ giả lập, giai đoạn chuyến đi |
| `src/store/` | Trạng thái (zustand), lưu trong máy, có hoàn tác và nhật ký hoạt động |

## Quy tắc thiết kế (bắt buộc với mọi màn mới)

- Mỗi màn hình tối đa 3 màu: Mực 60%, Cobalt 30%, Nắng 10%.
- Mỗi màn hình **chỉ 1 nút CTA màu Nắng**, đặt ở `Dock` (vùng ngón cái).
- Đỏ và xanh lá chỉ dùng cho trạng thái hệ thống.
- Một font Nunito. Chữ thân 16, nhỏ nhất 12.
- Vùng chạm ≥ 48, cách nhau ≥ 8. Khoảng cách theo lưới 8.
- Mọi phần tử bấm được có `accessibilityLabel`.
- Thêm cặp màu chữ/nền mới thì khai báo vào `TEXT_PAIRS` trong `src/theme`. Test sẽ tự kiểm tra tương phản.

## Lưu ý SDK

Khi Expo Go trên kho ứng dụng chuyển sang SDK 58, nâng cấp bằng:

```bash
npx expo install expo@^58 --fix
```

Sau đó chạy lại toàn bộ các lệnh kiểm tra ở trên.
