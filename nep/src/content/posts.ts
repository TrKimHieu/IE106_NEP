import type { Post } from '../store/types';

/** Sample community posts so Bảng tin is not empty in the demo. Authors are made up. */
export const SAMPLE_POSTS: Post[] = [
  { id: 's1', author: 'Minh Anh', at: '2 giờ trước', text: 'Xong gói "Tiếng Anh 15 phút mỗi ngày"! 30 ngày không bỏ buổi nào, giờ nghe podcast BBC đã hiểu được khá nhiều.', card: { title: 'Hoàn thành gói nếp', lines: ['Tiếng Anh 15 phút mỗi ngày', '30/30 ngày', 'Chuỗi dài nhất: 30 ngày'] }, likes: 38, comments: [{ id: 's1c1', at: '1 giờ trước', author: 'Quốc Bảo', text: 'Đỉnh quá! Mình cũng đang theo gói này.' }, { id: 's1c2', at: '45 phút trước', author: 'Thu Trang', text: 'Bí quyết giữ chuỗi 30 ngày là gì vậy bạn?' }], packId: 'english-15' },
  { id: 's2', author: 'Quốc Bảo', at: '5 giờ trước', text: 'Mẹo nhỏ: đặt việc khó nhất vào khung giờ ngay sau khi thức dậy, trước khi mở điện thoại.', likes: 21, comments: [{ id: 's2c1', at: '3 giờ trước', author: 'Ngọc Hân', text: 'Thử rồi, hiệu quả thật.' }] },
  { id: 's3', author: 'Thu Trang', at: 'Hôm qua', text: 'Tuần này học nhiều hơn tuần trước 45%, chủ yếu nhờ bỏ lướt mạng buổi tối.', card: { title: 'Tổng kết tuần', lines: ['Học 6 giờ 30 phút · +45%', 'Tập luyện 2 giờ · +10%', '18 việc xong'] }, likes: 15 },
  { id: 's4', author: 'Hoàng Long', at: 'Hôm qua', text: 'Ai đang theo gói "Lập trình căn bản" không? Mình đang ở ngày 12, bài freeCodeCamp phần CSS hơi khó.', likes: 9, comments: [{ id: 's4c1', at: 'Hôm qua', author: 'Đức Huy', text: 'Mình ở ngày 5, cùng cố nhé!' }], packId: 'code-basics' },
  { id: 's5', author: 'Ngọc Hân', at: '2 ngày trước', text: 'Đọc xong "Atomic Habits" nhờ 20 trang mỗi tối. Câu mình thích nhất: thay đổi 1% mỗi ngày.', likes: 27, packId: 'read-month' },
  { id: 's6', author: 'Đức Huy', at: '3 ngày trước', text: 'Chạy bộ xen kẽ tuần thứ 3. Lần đầu chạy liền được 10 phút!', card: { title: 'Chuỗi ngày', lines: ['Chạy bộ cho người mới', 'Chuỗi 9 buổi', 'Ngày 17/28'] }, likes: 12 },
  { id: 's7', author: 'Phương Linh', at: '4 ngày trước', text: 'Gói "Ngủ sớm, bớt điện thoại" giúp mình dậy sớm hơn hẳn. Khuyên mọi người thử 14 ngày.', likes: 18, comments: [{ id: 's7c1', at: '3 ngày trước', author: 'Minh Anh', text: 'Để mình thử từ tối nay.' }], packId: 'sleep-early' },
  { id: 's8', author: 'Tuấn Kiệt', at: '1 tuần trước', text: 'Tháng này tập luyện ít hơn tháng trước vì mùa thi. Tháng sau quay lại!', card: { title: 'Tổng kết tháng', lines: ['Học 32 giờ · +60%', 'Tập luyện 4 giờ · −50%', 'Ngày tốt nhất: T.Ba'] }, likes: 4 },
];
