# Mã nguồn Nếp

Nếp chạy trên Expo SDK 58, React Native 0.88 và TypeScript. Xem [tổng quan dự án](../README.md) và [quy ước Expo](AGENTS.md).

## Phát triển

| Lệnh chạy từ `nep/` | Mục đích |
|---|---|
| `npm ci` | Cài đúng phiên bản trong lockfile |
| `npm start` | Mở Metro |
| `npm run web` | Chạy bản web |
| `npm run android` | Biên dịch và chạy trên thiết bị hoặc giả lập Android có SDK |
| `npm run ios` | Biên dịch và chạy trên macOS có Xcode |
| `npm run lint` và `npx tsc --noEmit` | Kiểm tra lint và kiểu dữ liệu |
| `npm test` | Chạy unit test TypeScript |
| `npx tsx --test tests/*.test.cjs` | Chạy bộ kiểm thử bổ sung |

Cài thư viện Expo bằng `npx expo install <gói>`.

## Build và nhận diện

Icon hệ thống, adaptive icon Android, favicon và splash dùng PNG tại [assets/brand/app/](assets/brand/app/), khai báo trong [app.json](app.json). Logo xuất ngoài ứng dụng nằm tại [assets/brand/logo/](assets/brand/logo/). Thành phần logo và mascot vẽ bằng vector trong [src/components/mascot/](src/components/mascot/).

Expo sinh thư mục `android/` và `ios/` từ cấu hình. Khi đổi nhận diện, nếu thư mục native đã được sinh, sao lưu tùy chỉnh cục bộ rồi sinh lại bằng `npx expo prebuild --clean --platform android` hoặc lệnh tương ứng với `ios`. Để kiểm tra launcher và splash, cài bản preview mới. Có thể tạo APK nội bộ bằng `npx eas-cli@latest build --platform android --profile preview`.

## Cấu trúc

- `src/app/` chứa route. `(tabs)/` có bốn tab `dashboard`, `index`, `explore`, `profile`. `/search`, `/task`, `/focus`, `/pack/[id]` và `/guide` là các màn hoặc điểm vào riêng.
- `src/components/` chứa UI dùng chung. `tour/` điều phối tour thực hành, `task-editor/` chứa bộ chọn của form và `mascot/` chứa Hạt Nếp.
- `src/lib/` chứa lịch, thông báo, thống kê và theme. `src/store/` quản lý state, seed và AsyncStorage. `src/content/` chứa Gói nếp và bài mẫu.
- Dùng `Txt`, `useTheme()` và `makeStyles()` để giữ chung kiểu chữ và giao diện sáng/tối. Dùng `Icon` cho biểu tượng và `Selection` cho nền trạng thái chọn.
