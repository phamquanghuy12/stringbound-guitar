import type { RiffDefinition } from '../domain/types';

/**
 * 8 iconic JustinGuitar-aligned Easy Riffs for Grade 1 (Modules 2 -> 7) and Grade 2 Blues.
 * String convention: 0 = Low E (String 6), 1 = A (String 5), 2 = D (String 4),
 * 3 = G (String 3), 4 = B (String 2), 5 = High E (String 1).
 */
export const RIFFS: RiffDefinition[] = [
  {
    id: 'riff-seven-nation-army',
    titleVi: 'Seven Nation Army (Kiểu 1 dây siêu dễ)',
    artistRef: 'Phong cách The White Stripes',
    subtitleVi: 'Câu riff 1 dây nổi tiếng nhất thế giới — đánh hoàn toàn trên dây 5 (dây A), ai cũng nhận ra ngay sau 3 phút!',
    grade: 1,
    moduleId: 'g1-m2',
    difficulty: 'Siêu dễ (1 dây)',
    bpm: 120,
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    totalBars: 2,
    pickingTipVi:
      'Đánh hoàn toàn bằng chiều xuống (↓) trên dây 5. Mới tập có thể dùng 1 ngón trỏ trượt dọc dây (ngăn 7 → 10 → 7 → 5 → 3 → 2), sau đó nâng cấp dùng ngón 1 cho ngăn 7 và ngón 4 cho ngăn 10!',
    whyImportantVi:
      'Tạo cảm hứng chơi nhạc thật ngay tuần đầu, rèn cảm giác đếm phách móc đơn lệch nhịp (phách 2& kéo dài sang phách 3) và định vị các chấm đánh dấu ngăn 3–5–7 trên cần đàn.',
    notes: [
      // Bar 1 (steps 0..7): E(7) [1.5 beats] - E(7) [0.5] - G(10) [0.75->1] - E(7) [0.75->1] - D(5) [0.5]
      { stepIndex: 0, stringIndex: 1, fret: 7, finger: 1, durationSteps: 3, pickDirection: 'D' },
      { stepIndex: 3, stringIndex: 1, fret: 7, finger: 1, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 4, stringIndex: 1, fret: 10, finger: 4, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 6, stringIndex: 1, fret: 7, finger: 1, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 7, stringIndex: 1, fret: 5, finger: 1, durationSteps: 1, pickDirection: 'D' },
      // Bar 2 (steps 8..15): C(3) [2 beats] - B(2) [2 beats]
      { stepIndex: 8, stringIndex: 1, fret: 3, finger: 1, durationSteps: 4, pickDirection: 'D' },
      { stepIndex: 12, stringIndex: 1, fret: 2, finger: 1, durationSteps: 4, pickDirection: 'D' },
    ],
  },
  {
    id: 'riff-peter-gunn',
    titleVi: 'Peter Gunn Theme (Riff 1 dây đầu đời)',
    artistRef: 'Chuẩn bài mở màn Module 2 JustinGuitar',
    subtitleVi: 'Câu riff điệp viên cực ngầu đánh trọn trên dây 6 buông và ngăn 2–3–5–4',
    grade: 1,
    moduleId: 'g1-m2',
    difficulty: 'Siêu dễ (1 dây)',
    bpm: 108,
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    totalBars: 1,
    pickingTipVi:
      'Dùng đúng quy tắc 1 ngón 1 ngăn: ngón 1 bấm ngăn 2, ngón 2 bấm ngăn 3, ngón 4 bấm ngăn 5, ngón 3 bấm ngăn 4. Giữ đều phách móc đơn 1 & 2 & 3 & 4 &.',
    whyImportantVi:
      'Là bài tập rèn độc lập cả 4 ngón tay trái (trỏ–giữa–áp út–út) thú vị nhất thay vì chạy bài tập ngón khô khan.',
    notes: [
      { stepIndex: 0, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 1, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 2, stringIndex: 0, fret: 2, finger: 1, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 3, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 4, stringIndex: 0, fret: 3, finger: 2, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 5, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 6, stringIndex: 0, fret: 5, finger: 4, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 7, stringIndex: 0, fret: 4, finger: 3, durationSteps: 1, pickDirection: 'U' },
    ],
  },
  {
    id: 'riff-smoke-on-the-water',
    titleVi: 'Smoke on the Water (Bản 1 dây cho người mới)',
    artistRef: 'Phong cách Deep Purple',
    subtitleVi: 'Giai điệu Rock bất hủ đánh trọn trên dây 4 (dây D): 0 – 3 – 5 / 0 – 3 – 6 – 5',
    grade: 1,
    moduleId: 'g1-m3',
    difficulty: 'Siêu dễ (1 dây)',
    bpm: 112,
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    totalBars: 4,
    pickingTipVi:
      'Đánh trên dây 4 (dây D) bằng ngón trỏ (ngăn 3), ngón áp út (ngăn 5) và ngón út (ngăn 6). Nhớ dừng ngắn gọn sau nốt ngăn 5 ở cuối ô 1 và ô 3 để tạo nhịp chắc.',
    whyImportantVi:
      'Luyện ngắm trúng dây nằm ở giữa (dây 4 — khó hơn dây ngoài cùng dây 6) mà không chạm nhầm sang dây 5 hoặc dây 3.',
    notes: [
      // Bar 1: 0 - 3 - 5
      { stepIndex: 0, stringIndex: 2, fret: 0, finger: 0, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 2, stringIndex: 2, fret: 3, finger: 1, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 4, stringIndex: 2, fret: 5, finger: 3, durationSteps: 3, pickDirection: 'D' },
      // Bar 2: 0 - 3 - 6 - 5
      { stepIndex: 8, stringIndex: 2, fret: 0, finger: 0, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 10, stringIndex: 2, fret: 3, finger: 1, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 12, stringIndex: 2, fret: 6, finger: 4, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 13, stringIndex: 2, fret: 5, finger: 3, durationSteps: 3, pickDirection: 'D' },
      // Bar 3: 0 - 3 - 5
      { stepIndex: 16, stringIndex: 2, fret: 0, finger: 0, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 18, stringIndex: 2, fret: 3, finger: 1, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 20, stringIndex: 2, fret: 5, finger: 3, durationSteps: 3, pickDirection: 'D' },
      // Bar 4: 3 - 0
      { stepIndex: 24, stringIndex: 2, fret: 3, finger: 1, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 26, stringIndex: 2, fret: 0, finger: 0, durationSteps: 6, pickDirection: 'D' },
    ],
  },
  {
    id: 'riff-satisfaction',
    titleVi: 'Satisfaction (Luyện đọc TAB & trượt ngón)',
    artistRef: 'Phong cách The Rolling Stones',
    subtitleVi: 'Riff kinh điển luyện đọc TAB Module 4 trên dây 5 với 3 vị trí ngăn 2 – 4 – 5',
    grade: 1,
    moduleId: 'g1-m4',
    difficulty: 'Siêu dễ (1 dây)',
    bpm: 130,
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    totalBars: 2,
    pickingTipVi:
      'Ngón trỏ (1) giữ ở ngăn 2, ngón áp út (3) ở ngăn 4, ngón út (4) ở ngăn 5 trên dây 5. Bắt đầu chậm ở 70% để làm quen cảm giác nhấn đảo phách.',
    whyImportantVi:
      'Rèn giãn nhẹ khoảng cách giữa ngón 1 và ngón 3–4 (khớp bài tập giãn ngón Module 4) và tập đọc nhịp nghỉ trên TAB.',
    notes: [
      { stepIndex: 0, stringIndex: 1, fret: 2, finger: 1, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 2, stringIndex: 1, fret: 2, finger: 1, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 5, stringIndex: 1, fret: 2, finger: 1, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 6, stringIndex: 1, fret: 4, finger: 3, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 7, stringIndex: 1, fret: 5, finger: 4, durationSteps: 3, pickDirection: 'D' },
      { stepIndex: 10, stringIndex: 1, fret: 5, finger: 4, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 11, stringIndex: 1, fret: 5, finger: 4, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 12, stringIndex: 1, fret: 4, finger: 3, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 14, stringIndex: 1, fret: 4, finger: 3, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 15, stringIndex: 1, fret: 2, finger: 1, durationSteps: 1, pickDirection: 'D' },
    ],
  },
  {
    id: 'riff-come-as-you-are',
    titleVi: 'Come As You Are (Nirvana Riff kinh điển)',
    artistRef: 'Chuẩn bài Module 5 JustinGuitar',
    subtitleVi: 'Câu riff chuyển qua lại giữa dây 6 và dây 5 cực bắt tai — bài tập nối 2 dây chuẩn mực',
    grade: 1,
    moduleId: 'g1-m5',
    difficulty: 'Dễ (2 dây)',
    bpm: 116,
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    totalBars: 2,
    pickingTipVi:
      'Ngón trỏ (1) ở ngăn 1 dây 6, ngón giữa (2) ở ngăn 2 dây 6 (và ngăn 2 dây 5 ở cuối ô 2). Giữ ngón 2 bấm dính trên dây 6 ngăn 2 khi đánh sang dây 5 buông để hai dây ngân hòa vào nhau!',
    whyImportantVi:
      'Dạy kỹ thuật để nốt vang nối tiếp (Let Ring) và chuyển dây mượt giữa dây 6 & dây 5 — nền tảng cho mọi câu intro acoustic.',
    notes: [
      // Bar 1: E: 0 - 0 - 1 - 2 | A: 0 | E: 2 | A: 0 | E: 2
      { stepIndex: 0, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 1, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 2, stringIndex: 0, fret: 1, finger: 1, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 3, stringIndex: 0, fret: 2, finger: 2, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 4, stringIndex: 1, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 5, stringIndex: 0, fret: 2, finger: 2, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 6, stringIndex: 1, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 7, stringIndex: 0, fret: 2, finger: 2, durationSteps: 1, pickDirection: 'U' },
      // Bar 2: E: 2 - 1 - 0 | A: 2 | E: 0 - 0 | A: 2
      { stepIndex: 8, stringIndex: 0, fret: 2, finger: 2, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 9, stringIndex: 0, fret: 1, finger: 1, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 10, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 11, stringIndex: 1, fret: 2, finger: 2, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 12, stringIndex: 0, fret: 0, finger: 0, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 14, stringIndex: 1, fret: 2, finger: 2, durationSteps: 2, pickDirection: 'D' },
    ],
  },
  {
    id: 'riff-sunshine-of-your-love',
    titleVi: 'Sunshine of Your Love (Riff Blues-Rock 3 dây)',
    artistRef: 'Phong cách Cream (Eric Clapton)',
    subtitleVi: 'Riff chạy trên 3 dây trầm (dây 4–5–6) luyện Alternate Picking và âm giai Blues',
    grade: 1,
    moduleId: 'g1-m6',
    difficulty: 'Trung bình nhẹ (Chuyển dây)',
    bpm: 110,
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    totalBars: 2,
    pickingTipVi:
      'Đặt tay ở vị trí ngăn 10 (ngón 1=ngăn 10, ngón 2=11, ngón 3=12, ngón 4=13) — ô ngăn hẹp nên cực dễ bấm! Tập gảy luân phiên ↓ ↑ ở các cụm móc đơn.',
    whyImportantVi:
      'Kết hợp hoàn hảo với bài Alternate Picking Module 6 và làm quen cảm giác chạy nốt ở nửa trên cần đàn (ngăn 10–13).',
    notes: [
      // Bar 1: D: 12 - 12 - 10 - 12 | A: 12 - 11 - 10
      { stepIndex: 0, stringIndex: 2, fret: 12, finger: 3, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 1, stringIndex: 2, fret: 12, finger: 3, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 2, stringIndex: 2, fret: 10, finger: 1, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 3, stringIndex: 2, fret: 12, finger: 3, durationSteps: 2, pickDirection: 'U' },
      { stepIndex: 5, stringIndex: 1, fret: 12, finger: 3, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 6, stringIndex: 1, fret: 11, finger: 2, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 7, stringIndex: 1, fret: 10, finger: 1, durationSteps: 1, pickDirection: 'D' },
      // Bar 2: E: 10 | E: 13 | E: 10 (rest)
      { stepIndex: 9, stringIndex: 0, fret: 10, finger: 1, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 11, stringIndex: 0, fret: 13, finger: 4, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 12, stringIndex: 0, fret: 10, finger: 1, durationSteps: 4, pickDirection: 'D' },
    ],
  },
  {
    id: 'riff-day-tripper',
    titleVi: 'Day Tripper (Riff tổng kết Grade 1)',
    artistRef: 'Phong cách The Beatles',
    subtitleVi: 'Câu riff kinh điển chuyển mượt qua 3 dây 6–5–4 bằng Alternate Picking ↓ ↑ liên tục',
    grade: 1,
    moduleId: 'g1-m7',
    difficulty: 'Trung bình nhẹ (Chuyển dây)',
    bpm: 124,
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    totalBars: 2,
    pickingTipVi:
      'Bắt đầu chậm ở 65% tốc độ. Giữ tay trái quanh ngăn 2–4 (ngón 1 ngăn 2, ngón 2 ngăn 3, ngón 3 ngăn 4) và gảy phím đều xuống–lên.',
    whyImportantVi:
      'Thử thách "tốt nghiệp" tuyệt vời cho tay trái lẫn tay phải ở Module 7 trước khi bước sang Grade 2.',
    notes: [
      // Bar 1: E: 0 - 3 - 4 | A: 2 | D: 2 - 0
      { stepIndex: 0, stringIndex: 0, fret: 0, finger: 0, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 2, stringIndex: 0, fret: 3, finger: 2, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 3, stringIndex: 0, fret: 4, finger: 3, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 4, stringIndex: 1, fret: 2, finger: 1, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 5, stringIndex: 2, fret: 2, finger: 1, durationSteps: 2, pickDirection: 'U' },
      { stepIndex: 7, stringIndex: 2, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'U' },
      // Bar 2: A: 2 | D: 4 | A: 2 | D: 0 - 2
      { stepIndex: 9, stringIndex: 1, fret: 2, finger: 1, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 10, stringIndex: 2, fret: 4, finger: 3, durationSteps: 2, pickDirection: 'D' },
      { stepIndex: 12, stringIndex: 1, fret: 2, finger: 1, durationSteps: 1, pickDirection: 'D' },
      { stepIndex: 13, stringIndex: 2, fret: 0, finger: 0, durationSteps: 1, pickDirection: 'U' },
      { stepIndex: 14, stringIndex: 2, fret: 2, finger: 1, durationSteps: 2, pickDirection: 'D' },
    ],
  },
  {
    id: 'riff-blues-boogie-e',
    titleVi: 'Blues Boogie Shuffle cung Mi',
    artistRef: 'Chuẩn 12-Bar Blues Rock',
    subtitleVi: 'Câu bass Blues kinh điển trên dây 6 & dây 5 với cảm giác nhịp Shuffle 66/34',
    grade: 2,
    moduleId: 'g2-m5',
    difficulty: 'Dễ (2 dây)',
    bpm: 100,
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    totalBars: 2,
    shuffleRatio: 0.66,
    pickingTipVi:
      'Tựa nhẹ cạnh bàn tay phải gần ngựa đàn (Palm Muting) để tiếng bass Blues chắc nịch và gọn gàng theo nhịp Shuffle.',
    whyImportantVi:
      'Cầu nối trực tiếp giữa hợp âm Blues cung Mi/La với phong cách đệm riff Rock & Roll cổ điển.',
    notes: [
      { stepIndex: 0, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 1, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 2, stringIndex: 0, fret: 4, finger: 3, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 3, stringIndex: 0, fret: 4, finger: 3, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 4, stringIndex: 1, fret: 2, finger: 1, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 5, stringIndex: 1, fret: 2, finger: 1, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 6, stringIndex: 1, fret: 4, finger: 3, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 7, stringIndex: 1, fret: 2, finger: 1, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 8, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 9, stringIndex: 0, fret: 0, finger: 0, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 10, stringIndex: 0, fret: 4, finger: 3, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 11, stringIndex: 0, fret: 4, finger: 3, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 12, stringIndex: 1, fret: 2, finger: 1, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 13, stringIndex: 1, fret: 4, finger: 3, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 14, stringIndex: 1, fret: 5, finger: 4, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
      { stepIndex: 15, stringIndex: 1, fret: 4, finger: 3, durationSteps: 1, technique: 'pm', pickDirection: 'D' },
    ],
  },
];

export const RIFF_MAP: Record<string, RiffDefinition> = Object.fromEntries(
  RIFFS.map((r) => [r.id, r]),
);

export function getRiffById(id: string): RiffDefinition | undefined {
  return Object.prototype.hasOwnProperty.call(RIFF_MAP, id) ? RIFF_MAP[id] : undefined;
}

export function getRiffsByModuleId(moduleId: string): RiffDefinition[] {
  return RIFFS.filter((r) => r.moduleId === moduleId);
}
