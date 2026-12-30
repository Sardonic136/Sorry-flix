import { Play, Sparkles } from 'lucide-react';
import type { Episode, WatchProgress } from '../types/sorryflix';
import { computeWatchPercent, formatDuration } from '../utils/manifest';
import { EpisodeArtwork } from './EpisodeArtwork';

interface EpisodeCardProps {
  episode: Episode;
  progress?: WatchProgress;
  resolvedThumbnailUrl?: string | null;
  onPlay: (episode: Episode) => void;
  variant?: 'standard' | 'featured';
}

export function EpisodeCard({
  episode,
  progress,
  resolvedThumbnailUrl,
  onPlay,
  variant = 'standard',
}: EpisodeCardProps) {
  const isInteractive = episode.kind === 'interactive';
  const pct = progress
    ? computeWatchPercent(progress.positionSec, progress.durationSec || episode.durationSec)
    : 0;

  return (
    <article
      className={`group relative flex flex-col bg-[#141316] border border-[#f5efe6]/8 hover:border-[#d4b584]/45 transition-all duration-300 ${
        variant === 'featured' ? 'rounded-sm' : 'rounded-sm'
      } overflow-hidden`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-[#0e0d10]">
        <EpisodeArtwork
          episode={episode}
          resolvedThumbnailUrl={resolvedThumbnailUrl}
          className="transition-transform duration-500 ease-out group-hover:scale-105"
        />

        {/* Measured cinema scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#09090b]/85 via-[#09090b]/15 to-transparent opacity-80 group-hover:opacity-95 transition-opacity duration-300"
        />

        {/* Play action overlay (subtle corner anchor on SVG poster cards so typography stays unobstructed) */}
        {(() => {
          const hasPhoto = Boolean(resolvedThumbnailUrl || episode.thumbnailPath);
          return (
            <button
              type="button"
              onClick={() => onPlay(episode)}
              aria-label={
                isInteractive
                  ? `Open interactive artwork for Episode ${episode.number}: ${episode.title}`
                  : `Play Episode ${episode.number}: ${episode.title}`
              }
              className={`absolute inset-0 w-full h-full flex cursor-pointer ${
                hasPhoto ? 'items-center justify-center' : 'items-end justify-end p-3.5'
              }`}
            >
              <span
                className={`inline-flex items-center justify-center rounded-full bg-[#09090b]/80 border border-[#d4b584]/65 text-[#f5efe6] transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#6e1b2f] group-hover:border-[#f5efe6]/60 ${
                  hasPhoto ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-10 h-10'
                }`}
              >
                {isInteractive ? (
                  <Sparkles className={hasPhoto ? 'w-5 h-5' : 'w-4 h-4'} />
                ) : (
                  <Play className={`${hasPhoto ? 'w-5 h-5' : 'w-4 h-4'} ml-0.5 fill-current`} />
                )}
              </span>
            </button>
          );
        })()}

        {/* Bottom hairline progress bar when partially watched */}
        {pct > 0 && !isInteractive && (
          <div className="absolute bottom-0 inset-x-0 h-[3px] bg-[#f5efe6]/15">
            <div
              className="h-full bg-[#d4b584]"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex flex-col flex-1 p-4 sm:p-5">
        <div className="flex items-center gap-2 text-xs text-[#d4b584] tabular-nums">
          <span>EP {episode.number}</span>
          <span aria-hidden="true" className="text-[#8f8679]">·</span>
          <span className="text-[#c8bfb2]">
            {isInteractive ? 'Interactive Artwork' : formatDuration(episode.durationSec)}
          </span>
          {episode.isUploaded && (
            <>
              <span aria-hidden="true" className="text-[#8f8679]">·</span>
              <span className="text-[#e6cfa7]">Uploaded</span>
            </>
          )}
        </div>

        <h3 className="mt-2 font-display text-lg sm:text-xl font-medium text-[#f5efe6] leading-snug group-hover:text-[#e6cfa7] transition-colors">
          {episode.title}
        </h3>

        <p className="mt-2 text-sm text-[#c8bfb2] leading-relaxed line-clamp-3 flex-1">
          {episode.description}
        </p>

        <div className="mt-4 pt-3 border-t border-[#f5efe6]/8 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onPlay(episode)}
            className="text-xs font-medium tracking-wide text-[#f5efe6] hover:text-[#d4b584] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isInteractive ? 'Enter Artwork' : 'Play Episode'}
          </button>
          {progress?.completed && (
            <span className="text-xs text-[#8f8679] whitespace-nowrap">Watched</span>
          )}
        </div>
      </div>
    </article>
  );
}
