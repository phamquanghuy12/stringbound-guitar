#!/usr/bin/env node
/**
 * Imports the Strumming Foundations (Strumming SOS) course and its 5 practice songs
 * from `/Users/vking34/Downloads/justin_guitar_re/songdata/courses/strumming_foundations_bundle.json`.
 * Excludes private Vimeo secrets and copyrighted audio/lyrics.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BUNDLE_PATH =
  '/Users/vking34/Downloads/justin_guitar_re/songdata/courses/strumming_foundations_bundle.json';
const OUT_PATH = path.join(ROOT, 'src/data/strummingCourse.ts');

const LESSON_TRANSLATIONS_VI = {
  strumming_course_grade_1_lesson_00_video: {
    titleVi: 'Giới thiệu khóa Strumming Foundations',
    summaryVi: 'Tổng quan lộ trình 23 bài học làm chủ nhịp điệu, cầm phím và cảm giác tay phải ổn định.',
  },
  strumming_course_grade_1_lesson_01_video: {
    titleVi: 'Chọn độ dày & chất liệu Pick quạt chả chuẩn',
    summaryVi: 'Cách chọn pick mềm (0.46mm–0.60mm) để lướt dây êm khi đệm hát Acoustic.',
  },
  strumming_course_grade_1_lesson_02_video: {
    titleVi: 'Cách cầm Pick đúng để quạt nhẹ và chắc',
    summaryVi: 'Tư thế đặt pick vuông góc đốt ngón trỏ, thả lỏng ngón cái để pick không bị xoay hay rơi.',
  },
  strumming_course_grade_1_lesson_03_video: {
    titleVi: 'Nghiêng góc Pick giúp lướt dây mượt mà',
    summaryVi: 'Chỉnh độ nghiêng nhỏ của cạnh pick so với mặt dây để giảm ma sát vấp dây khi quạt lên/xuống.',
  },
  strumming_course_grade_1_lesson_04_video: {
    titleVi: 'Cơ chế chuyển động cổ tay & khuỷu tay khi quạt',
    summaryVi: 'Kết hợp xoay nhẹ cổ tay và đung đưa cẳng tay đều đặn như con lắc đồng hồ.',
  },
  strumming_course_grade_1_lesson_05_video: {
    titleVi: 'Lý thuyết nhịp quạt (Down / Up & Phách đếm)',
    summaryVi: 'Hiểu quy luật tay phải luôn đi xuống ở phách chính (1-2-3-4) và đi lên ở nửa phách (&).',
  },
  strumming_course_grade_1_lesson_06_video: {
    titleVi: 'Giữ tay quạt chuyển động liên tục không khựng',
    summaryVi: 'Bí quyết vàng giữ nhịp: tay vẫn vung qua dây kể cả khi không gảy (ghost/air strums).',
  },
  strumming_course_grade_1_lesson_07_video: {
    titleVi: '5 cấp độ dậm chân giữ nhịp ổn định',
    summaryVi: 'Luyện dậm gót hoặc mũi chân đồng bộ với nhịp tay phải từ đơn giản đến nâng cao.',
  },
  strumming_course_grade_1_lesson_08_video: {
    titleVi: 'Thực hành quạt trên dây bịt tiếng (Muted Strings)',
    summaryVi: 'Tách riêng tay phải khỏi hợp âm tay trái: bịt nhẹ 6 dây để tập trung 100% vào độ đều nhịp.',
  },
  strumming_course_grade_1_lesson_09_video: {
    titleVi: 'Làm bạn với Metronome (Máy gõ nhịp)',
    summaryVi: 'Cách nghe tiếng click, khóa đúng phách 1 và tập chậm 60–70 BPM trước khi tăng tốc.',
  },
  strumming_course_grade_1_lesson_10_practice: {
    titleVi: 'Thực hành mẫu: On The Beats (4 phách xuống)',
    summaryVi: 'Quạt xuống đều 4 phách chính 1 - 2 - 3 - 4 trong ô nhịp 4/4.',
  },
  strumming_course_grade_1_lesson_11_song: {
    titleVi: 'Bài tập 1: Four Beats, One Measure',
    summaryVi: 'Áp dụng ngay điệu On The Beats (4/4) với vòng 3 hợp âm G – C – D ở tốc độ 95 BPM.',
  },
  strumming_course_grade_1_lesson_12_video: {
    titleVi: 'Thả lỏng cơ thể và cảm nhận groove',
    summaryVi: 'Nhận biết căng cứng vai/cổ tay và cách hít thở thả lỏng để giữ tiếng đàn tự nhiên.',
  },
  strumming_course_grade_1_lesson_13_video: {
    titleVi: 'Thêm các cú hất lên (Upstrokes) không ngắt nhịp',
    summaryVi: 'Đưa mũi pick chạm nhẹ 3–4 dây dưới ở phách "&" mà không làm gián đoạn vòng quay cổ tay.',
  },
  strumming_course_grade_1_lesson_14_practice: {
    titleVi: 'Thực hành mẫu: First Upstroke (Hất lên sau phách 4)',
    summaryVi: 'Thêm cú quạt lên ở "&" cuối ô nhịp để dẫn mượt sang hợp âm tiếp theo.',
  },
  strumming_course_grade_1_lesson_15_song: {
    titleVi: "Bài tập 2: Strummer's Soul",
    summaryVi: 'Thực chiến mẫu First Upstroke trên vòng hợp âm Em – C – D (95 BPM).',
  },
  strumming_course_grade_1_lesson_16_practice: {
    titleVi: 'Thực hành mẫu: Up After 2 and 3',
    summaryVi: 'Thêm hai cú hất lên sau phách 2 và phách 3 để tạo âm hình sôi động hơn.',
  },
  strumming_course_grade_1_lesson_17_song: {
    titleVi: 'Bài tập 3: Life on Six Strings',
    summaryVi: 'Luyện tập mẫu Up After 2 and 3 với 3 hợp âm C – D – Em ở 105 BPM.',
  },
  strumming_course_grade_1_lesson_18_practice: {
    titleVi: 'Thực hành mẫu: Up After 3',
    summaryVi: 'Nhấn mạnh cú quạt lên ở "3 &" — bước đệm quan trọng dẫn tới Old Faithful.',
  },
  strumming_course_grade_1_lesson_19_song: {
    titleVi: 'Bài tập 4: Pick Me Up',
    summaryVi: 'Đệm bài Pick Me Up (G – D – Em – C, 100 BPM) theo nhịp Up After 3.',
  },
  strumming_course_grade_1_lesson_20_video: {
    titleVi: 'Bỏ nhát xuống & Điệu quạt huyền thoại (Old Faithful)',
    summaryVi: 'Hiểu quy tắc "nhả tay" ở phách 3 để tạo hiệu ứng đảo phách D - D - U - - U - D - U.',
  },
  strumming_course_grade_1_lesson_21_practice: {
    titleVi: 'Thực hành mẫu: Old Faithful (Kinh điển)',
    summaryVi: 'Luyện thuần thục điệu quạt phổ biến nhất mọi thời đại: 1 2 & (&) 4 &.',
  },
  strumming_course_grade_1_lesson_22_song: {
    titleVi: 'Bài tập 5: One Guitar, A World of Music',
    summaryVi: 'Tổng kết khóa bằng bài hát Old Faithful hoàn chỉnh trên vòng G – C – D (110 BPM).',
  },
  strumming_course_grade_1_lesson_23_video: {
    titleVi: 'Vừa quạt nhịp vừa giữ tập trung / phân tâm có chủ đích',
    summaryVi: 'Tập nói chuyện, đếm miệng hoặc hát nhẹ trong khi tay phải giữ điệu quạt tự động.',
  },
  strumming_course_grade_1_lesson_24_video: {
    titleVi: 'Khám phá & biến tấu các điệu quạt của riêng bạn',
    summaryVi: 'Cách thêm bớt cú lên/xuống dựa trên khung chuyển động đều 8th-note.',
  },
  strumming_course_grade_1_lesson_25_video: {
    titleVi: 'Tự thu âm để phân tích độ đều nhịp',
    summaryVi: 'Nghe lại bản thu điện thoại để phát hiện lỗi vội nhịp, hụt upstroke hoặc chuyển hợp âm trễ.',
  },
  strumming_course_grade_1_lesson_26_video: {
    titleVi: 'Thực hành có ý thức & Phản xạ vô thức',
    summaryVi: 'Cách chuyển kỹ năng từ việc phải suy nghĩ từng phách sang phản xạ âm nhạc tự nhiên.',
  },
  strumming_course_grade_1_lesson_27_video: {
    titleVi: 'Kiểm tra tốt nghiệp Khóa Strumming Foundations!',
    summaryVi: 'Bộ tiêu chí tự kiểm tra hoàn thành khóa: giữ đều Old Faithful 100+ BPM suốt cả bài.',
  },
};

function stripHtml(text) {
  return String(text || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function buildSongFromBundle(rawSong) {
  const bars = rawSong.structure?.bars || [];
  const chordBars = [];
  let started = false;
  let currentPart = 'Main';

  for (const bar of bars) {
    const events = bar.events || [];
    const partEvt = events.find((e) => e.type === 'meta' && e.content?.type === 'part');
    if (partEvt?.content?.partName && partEvt.content.partName !== 'Count-in') {
      currentPart = partEvt.content.partName;
    }
    const chords = events.filter((e) => e.type === 'chord').map((e) => e.name).filter(Boolean);
    if (chords.length > 0) {
      started = true;
      chordBars.push({
        part: currentPart,
        measure:
          chords.length >= 2 && chords[0] !== chords[Math.floor(chords.length / 2)]
            ? { chordId: chords[0], secondChordId: chords[Math.floor(chords.length / 2)] }
            : { chordId: chords[0] },
      });
    } else if (started && chordBars.length > 0 && !events.some((e) => e.type === 'countIn')) {
      // trailing or repeat bar inside body only if it contains lyric/timing without countIn
      if (events.some((e) => e.type === 'lyric')) {
        const prev = chordBars[chordBars.length - 1];
        chordBars.push({ part: currentPart, measure: { ...prev.measure } });
      }
    }
  }

  const sections = [];
  for (const b of chordBars) {
    const lastSec = sections[sections.length - 1];
    if (lastSec && lastSec.label === b.part) {
      lastSec.measures.push(b.measure);
    } else {
      sections.push({ label: b.part, measures: [b.measure] });
    }
  }

  const totalBars = chordBars.length;
  const patternId = `strum-${String(rawSong.strum || '4-1').trim()}`;
  const bpm = Math.max(40, Math.min(240, Math.round(Number(rawSong.bpm) || 95)));
  const requiredChordIds = Array.from(
    new Set(chordBars.flatMap((b) => [b.measure.chordId, b.measure.secondChordId].filter(Boolean))),
  );

  return {
    id: `jg-re-${rawSong.songId}`,
    titleVi: stripHtml(rawSong.title),
    subtitleVi: `Strumming Foundations · ${totalBars} ô nhịp`,
    artist: 'JustinGuitar (Strumming SOS)',
    genres: ['Strumming Course', 'Acoustic'],
    sourceModuleTag: 'Strumming SOS',
    grade: 1,
    moduleId: 'g1-m6',
    style: 'Folk / Acoustic',
    bpm,
    timeSignature: rawSong.timeSignatures?.[0] || '4/4',
    key: rawSong.key || requiredChordIds[0] || 'G',
    defaultCapo: 0,
    strummingPatternId: patternId,
    requiredChordIds,
    tipVi: `Bài thực hành trong khóa Strumming Foundations. Giữ cổ tay đều theo điệu ${patternId} ở ${bpm} BPM cùng vòng hợp âm ${requiredChordIds.join(' – ')}.`,
    sections,
  };
}

function main() {
  const bundle = JSON.parse(fs.readFileSync(BUNDLE_PATH, 'utf8'));
  const rawLessons = (bundle.course?.lessons || []).filter((l) => l && l.id && l.type);

  const lessons = rawLessons.map((raw, idx) => {
    const titleEn = stripHtml(raw.title);
    const trans = LESSON_TRANSLATIONS_VI[raw.id];
    const cleanPattern = raw.patternId
      ? String(raw.patternId).startsWith('strum-')
        ? String(raw.patternId)
        : `strum-${raw.patternId}`
      : undefined;
    const rawDuration = raw.duration || (raw.subtitle?.includes('-') ? raw.subtitle.split('-')[1]?.trim() : undefined);

    return {
      id: raw.id,
      order: idx + 1,
      type: raw.type,
      titleEn,
      titleVi: trans?.titleVi ?? titleEn,
      subtitleVi:
        raw.type === 'video'
          ? 'Bài giảng kỹ thuật tay phải'
          : raw.type === 'practice'
            ? 'Thực hành mẫu quạt chả'
            : 'Bài hát Play-Along cuối bước',
      ...(rawDuration ? { durationLabel: rawDuration } : {}),
      ...(cleanPattern ? { patternId: cleanPattern } : {}),
      ...(raw.type === 'song' && raw.activity ? { songId: `jg-re-${raw.activity}` } : {}),
      summaryVi: trans?.summaryVi ?? raw.subtitle ?? titleEn,
    };
  });

  const songs = (bundle.songs || []).map(buildSongFromBundle);

  const course = {
    id: 'strumming-foundations',
    titleEn: bundle.course?.name || 'Strumming Foundations',
    titleVi: 'Strumming Foundations — Làm chủ Điệu Quạt Chả',
    shortTitle: bundle.course?.shortTitle || 'Strumming SOS',
    taglineVi: '28 bài học từng bước: cầm pick, cơ chế cổ tay, dậm chân, muted practice và Old Faithful',
    descriptionVi:
      'Khóa học chuyên sâu giúp người mới và người chơi lâu năm sửa tật cứng tay quạt, giữ nhịp đều với Metronome và chơi trọn 5 bài thực chiến theo chuẩn Strumming SOS.',
    durationLabel: bundle.course?.info?.[0] || '23 Lessons | Approx 2h 30min',
    lessons,
  };

  const out = `// AUTO-GENERATED by scripts/import-strumming-course.mjs from strumming_foundations_bundle.json
import type { Song, SpecialCourse } from '../domain/types';

export const STRUMMING_FOUNDATIONS_COURSE: SpecialCourse = ${JSON.stringify(course, null, 2)};

export const STRUMMING_COURSE_SONGS: Song[] = ${JSON.stringify(songs, null, 2)};

export const STRUMMING_COURSE_SONG_MAP: Record<string, Song> = Object.fromEntries(
  STRUMMING_COURSE_SONGS.map((s) => [s.id, s]),
);

export function getStrummingCourseSongById(id: string): Song | undefined {
  return Object.prototype.hasOwnProperty.call(STRUMMING_COURSE_SONG_MAP, id)
    ? STRUMMING_COURSE_SONG_MAP[id]
    : undefined;
}
`;

  fs.writeFileSync(OUT_PATH, out, 'utf8');
  console.log(`Generated Strumming Foundations course (${lessons.length} lessons, ${songs.length} songs) -> ${OUT_PATH}`);
}

main();
