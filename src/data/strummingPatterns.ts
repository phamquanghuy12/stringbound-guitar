import type { StrummingPattern } from '../domain/types';
import { JUSTIN_STRUMMING_PATTERNS } from './justinStrummingPatterns';

export const CORE_STRUMMING_PATTERNS: StrummingPattern[] = [
  {
    id: 'strum-beat-1',
    nameVi: 'Quạt đúng phách 1 (4/4 Khởi đầu)',
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    steps: ['D', '-', '-', '-', '-', '-', '-', '-'],
    stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&'],
    accentSteps: [0],
    descriptionVi:
      'Bước nhập môn của JustinGuitar Grade 1: chỉ quạt 1 nhát gọn vào phách 1 rồi dùng 3 phách còn lại (2 – 3 – 4) để chuẩn bị và chuyển sang hợp âm tiếp theo.',
  },
  {
    id: 'down-quarter',
    nameVi: 'Quạt xuống 4 phách (4/4 Cơ bản)',
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    steps: ['D', '-', 'D', '-', 'D', '-', 'D', '-'],
    stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&'],
    accentSteps: [0, 4],
    descriptionVi:
      'Quạt xuống đều đặn vào đúng 4 phách chính (1 – 2 – 3 – 4). Dùng để tập giữ nhịp ổn định và chuyển hợp âm đúng phách 1.',
  },
  {
    id: 'folk-4-4',
    nameVi: 'Folk 4/4 cơ bản (D – D U – D – D U)',
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    steps: ['D', '-', 'D', 'U', 'D', '-', 'D', 'U'],
    stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&'],
    accentSteps: [0, 4],
    descriptionVi:
      'Nhịp quạt gần gũi, dễ tạo đà đi lên ở phách 2& và 4&. Cổ tay luôn lắc đều xuống–lên không dừng.',
  },
  {
    id: 'old-faithful',
    nameVi: 'Old Faithful (D – D U – U D U)',
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    steps: ['D', '-', 'D', 'U', '-', 'U', 'D', 'U'],
    stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&'],
    accentSteps: [0, 2, 6],
    descriptionVi:
      'Điệu quạt kinh điển nổi tiếng nhất trong JustinGuitar — dùng được cho hàng trăm bài Pop/Acoustic. Bí quyết là vẫn đưa tay xuống hờ ở phách 3 (ghost strum).',
  },
  {
    id: 'rock-8th',
    nameVi: 'Rock 8th Năng lượng (8 phách xuống/lên)',
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    steps: ['D', 'D', 'D', 'D', 'D', 'D', 'D', 'U'],
    stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&'],
    accentSteps: [0, 2, 4, 6],
    descriptionVi:
      'Quạt xuống mạnh mẽ liên tục theo nốt móc đơn, nhấn rõ phách 2 và 4 tạo lực đẩy Rock cổ điển.',
  },
  {
    id: 'waltz-3-4',
    nameVi: 'Waltz 3/4 (Bass – Quạt – Quạt)',
    timeSignature: '3/4',
    beatsPerBar: 3,
    subdivision: 2,
    steps: ['D', '-', 'D', '-', 'D', 'U'],
    stepLabels: ['1', '&', '2', '&', '3', '&'],
    accentSteps: [0],
    descriptionVi:
      'Nhịp 3/4 êm ái: phách 1 đánh chắc các dây trầm, phách 2 và 3 quạt nhẹ nhàng các dây sáng.',
  },
  {
    id: 'blues-shuffle',
    nameVi: 'Blues Shuffle 4/4 (Điệu nhảy bộ ba)',
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    steps: ['D', 'U', 'X', 'U', 'D', 'U', 'X', 'U'],
    stepLabels: ['1', 'a', '2', 'a', '3', 'a', '4', 'a'],
    accentSteps: [0, 4],
    shuffleRatio: 0.66,
    descriptionVi:
      'Cảm giác swing "dài – ngắn" đặc trưng của 12-Bar Blues, kết hợp tiếng chặn nhẹ (X) ở phách 2 và 4.',
  },
  {
    id: 'boom-chick',
    nameVi: 'Country Boom-Chick (D – X U – D – X U)',
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    steps: ['D', '-', 'X', 'U', 'D', '-', 'X', 'U'],
    stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&'],
    accentSteps: [0, 2, 4, 6],
    descriptionVi:
      'Xen kẽ tiếng bass trầm ở phách 1 & 3 với tiếng quạt giòn/chặn ở phách 2 & 4 giống tiếng tàu chạy.',
  },
  {
    id: 'palm-muted-rock',
    nameVi: 'Power Chord Palm-Muted 8th',
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    steps: ['D', 'X', 'X', 'D', 'X', 'X', 'D', 'X'],
    stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&'],
    accentSteps: [0, 3, 6],
    descriptionVi:
      'Tựa nhẹ cạnh bàn tay phải gần ngựa đàn (Palm Muting) ở các bước X và mở tay cho hợp âm nổ vang ở các bước nhấn.',
  },
  {
    id: 'slow-6-8',
    nameVi: 'Slow Ballad 6/8 (Nhịp 6 phách)',
    timeSignature: '6/8',
    beatsPerBar: 6,
    subdivision: 2,
    steps: ['D', '-', 'D', '-', 'D', '-', 'D', '-', 'D', '-', 'D', 'U'],
    stepLabels: ['1', '', '2', '', '3', '', '4', '', '5', '', '6', '&'],
    accentSteps: [0, 6],
    descriptionVi:
      'Nhịp 6/8 chia 2 cụm ba (1-2-3 / 4-5-6), nhấn rõ phách 1 mạnh và phách 4 vừa phải cho những bản Ballad sâu lắng.',
  },
  {
    id: 'arpeggio-pima',
    nameVi: 'Fingerpicking cơ bản (P – i – m – a – m – i)',
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 2,
    steps: ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
    stepLabels: ['1', '&', '2', '&', '3', '&', '4', '&'],
    accentSteps: [0, 4],
    arpeggioStrings: [1, 2, 3, 4, 5, 4, 3, 2],
    descriptionVi:
      'Móc rải từng dây bằng ngón cái (P) cho dây bass và 3 ngón i-m-a cho 3 dây sáng 3-2-1. Giữ bàn tay phải thả lỏng.',
  },
  {
    id: 'pop-16th',
    nameVi: 'Pop Móc kép 16th (D – – D U – U D – D U)',
    timeSignature: '4/4',
    beatsPerBar: 4,
    subdivision: 4,
    steps: ['D', '-', '-', '-', 'D', '-', 'U', '-', '-', '-', 'U', '-', 'D', '-', 'D', 'U'],
    stepLabels: ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'],
    accentSteps: [0, 4, 12],
    descriptionVi:
      'Nhịp 16th linh hoạt cho Pop/Indie hiện đại — tay phải chuyển động đều 4 nhịp nhỏ mỗi phách, tạo độ nảy rõ nét.',
  },
];

export { JUSTIN_STRUMMING_PATTERNS };

export const STRUMMING_PATTERNS: StrummingPattern[] = [
  ...CORE_STRUMMING_PATTERNS,
  ...JUSTIN_STRUMMING_PATTERNS,
];

export const STRUMMING_PATTERN_MAP: Record<string, StrummingPattern> = Object.fromEntries(
  STRUMMING_PATTERNS.map((p) => [p.id, p]),
);

export function getStrummingPatternById(id: string): StrummingPattern {
  if (Object.prototype.hasOwnProperty.call(STRUMMING_PATTERN_MAP, id)) {
    return STRUMMING_PATTERN_MAP[id];
  }
  return STRUMMING_PATTERNS[0];
}
