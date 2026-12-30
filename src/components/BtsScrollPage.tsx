import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, Volume2, VolumeX } from 'lucide-react';
import type { BtsEntry } from '../types/sorryflix';
import { selectActiveBtsId } from '../utils/manifest';
import { BtsPosterArtwork } from './EpisodeArtwork';
import { PetalCanvas } from './PetalCanvas';

interface BtsScrollPageProps {
  entries: BtsEntry[];
  resolvedVideoUrls: Record<string, string>;
  onBack: () => void;
  onOpenStudio: () => void;
}

export function BtsScrollPage({
  entries,
  resolvedVideoUrls,
  onBack,
  onOpenStudio,
}: BtsScrollPageProps) {
  const sorted = [...entries].sort((a, b) => a.order - b.order);
  const [activeId, setActiveId] = useState<string | null>(sorted[0]?.id ?? null);
  const [autoplayBlocked, setAutoplayBlocked] = useState<Record<string, boolean>>({});
  const [mutedMap, setMutedMap] = useState<Record<string, boolean>>({});
  const [burstTrigger, setBurstTrigger] = useState(0);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const activeIdRef = useRef<string | null>(activeId);
  activeIdRef.current = activeId;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // Scroll-triggered playback using IntersectionObserver (no auto-scroll, never restarts active clip)
  useEffect(() => {
    const ratios = new Map<string, number>();

    const evaluateActive = () => {
      const vpCenter = window.innerHeight / 2;
      const samples = sorted.map((entry) => {
        const el = sectionRefs.current[entry.id];
        const ratio = ratios.get(entry.id) ?? 0;
        let centerDistancePx = 9999;
        if (el) {
          const rect = el.getBoundingClientRect();
          const elCenter = rect.top + rect.height / 2;
          centerDistancePx = Math.abs(elCenter - vpCenter);
        }
        return { id: entry.id, intersectionRatio: ratio, centerDistancePx };
      });

      const nextId = selectActiveBtsId(samples);
      if (nextId && nextId !== activeIdRef.current) {
        activeIdRef.current = nextId;
        setActiveId(nextId);
        setBurstTrigger((n) => n + 1);
      }
    };

    const observer = new IntersectionObserver(
      (obsEntries) => {
        obsEntries.forEach((item) => {
          const id = (item.target as HTMLElement).dataset.btsId;
          if (id) {
            ratios.set(id, item.intersectionRatio);
          }
        });
        evaluateActive();
      },
      {
        threshold: [0, 0.2, 0.4, 0.6, 0.8, 1],
      }
    );

    sorted.forEach((entry) => {
      const el = sectionRefs.current[entry.id];
      if (el) observer.observe(el);
    });

    const onScroll = () => evaluateActive();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [sorted.map((s) => s.id).join(',')]);

  // Enforce single active video playback
  useEffect(() => {
    sorted.forEach((entry) => {
      const video = videoRefs.current[entry.id];
      if (!video) return;
      if (entry.id === activeId) {
        if (video.paused) {
          video.muted = mutedMap[entry.id] ?? true;
          video
            .play()
            .then(() => {
              setAutoplayBlocked((prev) => ({ ...prev, [entry.id]: false }));
            })
            .catch(() => {
              setAutoplayBlocked((prev) => ({ ...prev, [entry.id]: true }));
            });
        }
      } else {
        if (!video.paused) {
          video.pause();
        }
      }
    });
  }, [activeId, mutedMap, sorted]);

  const handleManualFallbackPlay = (id: string) => {
    const video = videoRefs.current[id];
    if (!video) return;
    video.muted = mutedMap[id] ?? true;
    void video
      .play()
      .then(() => {
        setAutoplayBlocked((prev) => ({ ...prev, [id]: false }));
      })
      .catch(() => {});
  };

  const toggleMute = (id: string) => {
    const nextMuted = !(mutedMap[id] ?? true);
    setMutedMap((prev) => ({ ...prev, [id]: nextMuted }));
    const video = videoRefs.current[id];
    if (video) video.muted = nextMuted;
  };

  return (
    <main
      aria-label="Behind the scenes and bloopers reel"
      className="relative min-h-screen bg-[#09090b] pt-24 pb-32 overflow-x-clip"
    >
      {/* Gentle falling petals floating cleanly behind/over viewport */}
      <PetalCanvas
        mode="falling"
        density={20}
        burstTrigger={burstTrigger}
        className="fixed inset-0 w-full h-full z-20"
      />

      <div className="relative z-10 max-w-[920px] mx-auto px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-[#f5efe6]/10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#c8bfb2] hover:text-[#f5efe6] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>

          <button
            type="button"
            onClick={onOpenStudio}
            className="text-xs text-[#d4b584] hover:text-[#e6cfa7] transition-colors cursor-pointer"
          >
            Manage BTS clips in Studio
          </button>
        </div>

        <header className="py-12 sm:py-16 text-center">
          <p className="text-xs tracking-[0.24em] text-[#d4b584] uppercase">
            Unedited Collection
          </p>
          <h1 className="mt-4 font-display text-4xl sm:text-6xl font-medium text-[#f5efe6] tracking-tight">
            Behind the Scenes & Bloopers
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#c8bfb2] max-w-xl mx-auto leading-relaxed">
            One calm scroll through the quiet outtakes, fallen petals, and real moments that went into making this for Bujji. Videos start gently muted as each reel enters view.
          </p>
        </header>

        {/* Long vertical scroll list — zero carousels, zero individual play buttons */}
        <div className="space-y-24 sm:space-y-32">
          {sorted.map((entry) => {
            const videoSrc = resolvedVideoUrls[entry.id] || entry.videoPath || '';
            const isActive = activeId === entry.id;
            const isBlocked = autoplayBlocked[entry.id];
            const isMuted = mutedMap[entry.id] ?? true;

            return (
              <article
                key={entry.id}
                data-bts-id={entry.id}
                data-active={isActive ? 'true' : 'false'}
                ref={(el) => {
                  sectionRefs.current[entry.id] = el;
                }}
                className={`transition-opacity duration-500 ${
                  isActive ? 'opacity-100' : 'opacity-70'
                }`}
              >
                <div className="flex items-baseline justify-between gap-4 mb-4">
                  <div>
                    <p className="text-xs text-[#d4b584] tracking-wide tabular-nums">
                      Moment {String(entry.order).padStart(2, '0')} · {entry.momentTag}
                    </p>
                    <h2 className="mt-1 font-display text-2xl sm:text-3xl text-[#f5efe6]">
                      {entry.heading}
                    </h2>
                  </div>
                  {videoSrc && isActive && (
                    <button
                      type="button"
                      onClick={() => toggleMute(entry.id)}
                      aria-label={isMuted ? `Unmute ${entry.heading}` : `Mute ${entry.heading}`}
                      className="p-2 text-[#c8bfb2] hover:text-[#f5efe6] cursor-pointer shrink-0"
                    >
                      {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                  )}
                </div>

                <div className="relative aspect-video w-full bg-[#141316] border border-[#f5efe6]/10 rounded-sm overflow-hidden shadow-2xl">
                  {videoSrc ? (
                    <>
                      <video
                        ref={(el) => {
                          videoRefs.current[entry.id] = el;
                        }}
                        src={videoSrc}
                        muted={isMuted}
                        loop
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover bg-black"
                      />
                      {isBlocked && (
                        <div className="absolute inset-0 bg-[#09090b]/60 flex items-center justify-center p-4">
                          <button
                            type="button"
                            onClick={() => handleManualFallbackPlay(entry.id)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#f5efe6] bg-[#6e1b2f] hover:bg-[#8f263e] rounded-sm cursor-pointer"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            <span>Autoplay paused — resume clip</span>
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <BtsPosterArtwork entry={entry} />
                  )}
                </div>

                {entry.caption && (
                  <p className="mt-3 text-xs italic text-[#d4b584]/90">
                    Caption: {entry.caption}
                  </p>
                )}

                <p className="mt-4 text-sm sm:text-base text-[#c8bfb2] leading-relaxed max-w-[68ch]">
                  {entry.description}
                </p>
              </article>
            );
          })}
        </div>

        <div className="mt-28 pt-10 border-t border-[#f5efe6]/10 text-center">
          <p className="font-display italic text-xl text-[#f5efe6]">
            Thank you for watching all of this, Bujji.
          </p>
          <p className="mt-2 text-xs tracking-[0.2em] text-[#d4b584]">
            — made by baggo
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-8 inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-[#f5efe6] bg-[#4a1220] hover:bg-[#6e1b2f] rounded-sm transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to SORRYFLIX</span>
          </button>
        </div>
      </div>
    </main>
  );
}
