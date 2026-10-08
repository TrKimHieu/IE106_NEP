# Rong · Đặc tả thiết kế

> Ứng dụng lên kế hoạch du lịch nhóm, đồ án môn IE106 (Thiết kế giao diện người dùng), chủ đề "Quản lý – lập kế hoạch".
> Ngày: 2026-10-08 · Trạng thái: đã triển khai đầy đủ giai đoạn 1 và 2 trong `rong/`, gồm cả nhóm con (phòng, xe) cho nhóm đông và thông báo nhắc giờ xuất phát. Nhắc giờ dùng thông báo cục bộ, chạy được trong Expo Go. Thông báo đẩy từ máy chủ cần backend và bản build riêng, nên nằm ngoài phạm vi.

## 1. Mục tiêu

| | |
|---|---|
| Bối cảnh | Đồ án học kỳ, nhóm 4–5 người. Điểm chấm tập trung vào UI/UX. |
| Sản phẩm nộp | Thiết kế Figma + ứng dụng di động thật (React Native, Expo Go SDK 57). Không có backend. |
| Thành công | Giao diện có nhiều loại màn hình để chấm. Mọi lựa chọn thị giác đều có lý do UX và tuân thủ bộ quy tắc ở mục 6. Có số liệu kiểm thử với người dùng thật. |

**Vấn đề cần giải.** Nhóm bạn sinh viên lên kế hoạch đi chơi nhiều ngày thường gặp hai chuyện:
- Lịch trình phi thực tế: dồn quá nhiều điểm vào một buổi, đi lòng vòng.
- Thông tin rải rác giữa Messenger, Google Maps và ghi chú, nên một người phải gánh toàn bộ việc lên kế hoạch.

**Giá trị cốt lõi là "Lịch trình thông minh".** App biết thời gian di chuyển giữa các điểm và mức độ kín của từng buổi. App cảnh báo khi một buổi quá kín và đề xuất **Tự xếp lịch**: người dùng xem trước thay đổi rồi mới áp dụng, và có thể hoàn tác.

## 2. Người dùng

- **Minh Anh, 21 tuổi, trưởng đoàn.** Hay đứng ra lên kế hoạch và mệt vì phải tự làm hết. Cần lịch trình hợp lý và kéo được cả nhóm cùng tham gia.
- **Khoa, 20 tuổi, thành viên thụ động.** Chỉ cần biết "mai mấy giờ, đi đâu, đóng bao nhiêu", với ít thao tác nhất.

**Kịch bản dữ liệu dùng chung** cho demo, kiểm thử và mọi màn hình: chuyến **Đà Lạt 3N2Đ, 12–14/12, 4 người** (Minh Anh, Khoa, Linh, Tú), dùng địa điểm và toạ độ thật.

## 3. Phạm vi

### Giai đoạn 1 (xây trong đợt này, tương đương bản demo đã duyệt `prototype/rong-demo.html`)

- Bộ token và thư viện thành phần (mục 6).
- **Trang chủ:** chuyến sắp tới và đã đi. Nút "Tạo chuyến đi" hiển thị nhưng chưa có luồng.
- **Bên trong chuyến đi**, thanh 4 tab:
  - **Lịch trình:**
    - Chọn ngày, chuyển giữa danh sách và bản đồ.
    - Thẻ điểm dừng có thời gian di chuyển giữa các điểm.
    - Thẻ gợi ý ở vùng ngón cái, nút "Để sau" thu thẻ thành một chip.
    - **Tự xếp lịch:** màn so sánh trước/sau, nút Áp dụng, và Hoàn tác trong 5 giây.
    - Chi tiết điểm dừng có nút "Ghi chi phí" và "Chỉ đường" (mở Google Maps hoặc Apple Maps).
  - **Khám phá:**
    - Tìm kiếm và lọc theo loại.
    - Lưu "Muốn đi".
    - Chi tiết địa điểm, nút **Thêm vào lịch**: chọn ngày và khung giờ gợi ý.
  - **Quỹ nhóm:**
    - Tổng quan ngân sách, danh sách ai nợ ai (đã tối giản số lần chuyển tiền), nút Đã trả.
    - Chi tiêu theo hạng mục và danh sách khoản chi.
    - **Thêm khoản chi 3 bước:** số tiền, ai trả, chia cho ai.
  - **Nhóm:** phân công việc (đánh dấu xong, có hoàn tác), danh sách thành viên, **Giao việc mới** có kiểm tra lỗi nhập.
- Dữ liệu lưu trong máy (giữ nguyên sau khi tắt app), có nút đặt lại dữ liệu mẫu.

### Giai đoạn 2 (nhóm làm tiếp trên nền giai đoạn 1)

- Onboarding 1 trang.
- Tạo chuyến 4 bước.
- Tham gia qua link không cần đăng ký.
- Chế độ **Hôm nay** khi đang đi.
- Bình chọn địa điểm.
- Tổng kết chuyến.
- Hồ sơ và cài đặt.
- Thích nghi theo số người (mục 4).

### Ngoài phạm vi

Backend, đăng nhập thật, đồng bộ nhiều máy, thanh toán, chat thời gian thực, dark mode.

## 4. Kiến trúc thông tin

**Hai tầng:**
1. Tầng ngoài: Trang chủ "Chuyến đi của tôi".
2. Bên trong một chuyến đi: thanh tab cố định **Lịch trình · Khám phá · Quỹ nhóm · Nhóm**.

App sâu tối đa 2 tầng. Thao tác phụ mở bằng **bottom sheet**, không mở trang mới.

**Thích nghi (giai đoạn 2)**

| | Một mình | 2–10 người | 10+ người |
|---|---|---|---|
| Tab 3 | Chi tiêu | Quỹ nhóm | Quỹ nhóm + nhóm con |
| Tab 4 | Chuẩn bị | Nhóm | Nhóm + trưởng/phó đoàn |
| Thêm khoản chi | 1 bước | 3 bước | 3 bước + chọn theo nhóm con |

Theo giai đoạn chuyến đi, app mặc định mở: Lịch trình (trước chuyến), Hôm nay (đang đi), Tổng kết (sau chuyến).
Theo vai trò: trưởng đoàn được áp dụng gợi ý. Thành viên chỉ "Đề xuất với trưởng đoàn".

**Chia màn hình cho 5 người**

| Người | Module |
|---|---|
| 1 | Khởi đầu & tạo chuyến |
| 2 | Lịch trình thông minh (lõi) |
| 3 | Khám phá & bình chọn |
| 4 | Quỹ nhóm |
| 5 | Nhóm & chuẩn bị |

Chi tiết từng màn ở bản sơ đồ đã duyệt (Phần 2).

## 5. Luồng chính và số đo thành công

| # | Luồng | Đo |
|---|---|---|
| 3 | **Tối ưu một ngày quá kín (lõi)**: thẻ gợi ý → Tự xếp lịch → so sánh → Áp dụng → Hoàn tác | ≥ 90% hoàn thành không cần hỏi · ≤ 3 chạm · ≤ 20 giây |
| 4 | Khám phá → Thêm vào lịch → chọn khung giờ gợi ý | ≤ 4 chạm |
| 5 | Thêm khoản chi chia đều → Tất toán | ≤ 15 giây |
| 7 | Giao việc mới | ≤ 4 chạm |
| 1, 2, 6 | Tạo chuyến, Tham gia qua link, Hôm nay | Giai đoạn 2 |

Trường hợp biên phải có giao diện riêng:
- Không có phương án tốt hơn → không hiện thẻ gợi ý.
- Ngày không còn khung trống → banner lỗi kèm đề nghị chọn ngày khác.
- Khoản nợ bằng 0 → banner "Đã tất toán".
- Danh sách rỗng → trạng thái trống có hướng dẫn.
- Lỗi nhập liệu → viền, biểu tượng và chữ cùng báo lỗi.

## 6. Hệ thiết kế

### 6.1 Bộ quy tắc bắt buộc

1. **Màu:**
   - Tối đa 3 màu trên một màn hình, theo tỉ lệ 60-30-10.
   - Chữ thường có tương phản ≥ 4.5 : 1.
   - Đỏ, cam, xanh lá chỉ dùng cho trạng thái hệ thống.
2. **Chữ:**
   - 1 font (Nunito).
   - Chữ thân 16, nhỏ nhất 12.
   - Khoảng cách dòng 130–150%.
3. **Kích thước:**
   - Vùng chạm ≥ 48×48, các vùng chạm cách nhau ≥ 8.
   - Khoảng cách theo lưới 8pt.
   - Không đặt vùng chạm trong safe area.
4. **Bố cục:**
   - Mỗi màn hình có 1 hành động chính, đặt ở vùng ngón cái (nửa dưới màn hình).
   - Quy trình phức tạp chia thành nhiều bước.
   - Mọi lần chạm đều có phản hồi tức thì: đổi nền, thu nhỏ nhẹ, rung nhẹ (haptics), trạng thái đang xử lý.

### 6.2 Token

**Màu**

| Vai trò | Token | Dùng cho |
|---|---|---|
| 60% Trung tính | `ink.50 #F5F6FC` nền · `#FFFFFF` thẻ · `ink.900 #1B1F3B` chữ chính · `ink.600 #565D7E` chữ phụ và placeholder · `ink.400 #9AA0BF` **chỉ** cho trạng thái vô hiệu · `ink.100/200/300` viền và nền nhẹ | |
| 30% Cobalt | `500 #3D5AFE` · `600 #2E46E0` · `700 #2437B3` · `50 #EEF1FF` · `100 #DDE3FF` | Đầu trang, thanh tab, mục đang chọn, bản đồ, dữ liệu |
| 10% Nắng | `400 #FFC93C` · `500 #F2B415` (nhấn) · `100 #FFF3CC` + `800 #7A5600` (nhãn) | **Chỉ** nút CTA và nhãn "cần chú ý" |
| Trạng thái | Thành công `100 #D9F5E6 / 700 #0B6E43` · Lỗi `100 #FFE1E6 / 500 #E5384F / 700 #A21C30` | Chỉ trong banner, thông báo nổi, huy hiệu; luôn kèm biểu tượng và chữ |

Không có màu riêng cho từng danh mục địa điểm. Danh mục được phân biệt bằng biểu tượng.

**Chữ** (Nunito; cỡ / khoảng cách dòng / độ đậm)

| Kiểu | Thông số |
|---|---|
| Display | 28/40/800 |
| Title | 20/28/800 |
| Head | 18/24/800 |
| Body | 16/24/600 |
| Label | 14/20/700 |
| Caption | 12/16/600 |

**Khoảng cách và hình khối**

| Thuộc tính | Giá trị |
|---|---|
| Khoảng cách | 8 · 16 · 24 · 32 |
| Bo góc | 8 (ảnh nhỏ, nhãn) · 12 (nút, ô nhập, chip) · 16 (thẻ) · 24 (sheet, đầu trang, thanh tab) |
| Độ nổi | Chỉ 2 mức: thẻ (y8, blur16, 6%) và sheet/thẻ nổi (y16, blur40, 16%) |
| Chuyển động | 80ms nhấn · 200ms đổi trạng thái · 300ms sheet. Tắt khi hệ điều hành bật "Giảm chuyển động". |

### 6.3 Thành phần dùng chung

| Thành phần | Mô tả |
|---|---|
| Nút | `Button` (CTA, Phụ, Nhẹ, Nguy hiểm; trạng thái mặc định, nhấn, vô hiệu, đang xử lý) và `IconButton` 48×48, bắt buộc có nhãn trợ năng |
| Chọn lựa | `Chip`, `DayChip`, `OptionRow` (dạng radio hoặc checkbox) |
| Nhập liệu | `TextField` (nhãn ngoài ô, trạng thái lỗi), `SearchField` |
| Thẻ | `StopCard`, `PlaceCard`, `TripCard`, `ListRow` |
| Phản hồi | `SuggestionCard` (vòng phần trăm), `Toast` (có Hoàn tác), `Banner`, `EmptyState`, `Tag` |
| Khung | `AppHeader`, `TabBar`, `Sheet`, `StepBar`, `Dock` (vùng CTA cố định phía trên thanh tab) |

## 7. Kỹ thuật

| | |
|---|---|
| Nền tảng | **Expo SDK 57** (React Native 0.86, React 19.2), TypeScript, chạy bằng **Expo Go** |
| Điều hướng | Expo Router: `app/index.tsx` là trang chủ, `app/trip/(tabs)/…` là 4 tab |
| Thư viện, chỉ dùng loại có sẵn trong Expo Go | `react-native-safe-area-context`, `react-native-svg` + `lucide-react-native`, `@expo-google-fonts/nunito`, `expo-image`, `expo-haptics`, `react-native-maps` (lớp nền xám trung tính qua `UrlTile` để giữ quy tắc 3 màu), `@react-native-async-storage/async-storage`, `react-native-reanimated` |
| Trạng thái | `zustand` + `persist` lưu vào AsyncStorage. Hành động có hoàn tác lưu ảnh chụp trạng thái trước đó. |
| Sheet | Tự viết bằng `Modal` + Reanimated, không phụ thuộc thư viện sheet bên ngoài |

**Cấu trúc thư mục**

```
app/                    màn hình (Expo Router)
src/theme/              token: colors, type, spacing, radius, elevation, motion
src/components/         thành phần dùng chung (mục 6.3)
src/features/itinerary/ travel.ts, analyze.ts, optimize.ts, slots.ts  ← logic lõi, thuần TypeScript
src/features/budget/    settle.ts
src/data/seed.ts        dữ liệu Đà Lạt
src/store/              zustand store
```

**Logic lõi.** Giữ đúng thuật toán đã kiểm chứng trong bản demo:

- **Thời gian di chuyển:**
  - Lấy khoảng cách đường chim bay giữa hai toạ độ, nhân hệ số đường đi 1,4.
  - Tính theo xe máy khoảng 30 km/h, cộng thêm 5 phút gửi xe.
- **Mức độ kín:**
  - Một ngày chia thành 3 buổi: Sáng 07:30–12:00, Chiều 14:00–18:00, Tối 18:00–22:00.
  - Mức độ kín của mỗi buổi = (thời gian ở các điểm + thời gian di chuyển) / độ dài buổi.
  - Ngưỡng cảnh báo là **80%**.
- **Tự xếp lịch:**
  - Chọn ra buổi kín nhất.
  - Dời điểm có chặng đến xa nhất sang khung trống đầu tiên của buổi ít kín nhất, làm tròn 15 phút, tránh giờ nghỉ trưa 12:00–14:00.
  - Chỉ đề xuất khi mọi buổi sau khi dời đều ≤ 80% và không có điểm nào bị trễ giờ.
- **Gợi ý khung giờ:** tối đa 3 khung, xếp theo mức độ kín sau khi thêm điểm, từ thấp đến cao.
- **Tất toán:**
  - Tính số dư của mỗi người: đã trả − phần phải chịu.
  - Ghép người nợ nhiều nhất với người được nợ nhiều nhất (tham lam), để ra ít lần chuyển tiền nhất.

**Bảo đảm tuân thủ quy tắc trong code**

- Màn hình chỉ dùng thành phần dùng chung và token. Không viết mã màu hay cỡ chữ trực tiếp trong màn hình.
- `Button`, `IconButton`, `Chip`, `OptionRow` tự áp kích thước tối thiểu 48.
- Mọi phần tử bấm được có `accessibilityRole` và `accessibilityLabel`.

## 8. Kiểm thử

- **Test tự động** (jest-expo):
  - `travel`, `analyze`, `optimize`, `slots`, `settle`, kiểm tra với các con số đã đo trong demo. Ví dụ: Ngày 1 buổi sáng 85% → 34%, dời Đồi chè Cầu Đất sang 14:00. Dữ liệu mẫu cho đúng 2 khoản tất toán.
  - Test tương phản: mọi cặp màu chữ/nền khai báo trong token phải ≥ 4.5 : 1.
- **Chạy thử trên máy thật:** Expo Go trên Android và iOS. Đi qua 4 luồng ở mục 5 trên màn hình nhỏ (360×640) và lớn (430×932).
- **Kiểm thử với người dùng:** 2 vòng (prototype Figma, rồi app thật), mỗi luồng 5 người. Đo tỉ lệ hoàn thành, thời gian, lỗi, SEQ, SUS. Người tham gia dùng **điện thoại của nhóm** (xem rủi ro R2).

## 9. Rủi ro

| | Rủi ro | Cách xử lý |
|---|---|---|
| R1 | SDK 58 sắp ra bản chính thức. Expo Go trên kho ứng dụng sẽ bỏ SDK 57. | Viết đúng SDK 57 như yêu cầu, chỉ dùng thư viện có trong Expo Go. Khi kho chuyển sang SDK 58, nâng cấp bằng `npx expo install expo@^58 --fix` (Expo cam kết SDK 57→58 ít thay đổi phá vỡ). Android vẫn cài được Expo Go bản cũ qua Expo CLI. |
| R2 | Expo Go trên iOS yêu cầu đăng nhập cùng tài khoản Expo với máy chạy dự án. | Kiểm thử trên điện thoại của nhóm đã đăng nhập sẵn, không dùng máy người tham gia. |
| R3 | Lớp bản đồ `UrlTile` (Esri) cần mạng và có thể hiển thị khác nhau giữa Android và iOS. | Nếu không tải được, dùng bản đồ mặc định ở chế độ "muted" và giữ tuyến đường màu Cobalt. |
| R4 | Thành viên chưa quen React Native. | Thư viện thành phần và token dựng sẵn ở giai đoạn 1 làm khuôn mẫu cho giai đoạn 2. |
