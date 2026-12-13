# Nếp

![Logo Hạt Nếp A2](nep/assets/brand/logo/logo-horizontal-color.png)

Nếp là ứng dụng lập lịch và xây thói quen cho đồ án IE106. Mã nguồn dùng Expo SDK 58, React Native 0.88, TypeScript và Expo Router.

- **Tổng quan** hiển thị tiến độ hôm nay, việc cần xử lý và thống kê tuần, tháng.
- **Lịch trình** có chế độ Ngày, Tuần và Tháng. Nút Thêm mở form việc, kính lúp mở Tìm kiếm.
- **Khám phá** có Gói nếp để xem trước và thêm lịch thói quen, cùng Bảng tin lưu trên máy.
- **Hồ sơ** có thành tựu, cài đặt và lối mở lại tour thực hành do mascot dẫn.

Người dùng mới thiết lập giờ thức, giờ ngủ và nhắc nhở trước khi vào tour. Việc thực hành dùng lịch riêng trong bộ nhớ. Lịch thường và tùy chọn được lưu bằng AsyncStorage. Tài khoản, Bảng tin và Nếp AI dùng dữ liệu mô phỏng hoặc cục bộ. Nhắc nhở là thông báo cục bộ trên thiết bị có cấp quyền.

## Chạy và kiểm tra

Chạy từ thư mục `nep/`.

```bash
npm ci
npm run web
npm run lint
npx tsc --noEmit
npm test
```

Xem [hướng dẫn build Android và iOS](nep/README.md) để kiểm tra icon và màn hình khởi động. Bản APK xuất trước khi cập nhật Hạt Nếp A2 vẫn chứa tài nguyên của lần build đó.

## Tài liệu dự án

- [Mục lục tài liệu](docs/README.md)
- [Hướng dẫn đóng góp](AGENTS.md)
- [Bộ nhận diện Hạt Nếp A2](design/mascot-blob/README.md)
