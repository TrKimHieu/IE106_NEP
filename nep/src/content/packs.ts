import type { IconName } from '../components/Icon';

export type PackTopic = 'Ngoại ngữ' | 'Đọc sách' | 'Khóa học' | 'Sức khỏe';

export type Pack = {
  id: string;
  title: string;
  topic: PackTopic;
  days: number;
  tag: string;
  blurb: string;
  /** Daily items; `weekdays` uses Mon = 0 … Sun = 6, absent = every day. */
  items: { title: string; icon: IconName; duration: number; weekdays?: number[] }[];
  resources: { title: string; kind: 'Sách' | 'Khóa học' | 'Ứng dụng'; note: string; url?: string }[];
};

export const TOPICS: PackTopic[] = ['Ngoại ngữ', 'Đọc sách', 'Khóa học', 'Sức khỏe'];

export const PACKS: Pack[] = [
  {
    id: 'english-15',
    title: 'Tiếng Anh 15 phút mỗi ngày',
    topic: 'Ngoại ngữ',
    days: 30,
    tag: 'Học',
    blurb: 'Mỗi ngày một ít từ vựng và nghe, đủ ngắn để không bỏ cuộc.',
    items: [
      { title: 'Ôn từ vựng tiếng Anh', icon: 'school', duration: 10 },
      { title: 'Nghe podcast tiếng Anh', icon: 'music', duration: 15, weekdays: [0, 2, 4] },
    ],
    resources: [
      { title: 'Duolingo', kind: 'Ứng dụng', note: 'Bài học 5 phút, có chuỗi ngày.', url: 'https://www.duolingo.com' },
      { title: '6 Minute English (BBC)', kind: 'Khóa học', note: 'Podcast ngắn, có lời thoại.', url: 'https://www.bbc.co.uk/learningenglish' },
      { title: 'Anki', kind: 'Ứng dụng', note: 'Thẻ ghi nhớ lặp lại ngắt quãng.', url: 'https://apps.ankiweb.net' },
    ],
  },
  {
    id: 'ielts-speaking',
    title: 'Luyện nói IELTS',
    topic: 'Ngoại ngữ',
    days: 21,
    tag: 'Học',
    blurb: 'Tự nói một chủ đề mỗi ngày và ghi âm lại để nghe.',
    items: [{ title: 'Nói 1 chủ đề IELTS (ghi âm)', icon: 'phone', duration: 20, weekdays: [0, 1, 2, 3, 4] }],
    resources: [
      { title: 'IELTS Liz', kind: 'Khóa học', note: 'Đề nói theo chủ đề, miễn phí.', url: 'https://ieltsliz.com' },
      { title: 'Cambridge IELTS', kind: 'Sách', note: 'Bộ đề thật, luyện theo từng cuốn.' },
    ],
  },
  {
    id: 'read-month',
    title: 'Đọc 1 cuốn sách mỗi tháng',
    topic: 'Đọc sách',
    days: 30,
    tag: 'Học',
    blurb: '20 trang trước khi ngủ. Hết tháng là xong một cuốn.',
    items: [{ title: 'Đọc 20 trang sách', icon: 'book', duration: 25 }],
    resources: [
      { title: 'Atomic Habits – James Clear', kind: 'Sách', note: 'Xây thói quen bằng thay đổi rất nhỏ.' },
      { title: 'Đắc Nhân Tâm – Dale Carnegie', kind: 'Sách', note: 'Kỹ năng giao tiếp kinh điển.' },
      { title: 'Goodreads', kind: 'Ứng dụng', note: 'Ghi lại sách đã đọc và tìm sách mới.', url: 'https://www.goodreads.com' },
    ],
  },
  {
    id: 'learn-how',
    title: 'Học cách học',
    topic: 'Khóa học',
    days: 14,
    tag: 'Học',
    blurb: 'Khóa học nổi tiếng về cách ghi nhớ và tập trung, chia nhỏ theo ngày.',
    items: [{ title: 'Học 1 bài Learning How to Learn', icon: 'laptop', duration: 30, weekdays: [0, 2, 4, 6] }],
    resources: [
      { title: 'Learning How to Learn (Coursera)', kind: 'Khóa học', note: 'Có phụ đề tiếng Việt, học miễn phí.', url: 'https://www.coursera.org/learn/learning-how-to-learn' },
      { title: 'Kỹ thuật Pomodoro', kind: 'Ứng dụng', note: 'Dùng chế độ Tập trung trong Nếp.' },
    ],
  },
  {
    id: 'code-basics',
    title: 'Lập trình căn bản',
    topic: 'Khóa học',
    days: 30,
    tag: 'Học',
    blurb: 'Mỗi ngày một bài nhỏ, cuối tháng làm được trang web đầu tiên.',
    items: [{ title: 'Làm 1 bài lập trình', icon: 'laptop', duration: 45, weekdays: [0, 1, 2, 3, 4] }],
    resources: [
      { title: 'CS50 (Harvard)', kind: 'Khóa học', note: 'Khóa nhập môn miễn phí nổi tiếng nhất.', url: 'https://cs50.harvard.edu/x' },
      { title: 'freeCodeCamp', kind: 'Khóa học', note: 'Bài tập HTML, CSS, JavaScript có chấm tự động.', url: 'https://www.freecodecamp.org' },
    ],
  },
  {
    id: 'run-beginner',
    title: 'Chạy bộ cho người mới',
    topic: 'Sức khỏe',
    days: 28,
    tag: 'Tập luyện',
    blurb: 'Xen kẽ đi bộ và chạy, 3 buổi một tuần, tăng dần đến 20 phút chạy liền.',
    items: [{ title: 'Chạy bộ xen kẽ', icon: 'run', duration: 30, weekdays: [0, 2, 5] }],
    resources: [
      { title: 'Nike Run Club', kind: 'Ứng dụng', note: 'Có bài chạy có hướng dẫn bằng giọng nói.', url: 'https://www.nike.com/nrc-app' },
    ],
  },
  {
    id: 'stretch-morning',
    title: 'Giãn cơ buổi sáng',
    topic: 'Sức khỏe',
    days: 21,
    tag: 'Tập luyện',
    blurb: '10 phút giãn cơ sau khi thức dậy, đỡ đau lưng khi ngồi học lâu.',
    items: [{ title: 'Giãn cơ 10 phút', icon: 'yoga', duration: 10 }],
    resources: [
      { title: 'Yoga With Adriene', kind: 'Khóa học', note: 'Video ngắn trên YouTube cho người mới.', url: 'https://www.youtube.com/@yogawithadriene' },
    ],
  },
  {
    id: 'sleep-early',
    title: 'Ngủ sớm, bớt điện thoại',
    topic: 'Sức khỏe',
    days: 14,
    tag: 'Nghỉ ngơi',
    blurb: 'Cất điện thoại 30 phút trước giờ ngủ và ghi 3 điều tốt trong ngày.',
    items: [{ title: 'Cất điện thoại, viết nhật ký', icon: 'notes', duration: 15 }],
    resources: [{ title: 'Why We Sleep – Matthew Walker', kind: 'Sách', note: 'Vì sao giấc ngủ quan trọng với việc học.' }],
  },
];
