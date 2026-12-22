/**
 * Five stops, one per part of the app. Everything smaller (dates, tags, search, packs)
 * explains itself on its own screen, so the tour stays short enough to finish.
 */
export const STEPS = [
  { screen: '/', target: 'calendar.sample', title: 'Lịch trình', text: 'Việc trong ngày nằm ở đây. Chạm tên để xem chi tiết, chạm ô tròn khi làm xong.' },
  { screen: '/', target: 'tab.add', title: 'Thêm việc', text: 'Chạm nút này để tạo việc mới. Chưa biết làm ngày nào thì chọn Hộp chờ, xếp lịch sau.' },
  { screen: '/dashboard', target: 'dashboard.hero', title: 'Tổng quan', text: 'Xem hôm nay còn bao nhiêu việc và tuần này bạn làm được những gì.' },
  { screen: '/explore', target: 'explore.tabs', title: 'Khám phá', text: 'Gói nếp là lịch có sẵn để làm theo mỗi ngày. Bảng tin là nơi chia sẻ với mọi người.' },
  { screen: '/profile', target: 'profile.guide', title: 'Hồ sơ', text: 'Đổi giao diện, nhãn và giờ nhắc ở màn này. Muốn xem lại, chạm Hướng dẫn sử dụng.' },
] as const;

export type TourTargetId = (typeof STEPS)[number]['target'];
export type TourOrigin = 'profile' | 'onboarding';
export type TourRun = { index: number; origin: TourOrigin };

/** One step on or back. Null past the last step: the tour is over. The first step has nothing before it. */
export function moveTour(run: TourRun, by: 1 | -1): TourRun | null {
  const index = Math.max(0, run.index + by);
  return index < STEPS.length ? { ...run, index } : null;
}
