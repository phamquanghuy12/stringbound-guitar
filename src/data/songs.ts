import type { Song } from '../domain/types';
import { getJustinReSongById, isJustinReSongId } from './justinReSongs';

/**
 * 44 built-in copyright-safe practice songs:
 * - 33 Grade 1 songs: 23 aligned with JustinGuitar Grade 1 Modules 0 -> 7 + 10 progressive Medium -> Hard songs in "thinhnger last course"
 * - 6 Grade 2 songs & 5 Grade 3 songs
 * Every song uses clean synthesized chord progressions (no copyrighted lyrics or studio audio).
 */
export const SONGS: Song[] = [
  // ==================== GRADE 1 · MODULE 0 (2 WARMUP TRACKS — VERY EASY) ====================
  {
    id: 'g1-m0-beat-one-pulse',
    titleVi: 'Làm quen nhịp phách 1 (1 hợp âm Em)',
    subtitleVi: 'Bài khởi động Module 0: chỉ quạt 1 nhát ở phách 1 rồi đếm đều 2 – 3 – 4',
    grade: 1,
    moduleId: 'g1-m0',
    style: 'Folk / Acoustic',
    bpm: 66,
    timeSignature: '4/4',
    key: 'Em',
    defaultCapo: 0,
    strummingPatternId: 'strum-beat-1',
    requiredChordIds: ['Em'],
    tipVi: 'Tập trung giữ tư thế ngồi thẳng, cầm phím thả lỏng và lắng nghe cả 6 dây ngân vang trọn 4 phách sau mỗi nhát quạt.',
    sections: [
      {
        label: 'Khởi động',
        measures: [{ chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Em' }],
      },
      {
        label: 'Giữ đều phách 1',
        measures: [
          { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Em' },
          { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Em' },
        ],
      },
      {
        label: 'Kết thúc',
        measures: [{ chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Em' }],
      },
    ],
  },
  {
    id: 'g1-m0-four-down-warmup',
    titleVi: 'Khởi động quạt xuống 4 phách (1 hợp âm A)',
    subtitleVi: 'Luyện cổ tay phải quạt xuống đều đặn ↓ ↓ ↓ ↓ không cần lo chuyển hợp âm',
    grade: 1,
    moduleId: 'g1-m0',
    style: 'Folk / Acoustic',
    bpm: 70,
    timeSignature: '4/4',
    key: 'A',
    defaultCapo: 0,
    strummingPatternId: 'down-quarter',
    requiredChordIds: ['A'],
    tipVi: 'Tránh dây 6 (dây dày nhất) khi rải A trưởng. Giữ âm lượng 4 nhát quạt thật đồng đều và thả lỏng khuỷu tay.',
    sections: [
      {
        label: 'Vòng 1',
        measures: [{ chordId: 'A' }, { chordId: 'A' }, { chordId: 'A' }, { chordId: 'A' }],
      },
      {
        label: 'Vòng 2',
        measures: [
          { chordId: 'A' }, { chordId: 'A' }, { chordId: 'A' }, { chordId: 'A' },
          { chordId: 'A' }, { chordId: 'A' }, { chordId: 'A' }, { chordId: 'A' },
        ],
      },
      {
        label: 'Vòng 3',
        measures: [{ chordId: 'A' }, { chordId: 'A' }, { chordId: 'A' }, { chordId: 'A' }],
      },
    ],
  },

  // ==================== GRADE 1 · MODULE 1: A & D CHORDS (3 SONGS) ====================
  {
    id: 'g1-m1-dance-night-away',
    titleVi: 'Dance The Night Away (Tiến trình D – A)',
    subtitleVi: 'Bài nhập môn kinh điển Module 1 JustinGuitar — 2 ô D, 2 ô A quạt đúng phách 1',
    grade: 1,
    moduleId: 'g1-m1',
    style: 'Folk / Acoustic',
    bpm: 76,
    timeSignature: '4/4',
    key: 'D',
    defaultCapo: 0,
    strummingPatternId: 'strum-beat-1',
    requiredChordIds: ['D', 'A'],
    tipVi: 'Quạt 1 nhát ở phách 1, dùng phách 3–4 của ô thứ hai để giữ nguyên ngón trỏ (Anchor Finger) và chuyển êm từ D sang A!',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'D' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'A' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'D' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'A' },
          { chordId: 'D' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'A' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'D' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'A' },
          { chordId: 'D' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'D' },
        ],
      },
    ],
  },
  {
    id: 'g1-two-chord-groove',
    titleVi: 'Born in the U.S.A. / Hai hợp âm A – D',
    subtitleVi: 'Chuyển đều giữa A và D với 4 nhát quạt xuống chắc nhịp mỗi ô',
    grade: 1,
    moduleId: 'g1-m1',
    style: 'Folk / Acoustic',
    bpm: 80,
    timeSignature: '4/4',
    key: 'A',
    defaultCapo: 0,
    strummingPatternId: 'down-quarter',
    requiredChordIds: ['A', 'D'],
    tipVi: 'Giữ ngón trỏ (1) ở dây 3 ngăn 2 làm Anchor Finger khi chuyển A ↔ D, không nhấc cả bàn tay lên cao.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'A' }, { chordId: 'A' }, { chordId: 'D' }, { chordId: 'D' }],
      },
      {
        label: 'Verse 1',
        measures: [
          { chordId: 'A' }, { chordId: 'A' }, { chordId: 'D' }, { chordId: 'D' },
          { chordId: 'A' }, { chordId: 'A' }, { chordId: 'D' }, { chordId: 'A' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'D' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'A' },
          { chordId: 'D' }, { chordId: 'A' }, { chordId: 'D' }, { chordId: 'A' },
        ],
      },
      {
        label: 'Outro',
        measures: [{ chordId: 'A' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'A' }],
      },
    ],
  },
  {
    id: 'g1-country-waltz',
    titleVi: 'Vũ điệu đồng quê 3/4 (D – A)',
    subtitleVi: 'Thử thách nhẹ cuối Module 1: nhịp Waltz 3/4 êm dịu chỉ với 2 hợp âm D – A',
    grade: 1,
    moduleId: 'g1-m1',
    style: 'Folk / Acoustic',
    bpm: 90,
    timeSignature: '3/4',
    key: 'D',
    defaultCapo: 0,
    strummingPatternId: 'waltz-3-4',
    requiredChordIds: ['D', 'A'],
    tipVi: 'Đếm đều "1 – 2 – 3". Phách 1 nhấn ấm vào dây trầm, phách 2 và 3 quạt nhẹ hơn trên các dây sáng.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'D' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'D' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'D' }, { chordId: 'D' }, { chordId: 'D' }, { chordId: 'A' },
          { chordId: 'A' }, { chordId: 'A' }, { chordId: 'D' }, { chordId: 'D' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'A' }, { chordId: 'A' }, { chordId: 'D' }, { chordId: 'D' },
          { chordId: 'A' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'D' },
        ],
      },
    ],
  },

  // ==================== GRADE 1 · MODULE 2: E CHORD & RHYTHM (3 SONGS) ====================
  {
    id: 'g1-m2-for-what-its-worth',
    titleVi: "For What It's Worth (Tiến trình E – A)",
    subtitleVi: 'Bài tủ Module 2: luyện trượt ngón trỏ dọc dây 3 giữa E trưởng và A trưởng',
    grade: 1,
    moduleId: 'g1-m2',
    style: 'Folk / Acoustic',
    bpm: 94,
    timeSignature: '4/4',
    key: 'E',
    defaultCapo: 0,
    strummingPatternId: 'down-quarter',
    requiredChordIds: ['E', 'A'],
    tipVi: 'Cả E và A đều đặt ngón trỏ (1) ở dây 3! Hãy trượt nhẹ ngón trỏ giữa ngăn 1 (E) và ngăn 2 (A) mà không nhấc khỏi dây.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'E' }, { chordId: 'A' }, { chordId: 'E' }, { chordId: 'A' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'E' }, { chordId: 'A' }, { chordId: 'E' }, { chordId: 'A' },
          { chordId: 'E' }, { chordId: 'A' }, { chordId: 'E' }, { chordId: 'A' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'E' }, { chordId: 'E' }, { chordId: 'A' }, { chordId: 'A' },
          { chordId: 'E' }, { chordId: 'A' }, { chordId: 'E' }, { chordId: 'E' },
        ],
      },
    ],
  },
  {
    id: 'g1-m2-three-little-birds',
    titleVi: 'Three Little Birds (Tiến trình A – D – E)',
    subtitleVi: 'Bài hát 3 hợp âm nổi tiếng nhất Module 2 JustinGuitar với nhịp thư giãn',
    grade: 1,
    moduleId: 'g1-m2',
    style: 'Pop Ballad',
    bpm: 76,
    timeSignature: '4/4',
    key: 'A',
    defaultCapo: 0,
    strummingPatternId: 'down-quarter',
    requiredChordIds: ['A', 'D', 'E'],
    tipVi: 'Tập đếm và giậm chân thật đều. Ở đoạn Verse nhớ chuỗi quen thuộc A → E → A → D → A → E → A.',
    sections: [
      {
        label: 'Chorus',
        measures: [
          { chordId: 'A' }, { chordId: 'A' }, { chordId: 'D' }, { chordId: 'A' },
          { chordId: 'A' }, { chordId: 'A' }, { chordId: 'D' }, { chordId: 'A' },
        ],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'A' }, { chordId: 'E' }, { chordId: 'A' }, { chordId: 'D' },
          { chordId: 'A' }, { chordId: 'E' }, { chordId: 'D' }, { chordId: 'A' },
        ],
      },
      {
        label: 'Outro Chorus',
        measures: [
          { chordId: 'A' }, { chordId: 'A' }, { chordId: 'D' }, { chordId: 'A' },
          { chordId: 'E' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'A' },
        ],
      },
    ],
  },
  {
    id: 'g1-three-chord-rock',
    titleVi: 'Wild Thing / Twist & Shout (A – D – E)',
    subtitleVi: 'Tiến trình Rock I – IV – V – IV bất hủ tăng tốc tay phải cho cuối Module 2',
    grade: 1,
    moduleId: 'g1-m2',
    style: 'Rock / Power',
    bpm: 96,
    timeSignature: '4/4',
    key: 'A',
    defaultCapo: 0,
    strummingPatternId: 'rock-8th',
    requiredChordIds: ['A', 'D', 'E'],
    tipVi: 'Nếu tốc độ 96 BPM còn hơi gấp, hãy kéo thanh tốc độ xuống 80% và tập vững trục chuyển D ↔ E trước.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'A' }, { chordId: 'D' }, { chordId: 'E' }, { chordId: 'D' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'A' }, { chordId: 'D' }, { chordId: 'E' }, { chordId: 'D' },
          { chordId: 'A' }, { chordId: 'D' }, { chordId: 'E' }, { chordId: 'E' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'A' }, { chordId: 'A' }, { chordId: 'D' }, { chordId: 'D' },
          { chordId: 'E' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'E' },
        ],
      },
      {
        label: 'Outro',
        measures: [{ chordId: 'A' }, { chordId: 'D' }, { chordId: 'E' }, { chordId: 'A' }],
      },
    ],
  },

  // ==================== GRADE 1 · MODULE 3: CAPO, Em, Am & UP STRUMS (3 SONGS) ====================
  {
    id: 'g1-m3-sing-groove',
    titleVi: 'Sing / Moves Like Jagger (Em – Am · Capo 2)',
    subtitleVi: 'Bài 2 hợp âm thứ Em – Am cực bắt tai với Capo ngăn 2 và nhát quạt lên',
    grade: 1,
    moduleId: 'g1-m3',
    style: 'Pop Ballad',
    bpm: 96,
    timeSignature: '4/4',
    key: 'Em',
    defaultCapo: 2,
    strummingPatternId: 'folk-4-4',
    requiredChordIds: ['Em', 'Am'],
    tipVi: 'Giữ nguyên khối 2 ngón (2–3) khi hạ từ Em xuống Am rồi thêm ngón trỏ. Lướt nhẹ 3–4 dây mỏng ở nhát quạt lên (↑).',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Am' }, { chordId: 'Am' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Am' }, { chordId: 'Am' },
          { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Am' }, { chordId: 'Am' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'Em' }, { chordId: 'Am' }, { chordId: 'Em' }, { chordId: 'Am' },
          { chordId: 'Em' }, { chordId: 'Am' }, { chordId: 'Em' }, { chordId: 'Em' },
        ],
      },
    ],
  },
  {
    id: 'g1-m3-use-me',
    titleVi: 'Use Me / I Belong To You (Em – A – Am)',
    subtitleVi: 'Kết hợp sắc thái thứ mới học (Em, Am) cùng hợp âm A trưởng theo điệu Folk 4/4',
    grade: 1,
    moduleId: 'g1-m3',
    style: 'Folk / Acoustic',
    bpm: 84,
    timeSignature: '4/4',
    key: 'Em',
    defaultCapo: 0,
    strummingPatternId: 'folk-4-4',
    requiredChordIds: ['Em', 'A', 'Am'],
    tipVi: 'Nghe kỹ sự thay đổi màu sắc khi chuyển từ A trưởng sáng sang Am thứ trầm lắng ngay cạnh nhau.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Em' }, { chordId: 'A' }, { chordId: 'Em' }, { chordId: 'A' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Em' }, { chordId: 'A' }, { chordId: 'Em' }, { chordId: 'A' },
          { chordId: 'Am' }, { chordId: 'Am' }, { chordId: 'Em' }, { chordId: 'A' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'Am' }, { chordId: 'Em' }, { chordId: 'A' }, { chordId: 'Em' },
          { chordId: 'Am' }, { chordId: 'A' }, { chordId: 'Em' }, { chordId: 'Em' },
        ],
      },
    ],
  },
  {
    id: 'g1-autumn-campfire',
    titleVi: 'Lửa trại đêm thu (Em – Am – D)',
    subtitleVi: 'Tổng hợp Em, Am và D theo điệu Folk 4/4 có nhát quạt lên mượt mà',
    grade: 1,
    moduleId: 'g1-m3',
    style: 'Folk / Acoustic',
    bpm: 82,
    timeSignature: '4/4',
    key: 'Em',
    defaultCapo: 0,
    strummingPatternId: 'folk-4-4',
    requiredChordIds: ['Em', 'Am', 'D'],
    tipVi: 'Đặt tay phải lắc liên tục 1 & 2 & 3 & 4 &; chỉ chạm dây vào những bước có mũi tên ↓ hoặc ↑.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Am' }, { chordId: 'D' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Em' }, { chordId: 'Am' }, { chordId: 'D' }, { chordId: 'Em' },
          { chordId: 'Em' }, { chordId: 'Am' }, { chordId: 'D' }, { chordId: 'D' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'Am' }, { chordId: 'Em' }, { chordId: 'D' }, { chordId: 'Em' },
          { chordId: 'Am' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'Em' },
        ],
      },
    ],
  },

  // ==================== GRADE 1 · MODULE 4: Dm, METRONOME & OLD FAITHFUL (3 SONGS) ====================
  {
    id: 'g1-m4-505-minor',
    titleVi: '505 (Tiến trình Dm – Em · Old Faithful)',
    subtitleVi: 'Bài 2 hợp âm Dm – Em đình đám của Module 4 — hoàn hảo để tập Old Faithful không rối tay trái',
    grade: 1,
    moduleId: 'g1-m4',
    style: 'Rock / Power',
    bpm: 100,
    timeSignature: '4/4',
    key: 'Dm',
    defaultCapo: 0,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['Dm', 'Em'],
    tipVi: 'Chỉ có đúng 2 hợp âm Dm và Em luân phiên — hãy dành 80% sự tập trung cho động tác quạt gió ở phách 3 của Old Faithful!',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Dm' }, { chordId: 'Dm' }, { chordId: 'Em' }, { chordId: 'Em' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Dm' }, { chordId: 'Dm' }, { chordId: 'Em' }, { chordId: 'Em' },
          { chordId: 'Dm' }, { chordId: 'Dm' }, { chordId: 'Em' }, { chordId: 'Em' },
        ],
      },
      {
        label: 'Build-up',
        measures: [
          { chordId: 'Dm' }, { chordId: 'Dm' }, { chordId: 'Em' }, { chordId: 'Em' },
          { chordId: 'Dm' }, { chordId: 'Em' }, { chordId: 'Dm' }, { chordId: 'Em' },
        ],
      },
    ],
  },
  {
    id: 'g1-m4-aint-no-sunshine',
    titleVi: "Ain't No Sunshine (Am – Em – Dm)",
    subtitleVi: 'Luyện trọn bộ ba hợp âm thứ mở Am, Em, Dm chậm rãi chắc nhịp cùng Metronome',
    grade: 1,
    moduleId: 'g1-m4',
    style: 'Blues',
    bpm: 78,
    timeSignature: '4/4',
    key: 'Am',
    defaultCapo: 0,
    strummingPatternId: 'folk-4-4',
    requiredChordIds: ['Am', 'Em', 'Dm'],
    tipVi: 'Ở ô chia đôi Am / Em, chuyển dứt khoát ngay phách 3. Giữ ngón áp út hợp âm Dm đứng cong để dây 1 ngân rõ.',
    sections: [
      {
        label: 'Verse 1',
        measures: [
          { chordId: 'Am' }, { chordId: 'Am', secondChordId: 'Em' }, { chordId: 'Am' }, { chordId: 'Am' },
          { chordId: 'Em' }, { chordId: 'Dm' }, { chordId: 'Am' }, { chordId: 'Am' },
        ],
      },
      {
        label: 'Verse 2',
        measures: [
          { chordId: 'Am' }, { chordId: 'Am', secondChordId: 'Em' }, { chordId: 'Am' }, { chordId: 'Am' },
          { chordId: 'Em' }, { chordId: 'Dm' }, { chordId: 'Am', secondChordId: 'Em' }, { chordId: 'Am' },
        ],
      },
    ],
  },
  {
    id: 'g1-m4-leaving-jet-plane',
    titleVi: 'Leaving on a Jet Plane (Old Faithful: A – D – E)',
    subtitleVi: 'Áp dụng thuần thục điệu quạt Old Faithful trên bộ ba hợp âm mở vững nhất',
    grade: 1,
    moduleId: 'g1-m4',
    style: 'Folk / Acoustic',
    bpm: 92,
    timeSignature: '4/4',
    key: 'A',
    defaultCapo: 0,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['A', 'D', 'E'],
    tipVi: 'Thử bật kênh Click ở Mixer ở mức 40% để kiểm tra xem phách 3 quạt gió của bạn có bị vội nhịp không.',
    sections: [
      {
        label: 'Verse',
        measures: [
          { chordId: 'A' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'D' },
          { chordId: 'A' }, { chordId: 'D' }, { chordId: 'E' }, { chordId: 'E' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'A' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'D' },
          { chordId: 'A' }, { chordId: 'D' }, { chordId: 'E' }, { chordId: 'A' },
        ],
      },
    ],
  },

  // ==================== GRADE 1 · MODULE 5: C CHORD & THEORY (3 SONGS) ====================
  {
    id: 'g1-m5-eleanor-rigby',
    titleVi: 'Eleanor Rigby (Tiến trình C – Em)',
    subtitleVi: 'Bài tủ Module 5 của The Beatles — tập chuyển nhanh giữa C trưởng mới học và Em',
    grade: 1,
    moduleId: 'g1-m5',
    style: 'Folk / Acoustic',
    bpm: 112,
    timeSignature: '4/4',
    key: 'Em',
    defaultCapo: 0,
    strummingPatternId: 'down-quarter',
    requiredChordIds: ['C', 'Em'],
    tipVi: 'Ngón giữa (2) ở dây 4 ngăn 2 là Anchor Finger tuyệt vời cho C ↔ Em — giữ cố định ngón giữa khi đổi tay!',
    sections: [
      {
        label: 'Intro Chorus',
        measures: [{ chordId: 'C' }, { chordId: 'C' }, { chordId: 'Em' }, { chordId: 'Em' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'C' },
          { chordId: 'C' }, { chordId: 'Em' }, { chordId: 'Em' }, { chordId: 'Em' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'C' }, { chordId: 'Em' }, { chordId: 'Em' },
          { chordId: 'C' }, { chordId: 'C' }, { chordId: 'Em' }, { chordId: 'Em' },
        ],
      },
    ],
  },
  {
    id: 'g1-m5-get-lucky',
    titleVi: 'Get Lucky (Am – C – Em – D · Capo 2)',
    subtitleVi: 'Vòng 4 hợp âm bất tận của Module 5, tập chuyển Am → C chỉ bằng 1 ngón áp út',
    grade: 1,
    moduleId: 'g1-m5',
    style: 'Pop Ballad',
    bpm: 104,
    timeSignature: '4/4',
    key: 'Am',
    defaultCapo: 2,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['Am', 'C', 'Em', 'D'],
    tipVi: 'Chuỗi siêu thuận tay: Am → C (chỉ di chuyển ngón 3) → Em (giữ ngón 2 làm trụ) → D!',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Am' }, { chordId: 'C' }, { chordId: 'Em' }, { chordId: 'D' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'Em' }, { chordId: 'D' },
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'Em' }, { chordId: 'D' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'Em' }, { chordId: 'D' },
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'Em' }, { chordId: 'D' },
        ],
      },
    ],
  },
  {
    id: 'g1-m5-love-again',
    titleVi: 'Love Again (Em – C – Am – D)',
    subtitleVi: 'Củng cố hợp âm C trưởng trong vòng Pop hiện đại kết hợp điệu Old Faithful',
    grade: 1,
    moduleId: 'g1-m5',
    style: 'Pop Ballad',
    bpm: 96,
    timeSignature: '4/4',
    key: 'Em',
    defaultCapo: 0,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['Em', 'C', 'Am', 'D'],
    tipVi: 'Giữ ngón trỏ (1) dựng đứng khi chuyển từ C sang Am để dây 1 buông luôn trong trẻo.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Em' }, { chordId: 'C' }, { chordId: 'Am' }, { chordId: 'D' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Em' }, { chordId: 'C' }, { chordId: 'Am' }, { chordId: 'D' },
          { chordId: 'Em' }, { chordId: 'C' }, { chordId: 'D' }, { chordId: 'D' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'Am' },
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'Em' },
        ],
      },
    ],
  },

  // ==================== GRADE 1 · MODULE 6: G CHORD, 6/8 TIME & ALT PICKING (3 SONGS) ====================
  {
    id: 'g1-island-sunshine',
    titleVi: 'Bad Moon Rising / Nắng sớm đảo xanh (G – C – D)',
    subtitleVi: 'Bộ ba trưởng kinh điển G – C – D giúp thuần thục hợp âm G vừa học ở Module 6',
    grade: 1,
    moduleId: 'g1-m6',
    style: 'Folk / Acoustic',
    bpm: 94,
    timeSignature: '4/4',
    key: 'G',
    defaultCapo: 0,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['G', 'C', 'D'],
    tipVi: 'Tập trung rút ngắn thời gian chuyển G ↔ C bằng cách đưa ngón 2 và 3 vào vị trí đồng thời trước khi chạm dây.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'G' }, { chordId: 'G' }, { chordId: 'C' }, { chordId: 'D' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'G' }, { chordId: 'D', secondChordId: 'C' }, { chordId: 'G' }, { chordId: 'G' },
          { chordId: 'G' }, { chordId: 'D', secondChordId: 'C' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'G' },
          { chordId: 'D' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
    ],
  },
  {
    id: 'g1-m6-this-years-love',
    titleVi: "This Year's Love (Nhịp 6/8: G – D – Em – C)",
    subtitleVi: 'Bài chuẩn Module 6 luyện cảm giác đung đưa của nhịp 6/8 cùng hợp âm G mới mở khóa',
    grade: 1,
    moduleId: 'g1-m6',
    style: 'Pop Ballad',
    bpm: 66,
    timeSignature: '6/8',
    key: 'G',
    defaultCapo: 0,
    strummingPatternId: 'slow-6-8',
    requiredChordIds: ['G', 'D', 'Em', 'C'],
    tipVi: 'Đếm "1 – 2 – 3 – 4 – 5 – 6" với phách 1 rải trầm đầy đặn và phách 4 nhấn nhẹ nhàng hơn để bản Ballad có hồn.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'C' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'C' },
          { chordId: 'G' }, { chordId: 'D' }, { chordId: 'C' }, { chordId: 'C' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' },
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
    ],
  },
  {
    id: 'g1-m6-hey-joe',
    titleVi: 'Hey Joe (Đủ 5 hợp âm trưởng: C – G – D – A – E)',
    subtitleVi: 'Thử thách kinh điển Module 6 JustinGuitar — đi trọn vòng bậc 5 qua cả 5 hợp âm trưởng mở',
    grade: 1,
    moduleId: 'g1-m6',
    style: 'Rock / Power',
    bpm: 82,
    timeSignature: '4/4',
    key: 'E',
    defaultCapo: 0,
    strummingPatternId: 'folk-4-4',
    requiredChordIds: ['C', 'G', 'D', 'A', 'E'],
    tipVi: 'Chuỗi huyền thoại C → G → D → A → E (mỗi hợp âm đầu nửa ô, riêng E ngân đủ 2 ô). Bật vòng lặp A–B 4 ô đầu ở 75% tốc độ để thuộc tay!',
    sections: [
      {
        label: 'Vòng 1',
        measures: [
          { chordId: 'C', secondChordId: 'G' },
          { chordId: 'D', secondChordId: 'A' },
          { chordId: 'E' },
          { chordId: 'E' },
        ],
      },
      {
        label: 'Vòng 2',
        measures: [
          { chordId: 'C', secondChordId: 'G' },
          { chordId: 'D', secondChordId: 'A' },
          { chordId: 'E' },
          { chordId: 'E' },
        ],
      },
      {
        label: 'Vòng 3',
        measures: [
          { chordId: 'C', secondChordId: 'G' },
          { chordId: 'D', secondChordId: 'A' },
          { chordId: 'E' },
          { chordId: 'E' },
        ],
      },
      {
        label: 'Vòng 4 (Outro)',
        measures: [
          { chordId: 'C', secondChordId: 'G' },
          { chordId: 'D', secondChordId: 'A' },
          { chordId: 'E' },
          { chordId: 'E' },
        ],
      },
    ],
  },

  // ==================== GRADE 1 · MODULE 7: AIR CHANGES, DYNAMICS & CONSOLIDATION (3 SONGS) ====================
  {
    id: 'g1-fifties-ballad',
    titleVi: 'Stand By Me (Vòng G – Em – C – D · Capo 2)',
    subtitleVi: 'Bài tủ thuộc lòng kinh điển Module 7 — luyện kiểm soát lực mạnh nhẹ (Dynamics)',
    grade: 1,
    moduleId: 'g1-m7',
    style: 'Pop Ballad',
    bpm: 88,
    timeSignature: '4/4',
    key: 'G',
    defaultCapo: 2,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['G', 'Em', 'C', 'D'],
    tipVi: 'Quạt thật nhẹ ở đoạn Verse rồi mở rộng lực tay ở Chorus để cảm nhận rõ hiệu quả của Dynamics!',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'G' }, { chordId: 'G' }, { chordId: 'Em' }, { chordId: 'Em' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'G' }, { chordId: 'G' }, { chordId: 'Em' }, { chordId: 'Em' },
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'G' }, { chordId: 'G' }, { chordId: 'Em' }, { chordId: 'Em' },
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Outro',
        measures: [{ chordId: 'C' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'G' }],
      },
    ],
  },
  {
    id: 'g1-m7-brown-eyed-girl',
    titleVi: 'Brown Eyed Girl (G – C – D – Em · Air Changes)',
    subtitleVi: 'Bài tốt nghiệp tốc độ sôi nổi luyện Air Changes và chuyển đoạn tự tin',
    grade: 1,
    moduleId: 'g1-m7',
    style: 'Rock / Power',
    bpm: 110,
    timeSignature: '4/4',
    key: 'G',
    defaultCapo: 0,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['G', 'C', 'D', 'Em'],
    tipVi: 'Định hình sẵn dáng tay hợp âm tiếp theo ngay trên không (Air Changes) để bắt kịp tốc độ 110 BPM không bị khựng.',
    sections: [
      {
        label: 'Verse',
        measures: [
          { chordId: 'G' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' },
          { chordId: 'G' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' },
        ],
      },
      {
        label: 'Pre-Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'Em' },
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'D' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'G' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' },
          { chordId: 'G' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' },
        ],
      },
    ],
  },
  {
    id: 'g1-acoustic-journey',
    titleVi: 'Hành trình Campfire (Tổng ôn Am – C – G – Dm)',
    subtitleVi: 'Kết hợp trưởng – thứ mượt mà khép lại Grade 1 trước khi bước sang Grade 2',
    grade: 1,
    moduleId: 'g1-m7',
    style: 'Folk / Acoustic',
    bpm: 90,
    timeSignature: '4/4',
    key: 'Am',
    defaultCapo: 0,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['Am', 'C', 'G', 'Dm'],
    tipVi: 'Thử chơi trọn bài mà không nhìn xuống cần đàn ở lượt thứ 2 — cột mốc chứng tỏ bạn đã sẵn sàng tốt nghiệp Grade 1!',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Am' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Dm' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Dm' },
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Dm' }, { chordId: 'Am' },
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Am' }, { chordId: 'Am' },
        ],
      },
    ],
  },

  // ==================== GRADE 1 · CAPSTONE: THINHNGER LAST COURSE (10 SONGS: MEDIUM -> HARD) ====================
  {
    id: 'g1-tlc-jolene',
    titleVi: '1. Jolene (Trung bình · Am – C – G · Capo 4)',
    subtitleVi: 'Top #7 JustinGuitar Grade 1 (Dolly Parton) — giữ nhịp Folk dồn đều tay trên vòng Am – C – G',
    grade: 1,
    moduleId: 'g1-thinhnger-last-course',
    style: 'Folk / Acoustic',
    bpm: 106,
    timeSignature: '4/4',
    key: 'Am',
    defaultCapo: 4,
    strummingPatternId: 'folk-4-4',
    requiredChordIds: ['Am', 'C', 'G'],
    tipVi: 'Kẹp Capo ngăn 4 cho đúng màu bản gốc. Tận dụng ngón trỏ & ngón giữa khi chuyển Am → C (chỉ dời ngón áp út) rồi bung nhanh sang G.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Am' }, { chordId: 'Am' }, { chordId: 'Am' }, { chordId: 'Am' }],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Am' },
          { chordId: 'G' }, { chordId: 'G' }, { chordId: 'Am' }, { chordId: 'Am' },
        ],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Am' },
          { chordId: 'G' }, { chordId: 'G' }, { chordId: 'Am' }, { chordId: 'Am' },
        ],
      },
      {
        label: 'Outro Chorus',
        measures: [
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Am' },
          { chordId: 'G' }, { chordId: 'G' }, { chordId: 'Am' }, { chordId: 'Am' },
        ],
      },
    ],
  },
  {
    id: 'g1-tlc-country-roads',
    titleVi: '2. Take Me Home, Country Roads (Trung bình · G – Em – D – C · Capo 2)',
    subtitleVi: 'Top #20 JustinGuitar Grade 1 (John Denver) — kinh điển campfire luyện Old Faithful & Dynamics',
    grade: 1,
    moduleId: 'g1-thinhnger-last-course',
    style: 'Folk / Acoustic',
    bpm: 82,
    timeSignature: '4/4',
    key: 'G',
    defaultCapo: 2,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['G', 'Em', 'D', 'C'],
    tipVi: 'Quạt thật ấm và nhẹ ở Verse rồi bung rộng lực cổ tay ngay khi bước vào Chorus (G – D – Em – C) để tạo cao trào rõ rệt.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'G' }, { chordId: 'G' }, { chordId: 'G' }, { chordId: 'G' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'G' }, { chordId: 'G' }, { chordId: 'Em' }, { chordId: 'Em' },
          { chordId: 'D' }, { chordId: 'D' }, { chordId: 'C' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'C' },
          { chordId: 'G' }, { chordId: 'D' }, { chordId: 'C' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Outro Chorus',
        measures: [
          { chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'C' },
          { chordId: 'G' }, { chordId: 'D' }, { chordId: 'C' }, { chordId: 'G' },
        ],
      },
    ],
  },
  {
    id: 'g1-tlc-last-christmas',
    titleVi: '3. Last Christmas (Trung bình · C – Am – Dm – G)',
    subtitleVi: 'Top #49 JustinGuitar Grade 1 (Wham!) — rèn chuyển C → Am → Dm → G mượt tay với Old Faithful',
    grade: 1,
    moduleId: 'g1-thinhnger-last-course',
    style: 'Pop Ballad',
    bpm: 106,
    timeSignature: '4/4',
    key: 'C',
    defaultCapo: 0,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['C', 'Am', 'Dm', 'G'],
    tipVi: 'Mỗi hợp âm ngân đủ 2 ô nhịp — hãy tận dụng nửa sau ô nhịp thứ hai để định hình sẵn hợp âm Dm và G trên không trước khi đáp xuống!',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'C' }, { chordId: 'Am' }, { chordId: 'Dm' }, { chordId: 'G' }],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'C' }, { chordId: 'Am' }, { chordId: 'Am' },
          { chordId: 'Dm' }, { chordId: 'Dm' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'C' }, { chordId: 'C' }, { chordId: 'Am' }, { chordId: 'Am' },
          { chordId: 'Dm' }, { chordId: 'Dm' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Chorus 2',
        measures: [
          { chordId: 'C' }, { chordId: 'C' }, { chordId: 'Am' }, { chordId: 'Am' },
          { chordId: 'Dm' }, { chordId: 'Dm' }, { chordId: 'G' }, { chordId: 'C' },
        ],
      },
    ],
  },
  {
    id: 'g1-tlc-a-girl-like-you',
    titleVi: '4. A Girl Like You (TB – Khá · Chia ô: Am – Dm – Em · Capo 3)',
    subtitleVi: 'Top #24 JustinGuitar Grade 1 (Edwyn Collins) — thử thách chia đôi ô nhịp Dm/Em & Dm/Am tốc độ cao',
    grade: 1,
    moduleId: 'g1-thinhnger-last-course',
    style: 'Rock / Power',
    bpm: 118,
    timeSignature: '4/4',
    key: 'Am',
    defaultCapo: 3,
    strummingPatternId: 'folk-4-4',
    requiredChordIds: ['Am', 'Dm', 'Em'],
    tipVi: 'Các ô chia đôi Dm / Em và Dm / Am đổi tay ngay phách 3 ở 118 BPM. Tập vòng lặp 4 ô Intro ở 80% tốc độ cho thuộc phản xạ trước khi đẩy lên 100%.',
    sections: [
      {
        label: 'Intro',
        measures: [
          { chordId: 'Am' },
          { chordId: 'Dm', secondChordId: 'Em' },
          { chordId: 'Am' },
          { chordId: 'Dm', secondChordId: 'Am' },
        ],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Am' },
          { chordId: 'Dm', secondChordId: 'Em' },
          { chordId: 'Am' },
          { chordId: 'Dm', secondChordId: 'Am' },
          { chordId: 'Am' },
          { chordId: 'Dm', secondChordId: 'Em' },
          { chordId: 'Am' },
          { chordId: 'Dm', secondChordId: 'Am' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'Am' },
          { chordId: 'Dm', secondChordId: 'Em' },
          { chordId: 'Am' },
          { chordId: 'Dm', secondChordId: 'Am' },
          { chordId: 'Dm' },
          { chordId: 'Em' },
          { chordId: 'Am' },
          { chordId: 'Dm', secondChordId: 'Em' },
        ],
      },
      {
        label: 'Outro',
        measures: [
          { chordId: 'Am' },
          { chordId: 'Dm', secondChordId: 'Em' },
          { chordId: 'Am' },
          { chordId: 'Am' },
        ],
      },
    ],
  },
  {
    id: 'g1-tlc-beautiful-things',
    titleVi: '5. Beautiful Things (TB – Khá · Nhịp 6/8: C – G – D – Em · Capo 3)',
    subtitleVi: 'Top #90 JustinGuitar Grade 1 (Benson Boone) — luyện nhịp 6/8 đung đưa và bùng nổ lực ở điệp khúc',
    grade: 1,
    moduleId: 'g1-thinhnger-last-course',
    style: 'Pop Ballad',
    bpm: 70,
    timeSignature: '6/8',
    key: 'G',
    defaultCapo: 3,
    strummingPatternId: 'slow-6-8',
    requiredChordIds: ['C', 'G', 'D', 'Em'],
    tipVi: 'Đếm đều hai cụm ba "1-2-3 · 4-5-6". Giữ Verse thật lắng và khẽ trên 4 dây dưới, sau đó bung hết biên độ tay phải ở đoạn Chorus.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' },
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'D' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' },
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' },
        ],
      },
      {
        label: 'Outro',
        measures: [{ chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'G' }],
      },
    ],
  },
  {
    id: 'g1-tlc-yellow-submarine',
    titleVi: '6. Yellow Submarine (TB – Khá · 5 hợp âm: G – D – C – Em – Am)',
    subtitleVi: 'Top #21 JustinGuitar Grade 1 (The Beatles) — phối hợp mượt 5 hợp âm mở ở nhịp sôi nổi',
    grade: 1,
    moduleId: 'g1-thinhnger-last-course',
    style: 'Folk / Acoustic',
    bpm: 110,
    timeSignature: '4/4',
    key: 'G',
    defaultCapo: 0,
    strummingPatternId: 'folk-4-4',
    requiredChordIds: ['G', 'D', 'C', 'Em', 'Am'],
    tipVi: 'Đoạn Verse đổi liên tục G → D → C → G → Em → Am → C → D: hãy giữ trục ngón 2–3 khi nhảy Em → Am và chỉ dời ngón áp út từ Am sang C!',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'G' }, { chordId: 'D' }, { chordId: 'C' }, { chordId: 'G' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'G' }, { chordId: 'D' }, { chordId: 'C' }, { chordId: 'G' },
          { chordId: 'Em' }, { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'D' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'G' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'D' },
          { chordId: 'D' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Outro Chorus',
        measures: [{ chordId: 'G' }, { chordId: 'D' }, { chordId: 'C' }, { chordId: 'G' }],
      },
    ],
  },
  {
    id: 'g1-tlc-somebody-to-love',
    titleVi: '7. Somebody To Love (Khá · Chia ô nhanh: Em – A – D – G · Capo 2)',
    subtitleVi: 'Top #36 JustinGuitar Grade 1 (Jefferson Airplane) — chia đôi ô nhịp Rock 8th rèn Air Changes tốc độ cao',
    grade: 1,
    moduleId: 'g1-thinhnger-last-course',
    style: 'Rock / Power',
    bpm: 118,
    timeSignature: '4/4',
    key: 'Em',
    defaultCapo: 2,
    strummingPatternId: 'rock-8th',
    requiredChordIds: ['Em', 'A', 'D', 'G'],
    tipVi: 'Quạt Rock 8th chắc tay không dừng. Ở các ô chia đôi Em/D, Em/A và A/G, định hình sẵn dáng hợp âm kế tiếp trên không ngay từ phách 2&.',
    sections: [
      {
        label: 'Intro',
        measures: [
          { chordId: 'Em' },
          { chordId: 'Em', secondChordId: 'D' },
          { chordId: 'Em' },
          { chordId: 'Em', secondChordId: 'A' },
        ],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Em' },
          { chordId: 'Em', secondChordId: 'D' },
          { chordId: 'Em' },
          { chordId: 'Em', secondChordId: 'A' },
          { chordId: 'Em' },
          { chordId: 'Em', secondChordId: 'D' },
          { chordId: 'Em' },
          { chordId: 'A' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'G' },
          { chordId: 'D' },
          { chordId: 'Em', secondChordId: 'A' },
          { chordId: 'Em' },
          { chordId: 'G' },
          { chordId: 'D' },
          { chordId: 'A', secondChordId: 'G' },
          { chordId: 'Em' },
        ],
      },
      {
        label: 'Outro',
        measures: [
          { chordId: 'Em', secondChordId: 'D' },
          { chordId: 'Em', secondChordId: 'A' },
          { chordId: 'G', secondChordId: 'D' },
          { chordId: 'Em' },
        ],
      },
    ],
  },
  {
    id: 'g1-tlc-how-to-save-a-life',
    titleVi: '8. How To Save A Life (Khá – Khó · 5 hợp âm: G – D – Em – C – Am · Capo 3)',
    subtitleVi: 'Top #14 JustinGuitar Grade 1 (The Fray) — Old Faithful 120 BPM với điệp khúc 5 hợp âm đổi liên tục',
    grade: 1,
    moduleId: 'g1-thinhnger-last-course',
    style: 'Pop Ballad',
    bpm: 120,
    timeSignature: '4/4',
    key: 'G',
    defaultCapo: 3,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['G', 'D', 'Em', 'C', 'Am'],
    tipVi: 'Ở 120 BPM, giữ cổ tay phải cực kỳ thả lỏng với Old Faithful. Chú ý cặp chuyển C → D → Am → Em trong Chorus — hãy tập ở 85% trước rồi nâng dần.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'D' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'G' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'D' },
          { chordId: 'G' }, { chordId: 'D' }, { chordId: 'C' }, { chordId: 'D' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'G' },
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'Am' }, { chordId: 'Em' },
        ],
      },
      {
        label: 'Outro Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'Em' }, { chordId: 'G' },
          { chordId: 'C' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
    ],
  },
  {
    id: 'g1-tlc-heroes',
    titleVi: '9. Heroes (Khó · Rock 8th 5 hợp âm: D – G – C – Am – Em)',
    subtitleVi: 'Top #15 JustinGuitar Grade 1 (David Bowie) — sức bền Rock 8th và đoạn điệp khúc 12 ô đầy nội lực',
    grade: 1,
    moduleId: 'g1-thinhnger-last-course',
    style: 'Rock / Power',
    bpm: 112,
    timeSignature: '4/4',
    key: 'D',
    defaultCapo: 0,
    strummingPatternId: 'rock-8th',
    requiredChordIds: ['D', 'G', 'C', 'Am', 'Em'],
    tipVi: 'Đoạn Chorus dài 12 ô (C–C–D–D–Am–Em–D–D–C–G–D–D) thử thách sức bền tay phải: nhấn rõ phách 2 và 4 nhưng đừng gồng cứng cổ tay.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'D' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'G' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'D' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'G' },
          { chordId: 'D' }, { chordId: 'D' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Chorus (12-Bar)',
        measures: [
          { chordId: 'C' }, { chordId: 'C' }, { chordId: 'D' }, { chordId: 'D' },
          { chordId: 'Am' }, { chordId: 'Em' }, { chordId: 'D' }, { chordId: 'D' },
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'D' },
        ],
      },
      {
        label: 'Outro',
        measures: [{ chordId: 'C' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'D' }],
      },
    ],
  },
  {
    id: 'g1-tlc-mrs-robinson',
    titleVi: '10. Mrs. Robinson (Trùm cuối Grade 1 · 6 hợp âm: E – A – D – G – C – Am · Capo 2)',
    subtitleVi: 'Top #71 JustinGuitar Grade 1 (Simon & Garfunkel) — bài tốt nghiệp 6/8 hợp âm mở + chia đôi ô nhịp',
    grade: 1,
    moduleId: 'g1-thinhnger-last-course',
    style: 'Folk / Acoustic',
    bpm: 104,
    timeSignature: '4/4',
    key: 'G',
    defaultCapo: 2,
    strummingPatternId: 'folk-4-4',
    requiredChordIds: ['E', 'A', 'D', 'G', 'C', 'Am'],
    tipVi: 'Chuỗi kinh điển E → A → D → G → C → Am đi xuyên gần như toàn bộ kho hợp âm Grade 1! Giữ ngón trỏ trượt dây 3 giữa E ↔ A ↔ D và bình tĩnh ở các ô chia đôi cuối bài.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'E' }, { chordId: 'E' }, { chordId: 'A' }, { chordId: 'A' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'E' }, { chordId: 'E' }, { chordId: 'A' }, { chordId: 'A' },
          { chordId: 'D' }, { chordId: 'G' }, { chordId: 'C' }, { chordId: 'Am' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'G' },
          { chordId: 'G' },
          { chordId: 'C' },
          { chordId: 'Am' },
          { chordId: 'G' },
          { chordId: 'D', secondChordId: 'C' },
          { chordId: 'G' },
          { chordId: 'G' },
        ],
      },
      {
        label: 'Final Chorus',
        measures: [
          { chordId: 'E' },
          { chordId: 'A' },
          { chordId: 'D', secondChordId: 'G' },
          { chordId: 'C' },
          { chordId: 'Am' },
          { chordId: 'G', secondChordId: 'D' },
          { chordId: 'C', secondChordId: 'D' },
          { chordId: 'G' },
        ],
      },
    ],
  },

  // ==================== GRADE 2 (6 SONGS) ====================
  {
    id: 'g2-twelve-bar-blues-a',
    titleVi: '12-Bar Blues cung La',
    subtitleVi: 'Khung 12 ô nhịp Blues chuẩn mực với A7 – D7 – E7 nhịp Shuffle',
    grade: 2,
    moduleId: 'g2-m5',
    style: 'Blues',
    bpm: 88,
    timeSignature: '4/4',
    key: 'A',
    defaultCapo: 0,
    strummingPatternId: 'blues-shuffle',
    requiredChordIds: ['A7', 'D7', 'E7'],
    tipVi: 'Cảm nhận nhịp dài–ngắn (swing) và đếm theo cấu trúc 4 ô A7 → 2 ô D7 → 2 ô A7 → E7 – D7 – A7 – E7 (Turnaround).',
    sections: [
      {
        label: 'Chorus 1 (12-Bar)',
        measures: [
          { chordId: 'A7' }, { chordId: 'A7' }, { chordId: 'A7' }, { chordId: 'A7' },
          { chordId: 'D7' }, { chordId: 'D7' }, { chordId: 'A7' }, { chordId: 'A7' },
          { chordId: 'E7' }, { chordId: 'D7' }, { chordId: 'A7' }, { chordId: 'E7' },
        ],
      },
      {
        label: 'Chorus 2 (12-Bar)',
        measures: [
          { chordId: 'A7' }, { chordId: 'D7' }, { chordId: 'A7' }, { chordId: 'A7' },
          { chordId: 'D7' }, { chordId: 'D7' }, { chordId: 'A7' }, { chordId: 'A7' },
          { chordId: 'E7' }, { chordId: 'D7' }, { chordId: 'A7' }, { chordId: 'A7' },
        ],
      },
    ],
  },
  {
    id: 'g2-country-train',
    titleVi: 'Đoàn tàu Country',
    subtitleVi: 'Nhịp Boom-Chick rộn ràng kết hợp G – C – D7 – G7',
    grade: 2,
    moduleId: 'g2-m4',
    style: 'Folk / Acoustic',
    bpm: 104,
    timeSignature: '4/4',
    key: 'G',
    defaultCapo: 0,
    strummingPatternId: 'boom-chick',
    requiredChordIds: ['G', 'C', 'D7', 'G7'],
    tipVi: 'Hợp âm G7 dẫn rất tự nhiên sang C nhờ dây 1 ngăn 1. Hãy nhấn mạnh tiếng bass ở phách 1 và 3.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'G' }, { chordId: 'G' }, { chordId: 'D7' }, { chordId: 'G' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'G' }, { chordId: 'G7' }, { chordId: 'C' }, { chordId: 'C' },
          { chordId: 'G' }, { chordId: 'D7' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'G' },
          { chordId: 'D7' }, { chordId: 'D7' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
    ],
  },
  {
    id: 'g2-power-rock-anthem',
    titleVi: 'Khúc Rock Power Chord',
    subtitleVi: 'Luyện dịch chuyển Power Chords E5 – G5 – A5 – C5 – D5 kèm Palm Muting',
    grade: 2,
    moduleId: 'g2-m5',
    style: 'Rock / Power',
    bpm: 116,
    timeSignature: '4/4',
    key: 'Em',
    defaultCapo: 0,
    strummingPatternId: 'palm-muted-rock',
    requiredChordIds: ['E5', 'G5', 'A5', 'C5', 'D5'],
    tipVi: 'Chỉ đánh 2–3 dây trầm và tựa nhẹ cạnh bàn tay phải gần ngựa đàn ở các nhịp X để tạo tiếng Rock gọn chắc.',
    sections: [
      {
        label: 'Riff Intro',
        measures: [{ chordId: 'E5' }, { chordId: 'G5' }, { chordId: 'A5' }, { chordId: 'G5' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'E5' }, { chordId: 'E5' }, { chordId: 'G5' }, { chordId: 'A5' },
          { chordId: 'E5' }, { chordId: 'E5' }, { chordId: 'C5' }, { chordId: 'D5' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C5' }, { chordId: 'D5' }, { chordId: 'E5' }, { chordId: 'G5' },
          { chordId: 'C5' }, { chordId: 'D5' }, { chordId: 'E5' }, { chordId: 'E5' },
        ],
      },
    ],
  },
  {
    id: 'g2-fingerstyle-etude',
    titleVi: 'Dân ca rải dây (Fingerstyle)',
    subtitleVi: 'Luyện móc dây P-i-m-a đều tiếng trên vòng Am – C – G – Em',
    grade: 2,
    moduleId: 'g2-m6',
    style: 'Fingerstyle',
    bpm: 74,
    timeSignature: '4/4',
    key: 'Am',
    defaultCapo: 0,
    strummingPatternId: 'arpeggio-pima',
    requiredChordIds: ['Am', 'C', 'G', 'Em'],
    tipVi: 'Ngón cái (P) phụ trách 3 dây trầm (6-5-4), ngón trỏ (i) dây 3, giữa (m) dây 2, áp út (a) dây 1 — giữ cổ tay cong tự nhiên.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Am' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Em' }],
      },
      {
        label: 'Part A',
        measures: [
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Em' },
          { chordId: 'Am' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Part B',
        measures: [
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Em' }, { chordId: 'Am' },
          { chordId: 'C' }, { chordId: 'Em' }, { chordId: 'Am' }, { chordId: 'Am' },
        ],
      },
    ],
  },
  {
    id: 'g2-crossing-f-barre',
    titleVi: 'Bước qua hợp âm F',
    subtitleVi: 'Vòng Pop 4 hợp âm C – G – Am – F luyện chinh phục hợp âm chặn đầu tiên',
    grade: 2,
    moduleId: 'g2-m6',
    style: 'Pop Ballad',
    bpm: 84,
    timeSignature: '4/4',
    key: 'C',
    defaultCapo: 0,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['C', 'G', 'Am', 'F'],
    tipVi: 'Hãy tập ở tốc độ 70% trước. Khi tay trái mỏi vì bấm F, nghỉ 30 giây vẩy nhẹ cổ tay rồi tập tiếp — đừng gồng cứng ngón cái.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'C' }, { chordId: 'G' }, { chordId: 'Am' }, { chordId: 'F' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Am' }, { chordId: 'F' },
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'F' }, { chordId: 'F' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'F' }, { chordId: 'C' }, { chordId: 'G' }, { chordId: 'Am' },
          { chordId: 'F' }, { chordId: 'G' }, { chordId: 'C' }, { chordId: 'C' },
        ],
      },
    ],
  },
  {
    id: 'g2-midnight-six-eight',
    titleVi: 'Đêm chậm 6/8 (D7)',
    subtitleVi: 'Nhịp 6/8 lắng đọng với G – Em – C – D7 (cảm giác 2 cụm 3 phách)',
    grade: 2,
    moduleId: 'g2-m4',
    style: 'Pop Ballad',
    bpm: 64,
    timeSignature: '6/8',
    key: 'G',
    defaultCapo: 0,
    strummingPatternId: 'slow-6-8',
    requiredChordIds: ['G', 'Em', 'C', 'D7'],
    tipVi: 'Đếm "1 – 2 – 3 – 4 – 5 – 6" với phách 1 mạnh nhất và phách 4 nhấn nhẹ hơn một chút để tạo độ đung đưa.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'G' }, { chordId: 'Em' }, { chordId: 'C' }, { chordId: 'D7' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'G' }, { chordId: 'Em' }, { chordId: 'C' }, { chordId: 'D7' },
          { chordId: 'G' }, { chordId: 'Em' }, { chordId: 'C' }, { chordId: 'D7' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'C' }, { chordId: 'D7' }, { chordId: 'G' }, { chordId: 'Em' },
          { chordId: 'C' }, { chordId: 'D7' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
    ],
  },

  // ==================== GRADE 3 (5 SONGS) ====================
  {
    id: 'g3-indie-barre-groove',
    titleVi: 'Indie Barre Groove',
    subtitleVi: 'Kết hợp nhịp móc kép 16th với chuyển đổi F và Bm mượt mà',
    grade: 3,
    moduleId: 'g3-m7',
    style: 'Rock / Power',
    bpm: 102,
    timeSignature: '4/4',
    key: 'C',
    defaultCapo: 0,
    strummingPatternId: 'pop-16th',
    requiredChordIds: ['F', 'C', 'G', 'Am', 'Bm'],
    tipVi: 'Giữ bàn tay phải luôn quét đều theo lưới móc kép 1-e-&-a, chỉ thả lực tay trái nhẹ giữa các hợp âm chặn để đỡ mỏi.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'C' }, { chordId: 'G' }, { chordId: 'Am' }, { chordId: 'F' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'C' }, { chordId: 'Bm' }, { chordId: 'Am' }, { chordId: 'F' },
          { chordId: 'C' }, { chordId: 'G' }, { chordId: 'F' }, { chordId: 'G' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'F' }, { chordId: 'G' }, { chordId: 'C' }, { chordId: 'Am' },
          { chordId: 'F' }, { chordId: 'Bm' }, { chordId: 'G' }, { chordId: 'C' },
        ],
      },
    ],
  },
  {
    id: 'g3-sus-add9-colors',
    titleVi: 'Sắc màu Sus & Add9',
    subtitleVi: 'Khóa cố định ngón 3 & 4 trên G – Em7 – Cadd9 – Dsus4 cực mượt',
    grade: 3,
    moduleId: 'g3-m8',
    style: 'Pop Ballad',
    bpm: 86,
    timeSignature: '4/4',
    key: 'G',
    defaultCapo: 2,
    strummingPatternId: 'pop-16th',
    requiredChordIds: ['G', 'Em7', 'Cadd9', 'Dsus4'],
    tipVi: 'Thử bật Capo ngăn 2! Ngón áp út (3) và ngón út (4) gần như giữ yên tại ngăn 3 dây 2 và 1 suốt cả bài.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Em7' }, { chordId: 'G' }, { chordId: 'Dsus4' }, { chordId: 'Cadd9' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Em7' }, { chordId: 'G' }, { chordId: 'Dsus4' }, { chordId: 'Cadd9' },
          { chordId: 'Em7' }, { chordId: 'G' }, { chordId: 'Cadd9' }, { chordId: 'Dsus4' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'Cadd9' }, { chordId: 'Dsus4' }, { chordId: 'G', secondChordId: 'Em7' }, { chordId: 'Cadd9' },
          { chordId: 'Cadd9' }, { chordId: 'Dsus4' }, { chordId: 'G' }, { chordId: 'G' },
        ],
      },
    ],
  },
  {
    id: 'g3-hammer-folk-groove',
    titleVi: 'Giai điệu Hammer-on Folk',
    subtitleVi: 'Đường bass C → G/B → Am → F kết hợp màu Dsus2 và biến tấu luyến ngón',
    grade: 3,
    moduleId: 'g3-m8',
    style: 'Folk / Acoustic',
    bpm: 94,
    timeSignature: '4/4',
    key: 'C',
    defaultCapo: 0,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['C', 'G/B', 'Am', 'F', 'Dsus2'],
    tipVi: 'Chú ý chuỗi bass đi xuống C (dây 5 ngăn 3) → G/B (dây 5 ngăn 2) → Am (dây 5 buông). Có thể nhấn Hammer-on trên dây 4 ngăn 2 của C và Am.',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'C' }, { chordId: 'G/B' }, { chordId: 'Am' }, { chordId: 'F' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'C' }, { chordId: 'G/B' }, { chordId: 'Am' }, { chordId: 'F' },
          { chordId: 'C' }, { chordId: 'Dsus2' }, { chordId: 'F' }, { chordId: 'F' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'F' }, { chordId: 'C' }, { chordId: 'G/B' }, { chordId: 'Am' },
          { chordId: 'Dsus2' }, { chordId: 'F' }, { chordId: 'C' }, { chordId: 'C' },
        ],
      },
    ],
  },
  {
    id: 'g3-minor-barre-ballad',
    titleVi: 'Bản Ballad Si thứ',
    subtitleVi: 'Thế chặn A-shape Bm dẫn dắt vòng Bm – G – D – A đầy cảm xúc',
    grade: 3,
    moduleId: 'g3-m7',
    style: 'Pop Ballad',
    bpm: 80,
    timeSignature: '4/4',
    key: 'Bm',
    defaultCapo: 0,
    strummingPatternId: 'old-faithful',
    requiredChordIds: ['Bm', 'G', 'D', 'A'],
    tipVi: 'Khi chuyển A → Bm, chỉ trượt toàn bộ khối 3 ngón lên 2 ngăn rồi đặt ngón trỏ chặn ngăn 2!',
    sections: [
      {
        label: 'Intro',
        measures: [{ chordId: 'Bm' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'A' }],
      },
      {
        label: 'Verse',
        measures: [
          { chordId: 'Bm' }, { chordId: 'G' }, { chordId: 'D' }, { chordId: 'A' },
          { chordId: 'Bm' }, { chordId: 'G' }, { chordId: 'A' }, { chordId: 'A' },
        ],
      },
      {
        label: 'Chorus',
        measures: [
          { chordId: 'G' }, { chordId: 'D' }, { chordId: 'A' }, { chordId: 'Bm' },
          { chordId: 'G' }, { chordId: 'A' }, { chordId: 'Bm' }, { chordId: 'Bm' },
        ],
      },
    ],
  },
  {
    id: 'g3-am-pentatonic-jam',
    titleVi: 'Vòng Jam Pentatonic La thứ',
    subtitleVi: 'Nhạc đệm Am – Dm – E7 – F để tập chạy câu ứng tác Am Pentatonic ngăn 5',
    grade: 3,
    moduleId: 'g3-m9',
    style: 'Blues',
    bpm: 92,
    timeSignature: '4/4',
    key: 'Am',
    defaultCapo: 0,
    strummingPatternId: 'folk-4-4',
    requiredChordIds: ['Am', 'Dm', 'E7', 'F'],
    tipVi: 'Hãy tắt tiếng đàn hoặc giảm âm lượng Guitar đệm một chút rồi tự chạy câu ngắn 3–4 nốt trong Am Pentatonic (ngăn 5–8), dừng lại ở nốt A (dây 4 ngăn 7) khi về ô Am!',
    sections: [
      {
        label: 'Jam Cycle 1',
        measures: [
          { chordId: 'Am' }, { chordId: 'Am' }, { chordId: 'Dm' }, { chordId: 'Dm' },
          { chordId: 'Am' }, { chordId: 'F' }, { chordId: 'E7' }, { chordId: 'E7' },
        ],
      },
      {
        label: 'Jam Cycle 2',
        measures: [
          { chordId: 'Am' }, { chordId: 'Dm' }, { chordId: 'Am' }, { chordId: 'F' },
          { chordId: 'Dm' }, { chordId: 'E7' }, { chordId: 'Am' }, { chordId: 'E7' },
        ],
      },
    ],
  },
];

export const SONG_MAP: Record<string, Song> = Object.fromEntries(SONGS.map((s) => [s.id, s]));

export function getSongById(id: string): Song | undefined {
  return Object.prototype.hasOwnProperty.call(SONG_MAP, id) ? SONG_MAP[id] : undefined;
}

export function getAnySongById(id: string): Song | undefined {
  return getSongById(id) ?? getJustinReSongById(id);
}

export function getSongRoutePath(songId: string): string {
  return isJustinReSongId(songId) ? `/song/${songId}` : `/songs/${songId}`;
}

export function getSongsByModuleId(moduleId: string): Song[] {
  return SONGS.filter((s) => s.moduleId === moduleId);
}
