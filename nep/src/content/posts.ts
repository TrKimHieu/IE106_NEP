import type { Post } from '../store/types';

/** Sample community posts so Bảng tin is not empty in the demo. Authors are made up. */
export const SAMPLE_POSTS: Post[] = [
  { id: 's1', author: 'Minh Anh', at: '2 giờ trước', text: 'Xong gói "Tiếng Anh 15 phút mỗi ngày"! 30 ngày không bỏ buổi nào, giờ nghe podcast BBC đã hiểu được khá nhiều.', card: { title: 'Hoàn thành gói nếp', lines: ['Tiếng Anh 15 phút mỗi ngày', '30/30 ngày', 'Chuỗi dài nhất: 30 ngày'] } },
  { id: 's2', author: 'Quốc Bảo', at: '5 giờ trước', text: 'Mẹo nhỏ: đặt việc khó nhất vào khung giờ ngay sau khi thức dậy, trước khi mở điện thoại.' },
  { id: 's3', author: 'Thu Trang', at: 'Hôm qua', text: 'Tuần này học nhiều hơn tuần trước 45%, chủ yếu nhờ bỏ lướt mạng buổi tối.', card: { title: 'Tổng kết tuần', lines: ['Học 6g 30p · +45%', 'Tập luyện 2g · +10%', '18 việc xong'] } },
  { id: 's4', author: 'Hoàng Long', at: 'Hôm qua', text: 'Ai đang theo gói "Lập trình căn bản" không? Mình đang ở ngày 12, bài freeCodeCamp phần CSS hơi khó.' },
  { id: 's5', author: 'Ngọc Hân', at: '2 ngày trước', text: 'Đọc xong "Atomic Habits" nhờ 20 trang mỗi tối. Câu mình thích nhất: thay đổi 1% mỗi ngày.' },
  { id: 's6', author: 'Đức Huy', at: '3 ngày trước', text: 'Chạy bộ xen kẽ tuần thứ 3. Lần đầu chạy liền được 10 phút!', card: { title: 'Chuỗi ngày', lines: ['Chạy bộ cho người mới', 'Chuỗi 9 buổi', 'Ngày 17/28'] } },
  { id: 's7', author: 'Phương Linh', at: '4 ngày trước', text: 'Gói "Ngủ sớm, bớt điện thoại" giúp mình dậy sớm hơn hẳn. Khuyên mọi người thử 14 ngày.' },
  { id: 's8', author: 'Tuấn Kiệt', at: '1 tuần trước', text: 'Tháng này tập luyện ít hơn tháng trước vì mùa thi. Tháng sau quay lại!', card: { title: 'Tổng kết tháng', lines: ['Học 32g · +60%', 'Tập luyện 4g · −50%', 'Ngày tốt nhất: T.Ba'] } },
];
