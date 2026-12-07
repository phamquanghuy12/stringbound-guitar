// AUTO-GENERATED from strumming_foundations_videos.json (Justin Guitar XAPK reverse-engineered).
/**
 * Vimeo embed info for Strumming Foundations video lessons.
 *
 * Keys are course lesson ids (`strumming_course_grade_1_lesson_NN_video`).
 * `secret` is the Vimeo unlisted hash — required as the `h=` query param on
 * `https://player.vimeo.com/video/<videoId>?h=<secret>`.
 */
export interface StrummingLessonVideo {
  videoId: string;
  secret: string;
  title: string;
  durationLabel: string | null;
}

const STRUMMING_LESSON_VIDEOS: Record<string, StrummingLessonVideo> = {
  "strumming_course_grade_1_lesson_00_video": { videoId: "1079794039", secret: "eed88367d8d7b892c6a3f21cd456ac05a7c34a64", title: "Strumming Foundation Introduction", durationLabel: null },
  "strumming_course_grade_1_lesson_01_video": { videoId: "1079794632", secret: "f89c85a75b7da6e6a2d31d2f88fd30b03cc3bcf7", title: "The best pick for strumming", durationLabel: "3:37" },
  "strumming_course_grade_1_lesson_02_video": { videoId: "1079795133", secret: "9337df9399cb4b00cff5f678ca6e3b75b160c590", title: "How to hold your pick to strum better", durationLabel: "4:11" },
  "strumming_course_grade_1_lesson_03_video": { videoId: "1079795825", secret: "88b95447f268f8c434b5c3ad96f02a7cc8b58804", title: "Angle your pick for smooth strums", durationLabel: "5:54" },
  "strumming_course_grade_1_lesson_04_video": { videoId: "1079796762", secret: "18b4657937f6f9ef6f9f0acf83166ec04e170a3d", title: "The right strumming mechanics", durationLabel: "7:56" },
  "strumming_course_grade_1_lesson_05_video": { videoId: "1079883554", secret: "88f8aa071a75cde769933676f49e98f7eb26b8f7", title: "Strumming theory", durationLabel: "4:09" },
  "strumming_course_grade_1_lesson_06_video": { videoId: "1079884335", secret: "869161d152233d6b10c3fe1be2864696b10edbf7", title: "Keep your strumming hand moving", durationLabel: "12:03" },
  "strumming_course_grade_1_lesson_07_video": { videoId: "1079886424", secret: "d5be25bbf4d8713ea109113f5f5bbb49d55b8923", title: "5 different levels of tapping your foot", durationLabel: "5:28" },
  "strumming_course_grade_1_lesson_08_video": { videoId: "1079887508", secret: "4e160773c83b735aa0b72b31b24ef1a16e286eca", title: "Muted strings practice", durationLabel: "5:52" },
  "strumming_course_grade_1_lesson_09_video": { videoId: "1079888476", secret: "ca8888b059ed40cbe26c94716ceb6c07d7ebf1f4", title: "Your new friend: the metronome", durationLabel: "11:55" },
  "strumming_course_grade_1_lesson_12_video": { videoId: "1079890533", secret: "107e37671086101c8104d68fe1ba26e628fcfaaf", title: "Relax, and feel good", durationLabel: "11:24" },
  "strumming_course_grade_1_lesson_13_video": { videoId: "1079892298", secret: "80f0e6015e84a212df7fc4e43bc88428ea4e60d3", title: "Add some ups but don't stop", durationLabel: "13:45" },
  "strumming_course_grade_1_lesson_20_video": { videoId: "1079894394", secret: "2b9bbac4dc0c49b16b72089449176acfd7b29e18", title: "Missing down strums & <i>THE</i> pattern", durationLabel: "13:32" },
  "strumming_course_grade_1_lesson_23_video": { videoId: "1079896496", secret: "70a48c8cb29875459850927ada5aa196f97731c4", title: "Distract yourself", durationLabel: "12:42" },
  "strumming_course_grade_1_lesson_24_video": { videoId: "1079898523", secret: "5cd7ddca05c21bf3ea1c2f900cfff5c5905750cd", title: "Exploring your strumming patterns", durationLabel: "4:56" },
  "strumming_course_grade_1_lesson_25_video": { videoId: "1079899288", secret: "3b950b75d9ce8fa7361a10d794ed77e86e212384", title: "Recording yourself for critical analysis", durationLabel: "5:07" },
  "strumming_course_grade_1_lesson_26_video": { videoId: "1079900105", secret: "b181140ab9548126b0167f922029d3667b4af75c", title: "Conscious & Unconscious Practice", durationLabel: "5:42" },
  "strumming_course_grade_1_lesson_27_video": { videoId: "1079901029", secret: "1db7df3b567b8d3d05d2e3d2d901fb8396450dd1", title: "Grade 1 test! Ready to pass?", durationLabel: "3:13" },
};

/**
 * Signed HLS playlist URL for direct playback (bypasses the embed player,
 * which Vimeo blocks for some private videos). CORS is `*` on vimeocdn,
 * so hls.js can load it from any origin.
 */
export function getVimeoHlsUrl(video: StrummingLessonVideo): string {
  return `https://player.vimeo.com/external/${video.videoId}.m3u8?s=${video.secret}`;
}

/** Vimeo player embed URL (unlisted video requires the `h` hash). Fallback when HLS fails. */
export function getVimeoEmbedUrl(video: StrummingLessonVideo, autoplay = false): string {
  const params = new URLSearchParams({ h: video.secret });
  if (autoplay) params.set("autoplay", "1");
  return `https://player.vimeo.com/video/${video.videoId}?${params.toString()}`;
}

/** Look up the Vimeo video for a Strumming Foundations lesson id, if any. */
export function getStrummingLessonVideo(lessonId: string): StrummingLessonVideo | null {
  return STRUMMING_LESSON_VIDEOS[lessonId] ?? null;
}
