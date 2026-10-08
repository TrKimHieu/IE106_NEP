// Demo data: an upcoming Đà Lạt trip (the scenario used for testing) and a finished Sa Pa trip.
import { debts } from '@/features/budget/settle';
import { generatePlan } from '@/features/itinerary/smart';
import type { Expense, Member, Role, Stop, Trip } from './types';

export * from './types';
export { DESTINATIONS, PLACES, destination, placesOf } from './places';

export const BUDGET_PER_PERSON = 2_400_000;
export const AVATARS = [47, 12, 32, 59, 5, 8, 15, 20, 25, 33, 44, 49];

export const img = (id: string, w = 400) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;
export const avatar = (n: number) => `https://i.pravatar.cc/96?img=${n}`;

const CREW: Member[] = [
  { id: 'ma', name: 'Minh Anh', avatar: 47, role: 'leader', note: 'Tạo chuyến' },
  { id: 'kh', name: 'Khoa', avatar: 12, role: 'member', note: 'Tham gia qua link' },
  { id: 'li', name: 'Linh', avatar: 32, role: 'member', note: 'Tham gia qua link' },
  { id: 'tu', name: 'Tú', avatar: 59, role: 'member', note: 'Tham gia qua link' },
];
const ids = (m: Member[]) => m.map(x => x.id);

export const DALAT_PLANS: Record<number, Stop[]> = {
  1: [{ p: 'cho', s: 480, d: 45 }, { p: 'ho', s: 540, d: 40 }, { p: 'che', s: 630, d: 90 }, { p: 'tho', s: 990, d: 40 }, { p: 'dem', s: 1140, d: 90 }],
  2: [{ p: 'thung', s: 510, d: 120 }, { p: 'dau', s: 660, d: 60 }, { p: 'ga', s: 900, d: 60 }],
  3: [{ p: 'cafe', s: 450, d: 60 }, { p: 'robin', s: 540, d: 90 }],
};

export const DALAT_EXPENSES: Expense[] = [
  { id: 1, name: 'Homestay 2 đêm', cat: 'stay', amt: 1_800_000, payer: 'ma', split: ids(CREW) },
  { id: 2, name: 'Xe khách giường nằm', cat: 'move', amt: 1_200_000, payer: 'kh', split: ids(CREW) },
  { id: 3, name: 'Lẩu gà lá é', cat: 'food', amt: 600_000, payer: 'tu', split: ids(CREW) },
];

const H = 3600_000;
const base = Date.parse('2026-10-08T09:00:00+07:00');

function dalat(): Trip {
  return {
    id: 'dalat-1212', name: 'Đà Lạt mùa dã quỳ', dest: 'dalat', cover: '1699425413886-a6490b7bd009',
    start: '2026-12-12', days: 3, size: 4, budget: 4 * BUDGET_PER_PERSON, interests: ['food', 'nature'], pace: 'normal', code: 'DL1212',
    members: structuredClone(CREW), me: 'ma',
    plans: structuredClone(DALAT_PLANS),
    expenses: structuredClone(DALAT_EXPENSES),
    tasks: [
      { id: 1, name: 'Đặt homestay 2 đêm', who: 'ma', due: '01/12', done: true },
      { id: 2, name: 'Đặt vé xe khách', who: 'li', due: '05/12', done: true },
      { id: 3, name: 'Thuê 2 xe máy', who: 'kh', due: '10/12', done: false },
      { id: 4, name: 'Mua áo mưa', who: 'tu', due: '11/12', done: false },
    ],
    packing: [
      { id: 1, name: 'Áo khoác ấm', who: null, done: false },
      { id: 2, name: 'Sạc dự phòng', who: null, done: true },
      { id: 3, name: 'Loa bluetooth', who: 'kh', done: false },
      { id: 4, name: 'Thuốc say xe', who: 'li', done: true },
    ],
    fav: { tuyen: true, thantho: true, lamvien: true },
    snooze: {}, polls: [], checkins: {},
    activity: [
      { id: 1, icon: 'check', text: 'Linh đã đặt vé xe khách', at: base - 20 * H, read: true },
      { id: 2, icon: 'wallet', text: 'Tú đã ghi khoản chi Lẩu gà lá é · 600.000 ₫', at: base - 6 * H, read: false },
      { id: 3, icon: 'heart', text: 'Khoa đã lưu Hồ Tuyền Lâm vào "Muốn đi"', at: base - 2 * H, read: false },
    ],
  };
}

function sapa(): Trip {
  const crew: Member[] = [...structuredClone(CREW), { id: 'ha', name: 'Hà', avatar: 5, role: 'member', note: 'Tham gia qua link' }];
  const all = ids(crew);
  const spent: Expense[] = [
    { id: 1, name: 'Homestay 2 đêm', cat: 'stay', amt: 2_500_000, payer: 'ma', split: all },
    { id: 2, name: 'Vé cáp treo Fansipan', cat: 'fun', amt: 4_000_000, payer: 'kh', split: all },
    { id: 3, name: 'Xe giường nằm khứ hồi', cat: 'move', amt: 2_250_000, payer: 'li', split: all },
    { id: 4, name: 'Lẩu cá hồi', cat: 'food', amt: 1_000_000, payer: 'tu', split: all },
    { id: 5, name: 'Thắng cố & đồ nướng', cat: 'food', amt: 750_000, payer: 'ha', split: all },
  ];
  // a finished trip: every debt has been settled
  const settled: Expense[] = debts(spent, all).map((d, i) => ({ id: 100 + i, name: 'Thanh toán', cat: 'settle', amt: d.amt, payer: d.from, split: [d.to] }));
  return {
    id: 'sapa-0209', name: 'Sa Pa mùa lúa chín', dest: 'sapa', cover: '1570366583862-f91883984fde',
    start: '2026-09-02', days: 3, size: 5, budget: 5 * BUDGET_PER_PERSON, interests: ['nature', 'checkin'], pace: 'normal', code: 'SP0209',
    members: crew, me: 'ma',
    plans: {
      1: [{ p: 'nhathoda', s: 480, d: 40 }, { p: 'hamrong', s: 570, d: 90 }, { p: 'nuongSP', s: 1110, d: 90 }],
      2: [{ p: 'fansipan', s: 480, d: 240 }, { p: 'catcat', s: 900, d: 120 }],
      3: [{ p: 'tavan', s: 480, d: 150 }, { p: 'oquyho', s: 900, d: 60 }],
    },
    expenses: [...spent, ...settled],
    tasks: [{ id: 1, name: 'Đặt homestay', who: 'ma', due: '25/08', done: true }, { id: 2, name: 'Đặt vé cáp treo', who: 'kh', due: '30/08', done: true }],
    packing: [{ id: 1, name: 'Áo mưa', who: null, done: true }],
    fav: {}, snooze: {}, polls: [], activity: [],
    checkins: { '1:nhathoda': true, '1:hamrong': true, '1:nuongSP': true, '2:fansipan': true, '2:catcat': true, '3:tavan': true, '3:oquyho': true },
  };
}

/** A large group (14 people) split into rooms and cars, to show the large-group adaptation. */
function classTrip(): Trip {
  const P1 = ['ma', 'li', 'ha', 'trang', 'vy'], P2 = ['kh', 'tu', 'nam', 'quan', 'phuc'], P3 = ['my', 'long', 'thao', 'duy'];
  const X1 = ['ma', 'li', 'ha', 'trang', 'vy', 'kh', 'tu']; // everyone else rides in Xe 2
  const people: [string, string, number, Role][] = [
    ['ma', 'Minh Anh', 47, 'leader'], ['kh', 'Khoa', 12, 'deputy'], ['li', 'Linh', 32, 'member'], ['tu', 'Tú', 59, 'member'],
    ['ha', 'Hà', 5, 'member'], ['nam', 'Nam', 8, 'member'], ['trang', 'Trang', 9, 'member'], ['quan', 'Quân', 15, 'member'],
    ['vy', 'Vy', 16, 'member'], ['phuc', 'Phúc', 20, 'member'], ['my', 'My', 25, 'member'], ['long', 'Long', 33, 'member'],
    ['thao', 'Thảo', 44, 'member'], ['duy', 'Duy', 49, 'member'],
  ];
  const members: Member[] = people.map(([id, name, av, role]) => ({
    id, name, avatar: av, role, note: id === 'ma' ? 'Tạo chuyến' : 'Tham gia qua link',
    groups: [P1.includes(id) ? 'Phòng 1' : P2.includes(id) ? 'Phòng 2' : 'Phòng 3', X1.includes(id) ? 'Xe 1' : 'Xe 2'],
  }));
  const all = ids(members);
  const voters = ['kh', 'li', 'tu', 'ha', 'nam', 'vy', 'my', 'long', 'thao'];
  return {
    id: 'ie106-1114', name: 'Lớp IE106 đi Hội An', dest: 'hoian', cover: '1781098390087-61a286cda241',
    start: '2026-11-14', days: 2, size: 14, budget: 14 * 1_500_000, interests: ['checkin', 'food'], pace: 'normal', code: 'IE1114',
    members, me: 'ma', groups: ['Phòng 1', 'Phòng 2', 'Phòng 3', 'Xe 1', 'Xe 2'],
    plans: generatePlan('hoian', 2, ['checkin', 'food'], 'normal'),
    expenses: [
      { id: 1, name: 'Thuê xe 29 chỗ', cat: 'move', amt: 4_200_000, payer: 'ma', split: all },
      { id: 2, name: 'Phòng 1 · 1 đêm', cat: 'stay', amt: 1_500_000, payer: 'li', split: P1 },
      { id: 3, name: 'Phòng 2 · 1 đêm', cat: 'stay', amt: 1_500_000, payer: 'kh', split: P2 },
      { id: 4, name: 'Phòng 3 · 1 đêm', cat: 'stay', amt: 1_200_000, payer: 'my', split: P3 },
      { id: 5, name: 'Vé thuyền sông Hoài', cat: 'fun', amt: 420_000, payer: 'nam', split: all },
    ],
    tasks: [
      { id: 1, name: 'Đặt xe 29 chỗ', who: 'ma', due: '01/11', done: true },
      { id: 2, name: 'Đặt 3 phòng', who: 'kh', due: '05/11', done: true },
      { id: 3, name: 'Mua nước và đồ ăn vặt', who: 'vy', due: '13/11', done: false },
      { id: 4, name: 'Lập danh sách điểm danh', who: 'li', due: '12/11', done: false },
    ],
    packing: [
      { id: 1, name: 'Kem chống nắng', who: null, done: false },
      { id: 2, name: 'Loa kéo', who: 'nam', done: false },
    ],
    fav: { caolau: true, chodemHA: true }, snooze: {}, checkins: {},
    polls: [{
      id: 1, title: 'Tối thứ 7 ăn ở đâu?', options: ['caolau', 'chodemHA'], deadline: 'Ngày mai', closed: false, createdBy: 'kh',
      votes: Object.fromEntries(voters.map((v, i) => [v, i % 3 === 0 ? 'caolau' : 'chodemHA'])),
    }],
    activity: [
      { id: 1, icon: 'chart', text: 'Khoa tạo bình chọn "Tối thứ 7 ăn ở đâu?"', at: base - 3 * H, read: false },
      { id: 2, icon: 'users', text: 'Duy đã tham gia chuyến đi', at: base - 5 * H, read: true },
    ],
  };
}

export const seedTrips = (): Record<string, Trip> => {
  const a = dalat(), b = sapa(), c = classTrip();
  return { [a.id]: a, [b.id]: b, [c.id]: c };
};
