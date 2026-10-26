# Nếp: mã nguồn

Ứng dụng Expo (SDK 58, React Native 0.88, TypeScript). Tổng quan dự án và tính năng: [../README.md](../README.md).

## Lệnh

```bash
npm install          # cài thư viện
npx expo start       # chạy dev server, mở bằng Expo Go
npx tsc --noEmit     # kiểm tra kiểu
npx expo lint        # kiểm tra lint
npx expo install <gói>   # thêm thư viện đúng phiên bản SDK
```

## Cấu trúc `src/`

```
src/
├── app/                    màn hình (Expo Router: mỗi file là một route)
│   ├── _layout.tsx         nạp font, theme, giữ splash tới khi dữ liệu sẵn sàng
│   ├── (tabs)/
│   │   ├── _layout.tsx     4 tab + nút Thêm, chuyển tới thiết lập lần đầu nếu cần
│   │   ├── dashboard.tsx   Tổng quan
│   │   ├── index.tsx       Lịch trình
│   │   ├── search.tsx      Tìm kiếm
│   │   └── profile.tsx     Hồ sơ
│   ├── task.tsx            tạo / sửa / xếp lịch task (modal)
│   ├── focus.tsx           chế độ tập trung: đếm ngược cho một task
│   ├── onboarding.tsx      thiết lập lần đầu
│   └── customization.tsx   màu nhấn, bố cục lịch trình
├── components/
│   ├── ui.tsx              Txt (thang chữ), Button, Sheet, CheckCircle, IconBubble, Selection
│   ├── TabBar.tsx          thanh điều hướng
│   ├── Timeline.tsx        dòng thời gian trong ngày; vuốt xong / xóa, nhấn giữ kéo đổi giờ
│   ├── Feedback.tsx        thông báo Hoàn tác, màn hình chúc mừng, useTaskActions()
│   ├── WeekStrip.tsx       dải tuần vuốt ngang
│   ├── Agenda.tsx          xem theo tuần (WeekView) và theo tháng (MonthView)
│   ├── TimeWheel.tsx       bánh xe chọn giờ (bước 5 phút)
│   ├── TaskSheet.tsx       chi tiết task
│   ├── WeekChart.tsx, ProgressRing.tsx, MonthCalendar.tsx, IconPicker.tsx, Avatar.tsx
│   └── Icon.tsx            bảng icon: SF Symbols (iOS), Material Symbols (Android, web)
├── lib/
│   ├── theme.ts            bảng màu sáng/tối, font, bo góc, useTheme(), makeStyles()
│   ├── palette.ts          màu nhấn, màu task
│   ├── motion.ts           rung phản hồi, tắt hiệu ứng xuất hiện trên web
│   └── time.ts             ngày (YYYY-MM-DD), phút trong ngày, định dạng giờ
└── store/
    ├── index.tsx           state + AsyncStorage, chuyển đổi dữ liệu cũ khi tải
    ├── seed.ts             dữ liệu mẫu (luôn tính theo ngày hiện tại)
    └── types.ts            Task, Settings
```

## Quy ước giao diện

- Màu lấy từ `useTheme()`; style viết bằng `makeStyles((t) => ({ ... }))` để tự đổi theo Sáng/Tối.
- Chữ dùng `<Txt v="...">` với các cỡ: `display`, `h1`, `h2`, `title`, `label`, `body`, `sub`, `caption`, `mono`, `number`.
- Bo góc: thẻ 22, nút và ô nhập 14, chip và vòng tròn bo tròn hoàn toàn (`R` trong `theme.ts`).
- Màu nhấn dùng làm nền; khi dùng làm chữ hoặc nét mảnh thì lấy `accentText` / `accentStrong` (đã đảm bảo tương phản).
- Nền được chọn (tab, ngày, chip) dùng `<Selection>` thay vì đổi `backgroundColor`: Android (kiến trúc mới) làm mất bo góc khi đổi màu nền của view có sẵn.
- Vùng chạm tối thiểu 48dp.
