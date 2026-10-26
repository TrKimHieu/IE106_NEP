# Nếp

Đồ án môn IE106. Ứng dụng mobile lập lịch trình trong ngày theo dòng thời gian, chạy trên iOS và Android.

## Tính năng

| Màn hình | Chức năng |
|---|---|
| Lịch trình | Dòng thời gian theo ngày, vạch giờ hiện tại, khoảng trống giữa các task, đánh dấu xong. Vuốt task sang phải để đánh dấu xong, sang trái để xóa; nhấn giữ rồi kéo để đổi giờ. Mỗi thao tác có thông báo kèm nút Hoàn tác. Vuốt dải tuần để đổi tuần, chọn ngày trên lịch tháng. Nút chuyển Ngày / Tuần / Tháng: xem tuần liệt kê 7 ngày kèm biểu đồ số giờ đã lên lịch; xem tháng là lưới ngày có chấm màu theo task, chọn một ngày để xem việc của ngày đó. Ở cả hai chế độ đều đánh dấu xong được, nhấn vào ngày để mở dòng thời gian. |
| Tập trung | Mở từ task đang diễn ra hoặc từ chi tiết task. Đếm ngược đến giờ kết thúc, tạm dừng / tiếp tục, thêm 5 phút, tích việc con, đánh dấu xong. |
| Tạo / sửa task | Tên, icon (tự gợi ý theo tên), giờ bắt đầu, thời lượng, màu. Lặp hằng ngày, việc con và ghi chú nằm trong phần mở rộng. |
| Inbox | Việc chưa có giờ. Xếp vào lịch khi cần. |
| Tổng quan | Tiến độ hôm nay, việc tiếp theo, tổng thời gian đã lên lịch, số ngày liên tục có việc xong, biểu đồ việc đã xong trong tuần. |
| Tìm kiếm | Tìm theo tên, ghi chú, việc con, không cần gõ dấu. Lọc: Hôm nay, Sắp tới, Đã qua, Inbox, Đã xong. |
| Hồ sơ | Ảnh đại diện, tên, giờ thức dậy và đi ngủ, nhắc nhở, giao diện Sáng / Tối / Tự động, màu nhấn, bố cục lịch trình. |

Lần mở đầu tiên có 3 bước thiết lập: giờ thức dậy, giờ đi ngủ, nhắc nhở.

Khi đánh dấu xong việc cuối cùng trong ngày, ứng dụng hiện màn hình chúc mừng.

## Công nghệ

- Expo SDK 58, React Native 0.88, TypeScript
- Expo Router (điều hướng), React Native Reanimated (chuyển động)
- React Native Gesture Handler (vuốt, kéo task), expo-haptics (rung phản hồi)
- AsyncStorage (lưu dữ liệu trên máy), expo-image-picker (ảnh đại diện), react-native-svg (vòng tiến độ)
- Font Be Vietnam Pro và JetBrains Mono

## Cấu trúc thư mục

```
IE106/
├── nep/          mã nguồn ứng dụng (xem nep/README.md)
├── reference/    ảnh chụp giao diện tham khảo dùng khi thiết kế, kèm INDEX.md
└── tools/        capture.ps1: chụp màn hình và cây giao diện từ Android emulator
```

## Chạy thử

```bash
cd nep
npm install
npx expo start
```

- **iPhone:** cài Expo Go, đăng nhập cùng tài khoản Expo với máy tính (`npx expo login`), quét mã QR. Điện thoại và máy tính phải cùng mạng Wi-Fi, hoặc chạy `npx expo start --tunnel`.
- **Android emulator:** bấm `a` trong cửa sổ Expo.

## Kiểm tra mã

```bash
cd nep
npx tsc --noEmit
npx expo lint
```

## Lưu ý về dữ liệu

Đồ án mang tính chất học tập và tham khảo. Dữ liệu trong ứng dụng (các task, lịch trình) là dữ liệu mẫu do nhóm tự đặt. Các quyết định thiết kế hiện dựa trên giả định và phân tích của nhóm; chưa có kết quả khảo sát người dùng.

## Giới hạn hiện tại

- Dữ liệu chỉ lưu trên máy, chưa đồng bộ giữa các thiết bị.
- Tùy chọn nhắc nhở được lưu lại nhưng chưa gửi thông báo thật.
- Chế độ xem dạng web chưa được kiểm thử.
