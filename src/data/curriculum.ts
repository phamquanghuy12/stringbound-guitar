import type {
  CurriculumGrade,
  CurriculumModule,
  Lesson,
  PracticeRoutine,
} from '../domain/types';

export const GRADES: CurriculumGrade[] = [
  {
    id: 1,
    titleVi: 'Grade 1 — Giáo trình Người mới (Chuẩn JustinGuitar: Module 0 → Module 7 + thinhnger last course)',
    taglineVi: '8 hợp âm mở cốt lõi (A, D, E, Em, Am, Dm, C, G), Capo, Old Faithful, nhịp 3/4 & 6/8, Air Changes',
    descriptionVi:
      'Bám sát cấu trúc 8 Module của JustinGuitar Grade 1 cùng module tổng ôn cuối khóa thinhnger last course: đi từ lên dây, tư thế, 8 hợp âm mở, nhịp 3/4 & 6/8, Old Faithful, Alternate Picking cho tới trọn bộ 33 bài Play-Along Grade 1 (gồm 10 bài thực chiến Trung bình → Khó).',
    moduleIds: [
      'g1-m0',
      'g1-m1',
      'g1-m2',
      'g1-m3',
      'g1-m4',
      'g1-m5',
      'g1-m6',
      'g1-m7',
      'g1-thinhnger-last-course',
    ],
  },
  {
    id: 2,
    titleVi: 'Grade 2 — Củng cố nhịp điệu, Blues & Nhập môn chặn dây',
    taglineVi: 'Hợp âm 7, 12-Bar Blues, Power Chords, Fingerpicking & hợp âm F Barre',
    descriptionVi:
      'Mở rộng màu sắc hòa âm với bộ hợp âm Dominant 7, làm chủ nhịp 3/4, 6/8, Shuffle, Palm Muting, móc dây P-i-m-a và vượt qua cột mốc lớn đầu tiên: hợp âm chặn F.',
    moduleIds: ['g2-m4', 'g2-m5', 'g2-m6'],
  },
  {
    id: 3,
    titleVi: 'Grade 3 — Trung cấp sơ khởi & Biểu cảm',
    taglineVi: 'Hệ thống Barre di động, Sus/Add9/Slash, Luyến láy & Am Pentatonic',
    descriptionVi:
      'Giải phóng toàn bộ cần đàn với hai thế Barre E-shape & A-shape, thêm màu sắc hiện đại (Sus, Add9, Slash), kỹ thuật Hammer-on/Pull-off/Slide và bước đầu ứng tác solo.',
    moduleIds: ['g3-m7', 'g3-m8', 'g3-m9'],
  },
];

export const MODULES: CurriculumModule[] = [
  // ==================== OFFICIAL JUSTINGUITAR GRADE 1 (MODULES 0 -> 7) ====================
  {
    id: 'g1-m0',
    grade: 1,
    order: 0,
    titleVi: 'Module 0: Trước khi bắt đầu (Guitar Basics)',
    summaryVi: 'Lên dây chuẩn, tư thế ôm đàn, cách cầm phím, đọc sơ đồ hợp âm (Chord Box) và đặt đầu ngón tay.',
    lessonIds: ['l-0-1', 'l-0-2', 'l-0-3'],
    chordIds: [],
    recommendedOmcPairs: [['A', 'D']],
    defaultRoutineId: 'routine-g1-m0',
  },
  {
    id: 'g1-m1',
    grade: 1,
    order: 1,
    titleVi: 'Module 1: Hợp âm A & D — Chơi bài đầu tiên!',
    summaryVi: 'Hai hợp âm đầu tay D & A, ngón trụ Anchor Finger, One-Minute Changes, quạt phách 1 và cách vượt qua đau đầu ngón tay.',
    lessonIds: ['l-1-1', 'l-1-2', 'l-1-3', 'l-1-4', 'l-1-5'],
    chordIds: ['A', 'D'],
    recommendedOmcPairs: [['A', 'D']],
    defaultRoutineId: 'routine-g1-m1',
  },
  {
    id: 'g1-m2',
    grade: 1,
    order: 2,
    titleVi: 'Module 2: Hợp âm E, Nhịp phách & Câu Riff đầu tiên',
    summaryVi: 'Hợp âm E trưởng, ngón trượt dây 3, giữ nhịp 4/4 chắc tay và 2 câu Riff mở màn (Seven Nation Army & Peter Gunn).',
    lessonIds: ['l-2-1', 'l-2-2', 'l-2-3', 'l-2-4'],
    chordIds: ['E'],
    recommendedOmcPairs: [['A', 'E'], ['D', 'E']],
    defaultRoutineId: 'routine-g1-m2',
  },
  {
    id: 'g1-m3',
    grade: 1,
    order: 3,
    titleVi: 'Module 3: Capo, Hợp âm Thứ (Em, Am) & Nhát quạt lên',
    summaryVi: 'Từng bước làm chủ Em & Am, cách kẹp Capo dịch giọng chuẩn xác và thêm Up Strums vào điệu quạt Folk 4/4.',
    lessonIds: ['l-3-1', 'l-3-4', 'l-3-2', 'l-3-3'],
    chordIds: ['Em', 'Am'],
    recommendedOmcPairs: [['Em', 'Am'], ['Am', 'D'], ['Em', 'D']],
    defaultRoutineId: 'routine-g1-m3',
  },
  {
    id: 'g1-m4',
    grade: 1,
    order: 4,
    titleVi: 'Module 4: Metronome, Giãn ngón, Dm & Điệu "Old Faithful"',
    summaryVi: 'Hợp âm Dm, bài tập giãn ngón 1-2-3-4, khóa nhịp với Metronome, đọc Guitar TAB và chinh phục điệu quạt Old Faithful.',
    lessonIds: ['l-4-1', 'l-4-4', 'l-4-2', 'l-4-5', 'l-4-3'],
    chordIds: ['Dm'],
    recommendedOmcPairs: [['Dm', 'Em'], ['Am', 'Dm'], ['D', 'Dm']],
    defaultRoutineId: 'routine-g1-m4',
  },
  {
    id: 'g1-m5',
    grade: 1,
    order: 5,
    titleVi: 'Module 5: Hợp âm C trưởng, Nhạc lý, Nhịp 3/4 & Riff 2 dây',
    summaryVi: 'Hợp âm C trưởng, vòng 12 nốt nhạc lý, nhấn phách quạt, nhịp Waltz 3/4 và kỹ thuật Let Ring trên 2 dây.',
    lessonIds: ['l-5-1', 'l-5-2', 'l-5-3', 'l-5-4', 'l-5-5'],
    chordIds: ['C'],
    recommendedOmcPairs: [['Am', 'C'], ['C', 'Em'], ['C', 'D']],
    defaultRoutineId: 'routine-g1-m5',
  },
  {
    id: 'g1-m6',
    grade: 1,
    order: 6,
    titleVi: 'Module 6: Hợp âm G trưởng, Nhịp 6/8 & Alternate Picking',
    summaryVi: 'Hoàn thiện đủ 8 hợp âm mở với G trưởng, làm quen nhịp Ballad 6/8, gảy xuống–lên luân phiên và Riff 3 dây.',
    lessonIds: ['l-6-1', 'l-6-2', 'l-6-3', 'l-6-4'],
    chordIds: ['G'],
    recommendedOmcPairs: [['G', 'C'], ['G', 'D'], ['G', 'Em']],
    defaultRoutineId: 'routine-g1-m6',
  },
  {
    id: 'g1-m7',
    grade: 1,
    order: 7,
    titleVi: 'Module 7: Air Changes, Dynamics & Tổng kết Grade 1',
    summaryVi: 'Định hình ngón trên không (Air Changes), kiểm soát lực mạnh nhẹ và củng cố bộ bài chơi thuộc lòng.',
    lessonIds: ['l-7-1', 'l-7-2', 'l-7-3'],
    chordIds: [],
    recommendedOmcPairs: [['G', 'C'], ['C', 'D'], ['G', 'D'], ['Am', 'G']],
    defaultRoutineId: 'routine-g1-m7',
  },
  {
    id: 'g1-thinhnger-last-course',
    grade: 1,
    order: 8,
    shortLabel: 'thinhnger last course',
    titleVi: 'thinhnger last course — Luyện tập cuối khóa Grade 1',
    summaryVi:
      '10 ca khúc hay & phổ biến nhất trên JustinGuitar Grade 1 (không trùng 23 bài cũ), xếp tăng dần từ Trung bình → Khó để kiểm chứng trọn vẹn 8 hợp âm mở trước khi lên Grade 2.',
    lessonIds: ['l-g1-tlc-1'],
    chordIds: [],
    recommendedOmcPairs: [['C', 'Dm'], ['G', 'C'], ['Em', 'D'], ['Am', 'G']],
    defaultRoutineId: 'routine-g1-thinhnger-last-course',
  },

  // ==================== GRADE 2 (MODULES 8 -> 10) ====================
  {
    id: 'g2-m4',
    grade: 2,
    order: 8,
    titleVi: 'Module 8: Hợp âm 7 & Hợp âm mở nâng cao',
    summaryVi: 'Bước đệm Fmaj7, bộ hợp âm Dominant 7 (A7, D7, E7, G7, C7) và mở rộng nhịp 3/4, 6/8.',
    lessonIds: ['l-g2-1', 'l-g2-2', 'l-g2-3'],
    chordIds: ['Fmaj7', 'A7', 'D7', 'E7', 'G7', 'C7'],
    recommendedOmcPairs: [['C', 'D7'], ['G', 'G7'], ['C', 'Fmaj7']],
    defaultRoutineId: 'routine-g2-m4',
  },
  {
    id: 'g2-m5',
    grade: 2,
    order: 9,
    titleVi: 'Module 9: 12-Bar Blues, Power Chords & Palm Muting',
    summaryVi: 'Chơi 12-Bar Blues nhịp Shuffle, Power Chords dịch ngăn và chặn lòng bàn tay phải.',
    lessonIds: ['l-g2-4', 'l-g2-5', 'l-g2-6'],
    chordIds: ['E5', 'A5', 'G5', 'C5', 'D5'],
    recommendedOmcPairs: [['A7', 'D7'], ['D7', 'E7'], ['G5', 'C5']],
    defaultRoutineId: 'routine-g2-m5',
  },
  {
    id: 'g2-m6',
    grade: 2,
    order: 10,
    titleVi: 'Module 10: Fingerpicking cơ bản & Chinh phục F Barre',
    summaryVi: 'Móc rải dây P-i-m-a, vượt qua hợp âm chặn F và tập nhịp móc kép 16th.',
    lessonIds: ['l-g2-7', 'l-g2-8', 'l-g2-9'],
    chordIds: ['F', 'Am7', 'Dm7'],
    recommendedOmcPairs: [['C', 'F'], ['G', 'F'], ['Am', 'F']],
    defaultRoutineId: 'routine-g2-m6',
  },

  // ==================== GRADE 3 (MODULES 11 -> 13) ====================
  {
    id: 'g3-m7',
    grade: 3,
    order: 11,
    titleVi: 'Module 11: Hệ thống Barre Chords (E-shape & A-shape)',
    summaryVi: 'Nắm quy luật di chuyển 2 thế bấm chặn trên toàn bộ cần đàn mà không mỏi cổ tay.',
    lessonIds: ['l-g3-1', 'l-g3-2'],
    chordIds: ['Fm', 'F#m', 'Gm', 'Bm', 'B', 'C#m'],
    recommendedOmcPairs: [['G', 'Bm'], ['D', 'Bm'], ['F', 'Gm']],
    defaultRoutineId: 'routine-g3-m7',
  },
  {
    id: 'g3-m8',
    grade: 3,
    order: 12,
    titleVi: 'Module 12: Màu sắc Sus/Add9/Slash & Kỹ thuật Luyến láy',
    summaryVi: 'Tạo chiều sâu đệm hát bằng hợp âm treo, đảo bass và Hammer-on / Pull-off / Slide.',
    lessonIds: ['l-g3-3', 'l-g3-4'],
    chordIds: ['Dsus2', 'Dsus4', 'Asus2', 'Asus4', 'Cadd9', 'Em7', 'G/B'],
    recommendedOmcPairs: [['G', 'Cadd9'], ['D', 'Dsus4'], ['C', 'G/B']],
    defaultRoutineId: 'routine-g3-m8',
  },
  {
    id: 'g3-m9',
    grade: 3,
    order: 13,
    titleVi: 'Module 13: Âm giai Pentatonic & Ứng tác cơ bản',
    summaryVi: 'Chạy ngón Am Pentatonic thế 1, Alternate Picking và tự tạo câu solo ngắn trên nền đệm.',
    lessonIds: ['l-g3-5', 'l-g3-6'],
    chordIds: [],
    recommendedOmcPairs: [['Am', 'Dm'], ['Dm', 'E7']],
    defaultRoutineId: 'routine-g3-m9',
  },
];

export const LESSONS: Lesson[] = [
  // ==================== GRADE 1 · MODULE 0: BEFORE YOU BEGIN ====================
  {
    id: 'l-0-1',
    moduleId: 'g1-m0',
    grade: 1,
    order: 1,
    titleVi: 'Cách lên dây đàn Guitar chuẩn (Tuning)',
    subtitleVi: 'Thứ tự 6 dây Standard E-A-D-G-B-E và quy tắc vặn căng lên đúng chuẩn',
    durationMinutes: 5,
    newChordIds: [],
    focusChordIds: [],
    objectivesVi: [
      'Ghi nhớ tên 6 dây buông từ dày đến mỏng (6 → 1): E2 – A2 – D3 – G3 – B3 – E4.',
      'Hiểu ký hiệu trầm (Flat / ♭) cần vặn căng dây và cao (Sharp / ♯) cần nới lỏng dây.',
      'Tự lên dây cả 6 dây vào vùng xanh (±5 cents) bằng Tuner tích hợp.',
    ],
    stepsVi: [
      {
        heading: '1. Nhớ tên 6 dây trong 10 giây',
        body: 'Từ dây dày nhất trên cùng xuống dây mỏng nhất dưới cùng là E – A – D – G – B – E (mẹo nhớ kinh điển của Justin: "Eddie Ate Dynamite, Good Bye Eddie").',
      },
      {
        heading: '2. Quy tắc "Lên từ dưới lên"',
        body: 'Nếu dây đang hơi cao (Sharp), hãy nới dây xuống hơi thấp hơn chuẩn một chút rồi vặn căng ngược lên đúng 0¢ — bánh răng khóa đàn sẽ giữ dây ổn định, ít bị tụt hơn.',
      },
      {
        heading: '3. Lên dây trước MỌI buổi tập',
        body: 'Bấm nút Tuner ở thanh trên cùng ngay bây giờ để kiểm tra cả 6 dây. Tai của bạn sẽ phát triển nhanh hơn rất nhiều khi luôn nghe đúng cao độ.',
      },
    ],
    commonMistakesVi: [
      'Vặn nhầm khóa của dây kế bên rồi kéo quá căng làm đứt dây — luôn lần theo dây từ ngựa lên đúng chốt khóa trước khi xoay.',
      'Bỏ qua bước lên dây khi mới học vì nghĩ "nghe tạm ổn".',
    ],
    passCriteriaVi: [
      'Đọc vanh vách tên 6 dây từ dây 6 xuống dây 1.',
      'Tự chỉnh cả 6 dây vào vùng xanh trên Tuner.',
    ],
  },
  {
    id: 'l-0-2',
    moduleId: 'g1-m0',
    grade: 1,
    order: 2,
    titleVi: 'Tư thế ôm đàn & Cách cầm phím gảy (Posture & Pick)',
    subtitleVi: 'Cầm đàn thoải mái, thả lỏng vai và quét phím êm qua 6 dây',
    durationMinutes: 5,
    newChordIds: [],
    focusChordIds: [],
    strummingPatternId: 'strum-beat-1',
    objectivesVi: [
      'Đặt thân đàn vững trên đùi thuận, mặt đàn áp gần bụng và vuông góc mặt đất.',
      'Cầm phím bằng cạnh đốt ngoài ngón trỏ và ngón cái (không bóp cứng đầu ngón).',
      'Quét thử xuống dây đều, nhẹ và mượt mà không bị vướng phím.',
    ],
    stepsVi: [
      {
        heading: '1. Tư thế ngồi tự nhiên',
        body: 'Ngồi thẳng lưng trên ghế không có tay vịn. Đừng nghiêng ngửa thùng đàn lên trời để nhìn dây — hãy hơi cúi đầu nhìn nhẹ cạnh trên cần đàn (nơi có các chấm đánh dấu ngăn 3, 5, 7, 9).',
      },
      {
        heading: '2. Cách cầm phím chuẩn JustinGuitar',
        body: 'Uốn cong ngón trỏ như hình chữ C, đặt phím nằm trên cạnh ngón trỏ hướng vuông góc với ngón tay rồi kẹp nhẹ bằng ngón cái. Chỉ để lộ khoảng 4–6mm mũi phím và dùng phím mỏng (~0.46–0.60mm) khi mới tập đệm.',
      },
    ],
    commonMistakesVi: [
      'Kẹp phím giữa đầu ngón cái và đầu ngón trỏ giống cầm bút khiến phím dễ xoay trượt và tạo tiếng đánh bị gắt.',
      'Gồng cứng vai phải khiến bàn tay không lắc theo nhịp được.',
    ],
    passCriteriaVi: [
      'Cầm phím chắc nhưng vẫn hơi nhún được khi lướt nhẹ qua 6 dây.',
      'Chơi thử bài khởi động phách 1 ở Module 0 thấy cổ tay thoải mái.',
    ],
  },
  {
    id: 'l-0-3',
    moduleId: 'g1-m0',
    grade: 1,
    order: 3,
    titleVi: 'Đọc sơ đồ hợp âm (Chord Box) & Đặt đầu ngón tay',
    subtitleVi: 'Hiểu mọi ký hiệu O, X, số ngón 1–4 và quy tắc vàng đặt sát thanh ngăn',
    durationMinutes: 5,
    newChordIds: [],
    focusChordIds: ['Em'],
    objectivesVi: [
      'Đọc thành thạo sơ đồ hợp âm: 6 đường dọc = 6 dây (trái nhất là dây 6 dày nhất), đường ngang = thanh ngăn (fret).',
      'Phân biệt số ngón tay trái: 1 = trỏ, 2 = giữa, 3 = áp út, 4 = út; ký hiệu O = dây buông, X = không đánh.',
      'Bấm bằng phần chóp đầu ngón ngay sát phía sau thanh ngăn sắt để tiếng trong mà ít tốn lực nhất.',
    ],
    stepsVi: [
      {
        heading: '1. Giải mã sơ đồ hợp âm (Chord Box)',
        body: 'Nhìn sơ đồ hợp âm Em mẫu bên dưới: đường đậm trên cùng là lược đàn (nut). Hai vòng tròn màu cam ghi số 2 và 3 nghĩa là đặt ngón giữa vào dây 5 ngăn 2 và ngón áp út vào dây 4 ngăn 2. Các chữ O nghĩa là đánh buông.',
      },
      {
        heading: '2. Quy tắc vàng: Bấm sát thanh ngăn sắt',
        body: 'Đừng bấm ở chính giữa hay sát mép trái ô ngăn! Đặt chóp đầu ngón ngay sát thanh sắt bên phải của ô ngăn (nhưng không đè lên thanh sắt) sẽ giúp dây kêu sạch với chỉ 50% lực bấm.',
      },
    ],
    commonMistakesVi: [
      'Để móng tay trái dài khiến không thể dựng đứng đầu ngón tay vuông góc với mặt phím.',
      'Đè bẹt đốt ngón tay làm chạm tịt dây mỏng nằm ngay bên dưới.',
    ],
    passCriteriaVi: [
      'Nhìn bất kỳ sơ đồ hợp âm nào cũng chỉ đúng vị trí dây, ngăn và ngón tay cần đặt.',
      'Bấm thử Em và rải từng dây mẫu nghe không bị rè.',
    ],
  },

  // ==================== GRADE 1 · MODULE 1: A & D CHORDS ====================
  {
    id: 'l-1-1',
    moduleId: 'g1-m1',
    grade: 1,
    order: 4,
    titleVi: 'Hợp âm D trưởng (D Major)',
    subtitleVi: 'Hợp âm mở đầu tiên tươi sáng, chỉ đánh 4 dây dưới',
    durationMinutes: 6,
    newChordIds: ['D'],
    focusChordIds: ['D'],
    micCheckChordIds: ['D'],
    objectivesVi: [
      'Đặt chuẩn 3 ngón của hợp âm D: ngón 1 dây 3 ngăn 2, ngón 2 dây 1 ngăn 2, ngón 3 dây 2 ngăn 3.',
      'Chỉ rải 4 dây dưới (dây 4 → dây 1), tránh đánh vào dây 6 và dây 5.',
      'Giữ dây 1 ngăn 2 vang trong không bị ngón áp út chạm tịt.',
    ],
    stepsVi: [
      {
        heading: '1. Xếp ngón hình tam giác',
        body: 'Đặt ngón trỏ (1) ở dây 3 ngăn 2, ngón giữa (2) ở dây 1 ngăn 2, cuối cùng đặt ngón áp út (3) vào dây 2 ngăn 3. Dây 4 đánh buông làm nốt bass Rê (D).',
      },
      {
        heading: '2. Kiểm tra từng dây (Chord Perfect)',
        body: 'Gảy chậm từng dây 4 → 3 → 2 → 1 và đối chiếu với âm thanh mẫu trong sơ đồ. Nếu dây 1 bị "tạch", hãy dựng thẳng đốt cuối ngón áp út và hơi xoay cổ tay về phía trước.',
      },
    ],
    commonMistakesVi: [
      'Quạt luôn cả 6 dây làm dính tiếng dây 6 (E) khiến hợp âm D bị đục.',
      'Ngón áp út nằm nghiêng đụng vào dây 1 bên dưới.',
    ],
    passCriteriaVi: [
      'Cả 4 dây (4-3-2-1) của hợp âm D kêu tròn và sáng khi rải chậm.',
    ],
  },
  {
    id: 'l-1-2',
    moduleId: 'g1-m1',
    grade: 1,
    order: 5,
    titleVi: 'Hợp âm A trưởng (kiểu 2-1-3) & Ngón trụ Anchor Finger',
    subtitleVi: 'Thế bấm độc quyền của JustinGuitar giúp chuyển A ↔ D nhanh gấp đôi',
    durationMinutes: 7,
    newChordIds: ['A'],
    focusChordIds: ['A', 'D'],
    micCheckChordIds: ['A', 'D'],
    objectivesVi: [
      'Bấm hợp âm A với ngón trỏ (1) ở dây 3 ngăn 2, ngón giữa (2) ở dây 4 ngăn 2, ngón áp út (3) ở dây 2 ngăn 2.',
      'Hiểu và giữ cố định ngón trỏ (Anchor Finger) trên dây 3 ngăn 2 khi chuyển qua lại A ↔ D.',
      'Rải từ dây 5 xuống dây 1, tránh dây 6.',
    ],
    stepsVi: [
      {
        heading: '1. Vì sao nên bấm A kiểu 2-1-3 thay vì 1-2-3?',
        body: 'Khi ngón trỏ (1) nằm ở dây 3 ngăn 2, nó nằm CHÍNH XÁC tại vị trí của hợp âm D (và chỉ cần trượt 1 ngăn sang E ở Module 2)! Nhờ vậy bạn có 1 chiếc mỏ neo cố định cho cả 3 hợp âm đầu tiên.',
      },
      {
        heading: '2. Thực hành chuyển A ↔ D giữ ngón trụ',
        body: 'Từ A, giữ chặt ngón trỏ trên dây 3 ngăn 2. Nhấc ngón giữa đưa xuống dây 1 ngăn 2 và kéo nhẹ ngón áp út lên dây 2 ngăn 3 để sang D — tuyệt đối không nhấc ngón trỏ rời dây!',
      },
    ],
    commonMistakesVi: [
      'Nhấc cả 3 ngón lên không trung rồi xếp lại từ đầu mỗi lần chuyển A ↔ D.',
      'Ngón áp út chạm vào dây 1 buông làm tịt nốt E cao của hợp âm A.',
    ],
    passCriteriaVi: [
      'Rải sạch 5 dây hợp âm A (5→1) và chuyển A ↔ D mượt bằng ngón trụ.',
    ],
  },
  {
    id: 'l-1-3',
    moduleId: 'g1-m1',
    grade: 1,
    order: 6,
    titleVi: 'One-Minute Changes (OMC) A ↔ D — Tăng tốc chuyển hợp âm',
    subtitleVi: 'Bài tập 60 giây kinh điển của JustinGuitar giúp xây trí nhớ cơ bắp nhanh nhất',
    durationMinutes: 6,
    newChordIds: [],
    focusChordIds: ['A', 'D'],
    objectivesVi: [
      'Phân biệt rõ hai bài tập bổ trợ: Chord Perfect (luyện chính xác từng dây) và One-Minute Changes (luyện tốc độ chuyển).',
      'Giữ chặt ngón trỏ trụ (Anchor Finger) trên dây 3 ngăn 2 trong suốt 60 giây chuyển qua lại A ↔ D.',
      'Ghi lại kỷ lục cá nhân mỗi ngày trong Practice Assistant để nhìn thấy sự tiến bộ rõ rệt.',
    ],
    stepsVi: [
      {
        heading: '1. Luật chơi chuẩn của One-Minute Changes',
        body: 'Mở tab One-Minute Changes trong Practice Assistant, chọn cặp A ↔ D và bấm đồng hồ 60 giây. Quạt gọn 1 nhát A rồi chuyển ngay sang D, lặp đi lặp lại càng nhiều lần càng tốt. Đừng dừng lại chỉnh từng ngón giữa chừng — chỉ cần hợp âm nghe nhận ra được là tính 1 lần!',
      },
      {
        heading: '2. Hai cột mốc cần nhớ: 30 lần và 60 lần/phút',
        body: 'Khi đạt từ 30 lần/phút trở lên, bạn đã đủ tốc độ chơi mượt các bài hát chậm ở Module 1. Khi chạm mốc 60 lần/phút (trung bình 1 giây/lần chuyển), đôi tay đã hình thành phản xạ tự động để chuyển sang nhịp nhanh hơn.',
      },
    ],
    commonMistakesVi: [
      'Cố bấm hoàn hảo không một chút rè trong lúc bấm giờ 60 giây khiến tốc độ bị khựng lại.',
      'Nhấc ngón trỏ rời khỏi dây 3 khi chuyển nhanh làm mất trục định vị A ↔ D.',
    ],
    passCriteriaVi: [
      'Đạt ≥30 lần chuyển A ↔ D trong 60 giây (mục tiêu chuẩn JustinGuitar: 60 lần/phút).',
    ],
  },
  {
    id: 'l-1-4',
    moduleId: 'g1-m1',
    grade: 1,
    order: 7,
    titleVi: 'Quạt đúng phách 1 (4/4) & Chơi bài hát đầu tiên!',
    subtitleVi: 'Chiến lược đệm trọn bài chỉ với 1 nhát quạt mỗi ô nhịp mà vẫn đúng nhạc như bản thu',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: ['D', 'A'],
    strummingPatternId: 'strum-beat-1',
    objectivesVi: [
      'Đếm lớn và đều 4 phách "1 – 2 – 3 – 4" theo nhịp trống mà không dừng lại khi đổi tay trái.',
      'Áp dụng chiến lược "quạt dứt khoát ở phách 1, dùng phách 2–3–4 chuẩn bị hợp âm tiếp theo".',
      'Chơi trọn vẹn ít nhất 2 bài hát Play-Along đầu tay của Module 1.',
    ],
    stepsVi: [
      {
        heading: '1. Nguyên tắc vàng của người mới: Không bao giờ dừng nhịp đếm',
        body: 'Nghe mẫu quạt phách 1 bên dưới và đếm thành tiếng "MỘT – hai – ba – bốn". Ngay sau khi quạt ở phách 1, bạn có trọn 3 phách còn lại để chuyển tay sang hợp âm mới sao cho kịp vang lên ở phách 1 ô nhịp tiếp theo.',
      },
      {
        heading: '2. Chơi bài hát đầu tiên ngay hôm nay',
        body: 'Mở bài "Dance The Night Away (D – A)" trong Play-Along (có thể hạ tốc độ về 80% nếu cần). Sau khi trôi chảy, thử tiếp "Born in the U.S.A. / Hai hợp âm A – D" với 4 nhát quạt xuống và bài thử thách nhẹ nhịp 3/4 "Vũ điệu đồng quê".',
      },
    ],
    commonMistakesVi: [
      'Đợi đến đúng phách 1 ô mới rồi mới bắt đầu nhấc ngón tay trái chuyển hợp âm khiến bị trễ nhịp.',
      'Quạt nhỏ dần hoặc ngập ngừng khi đến lượt hợp âm chưa quen.',
    ],
    passCriteriaVi: [
      'Chơi liền mạch trọn bài "Dance The Night Away" ở 85%–100% tốc độ không dừng nhịp.',
    ],
  },
  {
    id: 'l-1-5',
    moduleId: 'g1-m1',
    grade: 1,
    order: 8,
    titleVi: 'Vượt qua đau đầu ngón tay & Cách luyện tập 10–15 phút/ngày',
    subtitleVi: 'Bí quyết sống còn giúp vượt qua 2 tuần đầu êm ái và giữ lửa tiến bộ mỗi ngày',
    durationMinutes: 5,
    newChordIds: [],
    focusChordIds: [],
    objectivesVi: [
      'Hiểu quá trình hình thành lớp chai tự nhiên (calluses) ở đầu ngón tay trong 2–4 tuần đầu.',
      'Phân biệt rõ cảm giác ê rát bề mặt bình thường với dấu hiệu phồng rộp/đau khớp cần nghỉ ngay.',
      'Biết cách chia nhỏ 10–15 phút tập có cấu trúc mỗi ngày hiệu quả gấp nhiều lần tập dồn cuối tuần.',
    ],
    stepsVi: [
      {
        heading: '1. Quy tắc bảo vệ đầu ngón tay trong 2 tuần đầu',
        body: 'Đau rát đầu ngón tay là trải nghiệm ai học guitar cũng gặp — da cần 2–3 tuần để dày lên. Hãy chỉ tập 10–15 phút mỗi ngày (hoặc 2 lần × 10 phút), tuyệt đối không cố bấm 1 tiếng liên tục gây phồng nước khiến bạn phải nghỉ cả tuần. Tránh tập ngay sau khi vừa tắm hoặc rửa bát vì da đầu ngón đang mềm.',
      },
      {
        heading: '2. Công thức buổi tập 10 phút chuẩn JustinGuitar',
        body: 'Bấm "Nạp lịch tập Module 1" ở bên dưới để chạy đúng chu trình: 2 phút Chord Perfect (D & A) → 1 phút One-Minute Changes (A ↔ D) → 2 phút tập quạt đều nhịp → 5 phút chơi bài hát thật. Luôn kết thúc buổi tập bằng việc chơi nhạc để não bộ háo hức cầm đàn vào hôm sau!',
      },
      {
        heading: '3. Khi nào bạn sẵn sàng sang Module 2?',
        body: 'Bạn không cần chờ đến khi chơi hoàn hảo tuyệt đối. Chỉ cần bấm D & A tương đối sạch tiếng, đạt ≥30 lần/phút OMC A ↔ D và chơi trọn được 1–2 bài Module 1 là hãy tự tin tiến lên Module 2!',
      },
    ],
    commonMistakesVi: [
      'Bấm mạnh gấp đôi mức cần thiết vì sợ dây rè — hãy kiểm tra xem đầu ngón đã đặt sát thanh ngăn sắt chưa thay vì siết cổ tay.',
      'Bỏ bẵng 5 ngày rồi tập bù 2 tiếng vào Chủ nhật khiến đầu ngón tay mãi không kịp chai và trí nhớ cơ bắp bị reset.',
    ],
    passCriteriaVi: [
      'Hoàn thành ít nhất 3 buổi tập ngắn (10–15 phút) bằng Lịch tập Module 1 mà đầu ngón tay không bị phồng rộp.',
    ],
  },

  // ==================== GRADE 1 · MODULE 2: E CHORD & RHYTHM ====================
  {
    id: 'l-2-1',
    moduleId: 'g1-m2',
    grade: 1,
    order: 9,
    titleVi: 'Hợp âm E trưởng (E Major) & Ngón trượt dây 3',
    subtitleVi: 'Hợp âm vang dày đầy đủ 6 dây mở khóa hàng chục bài Rock & Folk cổ điển',
    durationMinutes: 6,
    newChordIds: ['E'],
    focusChordIds: ['E', 'A'],
    micCheckChordIds: ['E'],
    objectivesVi: [
      'Bấm chuẩn hợp âm E trưởng (ngón 1 dây 3 ngăn 1, ngón 2 dây 5 ngăn 2, ngón 3 dây 4 ngăn 2).',
      'Trượt ngón trỏ dọc dây 3 giữa ngăn 2 (A/D) và ngăn 1 (E) để định vị tức thì.',
    ],
    stepsVi: [
      {
        heading: '1. Dựng thế bấm E trưởng 6 dây',
        body: 'Đặt ngón trỏ (1) vào dây 3 ngăn 1, ngón giữa (2) vào dây 5 ngăn 2 và ngón áp út (3) vào dây 4 ngăn 2. Rải mạnh trọn vẹn cả 6 dây.',
      },
      {
        heading: '2. Đường ray trượt A ↔ E',
        body: 'Nhờ bấm A theo kiểu 2-1-3 ở Module 1, ngón trỏ của bạn đã nằm sẵn trên dây 3! Khi chuyển A → E chỉ cần trượt ngón trỏ về ngăn 1 rồi đặt cặp ngón 2-3 lên dây 5-4.',
      },
    ],
    commonMistakesVi: [
      'Ngón trỏ hơi xệ xuống chạm tịt dây 2 buông (B).',
    ],
    passCriteriaVi: [
      'Rải đủ 6 dây hợp âm E vang trong, đạt ≥30 lần/phút cặp A ↔ E.',
    ],
  },
  {
    id: 'l-2-2',
    moduleId: 'g1-m2',
    grade: 1,
    order: 10,
    titleVi: 'Tam giác chuyển hợp âm A – D – E & Nhịp 4/4 chắc tay',
    subtitleVi: 'Chuyển từ quạt phách 1 sang quạt đủ 4 phách xuống (↓ ↓ ↓ ↓) không lạc nhịp',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: ['A', 'D', 'E'],
    strummingPatternId: 'down-quarter',
    objectivesVi: [
      'Làm chủ 3 cặp chuyển hợp âm A ↔ D, A ↔ E và D ↔ E.',
      'Giậm chân đều theo 4 phách và quạt xuống 4 nhát mỗi ô nhịp.',
    ],
    stepsVi: [
      {
        heading: '1. Kỹ thuật chuyển D ↔ E',
        body: 'Từ D, trượt ngón trỏ từ ngăn 2 xuống ngăn 1 trên dây 3, đồng thời gom ngón 2 & 3 nhảy lên dây 5–4 ngăn 2 cùng lúc thay vì đặt rời từng ngón.',
      },
      {
        heading: '2. Quạt xuống 4 phách đều đặn',
        body: 'Nghe mẫu quạt bên dưới và đếm lớn "1 – 2 – 3 – 4". Chuyển hợp âm ngay sau khi hoàn thành nhát quạt thứ 4 để phách 1 ô mới luôn vang đúng lúc.',
      },
    ],
    commonMistakesVi: [
      'Vội vàng tăng tốc ở đoạn hợp âm quen và chậm hẳn lại khi sắp chuyển sang E.',
    ],
    passCriteriaVi: [
      'Đạt ≥30 lần/phút cho cả 3 cặp A↔D, A↔E, D↔E.',
      'Chơi trọn bài "For What It\'s Worth" và "Three Little Birds".',
    ],
  },
  {
    id: 'l-2-3',
    moduleId: 'g1-m2',
    grade: 1,
    order: 11,
    titleVi: 'Câu Riff 1 dây đầu đời: Seven Nation Army',
    subtitleVi: 'Luyện gảy đơn dây, cảm nhận nhịp Rock và chơi ngay giai điệu kinh điển sau 5 phút',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: [],
    riffId: 'riff-seven-nation-army',
    objectivesVi: [
      'Chơi trọn vẹn câu riff 1 dây kinh điển "Seven Nation Army" trên dây 5 (ngăn 7 – 10 – 7 – 5 – 3 – 2).',
      'Rèn độ chính xác mũi phím khi gảy từng dây đơn mà không chạm nhầm dây bên cạnh.',
      'Định vị nhanh các chấm đánh dấu ngăn 3 – 5 – 7 trên cạnh cần đàn.',
    ],
    stepsVi: [
      {
        heading: '1. Làm quen bằng 1 ngón trượt dọc dây 5',
        body: 'Bấm vào từng số trên dòng dây A (dây 5) trong thanh TAB bên dưới để nghe cao độ rồi bấm "Nghe & Tập Riff" ở tốc độ 75%. Ở lượt đầu, bạn cứ dùng 1 ngón trỏ trượt theo thứ tự 7 → 7 → 10 → 7 → 5 → 3 → 2 để bắt trọn nhịp đảo phách.',
      },
      {
        heading: '2. Nâng cấp dùng ngón 1 & ngón 4',
        body: 'Khi đã thuộc giai điệu, thử đặt ngón trỏ (1) ở ngăn 7 và với ngón út (4) sang ngăn 10 — cách bấm này giúp tay trái di chuyển ít hơn và làm nóng khớp cho bài tập 4 ngón tiếp theo.',
      },
    ],
    commonMistakesVi: [
      'Đánh quá mạnh làm dây đập vào thanh ngăn kêu rè, hoặc nhìn chăm chú vào tay phải quên canh chấm ngăn 3–5–7.',
    ],
    passCriteriaVi: [
      'Đánh trơn tru câu riff Seven Nation Army ở tốc độ 80%–100% cùng trống đệm.',
    ],
  },
  {
    id: 'l-2-4',
    moduleId: 'g1-m2',
    grade: 1,
    order: 12,
    titleVi: 'Rèn độc lập 4 ngón tay trái với Peter Gunn Theme',
    subtitleVi: 'Áp dụng quy tắc "1 ngón 1 ngăn" qua câu riff điệp viên kinh điển của JustinGuitar Module 2',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: [],
    riffId: 'riff-peter-gunn',
    objectivesVi: [
      'Thực hành quy tắc "1 ngón 1 ngăn" trên dây 6: ngón 1 = ngăn 2, ngón 2 = ngăn 3, ngón 3 = ngăn 4, ngón 4 = ngăn 5.',
      'Rèn phản xạ độc lập cho ngón áp út (3) và ngón út (4) qua âm nhạc thực thụ thay vì chạy ngón khô khan.',
      'Giữ đều nhịp móc đơn 1 & 2 & 3 & 4 & trên dây 6 buông xen kẽ nốt bấm.',
    ],
    stepsVi: [
      {
        heading: '1. Xếp vị trí tay trái cho đủ 4 ngón',
        body: 'Đặt bàn tay trái ở vùng ngăn 2–5 sao cho mỗi ngón phụ trách đúng một ô ngăn. Gảy chậm câu riff trên thanh TAB bên dưới ở 70% tốc độ: 0 – 0 – 2 (ngón 1) – 0 – 3 (ngón 2) – 0 – 5 (ngón 4) – 4 (ngón 3).',
      },
      {
        heading: '2. Nhấc gọn các ngón không dùng',
        body: 'Mỗi khi đánh về nốt 0 (dây 6 buông), nhấc nhẹ ngón bấm ra khỏi dây chỉ khoảng 1cm — giữ các ngón lơ lửng ngay trên ô ngăn của mình để sẵn sàng đáp xuống nốt kế tiếp đúng nhịp.',
      },
    ],
    commonMistakesVi: [
      'Chỉ dùng ngón trỏ chạy nhảy qua lại giữa ngăn 2–3–5–4, bỏ lỡ hoàn toàn mục đích luyện ngón 3 và ngón út.',
      'Để ngón tay chạm nhẹ vào dây 6 khi đang đánh nốt 0 làm tiếng dây buông bị tịt.',
    ],
    passCriteriaVi: [
      'Đánh liền mạch 4 vòng Peter Gunn Theme dùng đủ cả 4 ngón tay trái ở 80%–100% tốc độ.',
    ],
  },

  // ==================== GRADE 1 · MODULE 3: CAPO, MINOR CHORDS & UP STRUMS ====================
  {
    id: 'l-3-1',
    moduleId: 'g1-m3',
    grade: 1,
    order: 13,
    titleVi: 'Hợp âm Mi thứ (Em — dùng ngón 2-3)',
    subtitleVi: 'Hợp âm thứ mở dễ bấm nhất nhưng cực kỳ quan trọng để xây thói quen chuyển mượt sang E, Am và G',
    durationMinutes: 6,
    newChordIds: ['Em'],
    focusChordIds: ['Em', 'E'],
    micCheckChordIds: ['Em'],
    objectivesVi: [
      'Bấm chuẩn Em bằng ngón giữa (2) dây 5 ngăn 2 và ngón áp út (3) dây 4 ngăn 2.',
      'Hiểu mối liên hệ trực tiếp giữa E trưởng và Em (chỉ nhấc/đặt duy nhất ngón trỏ).',
      'Rải sạch trọn 6 dây nghe rõ sắc thái trầm lắng của hợp âm thứ.',
    ],
    stepsVi: [
      {
        heading: '1. Từ E trưởng sang Em chỉ bằng 1 chuyển động',
        body: 'Đặt tay vào thế bấm E trưởng đã học ở Module 2, sau đó nhấc duy nhất ngón trỏ (1) lên — bạn có ngay hợp âm Mi thứ (Em)! Rải cả 6 dây và so sánh sự thay đổi cảm xúc từ tươi sáng (E) sang sâu lắng (Em).',
      },
      {
        heading: '2. Vì sao nên dùng ngón 2-3 thay vì ngón 1-2?',
        body: 'Dùng ngón 2-3 giúp ngón trỏ của bạn luôn tự do: bạn chỉ mất nửa tích tắc để hạ ngón 1 về E trưởng, dịch nguyên khối 2-3 xuống 1 dây để sang Am, hoặc mở sang G trưởng ở Module 6.',
      },
    ],
    commonMistakesVi: [
      'Bấm Em theo thói quen bằng ngón 1-2 khiến tay bị vướng khi chuyển sang E, Am và C.',
      'Đặt ngón áp út hơi lệch làm chạm tịt dây 3 buông (G).',
    ],
    passCriteriaVi: [
      'Rải sạch 6 dây Em bằng ngón 2-3 và đạt kiểm âm xanh trên Micro/Chord Perfect.',
    ],
  },
  {
    id: 'l-3-4',
    moduleId: 'g1-m3',
    grade: 1,
    order: 14,
    titleVi: 'Hợp âm La thứ (Am) & Chuyển mượt Em ↔ Am',
    subtitleVi: 'Hạ nguyên dáng E trưởng xuống đúng 1 dây để mở khóa kho nhạc Ballad & Pop sâu lắng',
    durationMinutes: 7,
    newChordIds: ['Am'],
    focusChordIds: ['Am', 'Em', 'E'],
    micCheckChordIds: ['Am'],
    objectivesVi: [
      'Bấm hợp âm Am bằng cách hạ trọn khuôn 3 ngón của E trưởng xuống 1 dây (ngón 1 dây 2 ngăn 1, ngón 2 dây 4 ngăn 2, ngón 3 dây 3 ngăn 2).',
      'Chỉ rải từ dây 5 xuống dây 1, tránh đánh vào dây 6 buông.',
      'Chuyển mượt cặp Em ↔ Am nhờ giữ cặp ngón 2-3 di chuyển dính liền như một khối.',
    ],
    stepsVi: [
      {
        heading: '1. E → Am: giữ nguyên dáng, hạ xuống 1 dây',
        body: 'Đặt tay vào E trưởng, sau đó giữ nguyên khoảng cách giữa cả 3 ngón rồi dời đồng thời xuống 1 dây mỏng hơn. Dựng cong đốt cuối ngón trỏ ở dây 2 ngăn 1 để dây 1 buông (E cao) kêu thật trong.',
      },
      {
        heading: '2. Khóa khối ngón 2-3 khi chuyển Em ↔ Am',
        body: 'Trong bài tập OMC Em ↔ Am, hãy giữ ngón 2 và ngón 3 sát cạnh nhau như một cặp thống nhất khi nhảy giữa dây 5–4 (Em) và dây 4–3 (Am), đồng thời hạ ngón trỏ vào dây 2 ngăn 1 cùng lúc.',
      },
    ],
    commonMistakesVi: [
      'Đánh nhầm dây 6 buông (E trầm) khiến hợp âm Am mất nốt bass La chuẩn ở dây 5.',
      'Ngón trỏ đè bẹt làm tịt tiếng dây 1 buông.',
    ],
    passCriteriaVi: [
      'Rải sạch 5 dây hợp âm Am (5→1) và đạt ≥30 lần/phút cặp Em ↔ Am, Am ↔ D.',
    ],
  },
  {
    id: 'l-3-2',
    moduleId: 'g1-m3',
    grade: 1,
    order: 15,
    titleVi: 'Cách kẹp Capo & Dịch giọng bài hát tức thì',
    subtitleVi: 'Mở khóa hàng trăm ca khúc giọng gốc khó chỉ bằng những hợp âm mở bạn đã thuộc',
    durationMinutes: 5,
    newChordIds: [],
    focusChordIds: ['Em', 'Am'],
    objectivesVi: [
      'Hiểu tác dụng của Capo: nâng toàn bộ cao độ dây đàn lên tương ứng số ngăn kẹp.',
      'Biết đặt Capo ngay sát sau thanh ngăn sắt (giống vị trí đầu ngón tay) và thẳng vuông góc với cần đàn.',
      'Sử dụng thành thạo nút Capo (0–7) trong trình Play-Along của Stringbound.',
    ],
    stepsVi: [
      {
        heading: '1. Vị trí kẹp Capo chuẩn không bị phô dây',
        body: 'Kẹp Capo ngay sát thanh sắt bên phải của ô ngăn mong muốn (không đè lên thanh sắt). Sau khi kẹp, rải thử 6 dây buông kiểm tra — nếu nghe hơi cao bị phô, nhấc nhẹ Capo và thả xuống thẳng góc thay vì kéo trượt ngang.',
      },
      {
        heading: '2. Thực hành với Capo ngăn 2',
        body: 'Kẹp Capo ở ngăn 2 (hoặc thử ngay bài "Sing / Moves Like Jagger" đã đặt sẵn Capo 2 trong Play-Along): tay bạn vẫn bấm Em & Am quen thuộc nhưng tiếng đàn vang lên ở giọng F#m – Bm đúng bản gốc!',
      },
    ],
    commonMistakesVi: [
      'Kẹp Capo sát mép trái ô ngăn khiến dây bị rè và phải kéo căng quá mức.',
    ],
    passCriteriaVi: [
      'Kẹp Capo ngăn 2 sao cho cả 6 dây buông vang sạch, không rè và không phô.',
    ],
  },
  {
    id: 'l-3-3',
    moduleId: 'g1-m3',
    grade: 1,
    order: 16,
    titleVi: 'Thêm nhát quạt lên (Up Strums — Điệu Folk 4/4)',
    subtitleVi: 'Bước ngoặt giúp câu đệm nghe bay bổng và tự nhiên như bản thu thật',
    durationMinutes: 8,
    newChordIds: [],
    focusChordIds: ['Em', 'Am', 'D'],
    strummingPatternId: 'folk-4-4',
    objectivesVi: [
      'Thực hiện nhát quạt lên (↑) nhẹ nhàng trên 3–4 dây mỏng mà không kẹt phím.',
      'Giữ cổ tay lắc liên tục đều đặn xuống–lên theo điệu Folk 4/4 (D – D U – D – D U).',
    ],
    stepsVi: [
      {
        heading: '1. Bí mật của nhát quạt lên êm ái',
        body: 'Nhát quạt xuống (↓) có thể quét đầy 5–6 dây, nhưng nhát quạt lên (↑) chỉ cần lướt nhẹ qua 3–4 dây mỏng nhất! Nới lỏng lực kẹp phím thêm một chút để mũi phím hơi nghiêng xuôi theo chiều đi lên.',
      },
      {
        heading: '2. Tập với thanh mẫu điệu Folk 4/4',
        body: 'Bấm "Nghe mẫu" bên dưới và đọc nhẩm "1 – 2 và – 3 – 4 và", sau đó áp dụng ngay vào bài "Sing" và "Lửa trại đêm thu".',
      },
    ],
    commonMistakesVi: [
      'Cố cào mạnh lên cả 6 dây khi quạt lên khiến âm thanh bị chát và hay rơi phím.',
    ],
    passCriteriaVi: [
      'Chơi trơn tru bài "Sing" và "Lửa trại đêm thu" với điệu Folk 4/4.',
    ],
  },

  // ==================== GRADE 1 · MODULE 4: Dm, STRETCHING, METRONOME, TAB & OLD FAITHFUL ====================
  {
    id: 'l-4-1',
    moduleId: 'g1-m4',
    grade: 1,
    order: 17,
    titleVi: 'Hợp âm Rê thứ (Dm) — Hoàn thiện bộ ba hợp âm thứ',
    subtitleVi: 'Khép lại bộ ba hợp âm thứ mở cốt lõi (Em, Am, Dm) và chinh phục góc cổ tay trái',
    durationMinutes: 7,
    newChordIds: ['Dm'],
    focusChordIds: ['Dm', 'Am', 'Em'],
    micCheckChordIds: ['Dm'],
    objectivesVi: [
      'Bấm chuẩn hợp âm Dm (ngón 1 dây 1 ngăn 1, ngón 2 dây 3 ngăn 2, ngón 3 dây 2 ngăn 3) chỉ đánh 4 dây dưới.',
      'Hạ ngón cái đúng vị trí sau cần đàn để ngón áp út dựng đứng không chạm tịt dây 1.',
      'Luyện mượt các cặp OMC: Dm ↔ Em, Am ↔ Dm và D ↔ Dm.',
    ],
    stepsVi: [
      {
        heading: '1. Chinh phục góc cổ tay của hợp âm Dm',
        body: 'Hợp âm Dm đòi hỏi ngón trỏ vươn về ngăn 1 dây 1 trong khi ngón áp út giữ ở ngăn 3 dây 2. Hãy đẩy nhẹ cổ tay trái về phía trước và hạ ngón cái xuống chính giữa mặt sau cần đàn — ngay lập tức ngón áp út sẽ dựng đứng được mà không chạm dây 1.',
      },
      {
        heading: '2. Kiểm tra 4 dây sạch tiếng và mẹo chuyển Am ↔ Dm',
        body: 'Gảy chậm dây 4 → 3 → 2 → 1 kiểm tra tiếng từng dây. Khi chuyển Am ↔ Dm, hãy chú ý dáng tam giác xoay nhẹ quanh vùng ngăn 1–2–3 và chỉ rải 4 dây dưới.',
      },
    ],
    commonMistakesVi: [
      'Đặt ngón cái trùm quá cao lên đỉnh cần đàn làm bàn tay bị khóa cứng, không với được thế Dm.',
      'Quạt dính dây 6 và dây 5 khiến hợp âm Dm bị đục tiếng trầm.',
    ],
    passCriteriaVi: [
      'Cả 4 dây của Dm vang sạch và đạt ≥30 lần/phút cặp Dm ↔ Em, Am ↔ Dm.',
    ],
  },
  {
    id: 'l-4-4',
    moduleId: 'g1-m4',
    grade: 1,
    order: 18,
    titleVi: 'Bài tập giãn ngón tay trái (Finger Stretching 1-2-3-4)',
    subtitleVi: 'Mở rộng sải ngón an toàn giúp chuẩn bị nền tảng cho hợp âm C, G và các thế Barre về sau',
    durationMinutes: 5,
    newChordIds: [],
    focusChordIds: [],
    objectivesVi: [
      'Thực hiện đúng bài tập giãn ngón "1-2-3-4" xuất phát từ vùng ngăn hẹp (ngăn 5–8) trước khi dịch dần về đầu đàn.',
      'Giữ cổ tay thả lỏng và ngón cái đặt đối diện ngón giữa ở mặt sau cần đàn.',
      'Biết lắng nghe giới hạn khớp tay để tập giãn ngón an toàn, không gây căng chấn thương.',
    ],
    stepsVi: [
      {
        heading: '1. Bắt đầu từ ngăn 5–8 (không nhảy ngay vào ngăn 1–4)',
        body: 'Trên dây 1, lần lượt bấm ngón 1 (ngăn 5) → ngón 2 (ngăn 6) → ngón 3 (ngăn 7) → ngón 4 (ngăn 8) và giữ nguyên các ngón trước đó nằm trên dây khi đặt ngón tiếp theo. Các ô ngăn ở giữa cần đàn hẹp hơn nên bàn tay dễ mở đúng tư thế.',
      },
      {
        heading: '2. Lùi dần về ngăn 1–4 khi đã thoải mái',
        body: 'Khi chạy sạch trên ngăn 5–8 mà cổ tay không căng, lùi từng ngăn về 4–7 → 3–6 → 2–5 → 1–4. Dành đúng 2 phút khởi động đầu buổi tập mỗi ngày — độ linh hoạt sải ngón sẽ tăng rõ chỉ sau 1–2 tuần.',
      },
    ],
    commonMistakesVi: [
      'Cố kéo thẳng căng ngón tay ở ngăn 1–4 khi bàn tay chưa nóng gây đau gân cổ tay.',
      'Bấm quá mạnh vào mặt phím thay vì chỉ đặt đủ lực sát thanh ngăn sắt.',
    ],
    passCriteriaVi: [
      'Chạy sạch chuỗi 1-2-3-4 trên cả 6 dây ở vùng ngăn 5–8 với từng nốt kêu tròn, không căng đau cổ tay.',
    ],
  },
  {
    id: 'l-4-2',
    moduleId: 'g1-m4',
    grade: 1,
    order: 19,
    titleVi: 'Làm bạn với Metronome — Khóa nhịp & đếm vào chuẩn xác',
    subtitleVi: 'Rèn đồng hồ nhịp nội tại vững chắc — thói quen tạo nên khác biệt lớn nhất khi chơi cùng người khác',
    durationMinutes: 6,
    newChordIds: [],
    focusChordIds: ['Am', 'Em', 'Dm'],
    strummingPatternId: 'down-quarter',
    objectivesVi: [
      'Biết cách cài Metronome ở tốc độ thoải mái (60–80 BPM), nghe 4 tiếng đếm vào rồi bắt nhịp đúng phách 1.',
      'Giữ tiếng quạt trùng khít hoàn toàn với tiếng click — không chạy nhanh hơn cũng không tụt lại khi đổi hợp âm.',
    ],
    stepsVi: [
      {
        heading: '1. Nghe trước – gật đầu – rồi mới chạm dây',
        body: 'Bấm mở Metronome (trên thanh công cụ nhanh) ở 70 BPM. Đừng vội đánh ngay! Hãy nghe ít nhất 1–2 ô nhịp, giậm chân và đếm thành tiếng "1 – 2 – 3 – 4" cho đến khi cơ thể bắt trọn tốc độ rồi mới quạt vào phách 1.',
      },
      {
        heading: '2. Bài kiểm tra "tiếng click biến mất"',
        body: 'Quạt xuống 4 phách mỗi ô trên vòng Am – Em – Dm ở 70 BPM. Khi nhát quạt của bạn rơi chính xác tuyệt đối vào tiếng click, cảm giác như tiếng click bị tiếng đàn "nuốt chửng" — đó là lúc nhịp của bạn chuẩn xác nhất!',
      },
    ],
    commonMistakesVi: [
      'Cài Metronome quá nhanh (100+ BPM) ngay từ đầu khiến tay bị rối và bỏ nhịp mỗi khi chuyển sang Dm.',
      'Bỏ qua Metronome vì thấy "khó chịu" — thực tế sự khó chịu ban đầu chính là dấu hiệu đồng hồ nhịp đang được rèn sắc lại.',
    ],
    passCriteriaVi: [
      'Chơi đều 8 ô nhịp liên tiếp vòng Am – Em – Dm cùng Metronome ở 75 BPM không lệch phách 1.',
    ],
  },
  {
    id: 'l-4-5',
    moduleId: 'g1-m4',
    grade: 1,
    order: 20,
    titleVi: 'Cách đọc Guitar TAB & Thực hành Riff Satisfaction',
    subtitleVi: 'Giải mã hệ thống ký hiệu 6 dòng giúp bạn tự đọc được hàng nghìn câu riff và giai điệu guitar',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: [],
    riffId: 'riff-satisfaction',
    objectivesVi: [
      'Đọc hiểu chuẩn xác 6 dòng Guitar TAB: dòng trên cùng là dây 1 (mỏng nhất) → dòng dưới cùng là dây 6 (dày nhất).',
      'Hiểu ý nghĩa các con số trên TAB (0 = dây buông, số 1–20 = số ngăn) và cách đọc thứ tự từ trái sang phải.',
      'Đọc và chơi trực tiếp câu riff "Satisfaction" trên dây 5 với 3 vị trí ngăn 2 – 4 – 5.',
    ],
    stepsVi: [
      {
        heading: '1. Quy tắc nhớ 6 dòng TAB không bao giờ lộn ngược',
        body: 'Hãy tưởng tượng bạn đang ôm đàn trên đùi và cúi đầu nhìn xuống mặt phím — dây mỏng nhất (dây 1 - e) ở gần tầm mắt phía dưới cùng nhưng khi lật phẳng lên giấy TAB nó nằm ở dòng TRÊN CÙNG, còn dây 6 (E trầm) nằm ở dòng DƯỚI CÙNG.',
      },
      {
        heading: '2. Đọc TAB thực chiến với Riff Satisfaction',
        body: 'Quan sát thanh TAB 6 dây bên dưới: mọi con số đều nằm trên dòng dây A (dây 5). Đặt ngón 1 ở ngăn 2, ngón 3 ở ngăn 4 và ngón 4 ở ngăn 5 (áp dụng ngay độ giãn ngón vừa tập!), rồi chạy thử ở tốc độ 70% cùng trống nền.',
      },
    ],
    commonMistakesVi: [
      'Đọc lộn ngược dòng trên cùng của TAB thành dây 6 (dây dày nhất).',
      'Đọc đúng số ngăn nhưng bỏ qua khoảng trống thời gian giữa các số làm sai tiết tấu câu riff.',
    ],
    passCriteriaVi: [
      'Nhìn bất kỳ nốt nào trên TAB 6 dây đều chỉ đúng dây và ngăn tương ứng, và chơi trơn tru Riff Satisfaction ở 80%–100%.',
    ],
  },
  {
    id: 'l-4-3',
    moduleId: 'g1-m4',
    grade: 1,
    order: 21,
    titleVi: 'Điệu quạt "THE Pattern" — Old Faithful (D – D U – U D U)',
    subtitleVi: 'Điệu quạt kinh điển nhất mọi thời đại dùng được cho hàng trăm bài hát Pop & Acoustic',
    durationMinutes: 9,
    newChordIds: [],
    focusChordIds: ['Dm', 'Em', 'A', 'D'],
    strummingPatternId: 'old-faithful',
    objectivesVi: [
      'Nắm vững chuyển động tay phải liên tục 1 & 2 & 3 & 4 & với cú quạt gió (ghost strum) ở phách 3.',
      'Tập quạt câm dây đến khi tay phải chạy tự động không cần suy nghĩ.',
    ],
    stepsVi: [
      {
        heading: '1. Bí quyết duy nhất: Không dừng tay ở phách 3!',
        body: 'Nửa đầu: Xuống (1) – nghỉ (&) – Xuống (2) – Lên (&). Đến phách 3, BẮT BUỘC vẫn vung tay đi xuống hờ qua mặt dây không chạm dây (ghost strum), rồi bật Lên (3&) – Xuống (4) – Lên (4&).',
      },
      {
        heading: '2. Thực chiến ngay với bài 2 hợp âm "505"',
        body: 'Tập quạt câm dây với thanh nhịp bên dưới ở 70 BPM trước. Sau đó mở bài "505 (Dm – Em)" trong Play-Along để dồn toàn lực cho tay phải!',
      },
    ],
    commonMistakesVi: [
      'Khựng tay đứng yên ở phách 3 rồi đánh ngược chiều (quạt xuống) ở phách 3&.',
    ],
    passCriteriaVi: [
      'Giữ đều Old Faithful qua trọn bài "505" và "Leaving on a Jet Plane".',
    ],
  },

  // ==================== GRADE 1 · MODULE 5: C CHORD, BASIC THEORY, 3/4 TIME & 2-STRING RIFF ====================
  {
    id: 'l-5-1',
    moduleId: 'g1-m5',
    grade: 1,
    order: 22,
    titleVi: 'Hợp âm Đô trưởng (C Major) & Mẹo chuyển Am ↔ C siêu tốc',
    subtitleVi: 'Mở khóa hợp âm trụ cột của phần lớn kho nhạc Pop, Ballad và Acoustic',
    durationMinutes: 8,
    newChordIds: ['C'],
    focusChordIds: ['C', 'Am', 'Em'],
    micCheckChordIds: ['C'],
    objectivesVi: [
      'Bấm C trưởng vang rõ cả 5 dây dưới (x-3-2-0-1-0), giữ dây 3 buông và dây 1 buông sạch tiếng.',
      'Chuyển Am ↔ C chỉ bằng duy nhất ngón áp út (3) — giữ nguyên ngón trỏ và ngón giữa cố định!',
      'Dùng ngón giữa (2) ở dây 4 ngăn 2 làm trục chuyển C ↔ Em.',
    ],
    stepsVi: [
      {
        heading: '1. Dựng thế bậc thang C trưởng',
        body: 'Ngón trỏ (1) dây 2 ngăn 1, ngón giữa (2) dây 4 ngăn 2, ngón áp út (3) dây 5 ngăn 3. Dựng cong đốt cuối ngón trỏ để dây 1 buông không bị chạm tịt.',
      },
      {
        heading: '2. Mẹo chuyển 1 ngón Am ↔ C',
        body: 'Bấm Am rồi giữ chặt ngón 1 và ngón 2. Chỉ nhấc ngón áp út (3) từ dây 3 ngăn 2 lên dây 5 ngăn 3 — bạn có ngay C trưởng! Lặp lại trong OMC 1 phút để ghi nhớ vào cơ bắp.',
      },
    ],
    commonMistakesVi: [
      'Ngón trỏ nằm bẹt chạm tịt dây 1 buông; ngón áp út bấm xa thanh ngăn 3 làm dây 5 bị rè.',
    ],
    passCriteriaVi: [
      'Rải chậm từng dây hợp âm C vang trong cả 5 dây.',
      'Chơi trọn bài "Eleanor Rigby (C – Em)" và đạt ≥35 lần/phút cặp Am ↔ C.',
    ],
  },
  {
    id: 'l-5-2',
    moduleId: 'g1-m5',
    grade: 1,
    order: 23,
    titleVi: 'Nhạc lý thực chiến: Vòng 12 nốt (Note Circle) & Bậc hợp âm',
    subtitleVi: 'Hiểu quy luật đơn giản đằng sau mọi ngăn đàn và các vòng hợp âm kinh điển',
    durationMinutes: 6,
    newChordIds: [],
    focusChordIds: ['C', 'Am', 'D', 'Em'],
    scaleId: 'c-major-open',
    objectivesVi: [
      'Nhớ quy luật 12 bán cung trên cần đàn: mọi nốt cách nhau 1 cung (2 ngăn), CHỈ TRỪ B–C và E–F cách nhau nửa cung (1 ngăn).',
      'Tìm được tên bất kỳ nốt nào trên dây 6 và dây 5 bằng cách đếm từ dây buông.',
      'Hiểu vì sao các vòng 4 hợp âm như Am – C – Em – D hay G – Em – C – D nghe luôn thuận tai.',
    ],
    stepsVi: [
      {
        heading: '1. Câu thần chú "Big Cats Eat Fast"',
        body: 'Giữa B→C và E→F không có dấu thăng/giáng ở giữa (cách nhau đúng 1 ngăn đàn). Chạm thử lên Cần đàn tương tác bên dưới từ ngăn 0 đến ngăn 12 để nghe trực tiếp khoảng cách nửa cung và 1 cung!',
      },
      {
        heading: '2. Ứng dụng ngay vào việc học hợp âm',
        body: 'Biết tên nốt gốc (Root) giúp bạn biết chính xác dây bass nào cần đánh đầu tiên khi rải hợp âm (C = dây 5 ngăn 3, A = dây 5 buông, D = dây 4 buông, E = dây 6 buông).',
      },
    ],
    commonMistakesVi: [
      'Cố học thuộc lý thuyết hàn lâm trên giấy mà không chạm tay nghe trực tiếp trên cần đàn.',
    ],
    passCriteriaVi: [
      'Xác định được nhanh vị trí các nốt C, D, E, F, G, A, B trên dây 6 và dây 5.',
    ],
  },
  {
    id: 'l-5-3',
    moduleId: 'g1-m5',
    grade: 1,
    order: 24,
    titleVi: 'Phát triển điệu quạt (Nhấn phách) & Xây dựng sổ bài hát cá nhân',
    subtitleVi: 'Tạo chiều sâu khi giữ nhịp Old Faithful và rèn thói quen tập thuộc đoạn điệp khúc',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: ['Am', 'C', 'Em', 'D'],
    strummingPatternId: 'old-faithful',
    objectivesVi: [
      'Biết nhấn nhẹ phách 2 và 4 để điệu Old Faithful nghe có sức bật Pop/Funk.',
      'Xây dựng thói quen chọn 2–3 bài yêu thích để tập đi tập lại cho đến khi chơi mượt 3 sao.',
    ],
    stepsVi: [
      {
        heading: '1. Nhấn nhá trong cùng 1 mẫu quạt',
        body: 'Thay vì đánh đều bằng lực nhau mọi nhát, thử nhấn hơi mạnh hơn ở phách 2 và 4 trên bài "Get Lucky (Am – C – Em – D)" — bạn sẽ thấy giai điệu đệm lập tức sôi động hẳn lên!',
      },
      {
        heading: '2. Chấm sao theo dõi tiến bộ bài hát',
        body: 'Trong Play-Along, hãy đánh dấu 1–3 sao mức làm chủ cho từng bài bạn đã tập để biết bài nào cần ôn thêm bằng vòng lặp A–B.',
      },
    ],
    commonMistakesVi: [
      'Nhảy liên tục qua 10 bài mới mỗi tuần nhưng không hoàn thiện trọn vẹn bài nào.',
    ],
    passCriteriaVi: [
      'Chơi trơn tru bài "Get Lucky" và "Love Again" ở tốc độ 90%–100%.',
    ],
  },
  {
    id: 'l-5-4',
    moduleId: 'g1-m5',
    grade: 1,
    order: 25,
    titleVi: 'Làm chủ nhịp 3/4 (Waltz) & Nhấn dây Bass theo hợp âm',
    subtitleVi: 'Vượt ra ngoài khuôn 4/4 với cảm giác đung đưa 3 phách kinh điển trong Acoustic & Nhạc Việt',
    durationMinutes: 6,
    newChordIds: [],
    focusChordIds: ['C', 'Am', 'D', 'Em'],
    strummingPatternId: 'waltz-3-4',
    objectivesVi: [
      'Phân biệt nhịp 4/4 (1-2-3-4) với nhịp 3/4 (MỘT – hai – ba) và giữ đều trọng âm ở phách 1.',
      'Đánh gọn dây bass gốc của từng hợp âm ở phách 1 rồi quạt nhẹ các dây mỏng ở phách 2 và 3.',
      'Tạo cầu nối nhịp điệu từ 4/4 → 3/4 trước khi bước sang nhịp 6/8 ở Module 6.',
    ],
    stepsVi: [
      {
        heading: '1. Đếm nhịp "MỘT – hai – ba" theo kiểu Bass – Chát – Chát',
        body: 'Bấm nghe mẫu Waltz 3/4 bên dưới. Ở phách 1, đánh chắc 2–3 dây trầm (từ dây bass gốc của hợp âm: C/Am = dây 5, D = dây 4, Em = dây 6); sang phách 2 và 3 chỉ quét nhẹ nhàng 3–4 dây mỏng bên dưới.',
      },
      {
        heading: '2. Ứng dụng lên vòng hợp âm quen và bài Play-Along 3/4',
        body: 'Thử chuyển vòng C → Am → D → Em (mỗi hợp âm 2 ô nhịp 3/4), rồi mở lại bài "Vũ điệu đồng quê 3/4 (D – A)" trong kho Play-Along để cảm nhận rõ nhịp đung đưa tự nhiên.',
      },
    ],
    commonMistakesVi: [
      'Đếm quen miệng thành 4 phách khiến vô tình thêm một phách nghỉ thừa trước khi đổi hợp âm.',
      'Quạt mạnh ngang nhau cả 3 phách làm mất chất bồng bềnh của điệu Waltz.',
    ],
    passCriteriaVi: [
      'Giữ đều nhịp 3/4 (Bass – Quạt – Quạt) liên tục 8 ô nhịp trên vòng C – Am – D – Em không thừa phách.',
    ],
  },
  {
    id: 'l-5-5',
    moduleId: 'g1-m5',
    grade: 1,
    order: 26,
    titleVi: 'Chuyển 2 dây & Kỹ thuật Let Ring: Come As You Are',
    subtitleVi: 'Bước chuyển từ riff 1 dây sang nối 2 dây trầm mượt mà — nền tảng cho mọi câu intro acoustic',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: [],
    riffId: 'riff-come-as-you-are',
    objectivesVi: [
      'Chuyển mũi phím mượt mà giữa dây 6 và dây 5 mà không nhìn chằm chằm vào tay phải.',
      'Áp dụng kỹ thuật Let Ring: giữ ngón tay bấm cố định để nốt trước tiếp tục ngân hòa vào nốt sau.',
      'Chơi trọn vẹn câu riff kinh điển "Come As You Are" ở tốc độ chuẩn.',
    ],
    stepsVi: [
      {
        heading: '1. Bí quyết Let Ring ở ngón giữa (2)',
        body: 'Đặt ngón trỏ (1) ở dây 6 ngăn 1 và ngón giữa (2) ở dây 6 ngăn 2. Khi câu riff chuyển từ dây 6 ngăn 2 sang dây 5 buông (0), HÃY GIỮ NGUYÊN ngón giữa dính trên dây 6 ngăn 2 và dựng cong đầu ngón để dây 5 vang lên hòa chung âm thanh!',
      },
      {
        heading: '2. Bắt nhịp chậm 70% rồi tăng dần',
        body: 'Tập trên thanh TAB 6 dây bên dưới ở tốc độ 70% với chiều phím luân phiên ↓ ↑ ở các nốt móc đơn. Chú ý nốt cuối ô 2 chuyển ngón giữa sang dây 5 ngăn 2 thật gọn gàng.',
      },
    ],
    commonMistakesVi: [
      'Nhấc ngón giữa khỏi dây 6 quá sớm làm câu riff bị ngắt cụt, mất độ ngân ma mị đặc trưng.',
      'Ngón giữa nằm bẹt chạm vào dây 5 buông làm tịt nốt A.',
    ],
    passCriteriaVi: [
      'Chơi liền mạch 4 vòng Come As You Are ở 85%–100% tốc độ với âm thanh 2 dây ngân hòa rõ ràng.',
    ],
  },

  // ==================== GRADE 1 · MODULE 6: G CHORD, 6/8 TIME, ALT PICKING & 3-STRING RIFF ====================
  {
    id: 'l-6-1',
    moduleId: 'g1-m6',
    grade: 1,
    order: 27,
    titleVi: 'Hợp âm Son trưởng (G Major) — Hoàn thiện 8 hợp âm mở!',
    subtitleVi: 'Mảnh ghép cuối cùng mở khóa hàng trăm ca khúc kinh điển trên toàn thế giới',
    durationMinutes: 8,
    newChordIds: ['G'],
    focusChordIds: ['G', 'C', 'D'],
    micCheckChordIds: ['G'],
    objectivesVi: [
      'Bấm chuẩn thế G trưởng 3 ngón (2-1-3) vang tròn trọn 6 dây, không làm tịt dây 5.',
      'Luyện cặp OMC quan trọng nhất Grade 1: G ↔ C và G ↔ D.',
    ],
    stepsVi: [
      {
        heading: '1. Dựng thế G vững chắc',
        body: 'Đặt ngón giữa (2) dây 6 ngăn 3, ngón trỏ (1) dây 5 ngăn 2, và ngón áp út (3) dây 1 ngăn 3. Dựng cong đầu ngón giữa để dây 5 ngăn 2 không bị chạm tịt.',
      },
      {
        heading: '2. Mẹo chuyển nhanh G ↔ C',
        body: 'Tập di chuyển ngón giữa (2) và ngón áp út (3) như một cặp song hành khi đảo giữa G và C. Dành 1 phút mỗi ngày tập OMC cặp G ↔ C — sau 1 tuần tay bạn sẽ tự nhảy vào đúng chỗ!',
      },
    ],
    commonMistakesVi: [
      'Ngón giữa hơi ngả xuống chạm tịt dây 5 trong hợp âm G.',
    ],
    passCriteriaVi: [
      'Rải sạch 6 dây G trưởng và đạt ≥30 lần/phút cặp G ↔ C, G ↔ D.',
      'Chơi trọn bài "Bad Moon Rising (G – C – D)".',
    ],
  },
  {
    id: 'l-6-2',
    moduleId: 'g1-m6',
    grade: 1,
    order: 28,
    titleVi: 'Làm chủ nhịp 6/8 (Time Signature)',
    subtitleVi: 'Cảm giác đung đưa sâu lắng cho những bản Ballad lãng mạn',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: ['G', 'D', 'Em', 'C'],
    strummingPatternId: 'slow-6-8',
    objectivesVi: [
      'Phân biệt nhịp 4/4 (4 phách), nhịp 3/4 (3 phách) và nhịp 6/8 (2 cụm ba phách: 1-2-3 / 4-5-6).',
      'Nhấn rõ phách 1 mạnh và phách 4 vừa phải, đánh nhẹ các phách 2-3 và 5-6.',
    ],
    stepsVi: [
      {
        heading: '1. Đếm nhịp 6/8 theo hai cụm ba',
        body: 'Đọc lớn và hơi đung đưa người theo nhịp: "MỘT – hai – ba – BỐN – năm – sáu". Phách 1 rải sâu dây trầm, phách 4 đánh ấm vừa phải, các phách còn lại chỉ lướt nhẹ dây mỏng.',
      },
      {
        heading: '2. Áp dụng vào "This Year\'s Love (6/8)"',
        body: 'Chơi theo thanh Chord Highway nhịp 6/8 — chú ý độ dài 6 phách mỗi ô nhịp dài hơn 4/4 nên bạn có thêm thời gian nghe hợp âm ngân vang.',
      },
    ],
    commonMistakesVi: [
      'Đánh đều lực cả 6 phách làm bản 6/8 mất hẳn cảm giác đung đưa.',
    ],
    passCriteriaVi: [
      'Chơi trọn bài "This Year\'s Love" đúng nhấn phách 1 & 4.',
    ],
  },
  {
    id: 'l-6-3',
    moduleId: 'g1-m6',
    grade: 1,
    order: 29,
    titleVi: 'Nhập môn Alternate Picking & Âm giai Em Pentatonic thế mở',
    subtitleVi: 'Nền tảng gảy xuống–lên luân phiên cho mọi câu riff, chạy âm giai và solo về sau',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: [],
    scaleId: 'em-pentatonic-open',
    objectivesVi: [
      'Gảy đơn nốt luân phiên Xuống – Lên (↓ ↑ ↓ ↑) đều đặn không đánh hai nhát xuống liên tiếp.',
      'Chạy đi lên và đi xuống âm giai Em Pentatonic thế mở (ngăn 0–3) trên Cần đàn tương tác.',
      'Giữ biên độ cổ tay gọn và đều lực giữa nhát xuống với nhát lên.',
    ],
    stepsVi: [
      {
        heading: '1. Chuyển động gọn từ cổ tay',
        body: 'Khác với quạt hợp âm biên độ lớn, khi gảy đơn nốt hãy giữ biên độ mũi phím thật nhỏ (chỉ cách dây ~5mm) và tập luân phiên đều ↓ ↑ ↓ ↑ trên từng dây buông trước khi ghép tay trái.',
      },
      {
        heading: '2. Chạy âm giai Em Pentatonic thế mở (ngăn 0–3)',
        body: 'Nhìn sơ đồ Cần đàn tương tác bên dưới: từ dây 6 xuống dây 1 là 0–3 | 0–2 | 0–2 | 0–2 | 0–3 | 0–3. Dùng ngón giữa cho ngăn 2, ngón áp út cho ngăn 3 và giữ kỷ luật gảy ↓ ↑ liên tục ở 60–70 BPM.',
      },
    ],
    commonMistakesVi: [
      'Vô thức quay về gảy toàn chiều xuống (↓ ↓ ↓ ↓) mỗi khi chuyển sang dây tiếp theo.',
      'Mũi phím chọc quá sâu vào giữa hai dây làm bị khựng khi đổi từ chiều xuống sang chiều lên.',
    ],
    passCriteriaVi: [
      'Chạy đều đi lên và đi xuống Em Pentatonic thế mở bằng Alternate Picking ở 65 BPM.',
    ],
  },
  {
    id: 'l-6-4',
    moduleId: 'g1-m6',
    grade: 1,
    order: 30,
    titleVi: 'Chạy Riff 3 dây nửa trên cần đàn: Sunshine of Your Love',
    subtitleVi: 'Ứng dụng Alternate Picking qua 3 dây trầm (dây 4–5–6) ở vùng ngăn 10–13 cực kỳ bắt tai',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: [],
    riffId: 'riff-sunshine-of-your-love',
    objectivesVi: [
      'Làm quen cảm giác bấm phím ở nửa trên cần đàn (ngăn 10–13) nơi khoảng cách ngăn hẹp hơn.',
      'Chuyển mũi phím chính xác qua 3 dây liên tiếp (dây 4 → dây 5 → dây 6) kết hợp Alternate Picking.',
      'Chơi trọn vẹn câu riff Blues-Rock bất hủ "Sunshine of Your Love" và hoàn thiện bài "Hey Joe".',
    ],
    stepsVi: [
      {
        heading: '1. Cố định khung tay ở ngăn 10–13',
        body: 'Đặt ngón trỏ (1) ở ngăn 10, ngón giữa (2) ở ngăn 11, ngón áp út (3) ở ngăn 12 và ngón út (4) ở ngăn 13. Bấm nghe từng bước trên thanh TAB 6 dây bên dưới ở 70% tốc độ: chú ý câu chạy tụt nửa cung 12 → 11 → 10 trên dây 5.',
      },
      {
        heading: '2. Khép lại Module 6 với thử thách 5 hợp âm trưởng',
        body: 'Sau khi thuần thục câu riff 3 dây, mở thêm bài "Hey Joe (C – G – D – A – E)" trong Play-Along để kết nối cả 5 hợp âm trưởng mở bạn đã chinh phục!',
      },
    ],
    commonMistakesVi: [
      'Bấm quá mạnh ở ngăn 10–13 làm cao độ nốt bị căng phô (sharp).',
      'Quên vị trí ngón út (4) cho nốt ngăn 13 dây 6 ở ô nhịp 2.',
    ],
    passCriteriaVi: [
      'Chơi mượt Sunshine of Your Love ở 85%–100% tốc độ và hoàn thiện bài "Hey Joe".',
    ],
  },

  // ==================== GRADE 1 · MODULE 7: AIR CHANGES, DYNAMICS & CONSOLIDATION ====================
  {
    id: 'l-7-1',
    moduleId: 'g1-m7',
    grade: 1,
    order: 31,
    titleVi: 'Kỹ thuật Air Changes (Định hình ngón trên không)',
    subtitleVi: 'Bí quyết chuyển hợp âm tức thì không còn cảnh đặt từng ngón rời rạc',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: ['G', 'C', 'D', 'Em'],
    objectivesVi: [
      'Loại bỏ thói quen đặt từng ngón lần lượt (ngón 1 → ngón 2 → ngón 3).',
      'Tập xếp sẵn toàn bộ dáng hợp âm khi ngón tay còn đang lơ lửng trên dây rồi đáp xuống cùng lúc.',
    ],
    stepsVi: [
      {
        heading: '1. Bài tập "Bấm – Nhấc – Đáp đồng loạt"',
        body: 'Bấm hợp âm G thật chắc, nhấc toàn bộ ngón tay rời khỏi dây khoảng 1cm nhưng giữ nguyên hình dáng bàn tay, rồi đáp đồng loạt cả 3 ngón xuống đúng vị trí cùng 1 tích tắc.',
      },
      {
        heading: '2. Áp dụng vào cặp khó nhất của bạn',
        body: 'Chọn cặp hợp âm chậm nhất (thường là G ↔ C hoặc C ↔ D) và tập chậm thật chính xác 1 phút mỗi ngày — tất cả ngón tay chạm phím đúng một thời điểm duy nhất.',
      },
    ],
    commonMistakesVi: [
      'Đặt ngón tay ở dây trầm trước rồi mới mò ngón dây mỏng khiến phách 1 nghe đục hoặc trễ.',
    ],
    passCriteriaVi: [
      'Chuyển mượt các cặp G ↔ C, C ↔ D, G ↔ D với các ngón đáp xuống gần như đồng thời.',
    ],
  },
  {
    id: 'l-7-2',
    moduleId: 'g1-m7',
    grade: 1,
    order: 32,
    titleVi: 'Sắc thái mạnh – nhẹ (Dynamics) trong đệm hát',
    subtitleVi: 'Biến cùng một vòng 4 hợp âm thành phần đệm có cao trào và cảm xúc thật sự',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: ['G', 'Em', 'C', 'D'],
    strummingPatternId: 'old-faithful',
    objectivesVi: [
      'Kiểm soát biên độ lực tay phải qua 3 mức rõ rệt: Nhẹ (Verse) – Vừa (Pre-Chorus) – Mạnh thoáng (Chorus).',
      'Biết giảm bớt mật độ quạt (chỉ quạt phách 1 ở đoạn lắng) để làm nổi bật điệp khúc.',
    ],
    stepsVi: [
      {
        heading: '1. Tương phản giữa Verse và Chorus',
        body: 'Mở bài "Stand By Me (G – Em – C – D)" trong Play-Along: ở đoạn Verse hãy quạt cực khẽ gần cần đàn; ngay khi vạch Playhead chạm vào Chorus, dịch tay về giữa lỗ thoát âm và quạt bung lực mạnh hơn hẳn!',
      },
      {
        heading: '2. Nghe bản thân chơi',
        body: 'Tắt hoặc hạ nhỏ kênh Đàn đệm trong Mixer xuống 30% (chỉ giữ Trống & Bass) để bạn nghe rõ hoàn toàn sắc thái mạnh–nhẹ do chính tay bạn tạo ra.',
      },
    ],
    commonMistakesVi: [
      'Quạt mạnh hết cỡ từ đầu Intro đến hết Outro làm bài hát phẳng lặng và nhanh mệt tai.',
    ],
    passCriteriaVi: [
      'Tạo được sự chênh lệch âm lượng rõ rệt giữa Verse và Chorus khi chơi "Stand By Me".',
    ],
  },
  {
    id: 'l-7-3',
    moduleId: 'g1-m7',
    grade: 1,
    order: 33,
    titleVi: 'Tổng kết & Tốt nghiệp Grade 1 (Campfire Repertoire)',
    subtitleVi: 'Kiểm tra cột mốc 8 hợp âm mở, ghi nhớ bài hát và tự tin chơi liền mạch không dừng nhịp',
    durationMinutes: 8,
    newChordIds: [],
    focusChordIds: ['A', 'D', 'E', 'Am', 'Dm', 'Em', 'C', 'G'],
    objectivesVi: [
      'Thuộc mặt và bấm sạch cả 8 hợp âm mở nền tảng của Grade 1 (A, D, E, Am, Dm, Em, C, G).',
      'Đạt ít nhất 30–60 lần/phút OMC trên phần lớn các cặp hợp âm mở phổ biến.',
      'Chơi thuộc lòng, không dừng nhịp ngay cả khi lỡ chạm trượt ít nhất 3 bài hát từ đầu tới cuối.',
    ],
    stepsVi: [
      {
        heading: '1. Mẹo ghi nhớ bài hát & Vượt qua lỗi khi đang chơi',
        body: 'Để nhớ một bài không cần nhìn màn hình, hãy chia bài thành từng đoạn nhỏ (Verse / Chorus) và đọc thuộc lòng vòng hợp âm theo cụm 4 ô nhịp. Quan trọng nhất: nếu tay trái lỡ bấm hơi rè, TUYỆT ĐỐI không dừng tay phải lại để sửa — hãy giữ đều nhịp quạt và bắt trọn hợp âm tiếp theo!',
      },
      {
        heading: '2. Kiểm tra năng lực tốt nghiệp Grade 1',
        body: 'Bạn không cần hoàn hảo 100% mới được lên Grade 2! Chỉ cần thuộc 8 hợp âm mở, giữ nhịp Old Faithful đều đặn và đệm trôi chảy 3–5 bài yêu thích là bạn đã tốt nghiệp xuất sắc.',
      },
      {
        heading: '3. Chọn bộ bài "Campfire Set" của riêng bạn',
        body: 'Hãy thử chơi trọn bộ 3 bài Module 7 ("Stand By Me", "Brown Eyed Girl", "Hành trình Campfire") cùng thử thách riff "Day Tripper" và chấm sao làm chủ trước khi bước sang hợp âm 7, Blues và F Barre ở Grade 2!',
      },
    ],
    commonMistakesVi: [
      'Ở lại Grade 1 quá lâu vì tự cầu toàn hoặc ngược lại nhảy sang F Barre khi chưa thuộc mặt 8 hợp âm mở.',
      'Dừng hẳn giữa bài mỗi khi đánh trật 1 nốt thay vì giữ nhịp đi tiếp.',
    ],
    passCriteriaVi: [
      'Thuộc 8/8 hợp âm mở Grade 1 và chơi liền mạch tối thiểu 3 bài Play-Along Grade 1 không dừng nhịp.',
    ],
  },

  // ==================== GRADE 1 · CAPSTONE: THINHNGER LAST COURSE ====================
  {
    id: 'l-g1-tlc-1',
    moduleId: 'g1-thinhnger-last-course',
    grade: 1,
    order: 34,
    titleVi: 'Thực chiến cuối khóa: Lộ trình 10 bài Trung bình → Khó (thinhnger last course)',
    subtitleVi:
      'Chinh phục 3 chặng từ 3–4 hợp âm mở đến chia đôi ô nhịp, nhịp 6/8 và thử thách 6 hợp âm mở trước khi lên Grade 2',
    durationMinutes: 10,
    newChordIds: [],
    focusChordIds: ['G', 'C', 'D', 'Em', 'Am', 'Dm', 'A', 'E'],
    strummingPatternId: 'old-faithful',
    objectivesVi: [
      'Hoàn thiện độ bền tay trái và khả năng chuyển mạch mượt trên toàn bộ 8 hợp âm mở (A, D, E, Em, Am, Dm, C, G) qua 10 bài phổ biến nhất trên JustinGuitar Grade 1.',
      'Làm chủ tuần tự các thử thách cuối khóa: kẹp Capo ngăn 2–4, chia đôi ô nhịp (split bar), nhịp 6/8 giàu sắc thái mạnh–nhẹ và tốc độ 112–120 BPM.',
      'Chơi trọn vẹn bài "trùm cuối" 6 hợp âm mở (Mrs. Robinson) ở tốc độ chuẩn không dừng tay phải.',
    ],
    stepsVi: [
      {
        heading: 'Chặng 1 — Trung bình (Bài 1 → 3): Chắc nhịp 4/4, Capo & Old Faithful',
        body: 'Bắt đầu với 1. Jolene (Am–C–G · Capo 4), 2. Take Me Home, Country Roads (G–Em–D–C · Capo 2 · luyện Dynamics) và 3. Last Christmas (C–Am–Dm–G · đưa Dm vào Old Faithful). Tập trung giữ tay phải lắc đều và kiểm soát âm lượng khác nhau giữa Verse với Chorus.',
      },
      {
        heading: 'Chặng 2 — Trung bình – Khá (Bài 4 → 6): Chia đôi ô nhịp, nhịp 6/8 & 5 hợp âm',
        body: 'Nâng độ khó với 4. A Girl Like You (chia đôi ô nhịp Dm/Em và Dm/Am ở 118 BPM), 5. Beautiful Things (nhịp Ballad 6/8 đung đưa và bùng nổ điệp khúc) và 6. Yellow Submarine (5 hợp âm mở G–D–C–Em–Am chuyển liên tục). Nếu ô chia đôi bị gấp, bật vòng lặp A–B ở 80% tốc độ trước.',
      },
      {
        heading: 'Chặng 3 — Khá → Khó nhất Grade 1 (Bài 7 → 10): Air Changes tốc độ cao & 6 hợp âm mở',
        body: 'Bứt tốc với 7. Somebody To Love (Rock 8th + chia đôi ô nhịp nhanh), 8. How To Save A Life (5 hợp âm Old Faithful 120 BPM), 9. Heroes (5 hợp âm Rock 8th sức bền đoạn điệp khúc 12 ô) và chốt hạ bằng 10. Mrs. Robinson (6 hợp âm mở E–A–D–G–C–Am + chia đôi ô nhịp).',
      },
    ],
    commonMistakesVi: [
      'Nhảy thẳng vào bài 8–10 ở 100% tốc độ khi chưa quen chia đôi ô nhịp ở bài 4 và 7 khiến tay trái bị rối.',
      'Dừng hẳn tay phải khi gặp hợp âm Dm hoặc chuyển G ↔ C chậm ở tốc độ 110–120 BPM.',
    ],
    passCriteriaVi: [
      'Chơi liền mạch tối thiểu 2 bài ở mỗi chặng (6/10 bài đạt từ 2 sao hoặc ≥80% độ chính xác Micro).',
      'Hoàn thành trọn vẹn bài số 10 (Mrs. Robinson) ở tốc độ 90%–100% không dừng nhịp.',
    ],
  },

  // ==================== GRADE 2 (MODULES 8 -> 10) ====================
  {
    id: 'l-g2-1',
    moduleId: 'g2-m4',
    grade: 2,
    order: 35,
    titleVi: 'Fmaj7 & Bộ hợp âm Dominant 7 đầu tiên (A7, D7, E7)',
    subtitleVi: 'Bước đệm êm ái cho hợp âm F và màu sắc Blues ấm áp',
    durationMinutes: 7,
    newChordIds: ['Fmaj7', 'A7', 'D7', 'E7'],
    focusChordIds: ['Fmaj7', 'A7', 'D7', 'E7'],
    micCheckChordIds: ['Fmaj7', 'D7', 'E7'],
    objectivesVi: [
      'Bấm Fmaj7 chuẩn bậc thang 3-2-1-0 làm bước đệm trước khi chặn F.',
      'Phân biệt sắc thái căng–giải của hợp âm 7 (A7, D7, E7) so với hợp âm trưởng thường.',
    ],
    stepsVi: [
      {
        heading: '1. Fmaj7 — hình bậc thang từ C hạ xuống 1 dây',
        body: 'Bấm hợp âm C, sau đó hạ ngón áp út và ngón giữa xuống 1 dây (dây 4 ngăn 3 và dây 3 ngăn 2), giữ nguyên ngón trỏ ở dây 2 ngăn 1 và để dây 1 buông.',
      },
      {
        heading: '2. A7, D7, E7 cực gọn tay',
        body: 'A7 và E7 chỉ cần 2 ngón; D7 giữ ngón trỏ tại dây 2 ngăn 1 giống C nên chuyển C ↔ D7 siêu mượt.',
      },
    ],
    commonMistakesVi: [
      'Đánh nhầm dây 6 và dây 5 trong Fmaj7 làm hợp âm bị đục tiếng bass.',
    ],
    passCriteriaVi: [
      'Chuyển C ↔ Fmaj7 và C ↔ D7 đạt ≥35 lần/phút.',
    ],
  },
  {
    id: 'l-g2-2',
    moduleId: 'g2-m4',
    grade: 2,
    order: 36,
    titleVi: 'Hợp âm G7 & C7 — Tăng độ linh hoạt ngón út',
    subtitleVi: 'Hoàn thiện bộ hợp âm 7 mở phổ biến trong Folk, Country và Blues',
    durationMinutes: 7,
    newChordIds: ['G7', 'C7'],
    focusChordIds: ['G7', 'C7', 'C'],
    micCheckChordIds: ['G7', 'C7'],
    objectivesVi: [
      'Chuyển G7 → C mượt nhờ lực hút tự nhiên của hợp âm bậc V7.',
      'Đưa ngón út vào dây 3 ngăn 3 cho hợp âm C7 mà không kéo lệch 3 ngón còn lại.',
    ],
    stepsVi: [
      {
        heading: '1. G7 dẫn về C',
        body: 'Khi chuyển G7 sang C, chỉ thu gọn ngón 3-2 vào một dây và đưa ngón trỏ từ dây 1 lên dây 2 ngăn 1 — biên độ di chuyển cực nhỏ.',
      },
      {
        heading: '2. Khởi động ngón út với C7',
        body: 'Giữ nguyên C trưởng, uốn cong đầu ngón út (4) đặt vào dây 3 ngăn 3. Rải thử từng dây để chắc chắn ngón út không chạm vào dây 2.',
      },
    ],
    commonMistakesVi: [
      'Gồng thẳng ngón út khi bấm C7 làm dây 2 bị chạm tịt tiếng.',
    ],
    passCriteriaVi: [
      'Đánh rõ 5 dây hợp âm C7 và chơi mượt bài "Đoàn tàu Country".',
    ],
  },
  {
    id: 'l-g2-3',
    moduleId: 'g2-m4',
    grade: 2,
    order: 37,
    titleVi: 'Mở rộng đệm Country Boom-Chick & Slow 6/8 nâng cao',
    subtitleVi: 'Kết hợp dây bass luân phiên và sắc thái hợp âm D7, G7 trong bài hát',
    durationMinutes: 8,
    newChordIds: [],
    focusChordIds: ['G', 'C', 'D7', 'G7'],
    strummingPatternId: 'boom-chick',
    objectivesVi: [
      'Thực hiện nhịp Country Boom-Chick (D – X U – D – X U) rõ ràng.',
      'Áp dụng hợp âm D7 mượt mà vào cả bài Country lẫn Slow Ballad 6/8.',
    ],
    stepsVi: [
      {
        heading: '1. Tạo tiếng "Boom – Chick" giòn chắc',
        body: 'Phách 1 và 3 đánh gọn các dây trầm, phách 2 và 4 đánh dứt khoát/chặn nhẹ các dây sáng tạo nhịp rộn ràng như tiếng tàu chạy.',
      },
      {
        heading: '2. Thực hành trên Play-Along',
        body: 'Chơi trọn hai bài "Đoàn tàu Country" và "Đêm chậm 6/8 (D7)".',
      },
    ],
    commonMistakesVi: [
      'Đánh quá nặng cả 6 dây ở mọi phách làm mất sự tương phản giữa Boom và Chick.',
    ],
    passCriteriaVi: [
      'Chơi trọn bài "Đoàn tàu Country" ở 90%–100% tốc độ.',
    ],
  },
  {
    id: 'l-g2-4',
    moduleId: 'g2-m5',
    grade: 2,
    order: 38,
    titleVi: '12-Bar Blues & Cảm giác nhịp Shuffle',
    subtitleVi: 'Ngôn ngữ chung của mọi tay guitar trên toàn thế giới',
    durationMinutes: 8,
    newChordIds: [],
    focusChordIds: ['A7', 'D7', 'E7'],
    strummingPatternId: 'blues-shuffle',
    objectivesVi: [
      'Thuộc lòng khung 12 ô nhịp Blues chuẩn (4×I → 2×IV → 2×I → V → IV → I → V).',
      'Cảm nhận được độ trễ swing của nhịp Shuffle so với nốt móc đơn thẳng.',
    ],
    stepsVi: [
      {
        heading: '1. Nhớ khung 12 ô nhịp trong 3 dòng',
        body: 'Dòng 1: A7 | A7 | A7 | A7. Dòng 2: D7 | D7 | A7 | A7. Dòng 3 (Turnaround): E7 | D7 | A7 | E7. Chỉ cần nhớ bậc I-IV-V là bạn chơi được ở mọi giọng!',
      },
      {
        heading: '2. Nhịp Shuffle "dài – ngắn"',
        body: 'Thay vì chia đều 50/50 như Rock thẳng, nhịp Shuffle chia 66/33 (giống tiếng tim đập "bùm-chắc, bùm-chắc"). Hãy bật mẫu quạt bên dưới nghe và gõ nhịp theo.',
      },
    ],
    commonMistakesVi: [
      'Đánh nhát quạt lên quá sớm biến điệu Shuffle thành nhịp thẳng.',
    ],
    passCriteriaVi: [
      'Chơi trọn vẹn 2 vòng bài "12-Bar Blues cung La" không bị đếm nhầm ô nhịp.',
    ],
  },
  {
    id: 'l-g2-5',
    moduleId: 'g2-m5',
    grade: 2,
    order: 39,
    titleVi: 'Power Chords (E5, A5, G5, C5, D5) di động',
    subtitleVi: 'Một thế tay duy nhất dịch chuyển khắp cần đàn cho nhạc Rock & Punk',
    durationMinutes: 8,
    newChordIds: ['E5', 'A5', 'G5', 'C5', 'D5'],
    focusChordIds: ['G5', 'C5', 'D5', 'E5'],
    objectivesVi: [
      'Hiểu cấu tạo Power Chord (chỉ gồm nốt Gốc + Bậc 5, không phân biệt trưởng/thứ).',
      'Biết dùng thịt ngón trỏ bịt các dây mỏng và đầu ngón trỏ bịt dây 6 khi đánh gốc dây 5.',
    ],
    stepsVi: [
      {
        heading: '1. Thế tay bất biến',
        body: 'Đặt ngón trỏ (1) ở nốt gốc, ngón áp út (3) cách lên 2 ngăn ở dây bên dưới, và ngón út (4) ngay dưới ngón 3. Giữ nguyên khoảng cách này khi trượt dọc cần đàn.',
      },
      {
        heading: '2. Bịt dây thừa (Left-hand Muting)',
        body: 'Bí quyết để Power Chord nghe sạch mạnh là phần thân ngón trỏ tựa nhẹ hờ lên 3 dây mỏng dưới để chúng không rung vang khi quạt.',
      },
    ],
    commonMistakesVi: [
      'Đánh lọt vào dây 1, 2, 3 buông tạo hợp âm lạc tông.',
    ],
    passCriteriaVi: [
      'Trượt sạch G5 → C5 → D5 không bị dính tiếng dây buông.',
    ],
  },
  {
    id: 'l-g2-6',
    moduleId: 'g2-m5',
    grade: 2,
    order: 40,
    titleVi: 'Kỹ thuật Palm Muting tạo lực đẩy nhịp',
    subtitleVi: 'Kiểm soát độ vang bằng cạnh bàn tay phải cho cả Acoustic và Electric',
    durationMinutes: 7,
    newChordIds: [],
    focusChordIds: ['E5', 'G5', 'A5', 'C5', 'D5'],
    strummingPatternId: 'palm-muted-rock',
    objectivesVi: [
      'Tìm đúng điểm tựa cạnh bàn tay phải ngay sát ngựa đàn (bridge saddle).',
      'Kết hợp xen kẽ tiếng Palm Mute gọn chắc với nhát đánh mở bung vang.',
    ],
    stepsVi: [
      {
        heading: '1. Tìm "điểm ngọt" gần ngựa đàn',
        body: 'Đặt cạnh ngoài bàn tay phải (phía ngón út) tựa nhẹ đúng chỗ dây tiếp xúc ngựa đàn. Nếu trượt quá xa về lỗ thoát âm tiếng sẽ bị chết hẳn; nếu quá lùi về sau dây sẽ vang tự do.',
      },
      {
        heading: '2. Thực hành nhả–ép theo mẫu nhịp',
        body: 'Thử mẫu Palm-Muted 8th bên dưới rồi áp dụng ngay vào bài "Khúc Rock Power Chord".',
      },
    ],
    commonMistakesVi: [
      'Tì bàn tay quá sâu về phía cần đàn làm mất hẳn cao độ nốt nhạc.',
    ],
    passCriteriaVi: [
      'Chơi trọn bài "Khúc Rock Power Chord" có độ tương phản rõ giữa tiếng tắt gọn và tiếng nổ vang.',
    ],
  },
  {
    id: 'l-g2-7',
    moduleId: 'g2-m6',
    grade: 2,
    order: 41,
    titleVi: 'Nhập môn Fingerpicking — Mẫu rải P-i-m-a',
    subtitleVi: 'Bỏ phím gảy xuống và làm chủ 4 ngón tay phải mượt mà',
    durationMinutes: 8,
    newChordIds: ['Am7', 'Dm7'],
    focusChordIds: ['Am', 'C', 'G', 'Em'],
    strummingPatternId: 'arpeggio-pima',
    objectivesVi: [
      'Ghi nhớ phân công ngón tay phải: P (cái) = dây 6-5-4; i (trỏ) = dây 3; m (giữa) = dây 2; a (áp út) = dây 1.',
      'Giữ đều âm lượng giữa các ngón khi rải mẫu P – i – m – a – m – i.',
    ],
    stepsVi: [
      {
        heading: '1. Tư thế bàn tay phải hình vòm',
        body: 'Đặt ngón cái hơi chếch về phía trước so với ngón trỏ (tạo chữ X nhìn từ trên xuống) để ngón cái không va vào ngón trỏ khi móc.',
      },
      {
        heading: '2. Bắt đầu từ dây bass đúng của từng hợp âm',
        body: 'Am và C đánh bass dây 5; G và Em đánh bass dây 6; D và Dm7 đánh bass dây 4. Chạy chậm cùng mẫu Arpeggio bên dưới ở 65–75 BPM.',
      },
    ],
    commonMistakesVi: [
      'Kéo dây hướng thẳng ra ngoài khỏi mặt đàn làm dây đập vào phím kêu "tạch" thay vì móc gọn về lòng bàn tay.',
    ],
    passCriteriaVi: [
      'Chơi mượt bài "Dân ca rải dây (Fingerstyle)" không bị vấp thứ tự ngón.',
    ],
  },
  {
    id: 'l-g2-8',
    moduleId: 'g2-m6',
    grade: 2,
    order: 42,
    titleVi: 'Chinh phục hợp âm chặn F Barre từng bước',
    subtitleVi: 'Chiến lược cơ học đúng kỹ thuật giúp bấm F sạch mà không đau tay',
    durationMinutes: 10,
    newChordIds: ['F'],
    focusChordIds: ['F', 'Fmaj7', 'C'],
    micCheckChordIds: ['F'],
    objectivesVi: [
      'Biết dùng lực kéo nhẹ từ cánh tay và cạnh xương ngón trỏ thay vì bóp cứng bằng ngón cái.',
      'Tập dần từ ngăn 5 (thế A Barre dễ hơn) lùi về ngăn 1 (F Barre).',
    ],
    stepsVi: [
      {
        heading: '1. Mẹo cạnh ngoài ngón trỏ',
        body: 'Xoay nhẹ ngón trỏ nghiêng khoảng 20° về phía đầu đàn để phần cạnh xương cứng (ít rãnh khớp hơn mặt thịt) tiếp xúc sát ngay sau thanh ngăn 1.',
      },
      {
        heading: '2. Chỉ cần chặn chắc 3 dây: dây 6, dây 2 và dây 1',
        body: 'Dây 5, 4, 3 đã được ngón 3, 4, 2 bấm sẵn! Tập trung cảm nhận điểm tì ngón trỏ ở dây 6 và 2 dây mỏng thay vì gồng toàn bộ chiều dài ngón.',
      },
      {
        heading: '3. Tập đều mỗi ngày 2 phút — không cố quá sức',
        body: 'Hợp âm F cần thời gian để gân tay quen dần (thường 2–4 tuần). Dùng bài tập Chord Perfect (kiểm tra từng dây 6→1 bằng Micro Beta hoặc tai nghe) mỗi ngày 2 phút.',
      },
    ],
    commonMistakesVi: [
      'Dùng sức bóp tối đa giữa ngón cái và ngón trỏ khiến chuột rút bàn tay sau 30 giây.',
      'Đặt ngón trỏ chính giữa ô ngăn thay vì sát thanh sắt ngăn 1.',
    ],
    passCriteriaVi: [
      'Rải chậm từng dây hợp âm F có ít nhất 5/6 dây vang sạch, chuyển C ↔ F đạt ≥20 lần/phút.',
    ],
  },
  {
    id: 'l-g2-9',
    moduleId: 'g2-m6',
    grade: 2,
    order: 43,
    titleVi: 'Nhập môn quạt nhịp móc kép (16th-Note Strumming)',
    subtitleVi: 'Mở khóa độ nảy hiện đại của nhạc Pop, Indie và Acoustic đương đại',
    durationMinutes: 8,
    newChordIds: [],
    focusChordIds: ['C', 'G', 'Am', 'F'],
    strummingPatternId: 'pop-16th',
    objectivesVi: [
      'Đọc và giữ chuyển động tay phải đều theo lưới 4 bước mỗi phách: "1 e & a".',
      'Giữ cổ tay cực kỳ thả lỏng, biên độ vung gọn hơn điệu 8th.',
    ],
    stepsVi: [
      {
        heading: '1. Quy luật chiều tay của lưới 16th',
        body: 'Mọi phách số (1, 2, 3, 4) và phách "&" đều là chiều XUỐNG; mọi chữ "e" và "a" đều là chiều LÊN. Chỉ cần giữ cổ tay lắc đúng quy luật này, bạn đánh được mọi nhịp phức tạp.',
      },
      {
        heading: '2. Bắt đầu thật chậm ở 65 BPM',
        body: 'Nghe mẫu Pop Móc kép 16th bên dưới, giảm tốc độ xuống 65–70 BPM rồi tăng dần 5 BPM mỗi khi cảm thấy hoàn toàn thoải mái.',
      },
    ],
    commonMistakesVi: [
      'Vung cả cẳng tay biên độ quá rộng khiến không kịp theo tốc độ 16th.',
    ],
    passCriteriaVi: [
      'Giữ đều mẫu Pop 16th trong 8 ô nhịp liên tiếp ở 80 BPM trở lên.',
    ],
  },

  // ==================== GRADE 3 (MODULES 11 -> 13) ====================
  {
    id: 'l-g3-1',
    moduleId: 'g3-m7',
    grade: 3,
    order: 44,
    titleVi: 'Hệ thống Barre thế E-shape (F, Fm, F#m, Gm)',
    subtitleVi: 'Chỉ cần thuộc tên nốt trên dây 6 để bấm mọi hợp âm trưởng/thứ trên cần đàn',
    durationMinutes: 9,
    newChordIds: ['Fm', 'F#m', 'Gm'],
    focusChordIds: ['F', 'Fm', 'F#m', 'Gm'],
    micCheckChordIds: ['F#m', 'Gm'],
    objectivesVi: [
      'Hiểu cách thế E trưởng & Em biến thành hợp âm chặn di động trên dây 6.',
      'Thuộc vị trí các nốt mốc trên dây 6: ngăn 1 (F), ngăn 3 (G), ngăn 5 (A), ngăn 7 (B).',
    ],
    stepsVi: [
      {
        heading: '1. Quy tắc dịch chuyển E-shape',
        body: 'Ngón trỏ đóng vai trò như chiếc lược đàn (nut) di động. Ngăn 1 = F/Fm, ngăn 2 = F#/F#m, ngăn 3 = G/Gm, ngăn 5 = A/Am.',
      },
      {
        heading: '2. Mẹo trợ lực cho thế thứ (Fm, F#m, Gm)',
        body: 'Vì thế thứ không dùng ngón giữa (2), bạn có thể đặt nhẹ ngón giữa đè lên lưng ngón trỏ để trợ lực — dây 3 sẽ vang trong ngay lập tức!',
      },
    ],
    commonMistakesVi: [
      'Quên mất thứ tự nửa cung E→F và B→C khi đếm tên hợp âm dọc dây 6.',
    ],
    passCriteriaVi: [
      'Bấm sạch F → F#m → Gm liên tiếp và đọc đúng tên hợp âm tại ngăn 1, 2, 3, 5.',
    ],
  },
  {
    id: 'l-g3-2',
    moduleId: 'g3-m7',
    grade: 3,
    order: 45,
    titleVi: 'Hệ thống Barre thế A-shape (Bm, B, C#m)',
    subtitleVi: 'Bịt dây 6 bằng đầu ngón trỏ và làm chủ hợp âm Bm cực kỳ phổ biến',
    durationMinutes: 9,
    newChordIds: ['Bm', 'B', 'C#m'],
    focusChordIds: ['Bm', 'B', 'C#m'],
    micCheckChordIds: ['Bm'],
    objectivesVi: [
      'Bấm sạch hợp âm Bm (ngăn 2) và C#m (ngăn 4) gốc dây 5.',
      'Dùng chóp đầu ngón trỏ chạm nhẹ vào dây 6 để tự động bịt tiếng trầm thừa.',
    ],
    stepsVi: [
      {
        heading: '1. Thế Am di động (Bm, C#m)',
        body: 'Dùng ngón 2-3-4 tạo dáng hợp âm Am ở ngăn 3–4 rồi đặt ngón trỏ chặn từ dây 5 xuống dây 1 ở ngăn 2. Đầu ngón trỏ khẽ chạm dây 6 để tắt tiếng dây 6.',
      },
      {
        heading: '2. Thế A trưởng di động (B)',
        body: 'Với hợp âm B trưởng, bạn có thể dùng 3 ngón 2-3-4 xếp hàng hoặc tập chặn nửa bằng đốt cuối ngón áp út trên dây 4-3-2.',
      },
    ],
    commonMistakesVi: [
      'Quạt mạnh dính dây 6 buông (E2) làm hợp âm Bm nghe ù và đục.',
    ],
    passCriteriaVi: [
      'Chơi trọn bài "Bản Ballad Si thứ" (Bm – G – D – A) sạch tiếng.',
    ],
  },
  {
    id: 'l-g3-3',
    moduleId: 'g3-m8',
    grade: 3,
    order: 46,
    titleVi: 'Hợp âm màu sắc: Sus2, Sus4, Cadd9, Em7 & Slash G/B',
    subtitleVi: 'Biến vòng đệm đơn giản thành phần hòa âm tinh tế giàu cảm xúc',
    durationMinutes: 8,
    newChordIds: ['Dsus2', 'Dsus4', 'Asus2', 'Asus4', 'Cadd9', 'Em7', 'G/B'],
    focusChordIds: ['G', 'Em7', 'Cadd9', 'Dsus4', 'G/B'],
    objectivesVi: [
      'Hiểu bản chất hợp âm Sus (thay bậc 3 bằng bậc 2 hoặc 4 tạo cảm giác lơ lửng).',
      'Sử dụng cặp ngón khóa 3-4 trên bộ tứ G – Em7 – Cadd9 – Dsus4.',
      'Dùng G/B để tạo đường bass đi xuống mượt mà C → G/B → Am.',
    ],
    stepsVi: [
      {
        heading: '1. Chuyển động giai điệu trong cùng một hợp âm',
        body: 'Thay vì đứng yên trên D suốt 2 ô nhịp, thử biến tấu D → Dsus4 → D → Dsus2 chỉ bằng việc đặt/nhấc ngón út và ngón giữa.',
      },
      {
        heading: '2. Đường bass đi bộ (Walkdown) với G/B',
        body: 'Khi chuyển C → Am, chèn thêm G/B vào giữa (đánh bass dây 5 ngăn 2) sẽ tạo ra đường bass đi xuống liên tục C → B → A nghe cực kỳ chuyên nghiệp.',
      },
    ],
    commonMistakesVi: [
      'Quên tắt dây 6 khi bấm G/B làm mất hiệu ứng đảo bass nốt Si.',
    ],
    passCriteriaVi: [
      'Chơi mượt bài "Sắc màu Sus & Add9" (thử bật Capo ngăn 2).',
    ],
  },
  {
    id: 'l-g3-4',
    moduleId: 'g3-m8',
    grade: 3,
    order: 47,
    titleVi: 'Kỹ thuật luyến láy: Hammer-on, Pull-off & Slide',
    subtitleVi: 'Tạo sắc thái hát mềm mại và thêm câu nối giai điệu giữa các hợp âm',
    durationMinutes: 8,
    newChordIds: [],
    focusChordIds: ['C', 'Am', 'G', 'Dsus2'],
    objectivesVi: [
      'Thực hiện Hammer-on (gõ ngón tạo nốt cao hơn chỉ với 1 lần gảy).',
      'Thực hiện Pull-off (gảy nhẹ bằng đầu ngón tay trái khi nhấc ra để nốt sau vang rõ).',
      'Chèn Hammer-on ngay trong thế bấm C, Am, Dsus2 khi đang đệm hát.',
    ],
    stepsVi: [
      {
        heading: '1. Hammer-on (H)',
        body: 'Gảy dây 4 buông rồi đập nhanh, dứt khoát đầu ngón giữa xuống ngăn 2 ngay sát thanh ngăn — bạn sẽ nghe hai nốt liền mạch "D → E". Áp dụng cực hay ngay khi vào hợp âm C hoặc Am.',
      },
      {
        heading: '2. Pull-off (P) không chỉ là nhấc tay',
        body: 'Nếu chỉ nhấc thẳng ngón lên, nốt sau sẽ rất nhỏ. Hãy hơi miết nhẹ đầu ngón xuống dưới giống như gảy dây bằng tay trái.',
      },
      {
        heading: '3. Slide (/) giữ đều lực ép',
        body: 'Gảy nốt đầu tiên rồi giữ nguyên lực nhấn khi trượt ngón sang ngăn đích mà không nhấc ngón khỏi dây.',
      },
    ],
    commonMistakesVi: [
      'Gõ Hammer-on quá chậm khiến dây mất đà rung trước khi ngón chạm tới.',
    ],
    passCriteriaVi: [
      'Chèn mượt Hammer-on trên dây 4 vào bài "Giai điệu Hammer-on Folk".',
    ],
  },
  {
    id: 'l-g3-5',
    moduleId: 'g3-m9',
    grade: 3,
    order: 48,
    titleVi: 'Âm giai Am Pentatonic (Thế 1) & Alternate Picking',
    subtitleVi: 'Bước chân đầu tiên vào thế giới chạy câu solo và làm chủ cần đàn',
    durationMinutes: 9,
    newChordIds: [],
    focusChordIds: ['Am', 'Dm', 'E7'],
    scaleId: 'am-pentatonic-pos1',
    objectivesVi: [
      'Thuộc lòng khung thế bấm Am Pentatonic Position 1 (ngăn 5 đến ngăn 8).',
      'Áp dụng quy tắc "1 ngón 1 ngăn" (ngón 1=ngăn 5, 2=6, 3=7, 4=8) và gảy luân phiên Xuống–Lên (Alternate Picking).',
    ],
    stepsVi: [
      {
        heading: '1. Sơ đồ 2 nốt mỗi dây',
        body: 'Bắt đầu từ dây 6 xuống dây 1: ngăn 5–8 | 5–7 | 5–7 | 5–7 | 5–8 | 5–8. Chú ý 3 nốt gốc A (Root — tô màu nổi bật trên cần đàn tương tác bên dưới): dây 6 ngăn 5, dây 4 ngăn 7, dây 1 ngăn 5.',
      },
      {
        heading: '2. Alternate Picking (Xuống – Lên luân phiên)',
        body: 'Gảy phím luân phiên đều đặn ↓ ↑ ↓ ↑ không đánh hai nhát xuống liên tiếp. Tập chậm ở 60 BPM với Metronome cho đến khi từng nốt tròn và đều.',
      },
    ],
    commonMistakesVi: [
      'Chỉ dùng ngón 1 và ngón 3 bỏ quên ngón út (4) ở ngăn 8.',
      'Chạy vội tốc độ cao khi tay trái và tay phải chưa đồng bộ.',
    ],
    passCriteriaVi: [
      'Chạy đi lên và đi xuống trọn vẹn Am Pentatonic thế 1 đúng nhịp 70 BPM (nốt móc đơn).',
    ],
  },
  {
    id: 'l-g3-6',
    moduleId: 'g3-m9',
    grade: 3,
    order: 49,
    titleVi: 'Ứng tác câu solo ngắn trên vòng Jam La thứ',
    subtitleVi: 'Biến âm giai thành âm nhạc thật bằng khoảng lặng, nhịp điệu và nốt gốc',
    durationMinutes: 10,
    newChordIds: [],
    focusChordIds: ['Am', 'Dm', 'E7', 'F'],
    scaleId: 'am-pentatonic-pos1',
    objectivesVi: [
      'Biết cách "kể chuyện" bằng 3–5 nốt thay vì chạy âm giai từ trên xuống dưới.',
      'Kết thúc câu solo vào nốt gốc A (dây 4 ngăn 7 hoặc dây 1 ngăn 5) khi vòng đệm về Am.',
    ],
    stepsVi: [
      {
        heading: '1. Quy tắc "Hỏi – Đáp" và Khoảng thở',
        body: 'Chơi một câu ngắn 3–4 nốt trong 2 phách, rồi nghỉ hẳn 2 phách để câu nhạc "thở" giống như câu hát. Thêm 1 cú Hammer-on (ngăn 5→7 trên dây 4 hoặc 3) để tạo điểm nhấn.',
      },
      {
        heading: '2. Thực chiến trên "Vòng Jam Pentatonic La thứ"',
        body: 'Mở bài "Vòng Jam Pentatonic La thứ" trong Play-Along, hạ nhẹ tiếng đàn mẫu hoặc giữ nguyên làm nền rồi tự ứng tác suốt 2 vòng!',
      },
    ],
    commonMistakesVi: [
      'Chơi kín nốt liên tục không có khoảng nghỉ làm đoạn solo bị rối và thiếu giai điệu.',
    ],
    passCriteriaVi: [
      'Tự tạo được ít nhất 3 câu ngắn khác nhau ăn khớp nhịp trên "Vòng Jam Pentatonic La thứ".',
    ],
  },
];

export const DEFAULT_ROUTINES: PracticeRoutine[] = [
  // ==================== 8 GRADE 1 MODULE ROUTINES (M0 -> M7) ====================
  {
    id: 'routine-g1-m0',
    name: 'Lịch tập Grade 1 — Module 0: Làm quen đàn (8 phút)',
    moduleId: 'g1-m0',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-m0-1',
        title: 'Lên dây chuẩn 6 dây bằng Tuner & Tư thế cầm phím',
        kind: 'free',
        durationSeconds: 120,
        config: {},
      },
      {
        id: 'r-m0-2',
        title: 'Quạt đúng phách 1 với Metronome (66 BPM)',
        kind: 'strumming',
        durationSeconds: 120,
        config: { bpm: 66, strummingPatternId: 'strum-beat-1', chordIds: ['Em'] },
      },
      {
        id: 'r-m0-3',
        title: 'Tập bài khởi động: Làm quen nhịp phách 1 (Em)',
        kind: 'song',
        durationSeconds: 240,
        config: { songId: 'g1-m0-beat-one-pulse' },
      },
    ],
  },
  {
    id: 'routine-g1-m1',
    name: 'Lịch tập Grade 1 — Module 1: A & D (10 phút)',
    moduleId: 'g1-m1',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-m1-1',
        title: 'Chord Perfect: Hợp âm D & A sạch tiếng',
        kind: 'chord-perfect',
        durationSeconds: 120,
        config: { chordIds: ['D', 'A'] },
      },
      {
        id: 'r-m1-2',
        title: 'One-Minute Changes: A ↔ D (Giữ Anchor Finger)',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['A', 'D'] },
      },
      {
        id: 'r-m1-3',
        title: 'Quạt phách 1 & Quạt 4 phách xuống (74 BPM)',
        kind: 'strumming',
        durationSeconds: 120,
        config: { bpm: 74, strummingPatternId: 'strum-beat-1', chordIds: ['D'] },
      },
      {
        id: 'r-m1-4',
        title: 'Tập bài: Dance The Night Away (D – A)',
        kind: 'song',
        durationSeconds: 300,
        config: { songId: 'g1-m1-dance-night-away' },
      },
    ],
  },
  {
    id: 'routine-g1-m2',
    name: 'Lịch tập Grade 1 — Module 2: Hợp âm E & Riff Seven Nation Army (13 phút)',
    moduleId: 'g1-m2',
    isDefault: true,
    updatedAt: 3,
    items: [
      {
        id: 'r-m2-1',
        title: 'Chord Perfect: Hợp âm E trưởng 6 dây',
        kind: 'chord-perfect',
        durationSeconds: 120,
        config: { chordIds: ['E'] },
      },
      {
        id: 'r-m2-2',
        title: 'One-Minute Changes: A ↔ E',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['A', 'E'] },
      },
      {
        id: 'r-m2-3',
        title: 'One-Minute Changes: D ↔ E',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['D', 'E'] },
      },
      {
        id: 'r-m2-4',
        title: 'Easy Riff: Seven Nation Army (Dây 5)',
        kind: 'riff',
        durationSeconds: 180,
        config: { riffId: 'riff-seven-nation-army' },
      },
      {
        id: 'r-m2-5',
        title: 'Tập bài: Three Little Birds (A – D – E)',
        kind: 'song',
        durationSeconds: 360,
        config: { songId: 'g1-m2-three-little-birds' },
      },
    ],
  },
  {
    id: 'routine-g1-m3',
    name: 'Lịch tập Grade 1 — Module 3: Em, Am & Up Strums (13 phút)',
    moduleId: 'g1-m3',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-m3-1',
        title: 'Chord Perfect: Hợp âm Em & Am',
        kind: 'chord-perfect',
        durationSeconds: 120,
        config: { chordIds: ['Em', 'Am'] },
      },
      {
        id: 'r-m3-2',
        title: 'One-Minute Changes: Em ↔ Am',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['Em', 'Am'] },
      },
      {
        id: 'r-m3-3',
        title: 'One-Minute Changes: Am ↔ D',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['Am', 'D'] },
      },
      {
        id: 'r-m3-4',
        title: 'Điệu quạt Folk 4/4 có nhát quạt lên (82 BPM)',
        kind: 'strumming',
        durationSeconds: 240,
        config: { bpm: 82, strummingPatternId: 'folk-4-4', chordIds: ['Em'] },
      },
      {
        id: 'r-m3-5',
        title: 'Tập bài: Sing / Moves Like Jagger (Em – Am)',
        kind: 'song',
        durationSeconds: 300,
        config: { songId: 'g1-m3-sing-groove' },
      },
    ],
  },
  {
    id: 'routine-g1-m4',
    name: 'Lịch tập Grade 1 — Module 4: Dm & Old Faithful (14 phút)',
    moduleId: 'g1-m4',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-m4-1',
        title: 'Chord Perfect: Hợp âm Dm sạch dây 1',
        kind: 'chord-perfect',
        durationSeconds: 120,
        config: { chordIds: ['Dm'] },
      },
      {
        id: 'r-m4-2',
        title: 'One-Minute Changes: Dm ↔ Em',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['Dm', 'Em'] },
      },
      {
        id: 'r-m4-3',
        title: 'One-Minute Changes: Am ↔ Dm',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['Am', 'Dm'] },
      },
      {
        id: 'r-m4-4',
        title: 'Luyện điệu Old Faithful với Metronome (78 BPM)',
        kind: 'strumming',
        durationSeconds: 240,
        config: { bpm: 78, strummingPatternId: 'old-faithful', chordIds: ['Dm'] },
      },
      {
        id: 'r-m4-5',
        title: 'Tập bài: 505 (Dm – Em · Old Faithful)',
        kind: 'song',
        durationSeconds: 360,
        config: { songId: 'g1-m4-505-minor' },
      },
    ],
  },
  {
    id: 'routine-g1-m5',
    name: 'Lịch tập Grade 1 — Module 5: Hợp âm C & Riff Come As You Are (15 phút)',
    moduleId: 'g1-m5',
    isDefault: true,
    updatedAt: 3,
    items: [
      {
        id: 'r-m5-1',
        title: 'Chord Perfect: Hợp âm C trưởng rõ 5 dây',
        kind: 'chord-perfect',
        durationSeconds: 120,
        config: { chordIds: ['C'] },
      },
      {
        id: 'r-m5-2',
        title: 'One-Minute Changes: Am ↔ C (1 ngón áp út)',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['Am', 'C'] },
      },
      {
        id: 'r-m5-3',
        title: 'One-Minute Changes: C ↔ Em',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['C', 'Em'] },
      },
      {
        id: 'r-m5-4',
        title: 'Easy Riff: Come As You Are (2 dây 6–5)',
        kind: 'riff',
        durationSeconds: 240,
        config: { riffId: 'riff-come-as-you-are' },
      },
      {
        id: 'r-m5-5',
        title: 'Tập bài: Get Lucky (Am – C – Em – D)',
        kind: 'song',
        durationSeconds: 420,
        config: { songId: 'g1-m5-get-lucky' },
      },
    ],
  },
  {
    id: 'routine-g1-m6',
    name: 'Lịch tập Grade 1 — Module 6: Hợp âm G & Nhịp 6/8 (15 phút)',
    moduleId: 'g1-m6',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-m6-1',
        title: 'Chord Perfect: Hợp âm G trưởng 6 dây',
        kind: 'chord-perfect',
        durationSeconds: 120,
        config: { chordIds: ['G'] },
      },
      {
        id: 'r-m6-2',
        title: 'One-Minute Changes: G ↔ C',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['G', 'C'] },
      },
      {
        id: 'r-m6-3',
        title: 'One-Minute Changes: G ↔ D',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['G', 'D'] },
      },
      {
        id: 'r-m6-4',
        title: 'Cảm giác nhịp Ballad 6/8 (66 BPM)',
        kind: 'strumming',
        durationSeconds: 240,
        config: { bpm: 66, strummingPatternId: 'slow-6-8', chordIds: ['G'] },
      },
      {
        id: 'r-m6-5',
        title: "Tập bài: This Year's Love (Nhịp 6/8)",
        kind: 'song',
        durationSeconds: 420,
        config: { songId: 'g1-m6-this-years-love' },
      },
    ],
  },
  {
    id: 'routine-g1-m7',
    name: 'Lịch tập Grade 1 — Module 7: Tốt nghiệp Grade 1 (16 phút)',
    moduleId: 'g1-m7',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-m7-1',
        title: 'Air Changes: Định hình G & C trên không',
        kind: 'chord-perfect',
        durationSeconds: 120,
        config: { chordIds: ['G', 'C'] },
      },
      {
        id: 'r-m7-2',
        title: 'One-Minute Changes: C ↔ D',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['C', 'D'] },
      },
      {
        id: 'r-m7-3',
        title: 'Luyện sắc thái mạnh–nhẹ (Dynamics) Old Faithful (88 BPM)',
        kind: 'strumming',
        durationSeconds: 240,
        config: { bpm: 88, strummingPatternId: 'old-faithful', chordIds: ['G'] },
      },
      {
        id: 'r-m7-4',
        title: 'Tập bài: Stand By Me (G – Em – C – D)',
        kind: 'song',
        durationSeconds: 300,
        config: { songId: 'g1-fifties-ballad' },
      },
      {
        id: 'r-m7-5',
        title: 'Tập bài: Brown Eyed Girl (Air Changes 110 BPM)',
        kind: 'song',
        durationSeconds: 240,
        config: { songId: 'g1-m7-brown-eyed-girl' },
      },
    ],
  },
  {
    id: 'routine-g1-thinhnger-last-course',
    name: 'Lịch tập Grade 1 — thinhnger last course (18 phút)',
    moduleId: 'g1-thinhnger-last-course',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-tlc-1',
        title: 'One-Minute Changes: C ↔ Dm (Chuyển mượt cho Last Christmas)',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['C', 'Dm'] },
      },
      {
        id: 'r-tlc-2',
        title: 'One-Minute Changes: G ↔ C (Air Changes tốc độ cao)',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['G', 'C'] },
      },
      {
        id: 'r-tlc-3',
        title: 'Khởi động tay phải Old Faithful & Dynamics (106 BPM)',
        kind: 'strumming',
        durationSeconds: 180,
        config: { bpm: 106, strummingPatternId: 'old-faithful', chordIds: ['G'] },
      },
      {
        id: 'r-tlc-4',
        title: 'Chặng 1–2: Take Me Home, Country Roads (G – Em – D – C)',
        kind: 'song',
        durationSeconds: 360,
        config: { songId: 'g1-tlc-country-roads' },
      },
      {
        id: 'r-tlc-5',
        title: 'Chặng 3: How To Save A Life (5 hợp âm · 120 BPM)',
        kind: 'song',
        durationSeconds: 420,
        config: { songId: 'g1-tlc-how-to-save-a-life' },
      },
    ],
  },

  // ==================== GRADE 2 & 3 ROUTINES ====================
  {
    id: 'routine-g2-m4',
    name: 'Lịch tập Grade 2 — Module 8: Hợp âm 7 & Boom-Chick (15 phút)',
    moduleId: 'g2-m4',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-g2m4-1',
        title: 'Chord Perfect: Fmaj7 & C7',
        kind: 'chord-perfect',
        durationSeconds: 180,
        config: { chordIds: ['Fmaj7', 'C7'] },
      },
      {
        id: 'r-g2m4-2',
        title: 'One-Minute Changes: C ↔ D7',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['C', 'D7'] },
      },
      {
        id: 'r-g2m4-3',
        title: 'Luyện nhịp Country Boom-Chick (96 BPM)',
        kind: 'strumming',
        durationSeconds: 240,
        config: { bpm: 96, strummingPatternId: 'boom-chick', chordIds: ['G'] },
      },
      {
        id: 'r-g2m4-4',
        title: 'Tập bài: Đoàn tàu Country',
        kind: 'song',
        durationSeconds: 420,
        config: { songId: 'g2-country-train' },
      },
    ],
  },
  {
    id: 'routine-g2-m5',
    name: 'Lịch tập Grade 2 — Module 9: Blues & Power Chords (15 phút)',
    moduleId: 'g2-m5',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-g2m5-1',
        title: 'One-Minute Changes: A7 ↔ D7',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['A7', 'D7'] },
      },
      {
        id: 'r-g2m5-2',
        title: 'Nhịp Blues Shuffle (84 BPM)',
        kind: 'strumming',
        durationSeconds: 240,
        config: { bpm: 84, strummingPatternId: 'blues-shuffle', chordIds: ['A7'] },
      },
      {
        id: 'r-g2m5-3',
        title: 'Tập bài: 12-Bar Blues cung La',
        kind: 'song',
        durationSeconds: 300,
        config: { songId: 'g2-twelve-bar-blues-a' },
      },
      {
        id: 'r-g2m5-4',
        title: 'Tập bài: Khúc Rock Power Chord',
        kind: 'song',
        durationSeconds: 300,
        config: { songId: 'g2-power-rock-anthem' },
      },
    ],
  },
  {
    id: 'routine-g2-m6',
    name: 'Lịch tập Grade 2 — Module 10: Fingerstyle & F Barre (16 phút)',
    moduleId: 'g2-m6',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-g2m6-1',
        title: 'Chord Perfect: Hợp âm F Barre (6→1)',
        kind: 'chord-perfect',
        durationSeconds: 180,
        config: { chordIds: ['F'] },
      },
      {
        id: 'r-g2m6-2',
        title: 'One-Minute Changes: C ↔ F',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['C', 'F'] },
      },
      {
        id: 'r-g2m6-3',
        title: 'Rải dây P-i-m-a đều tiếng (72 BPM)',
        kind: 'strumming',
        durationSeconds: 240,
        config: { bpm: 72, strummingPatternId: 'arpeggio-pima', chordIds: ['Am'] },
      },
      {
        id: 'r-g2m6-4',
        title: 'Tập bài: Bước qua hợp âm F',
        kind: 'song',
        durationSeconds: 480,
        config: { songId: 'g2-crossing-f-barre' },
      },
    ],
  },
  {
    id: 'routine-g3-m7',
    name: 'Lịch tập Grade 3 — Module 11: Hệ thống Barre (16 phút)',
    moduleId: 'g3-m7',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-g3m7-1',
        title: 'Chord Perfect: F#m & Bm Barre',
        kind: 'chord-perfect',
        durationSeconds: 180,
        config: { chordIds: ['Bm', 'F#m'] },
      },
      {
        id: 'r-g3m7-2',
        title: 'One-Minute Changes: G ↔ Bm',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['G', 'Bm'] },
      },
      {
        id: 'r-g3m7-3',
        title: 'Quạt móc kép 16th trên hợp âm chặn (90 BPM)',
        kind: 'strumming',
        durationSeconds: 240,
        config: { bpm: 90, strummingPatternId: 'pop-16th', chordIds: ['Bm'] },
      },
      {
        id: 'r-g3m7-4',
        title: 'Tập bài: Bản Ballad Si thứ',
        kind: 'song',
        durationSeconds: 480,
        config: { songId: 'g3-minor-barre-ballad' },
      },
    ],
  },
  {
    id: 'routine-g3-m8',
    name: 'Lịch tập Grade 3 — Module 12: Sus/Add9 & Luyến láy (15 phút)',
    moduleId: 'g3-m8',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-g3m8-1',
        title: 'Chord Perfect: Cadd9 & G/B',
        kind: 'chord-perfect',
        durationSeconds: 120,
        config: { chordIds: ['Cadd9', 'G/B'] },
      },
      {
        id: 'r-g3m8-2',
        title: 'One-Minute Changes: G ↔ Cadd9',
        kind: 'omc',
        durationSeconds: 60,
        config: { chordIds: ['G', 'Cadd9'] },
      },
      {
        id: 'r-g3m8-3',
        title: 'Luyện Hammer-on / Pull-off tự do',
        kind: 'free',
        durationSeconds: 240,
        config: {},
      },
      {
        id: 'r-g3m8-4',
        title: 'Tập bài: Sắc màu Sus & Add9',
        kind: 'song',
        durationSeconds: 480,
        config: { songId: 'g3-sus-add9-colors' },
      },
    ],
  },
  {
    id: 'routine-g3-m9',
    name: 'Lịch tập Grade 3 — Module 13: Pentatonic & Jam (18 phút)',
    moduleId: 'g3-m9',
    isDefault: true,
    updatedAt: 2,
    items: [
      {
        id: 'r-g3m9-1',
        title: 'Chạy ngón Am Pentatonic Alternate Picking (75 BPM)',
        kind: 'strumming',
        durationSeconds: 300,
        config: { bpm: 75, strummingPatternId: 'down-quarter' },
      },
      {
        id: 'r-g3m9-2',
        title: 'Sáng tác câu ngắn 3–4 nốt có khoảng nghỉ',
        kind: 'free',
        durationSeconds: 240,
        config: {},
      },
      {
        id: 'r-g3m9-3',
        title: 'Jam ứng tác: Vòng Jam Pentatonic La thứ',
        kind: 'song',
        durationSeconds: 540,
        config: { songId: 'g3-am-pentatonic-jam' },
      },
    ],
  },
];

export const LESSON_MAP: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));
export const MODULE_MAP: Record<string, CurriculumModule> = Object.fromEntries(
  MODULES.map((m) => [m.id, m]),
);

export function getLessonById(id: string): Lesson | undefined {
  return LESSON_MAP[id];
}

export function getModuleById(id: string): CurriculumModule | undefined {
  return MODULE_MAP[id];
}

export function getModuleShortLabel(mod: Pick<CurriculumModule, 'order' | 'shortLabel'>): string {
  return mod.shortLabel ?? `Module ${mod.order}`;
}

export function getModuleBadgeLabel(mod: Pick<CurriculumModule, 'order' | 'shortLabel'>): string {
  return mod.shortLabel ?? `Mod ${mod.order}`;
}
