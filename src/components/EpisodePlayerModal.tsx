import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Music,
  Pause,
  Play,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Episode, WatchProgress } from '../types/sorryflix';
import { formatDuration } from '../utils/manifest';
import { audioEngine } from '../utils/audioEngine';
import { getMediaBlob } from '../utils/mediaStore';
import { EpisodeArtwork } from './EpisodeArtwork';
import { PetalCanvas } from './PetalCanvas';

interface EpisodePlayerModalProps {
  episode: Episode;
  allEpisodes: Episode[];
  resolvedVideoUrl?: string | null;
  resolvedThumbnailUrl?: string | null;
  onClose: () => void;
  onSelectEpisode: (ep: Episode) => void;
  onSaveProgress: (progress: WatchProgress) => void;
  onOpenStudioForEpisode: (epId: string) => void;
}

export function EpisodePlayerModal({
  episode,
  allEpisodes,
  resolvedVideoUrl,
  resolvedThumbnailUrl,
  onClose,
  onSelectEpisode,
  onSaveProgress,
  onOpenStudioForEpisode,
}: EpisodePlayerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [ducked, setDucked] = useState(false);
  const [volume, setVolume] = useState(0.38);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [burstCount, setBurstCount] = useState(0);
  const [videoError, setVideoError] = useState<string | null>(null);

  const sorted = [...allEpisodes].sort((a, b) => a.order - b.order);
  const currentIdx = sorted.findIndex((e) => e.id === episode.id);
  const prevEp = currentIdx > 0 ? sorted[currentIdx - 1] : null;
  const nextEp = currentIdx < sorted.length - 1 ? sorted[currentIdx + 1] : null;

  const videoSrc = resolvedVideoUrl || episode.videoPath || '';

  useEffect(() => {
    setVideoError(null);
    setPreviewPlaying(false);
    setBurstCount((n) => n + 1);
    audioEngine.stop();
    setMusicPlaying(false);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        audioEngine.stop();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      audioEngine.stop();
    };
  }, [episode.id]);

  const toggleSoundtrack = async () => {
    if (musicPlaying) {
      audioEngine.stop();
      setMusicPlaying(false);
      return;
    }
    let customBlob: Blob | null = null;
    if (episode.audioMediaKey) {
      try {
        customBlob = await getMediaBlob(episode.audioMediaKey);
      } catch {
        customBlob = null;
      }
    }
    audioEngine.setVolume(volume);
    audioEngine.setMuted(muted);
    audioEngine.setDucked(ducked);
    await audioEngine.playPreset(episode.audioPreset, customBlob, episode.audioPath);
    setMusicPlaying(true);
  };

  const handleMuteToggle = () => {
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    audioEngine.setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
    }
  };

  const handleDuckToggle = () => {
    const next = !ducked;
    setDucked(next);
    audioEngine.setDucked(next);
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || !vid.duration) return;
    onSaveProgress({
      episodeId: episode.id,
      positionSec: vid.currentTime,
      durationSec: vid.duration,
      completed: vid.currentTime / vid.duration > 0.9,
      updatedAt: Date.now(),
    });
  };

  const handleStartPreview = () => {
    setPreviewPlaying(true);
    setBurstCount((n) => n + 1);
    if (!musicPlaying) {
      void toggleSoundtrack();
    }
    onSaveProgress({
      episodeId: episode.id,
      positionSec: Math.round(episode.durationSec * 0.4),
      durationSec: episode.durationSec,
      completed: false,
      updatedAt: Date.now(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Episode ${episode.number}: ${episode.title}`}
      className="fixed inset-0 z-50 bg-[#09090b]/96 flex flex-col overflow-y-auto"
    >
      <PetalCanvas
        mode="ambient"
        density={10}
        burstTrigger={burstCount}
        className="fixed inset-0 w-full h-full z-0"
      />

      {/* Top player bar */}
      <div className="relative z-10 flex items-center justify-between gap-4 px-5 sm:px-8 py-4 border-b border-[#f5efe6]/10 bg-[#09090b]/85">
        <div className="min-w-0">
          <p className="text-xs text-[#d4b584] tracking-wide tabular-nums">
            Episode {episode.number} · {formatDuration(episode.durationSec)}
          </p>
          <h2 className="font-display text-lg sm:text-xl text-[#f5efe6] truncate">
            {episode.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            audioEngine.stop();
            onClose();
          }}
          aria-label="Close player"
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#f5efe6] bg-[#141316] hover:bg-[#4a1220] border border-[#f5efe6]/15 rounded-sm transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <X className="w-4 h-4" />
          <span>Close</span>
        </button>
      </div>

      {/* Main theater stage */}
      <div className="relative z-10 flex-1 max-w-[1160px] w-full mx-auto px-5 sm:px-8 py-6 sm:py-8 flex flex-col gap-6">
        <div className="relative aspect-video w-full bg-[#0d0c0f] border border-[#f5efe6]/10 rounded-sm overflow-hidden shadow-2xl">
          {videoSrc && !videoError ? (
            <video
              ref={videoRef}
              src={videoSrc}
              controls
              playsInline
              poster={resolvedThumbnailUrl || episode.thumbnailPath || undefined}
              onTimeUpdate={handleTimeUpdate}
              onPlay={() => {
                setBurstCount((n) => n + 1);
                if (musicPlaying) {
                  setDucked(true);
                  audioEngine.setDucked(true);
                }
              }}
              onError={() =>
                setVideoError(
                  'This video file could not be played in the browser. You can upload a replacement MP4/WebM file in Studio.'
                )
              }
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="relative w-full h-full flex items-center justify-center">
              <EpisodeArtwork
                episode={episode}
                resolvedThumbnailUrl={resolvedThumbnailUrl}
                className={previewPlaying ? 'scale-105 transition-transform duration-[6000ms] ease-out' : ''}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#09090b]/90 via-[#09090b]/35 to-[#09090b]/25"
              />
              <div className="relative z-10 text-center px-6 max-w-xl">
                {videoError ? (
                  <p className="text-sm text-[#e6cfa7] mb-4">{videoError}</p>
                ) : (
                  <p className="text-xs tracking-[0.2em] text-[#d4b584] uppercase mb-3">
                    {previewPlaying ? 'Preview & Soundtrack Active' : 'Cinema Preview Slot'}
                  </p>
                )}
                <h3 className="font-display text-2xl sm:text-4xl text-[#f5efe6] leading-tight">
                  {episode.title}
                </h3>
                {episode.subtitles && (
                  <p className="mt-3 text-sm sm:text-base italic font-display text-[#e6cfa7]">
                    “{episode.subtitles}”
                  </p>
                )}
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleStartPreview}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#f5efe6] bg-[#6e1b2f] hover:bg-[#8f263e] rounded-sm transition-colors cursor-pointer"
                  >
                    {musicPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                    <span>{musicPlaying ? 'Pause Mood Track' : 'Listen & Preview'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.stop();
                      onOpenStudioForEpisode(episode.id);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#f5efe6] bg-[#141316]/90 hover:bg-[#1d1b20] border border-[#f5efe6]/20 rounded-sm transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Video</span>
                  </button>
                </div>
                <p className="mt-4 text-xs text-[#c8bfb2]/80">
                  Add your recorded video for Episode {episode.number} in Studio to replace this preview with your real footage.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Soundtrack & Audio Controls Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-[#141316] border border-[#f5efe6]/8 rounded-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => void toggleSoundtrack()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#f5efe6] bg-[#4a1220] hover:bg-[#6e1b2f] rounded-sm transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {musicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Music className="w-3.5 h-3.5" />}
              <span>{musicPlaying ? 'Stop Score' : 'Play Score'}</span>
            </button>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#f5efe6] truncate">
                {episode.audioLabel}
              </p>
              <p className="text-[11px] text-[#8f8679]">
                Single-track score · replace with custom audio in Studio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={handleDuckToggle}
              className={`px-3 py-1.5 text-xs border rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                ducked
                  ? 'border-[#d4b584] text-[#d4b584] bg-[#d4b584]/10'
                  : 'border-[#f5efe6]/15 text-[#c8bfb2] hover:text-[#f5efe6]'
              }`}
            >
              {ducked ? 'Speech Ducking: On' : 'Duck for Speech'}
            </button>

            <button
              type="button"
              onClick={handleMuteToggle}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="p-2 text-[#c8bfb2] hover:text-[#f5efe6] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <input
              type="range"
              aria-label="Soundtrack volume"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="w-24 accent-[#d4b584] cursor-pointer"
            />
          </div>
        </div>

        {/* Episode Story Note */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          <div className="md:col-span-2">
            <h3 className="font-display text-2xl text-[#f5efe6]">{episode.title}</h3>
            <p className="mt-3 text-sm sm:text-base text-[#c8bfb2] leading-relaxed max-w-2xl">
              {episode.longNote}
            </p>
          </div>
          <div className="border-t md:border-t-0 md:border-l border-[#f5efe6]/10 pt-4 md:pt-0 md:pl-6 flex flex-col justify-between gap-4">
            <div className="space-y-2 text-xs text-[#c8bfb2]">
              <p>
                <span className="text-[#8f8679]">Chapter: </span>
                <span className="text-[#f5efe6] tabular-nums">Episode {episode.number} of 08</span>
              </p>
              <p>
                <span className="text-[#8f8679]">Duration: </span>
                <span className="text-[#f5efe6] tabular-nums">{formatDuration(episode.durationSec)}</span>
              </p>
              <p>
                <span className="text-[#8f8679]">Media: </span>
                <span className="text-[#f5efe6]">
                  {videoSrc ? 'Uploaded video ready' : 'Awaiting personal upload'}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              {prevEp && (
                <button
                  type="button"
                  onClick={() => onSelectEpisode(prevEp)}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs text-[#c8bfb2] hover:text-[#f5efe6] border border-[#f5efe6]/15 rounded-sm transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>EP {prevEp.number}</span>
                </button>
              )}
              {nextEp && (
                <button
                  type="button"
                  onClick={() => onSelectEpisode(nextEp)}
                  className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs text-[#f5efe6] bg-[#1d1b20] hover:bg-[#4a1220] border border-[#f5efe6]/15 rounded-sm transition-colors cursor-pointer"
                >
                  <span>EP {nextEp.number}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
