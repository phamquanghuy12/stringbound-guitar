import { describe, expect, it } from 'vitest';
import { STRUMMING_FOUNDATIONS_COURSE } from './strummingCourse';
import { getStrummingLessonVideo, getVimeoEmbedUrl, getVimeoHlsUrl } from './strummingCourseVideos';

describe('strummingCourseVideos', () => {
  const videoLessons = STRUMMING_FOUNDATIONS_COURSE.lessons.filter((l) => l.type === 'video');

  it('has a Vimeo mapping for every video lesson in the course', () => {
    expect(videoLessons.length).toBe(18);
    for (const lesson of videoLessons) {
      const video = getStrummingLessonVideo(lesson.id);
      expect(video, `missing video for ${lesson.id}`).not.toBeNull();
      expect(video?.videoId).toMatch(/^\d+$/);
      expect(video?.secret).toMatch(/^[0-9a-f]{40}$/);
    }
  });

  it('builds an unlisted Vimeo embed URL with the h hash', () => {
    const video = getStrummingLessonVideo('strumming_course_grade_1_lesson_07_video');
    expect(video).not.toBeNull();
    const url = getVimeoEmbedUrl(video!);
    expect(url).toBe(
      'https://player.vimeo.com/video/1079886424?h=d5be25bbf4d8713ea109113f5f5bbb49d55b8923',
    );
    expect(getVimeoEmbedUrl(video!, true)).toContain('autoplay=1');
  });

  it('builds the signed HLS playlist URL used by the mobile app', () => {
    const video = getStrummingLessonVideo('strumming_course_grade_1_lesson_01_video');
    expect(video).not.toBeNull();
    expect(getVimeoHlsUrl(video!)).toBe(
      'https://player.vimeo.com/external/1079794632.m3u8?s=f89c85a75b7da6e6a2d31d2f88fd30b03cc3bcf7',
    );
  });

  it('returns null for unknown lesson ids', () => {
    expect(getStrummingLessonVideo('not-a-lesson')).toBeNull();
  });
});
