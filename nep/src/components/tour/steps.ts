export const PRACTICE_PACK = 'english-15';

export const STEPS = [
  { screen: '/', target: ['calendar.sample'], read: true, title: 'Một tác vụ trên Lịch trình', text: 'Đây là một việc trong ngày. Chạm tên để xem chi tiết, hoặc dùng ô tích bên trái khi làm xong. Mình sẽ tập trên lịch mẫu.' },
  { screen: '/', target: ['calendar.pickDay'], title: 'Đổi ngày trong tuần', text: 'Chạm một ngày khác trên dải ngang. Dòng thời gian sẽ chuyển sang ngày đó.' },
  { screen: '/', target: ['calendar.today'], title: 'Về hôm nay', text: 'Khi xem ngày khác, nút lịch hiện số ngày hôm nay. Chạm nút đó để quay về.' },
  { screen: '/', target: ['calendar.openPicker'], title: 'Mở lịch để tìm một ngày', text: 'Ở hôm nay, nút ấy mở lịch tháng. Chạm để xem cách nhảy đến một ngày bất kỳ.' },
  { screen: '/', target: ['calendar.pickDate'], title: 'Chọn một ngày trên lịch', text: 'Dùng mũi tên để đổi tháng, hoặc chạm tiêu đề để chọn nhanh tháng và năm. Chọn một ngày khác hôm nay để đóng lịch.' },
  { screen: '/', target: ['calendar.returnFromPicker'], title: 'Quay về tuần hiện tại', text: 'Chạm nút hôm nay để quay lại rồi mình sẽ xem các việc của tuần này.' },
  { screen: '/', target: ['calendar.week'], title: 'Xem cả tuần', text: 'Chạm Tuần để xem tiến độ và danh sách việc của tuần đang chọn.' },
  { screen: '/', target: ['calendar.weekProgress'], read: true, title: 'Tiến độ từng ngày', text: 'Mỗi cột lấy số việc đã xong chia cho tổng việc của chính ngày đó. Cột đầy và có dấu tích nghĩa là đã xong cả ngày.' },
  { screen: '/', target: ['calendar.weekTasks'], read: true, title: 'Các việc trong tuần', text: 'Bên dưới các cột, việc được nhóm theo ngày. Bạn có thể tích xong tại đây hoặc chạm tên ngày để mở dòng thời gian.' },
  { screen: '/', target: ['calendar.month'], title: 'Xem cả tháng', text: 'Chạm Tháng để xem lịch ở phạm vi rộng hơn.' },
  { screen: '/', target: ['calendar.monthGrid'], read: true, title: 'Đọc lịch tháng', text: 'Chấm cho biết ngày có việc, còn dấu tích cho biết ngày đã hoàn thành hết. Chọn một ngày để xem danh sách việc bên dưới.' },
  { screen: '/', target: ['calendar.day'], title: 'Mở lại chế độ Ngày', text: 'Chạm Ngày để quay lại dòng thời gian trước khi tạo việc.' },
  { screen: '/', target: ['tab.add'], title: 'Tạo việc', text: 'Chạm nút Thêm ở giữa thanh điều hướng.' },
  { screen: '/task', target: ['task.name', 'task.next'], title: 'Đặt tên', text: 'Nhập tên việc bất kỳ, rồi chạm Tiếp tục.' },
  { screen: '/task', target: ['task.today'], title: 'Chọn Hôm nay', text: 'Chạm Hôm nay để việc xuất hiện trên lịch hôm nay. Ngày mai là lối tắt khi muốn dời việc sang ngày kế tiếp.' },
  { screen: '/task', target: ['task.openCalendar'], title: 'Chọn ngày khác', text: 'Chạm biểu tượng lịch để đặt việc vào một ngày bất kỳ.' },
  { screen: '/task', target: ['task.pickDate'], title: 'Thử chọn một ngày', text: 'Chọn ngày bất kỳ trên lịch. Dùng mũi tên nếu muốn chuyển sang tháng khác.' },
  { screen: '/task', target: ['task.setTime'], title: 'Đặt giờ bắt đầu', text: 'Chạm Đặt giờ để mở bánh xe chọn giờ và phút.' },
  { screen: '/task', target: ['task.clock'], read: true, title: 'Chọn giờ và phút', text: 'Cuộn từng bánh xe để đổi giờ hoặc phút. Việc có giờ sẽ nằm đúng vị trí trên dòng thời gian. Thử chỉnh rồi chạm Tiếp.' },
  { screen: '/task', target: ['task.inbox'], title: 'Khi chưa biết xếp vào đâu', text: 'Chạm Hộp chờ. Đây là nơi ghi lại việc chưa biết làm ngày nào, để sau này bạn mở và xếp lịch.' },
  { screen: '/task', target: ['task.returnToday'], title: 'Đưa việc ra khỏi Hộp chờ', text: 'Chọn lại Hôm nay. Việc đã có ngày nhưng chưa đặt giờ sẽ nằm trong nhóm Chưa có giờ của ngày đó.' },
  { screen: '/task', target: ['task.duration'], title: 'Ước lượng thời lượng', text: 'Chạm 15p. Thời lượng là số phút bạn dự kiến dùng cho việc, khác với giờ bắt đầu.' },
  { screen: '/task', target: ['task.repeat'], read: true, title: 'Lặp lại và nhắc nhở', text: 'Dùng Lặp lại cho việc làm hằng ngày hoặc theo thứ. Khi có giờ bắt đầu, bạn cũng có thể đặt nhắc trước giờ làm.' },
  { screen: '/task', target: ['task.tags'], read: true, title: 'Nhóm việc bằng nhãn', text: 'Nhãn cho biết việc thuộc nhóm nào. Bạn có thể lọc theo nhãn khi tìm việc và xem thống kê theo nhãn.' },
  { screen: '/task', target: ['task.color'], title: 'Chọn màu', text: 'Chạm một ô màu để việc dễ nhận ra trên lịch. Tên và nhãn vẫn giúp phân biệt các việc có cùng màu.' },
  { screen: '/task', target: ['task.details'], read: true, title: 'Việc con và ghi chú', text: 'Chia việc lớn thành các bước có thể tích riêng. Dùng ghi chú cho thông tin cần đọc lại khi bắt đầu.' },
  { screen: '/task', target: ['task.save'], title: 'Lưu việc thực hành', text: 'Chạm Tạo việc. Việc này chỉ tồn tại trong tour.' },
  { screen: '/', target: ['task.done'], title: 'Đánh dấu hoàn thành', text: 'Chạm ô tích của việc vừa tạo trong mục Chưa có giờ.' },
  { screen: '/', target: ['calendar.search'], title: 'Tìm lại một việc', text: 'Chạm kính lúp để mở Tìm kiếm.' },
  { screen: '/search', target: ['search.input', 'search.result'], title: 'Tìm việc vừa tạo', text: 'Nhập một phần tên việc, rồi chạm kết quả khớp.' },
  { screen: '/search', target: ['search.closeDetail'], title: 'Chi tiết việc', text: 'Ở đây bạn xem được giờ, ghi chú và việc con. Chạm Đóng chi tiết để quay lại.' },
  { screen: '/search', target: ['search.back'], title: 'Quay lại lịch', text: 'Chạm nút quay lại để tiếp tục.' },
  { screen: '/', target: ['tab.dashboard'], title: 'Tổng quan', text: 'Chạm Tổng quan để xem hôm nay còn việc gì.' },
  { screen: '/dashboard', target: ['dashboard.hero'], read: true, title: 'Hôm nay', text: 'Xem số việc đã xong, còn lại bao nhiêu và hành động phù hợp với lịch hôm nay.' },
  { screen: '/dashboard', target: ['tab.explore'], title: 'Khám phá', text: 'Chạm Khám phá để tìm Gói nếp và Bảng tin.' },
  { screen: '/explore', target: ['explore.pack'], title: 'Mở một Gói nếp', text: 'Chạm gói Tiếng Anh 15 phút mỗi ngày để xem lộ trình.' },
  { screen: '/pack/[id]', target: ['pack.preview'], title: 'Xem lịch gợi ý', text: 'Chạm Bắt đầu gói để xem Nếp tìm khung giờ trống.' },
  { screen: '/pack/[id]', target: ['pack.back', 'pack.suggestedTime'], title: 'Kiểm tra trước khi thêm', text: 'Giờ gợi ý có thể chỉnh trước khi xác nhận. Chạm quay lại để xem Bảng tin.' },
  { screen: '/explore', target: ['explore.feed'], title: 'Bảng tin', text: 'Chạm Bảng tin để xem nơi chia sẻ bài viết và Gói nếp.' },
  { screen: '/explore', target: ['tab.profile'], title: 'Hồ sơ', text: 'Chạm Hồ sơ để xem cài đặt và thành tựu.' },
  { screen: '/profile', target: ['profile.badges'], read: true, title: 'Thành tựu', text: 'Xem các mốc đã đạt và tiến độ đến mốc tiếp theo.' },
  { screen: '/profile', target: ['profile.guide'], read: true, title: 'Mở lại hướng dẫn', text: 'Bạn luôn có thể mở lại tour từ Hướng dẫn sử dụng trong Hồ sơ.' },
] as const;

export type TourTargetId = (typeof STEPS)[number]['target'][number];
export type TourOrigin = 'profile' | 'onboarding';
export type TourRun = { index: number; origin: TourOrigin; taskId?: string };

/** Events must belong to the current step; stale and double presses cannot skip ahead. */
export function advanceTour(run: TourRun, event: TourTargetId | 'next', taskId?: string): TourRun {
  const step = STEPS[run.index];
  if (!step || (event === 'next' ? !('read' in step) : 'read' in step || !(step.target as readonly string[]).includes(event))) return run;
  if (event === 'task.name' || event === 'search.input' || event === 'pack.suggestedTime') return run;
  if (event === 'task.save' && !taskId) return run;
  if (event === 'task.done' && (!run.taskId || run.taskId !== taskId)) return run;
  return { ...run, index: run.index + 1, taskId: event === 'task.save' ? taskId : run.taskId };
}
