export type EpisodeCategory = 'featured' | 'main' | 'interactive' | 'finale';

export type AudioPresetId =
  | 'sincere_piano'
  | 'nature_ambient'
  | 'written_cello'
  | 'artwork_ethereal'
  | 'heartfelt_strings'
  | 'playful_celesta'
  | 'reflective_pad'
  | 'finale_orchestral'
  | 'custom_upload';

export interface Episode {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  description: string;
  longNote: string;
  category: EpisodeCategory;
  durationSec: number;
  order: number;
  kind: 'video' | 'interactive';
  thumbnailPath: string;
  thumbnailMediaKey?: string;
  videoPath?: string;
  videoMediaKey?: string;
  audioPreset: AudioPresetId;
  audioLabel: string;
  audioPath?: string;
  audioMediaKey?: string;
  aspectHint?: string;
  subtitles?: string;
  artworkVariant?: 'flowers' | 'nature' | 'letter' | 'interactive' | 'heart' | 'lighter' | 'words' | 'finale';
  isUploaded?: boolean;
}

export interface BtsEntry {
  id: string;
  order: number;
  heading: string;
  description: string;
  caption?: string;
  videoPath?: string;
  videoMediaKey?: string;
  thumbnailPath?: string;
  durationSec: number;
  momentTag: string;
  artworkVariant: 'setup' | 'outtake' | 'petals' | 'script' | 'late';
}

export interface LetterContent {
  salutation: string;
  heading: string;
  paragraphs: string[];
  closing: string;
  signature: string;
  postscript: string;
}

export interface HeroConfig {
  heading: string;
  supportingText: string;
  eyebrow: string;
  posterPath: string;
  posterMediaKey?: string;
  videoPath?: string;
  videoMediaKey?: string;
}

export interface SorryflixManifest {
  version: number;
  updatedAt: string;
  hero: HeroConfig;
  episodes: Episode[];
  btsEntries: BtsEntry[];
  finalLetter: LetterContent;
  btsInvitation: {
    heading: string;
    subtitle: string;
    note: string;
    ctaLabel: string;
  };
}

export interface WatchProgress {
  episodeId: string;
  positionSec: number;
  durationSec: number;
  completed: boolean;
  updatedAt: number;
}

export type AppView = 'home' | 'artwork' | 'bts';
