import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';

// iOS uses SF Symbols, Android/web use Material Symbols (expo-symbols, SDK 58).
const MAP = {
  // UI
  plus: ['plus', 'add'],
  close: ['xmark', 'close'],
  check: ['checkmark', 'check'],
  calendar: ['calendar', 'calendar_month'],
  compass: ['safari', 'explore'],
  calendarEdit: ['calendar.badge.plus', 'edit_calendar'],
  trash: ['trash.fill', 'delete'],
  copy: ['doc.on.doc.fill', 'content_copy'],
  checkCircle: ['checkmark.circle.fill', 'check_circle'],
  pencil: ['pencil', 'edit'],
  timer: ['timer', 'timer'],
  play: ['play.fill', 'play_arrow'],
  pause: ['pause.fill', 'pause'],
  plusFive: ['goforward.plus', 'more_time'],
  repeat: ['repeat', 'repeat'],
  notes: ['text.alignleft', 'notes'],
  checklist: ['checklist', 'checklist'],
  search: ['magnifyingglass', 'search'],
  filter: ['line.3.horizontal.decrease', 'filter_list'],
  lock: ['lock.fill', 'lock'],
  logout: ['rectangle.portrait.and.arrow.right', 'logout'],
  error: ['exclamationmark.circle.fill', 'error'],
  eye: ['eye', 'visibility'],
  eyeOff: ['eye.slash', 'visibility_off'],
  chevronRight: ['chevron.right', 'chevron_right'],
  chevronLeft: ['chevron.left', 'chevron_left'],
  chevronDown: ['chevron.down', 'expand_more'],
  chevronUp: ['chevron.up', 'expand_less'],
  palette: ['paintpalette.fill', 'palette'],
  bell: ['bell.fill', 'notifications'],
  cloud: ['icloud.fill', 'cloud'],
  bolt: ['bolt.fill', 'bolt'],
  info: ['info.circle.fill', 'info'],
  send: ['arrow.up.circle.fill', 'send'],
  reset: ['arrow.counterclockwise', 'restart_alt'],
  more: ['ellipsis', 'more_vert'],
  // tabs
  chart: ['chart.bar', 'bar_chart'],
  grid: ['square.grid.2x2', 'space_dashboard'],
  addStack: ['plus.square.on.square', 'library_add'],
  profile: ['person.crop.circle', 'account_circle'],
  inbox: ['tray.fill', 'inbox'],
  timeline: ['list.bullet', 'format_list_bulleted'],
  settings: ['gearshape.fill', 'settings'],
  flame: ['flame.fill', 'local_fire_department'],
  clock: ['clock', 'schedule'],
  flag: ['flag.fill', 'flag'],
  finishFlag: ['flag.checkered', 'sports_score'],
  medal: ['medal.fill', 'military_tech'],
  trophy: ['trophy.fill', 'emoji_events'],
  photo: ['photo.on.rectangle', 'photo_library'],
  // task icons
  alarm: ['alarm.fill', 'alarm'],
  moon: ['moon.fill', 'bedtime'],
  at: ['at', 'alternate_email'],
  tv: ['tv.fill', 'tv'],
  people: ['person.2.fill', 'group'],
  run: ['figure.run', 'directions_run'],
  book: ['book.fill', 'menu_book'],
  food: ['fork.knife', 'restaurant'],
  coffee: ['cup.and.saucer.fill', 'local_cafe'],
  gym: ['dumbbell.fill', 'fitness_center'],
  work: ['briefcase.fill', 'work'],
  bike: ['bicycle', 'directions_bike'],
  shower: ['shower.fill', 'shower'],
  yoga: ['figure.yoga', 'self_improvement'],
  heart: ['heart.fill', 'favorite'],
  heartOutline: ['heart', 'favorite_border'],
  comment: ['bubble.left', 'chat_bubble_outline'],
  share: ['square.and.arrow.up', 'share'],
  cart: ['cart.fill', 'shopping_cart'],
  phone: ['phone.fill', 'call'],
  laptop: ['laptopcomputer', 'laptop'],
  music: ['music.note', 'music_note'],
  pill: ['pills.fill', 'medication'],
  bed: ['bed.double.fill', 'bed'],
  car: ['car.fill', 'directions_car'],
  school: ['graduationcap.fill', 'school'],
  cake: ['birthday.cake.fill', 'cake'],
  leaf: ['leaf.fill', 'eco'],
  water: ['drop.fill', 'water_drop'],
  game: ['gamecontroller.fill', 'sports_esports'],
  plane: ['airplane', 'flight'],
  home: ['house.fill', 'home'],
  brush: ['paintbrush.fill', 'brush'],
  mail: ['envelope.fill', 'mail'],
  star: ['star.fill', 'star'],
  sparkles: ['sparkles', 'auto_awesome'],
  mic: ['mic.fill', 'mic'],
  stop: ['stop.fill', 'stop'],
  camera: ['camera.fill', 'photo_camera'],
  money: ['banknote.fill', 'payments'],
  dog: ['pawprint.fill', 'pets'],
  sun: ['sun.max.fill', 'sunny'],
  clean: ['sparkles', 'cleaning_services'],
} as const satisfies Record<string, readonly [string, string]>;

export type IconName = keyof typeof MAP;

type Props = {
  name: IconName;
  size?: number;
  color?: string;
} & Omit<ComponentProps<typeof SymbolView>, 'name' | 'size' | 'tintColor'>;

export function Icon({ name, size = 22, color = '#111', ...rest }: Props) {
  const [ios, material] = MAP[name];
  return (
    <SymbolView
      // Cast: the typed name unions are huge; our map is the source of truth.
      name={{ ios, android: material, web: material } as never}
      size={size}
      tintColor={color}
      {...rest}
    />
  );
}

/** Icons offered in the task icon picker, grouped, with Vietnamese search keywords. */
export const ICON_GROUPS: { title: string; icons: { name: IconName; kw: string }[] }[] = [
  {
    title: 'Sinh hoạt',
    icons: [
      { name: 'alarm', kw: 'báo thức dậy alarm' },
      { name: 'moon', kw: 'ngủ đêm sleep' },
      { name: 'bed', kw: 'giường ngủ nghỉ' },
      { name: 'shower', kw: 'tắm vệ sinh' },
      { name: 'food', kw: 'ăn cơm bữa trưa tối' },
      { name: 'coffee', kw: 'cà phê sáng' },
      { name: 'water', kw: 'nước uống' },
      { name: 'pill', kw: 'thuốc uống' },
      { name: 'clean', kw: 'dọn dẹp nhà' },
      { name: 'home', kw: 'nhà' },
      { name: 'cart', kw: 'mua sắm chợ' },
      { name: 'dog', kw: 'thú cưng chó mèo' },
    ],
  },
  {
    title: 'Học tập & công việc',
    icons: [
      { name: 'book', kw: 'học đọc sách' },
      { name: 'school', kw: 'trường lớp học' },
      { name: 'laptop', kw: 'máy tính code' },
      { name: 'work', kw: 'công việc làm' },
      { name: 'at', kw: 'email thư' },
      { name: 'mail', kw: 'thư gửi' },
      { name: 'phone', kw: 'gọi điện thoại' },
      { name: 'people', kw: 'họp nhóm bạn bè' },
      { name: 'money', kw: 'tiền thanh toán' },
      { name: 'pencil', kw: 'viết ghi chép' },
    ],
  },
  {
    title: 'Sức khỏe & giải trí',
    icons: [
      { name: 'run', kw: 'chạy bộ' },
      { name: 'gym', kw: 'tập gym' },
      { name: 'yoga', kw: 'yoga thiền' },
      { name: 'bike', kw: 'xe đạp' },
      { name: 'heart', kw: 'sức khỏe yêu' },
      { name: 'tv', kw: 'phim xem tv' },
      { name: 'music', kw: 'nhạc nghe' },
      { name: 'game', kw: 'chơi game' },
      { name: 'camera', kw: 'chụp ảnh' },
      { name: 'brush', kw: 'vẽ' },
      { name: 'leaf', kw: 'cây xanh thiên nhiên' },
      { name: 'sun', kw: 'nắng ngoài trời' },
    ],
  },
  {
    title: 'Khác',
    icons: [
      { name: 'car', kw: 'xe lái đi' },
      { name: 'plane', kw: 'bay du lịch' },
      { name: 'cake', kw: 'sinh nhật bánh' },
      { name: 'star', kw: 'quan trọng sao' },
      { name: 'checklist', kw: 'việc danh sách' },
      { name: 'calendar', kw: 'lịch sự kiện' },
    ],
  },
];
