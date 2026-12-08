export interface FeaturedArtistTheme {
  name: string;
  /** Distinct vibrant dot / badge color */
  dotHex: string;
  /** Accessible foreground text in light theme */
  textLightHex: string;
  /** Accessible foreground text in dark theme */
  textDarkHex: string;
  /** Soft background tint in light theme */
  bgLightHex: string;
  /** Soft background tint in dark theme */
  bgDarkHex: string;
  /** Active solid background color (high-contrast with #FFFFFF) */
  activeBgHex: string;
  /** Border color in light theme */
  borderLightHex: string;
  /** Border color in dark theme */
  borderDarkHex: string;
}

export interface JustinMoodPlaylist {
  id: string;
  titleEn: string;
  titleVi: string;
  songIds: readonly string[];
}

/**
 * Curated "Most Popular" top-10 songs from SongsViewMainPage.json.
 */
export const JUSTIN_MOST_POPULAR_SONG_IDS: readonly string[] = [
  'jg-re-349',  // Chasing Cars - Snow Patrol
  'jg-re-3614', // Sweet Dreams (Are Made of This) - Eurythmics
  'jg-re-108',  // Wish You Were Here - Pink Floyd
  'jg-re-1693', // Three Little Birds - Bob Marley
  'jg-re-280',  // Ain't No Sunshine - Bill Withers
  'jg-re-319',  // Brown Eyed Girl - Van Morrison
  'jg-re-1808', // Feelin' Alright - Joe Cocker
  'jg-re-173',  // Knockin' On Heaven's Door - Bob Dylan
  'jg-re-92',   // Have You Ever Seen the Rain - Creedence Clearwater Revival
  'jg-re-3213', // Are You Sure Hank Done It This Way - Waylon Jennings
];

/**
 * Curated Featured Artists from SongsViewMainPage.json, each assigned a distinct
 * signature color badge so users can spot & tap them immediately in both light and dark themes.
 */
export const JUSTIN_FEATURED_ARTISTS: readonly FeaturedArtistTheme[] = [
  {
    name: 'Coldplay',
    dotHex: '#0284C7',
    textLightHex: '#0369A1',
    textDarkHex: '#38BDF8',
    bgLightHex: '#E0F2FE',
    bgDarkHex: 'rgba(14, 165, 233, 0.16)',
    activeBgHex: '#0369A1',
    borderLightHex: '#7DD3FC',
    borderDarkHex: 'rgba(56, 189, 248, 0.45)',
  },
  {
    name: 'Bob Marley',
    dotHex: '#059669',
    textLightHex: '#047857',
    textDarkHex: '#34D399',
    bgLightHex: '#D1FAE5',
    bgDarkHex: 'rgba(16, 185, 129, 0.16)',
    activeBgHex: '#047857',
    borderLightHex: '#6EE7B7',
    borderDarkHex: 'rgba(52, 211, 153, 0.45)',
  },
  {
    name: 'Bob Dylan',
    dotHex: '#D97706',
    textLightHex: '#92400E',
    textDarkHex: '#FBBF24',
    bgLightHex: '#FEF3C7',
    bgDarkHex: 'rgba(245, 158, 11, 0.16)',
    activeBgHex: '#B45309',
    borderLightHex: '#FCD34D',
    borderDarkHex: 'rgba(251, 191, 36, 0.45)',
  },
  {
    name: 'Stereophonics',
    dotHex: '#E11D48',
    textLightHex: '#BE123C',
    textDarkHex: '#FB7185',
    bgLightHex: '#FFE4E6',
    bgDarkHex: 'rgba(244, 63, 94, 0.16)',
    activeBgHex: '#BE123C',
    borderLightHex: '#FDA4AF',
    borderDarkHex: 'rgba(251, 113, 133, 0.45)',
  },
  {
    name: 'Fleetwood Mac',
    dotHex: '#7C3AED',
    textLightHex: '#6D28D9',
    textDarkHex: '#A78BFA',
    bgLightHex: '#EDE9FE',
    bgDarkHex: 'rgba(139, 92, 246, 0.18)',
    activeBgHex: '#6D28D9',
    borderLightHex: '#C4B5FD',
    borderDarkHex: 'rgba(167, 139, 250, 0.45)',
  },
  {
    name: 'Neil Diamond',
    dotHex: '#0D9488',
    textLightHex: '#0F766E',
    textDarkHex: '#2DD4BF',
    bgLightHex: '#CCFBF1',
    bgDarkHex: 'rgba(20, 184, 166, 0.16)',
    activeBgHex: '#0F766E',
    borderLightHex: '#5EEAD4',
    borderDarkHex: 'rgba(45, 212, 191, 0.45)',
  },
];

const FEATURED_ARTIST_MAP = new Map<string, FeaturedArtistTheme>(
  JUSTIN_FEATURED_ARTISTS.map((a) => [a.name, a]),
);

export function getJustinFeaturedArtistTheme(
  artist?: string | null,
): FeaturedArtistTheme | undefined {
  if (!artist) return undefined;
  return FEATURED_ARTIST_MAP.get(artist.trim());
}

/**
 * 13 Moods & Themes playlists extracted from SongsViewMoods.json.
 */
export const JUSTIN_MOOD_PLAYLISTS: readonly JustinMoodPlaylist[] = [
  {
    id: 'campfire',
    titleEn: 'Campfire',
    titleVi: 'Lửa trại · Campfire',
    songIds: ['jg-re-349', 'jg-re-3837', 'jg-re-625', 'jg-re-1887', 'jg-re-1693', 'jg-re-319', 'jg-re-1847', 'jg-re-297', 'jg-re-3177', 'jg-re-4171'],
  },
  {
    id: 'first-3-chords',
    titleEn: 'First 3 Chords',
    titleVi: '3 Hợp âm đầu',
    songIds: ['jg-re-182', 'jg-re-3213', 'jg-re-1808', 'jg-re-1911', 'jg-re-3173', 'jg-re-1153', 'jg-re-2074', 'jg-re-4159', 'jg-re-3595', 'jg-re-1102'],
  },
  {
    id: 'heartbreak',
    titleEn: 'Heartbreak',
    titleVi: 'Thất tình · Heartbreak',
    songIds: ['jg-re-280', 'jg-re-1889', 'jg-re-3746', 'jg-re-5127', 'jg-re-5076', 'jg-re-5047', 'jg-re-373', 'jg-re-4965', 'jg-re-5072', 'jg-re-1890'],
  },
  {
    id: 'road-trip',
    titleEn: 'Road Trip',
    titleVi: 'Đường dài · Road Trip',
    songIds: ['jg-re-1964', 'jg-re-434', 'jg-re-720', 'jg-re-4940', 'jg-re-1706', 'jg-re-5036', 'jg-re-4492', 'jg-re-1789', 'jg-re-4980', 'jg-re-4975'],
  },
  {
    id: 'love-songs',
    titleEn: 'Love Songs',
    titleVi: 'Tình ca · Love',
    songIds: ['jg-re-5082', 'jg-re-5105', 'jg-re-3067', 'jg-re-1250', 'jg-re-156', 'jg-re-5098', 'jg-re-4947', 'jg-re-4967', 'jg-re-5115', 'jg-re-4964'],
  },
  {
    id: 'rainy-day',
    titleEn: 'Rainy Day',
    titleVi: 'Ngày mưa · Rainy Day',
    songIds: ['jg-re-488', 'jg-re-1161', 'jg-re-2056', 'jg-re-5023', 'jg-re-3106', 'jg-re-3689', 'jg-re-5079', 'jg-re-5007', 'jg-re-5056', 'jg-re-3179'],
  },
  {
    id: 'island-vibes',
    titleEn: 'Island Vibes',
    titleVi: 'Nhiệt đới · Island Vibes',
    songIds: ['jg-re-1820', 'jg-re-462', 'jg-re-4957', 'jg-re-4114', 'jg-re-1798', 'jg-re-1766', 'jg-re-3634', 'jg-re-3326', 'jg-re-4123', 'jg-re-4956'],
  },
  {
    id: 'after-dark',
    titleEn: 'After Dark',
    titleVi: 'Đêm muộn · After Dark',
    songIds: ['jg-re-5088', 'jg-re-2054', 'jg-re-1759', 'jg-re-1760', 'jg-re-5119', 'jg-re-1906', 'jg-re-1868', 'jg-re-1836', 'jg-re-424', 'jg-re-5039'],
  },
  {
    id: 'protest-anthems',
    titleEn: 'Protest Anthems',
    titleVi: 'Kháng ca · Anthems',
    songIds: ['jg-re-717', 'jg-re-1704', 'jg-re-718', 'jg-re-3313', 'jg-re-1831', 'jg-re-1735', 'jg-re-1776', 'jg-re-3088', 'jg-re-3141', 'jg-re-192'],
  },
  {
    id: 'turn-it-up',
    titleEn: 'Turn It Up',
    titleVi: 'Sôi động · Turn It Up',
    songIds: ['jg-re-1762', 'jg-re-3223', 'jg-re-1791', 'jg-re-296', 'jg-re-1682', 'jg-re-5071', 'jg-re-58', 'jg-re-4949', 'jg-re-4256', 'jg-re-4934'],
  },
  {
    id: '90s-alt',
    titleEn: "'90s Alt",
    titleVi: "Alt Thập niên 90",
    songIds: ['jg-re-3795', 'jg-re-735', 'jg-re-1542', 'jg-re-5022', 'jg-re-3021', 'jg-re-3769', 'jg-re-4923', 'jg-re-5053', 'jg-re-3288', 'jg-re-4154'],
  },
  {
    id: '80s',
    titleEn: '80s',
    titleVi: 'Nhạc Thập niên 80',
    songIds: ['jg-re-5077', 'jg-re-5027', 'jg-re-3172', 'jg-re-4997', 'jg-re-3842', 'jg-re-3296', 'jg-re-3614', 'jg-re-5066', 'jg-re-5038', 'jg-re-5102'],
  },
  {
    id: 'christmas',
    titleEn: 'Christmas',
    titleVi: 'Giáng sinh · Christmas',
    songIds: [
      'jg-re-245', 'jg-re-5293', 'jg-re-5681', 'jg-re-5245', 'jg-re-3965',
      'jg-re-5570', 'jg-re-5735', 'jg-re-3966', 'jg-re-5243', 'jg-re-240',
      'jg-re-5206', 'jg-re-5372', 'jg-re-5385', 'jg-re-5685', 'jg-re-5732',
      'jg-re-5538', 'jg-re-5384', 'jg-re-5733', 'jg-re-5473', 'jg-re-5619',
      'jg-re-3946', 'jg-re-3497', 'jg-re-3413', 'jg-re-2077', 'jg-re-3508',
      'jg-re-3950', 'jg-re-4603', 'jg-re-4604', 'jg-re-4605', 'jg-re-4606',
      'jg-re-4607', 'jg-re-4608', 'jg-re-4609', 'jg-re-3519', 'jg-re-235',
      'jg-re-239', 'jg-re-4501', 'jg-re-236', 'jg-re-238', 'jg-re-203',
      'jg-re-4503', 'jg-re-231', 'jg-re-4504', 'jg-re-4502', 'jg-re-3512',
      'jg-re-4585', 'jg-re-4540', 'jg-re-4534', 'jg-re-4510', 'jg-re-4588',
    ],
  },
];

const MOOD_PLAYLIST_MAP = new Map<string, JustinMoodPlaylist>(
  JUSTIN_MOOD_PLAYLISTS.map((m) => [m.id, m]),
);

export function resolveJustinCollectionSongIds(collectionId?: string | null): readonly string[] | null {
  if (!collectionId || collectionId === 'all') return null;
  if (collectionId === 'popular') return JUSTIN_MOST_POPULAR_SONG_IDS;
  if (collectionId.startsWith('mood:')) {
    const mood = MOOD_PLAYLIST_MAP.get(collectionId.slice(5));
    return mood ? mood.songIds : null;
  }
  return null;
}

export function isValidJustinCollection(collectionId?: string | null): boolean {
  if (!collectionId || collectionId === 'all') return false;
  if (collectionId === 'popular') return true;
  if (collectionId.startsWith('mood:')) {
    return MOOD_PLAYLIST_MAP.has(collectionId.slice(5));
  }
  return false;
}
