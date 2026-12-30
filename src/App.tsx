/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Play, Sparkles } from 'lucide-react';
import { DEFAULT_MANIFEST } from './data/defaultManifest';
import type {
  AppView,
  Episode,
  SorryflixManifest,
  WatchProgress,
} from './types/sorryflix';
import {
  getMediaBlob,
  loadStoredManifest,
  loadWatchProgress,
  saveStoredManifest,
  saveWatchProgress,
} from './utils/mediaStore';
import { audioEngine } from './utils/audioEngine';
import { IntroSequence } from './components/IntroSequence';
import { TopNav } from './components/TopNav';
import { EpisodeCard } from './components/EpisodeCard';
import { EpisodePlayerModal } from './components/EpisodePlayerModal';
import { InteractiveSorryArt } from './components/ep04/InteractiveSorryArt';
import { EnvelopeLetterSection } from './components/EnvelopeLetterSection';
import { BtsScrollPage } from './components/BtsScrollPage';
import { StudioDrawer } from './components/StudioDrawer';

const INTRO_SESSION_KEY = 'sorryflix_intro_seen_v1';

class WebGlErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export default function App() {
  const [manifest, setManifest] = useState<SorryflixManifest>(
    () => loadStoredManifest() ?? DEFAULT_MANIFEST
  );
  const [progressMap, setProgressMap] = useState<Record<string, WatchProgress>>(
    () => loadWatchProgress()
  );

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return false;
      return sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const [activeView, setActiveView] = useState<AppView>('home');
  const [activeEpisode, setActiveEpisode] = useState<Episode | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<'episodes' | 'letter' | 'bts' | 'deploy'>('episodes');
  const [studioEpisodeId, setStudioEpisodeId] = useState<string | null>(null);
  const [mediaRevision, setMediaRevision] = useState(0);

  // Resolved blob object URLs from IndexedDB
  const [heroVideoUrl, setHeroVideoUrl] = useState<string | null>(null);
  const [heroPosterUrl, setHeroPosterUrl] = useState<string | null>(null);
  const [epVideoUrls, setEpVideoUrls] = useState<Record<string, string>>({});
  const [epThumbUrls, setEpThumbUrls] = useState<Record<string, string>>({});
  const [btsVideoUrls, setBtsVideoUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const createdUrls: string[] = [];

    const resolveAll = async () => {
      try {
        if (manifest.hero.videoMediaKey) {
          const blob = await getMediaBlob(manifest.hero.videoMediaKey);
          if (blob && active) {
            const url = URL.createObjectURL(blob);
            createdUrls.push(url);
            setHeroVideoUrl(url);
          }
        } else if (active) {
          setHeroVideoUrl(null);
        }

        if (manifest.hero.posterMediaKey) {
          const blob = await getMediaBlob(manifest.hero.posterMediaKey);
          if (blob && active) {
            const url = URL.createObjectURL(blob);
            createdUrls.push(url);
            setHeroPosterUrl(url);
          }
        } else if (active) {
          setHeroPosterUrl(null);
        }

        const nextEpVideos: Record<string, string> = {};
        const nextEpThumbs: Record<string, string> = {};
        for (const ep of manifest.episodes) {
          if (ep.videoMediaKey) {
            const blob = await getMediaBlob(ep.videoMediaKey);
            if (blob) {
              const url = URL.createObjectURL(blob);
              createdUrls.push(url);
              nextEpVideos[ep.id] = url;
            }
          }
          if (ep.thumbnailMediaKey) {
            const blob = await getMediaBlob(ep.thumbnailMediaKey);
            if (blob) {
              const url = URL.createObjectURL(blob);
              createdUrls.push(url);
              nextEpThumbs[ep.id] = url;
            }
          }
        }

        const nextBtsVideos: Record<string, string> = {};
        for (const bts of manifest.btsEntries) {
          if (bts.videoMediaKey) {
            const blob = await getMediaBlob(bts.videoMediaKey);
            if (blob) {
              const url = URL.createObjectURL(blob);
              createdUrls.push(url);
              nextBtsVideos[bts.id] = url;
            }
          }
        }

        if (active) {
          setEpVideoUrls(nextEpVideos);
          setEpThumbUrls(nextEpThumbs);
          setBtsVideoUrls(nextBtsVideos);
        }
      } catch {
        // IndexedDB unavailable — fall back gracefully to bundled posters
      }
    };

    void resolveAll();

    return () => {
      active = false;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [manifest, mediaRevision]);

  const handleIntroComplete = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setShowIntro(false);
  }, []);

  const handleUpdateManifest = useCallback((next: SorryflixManifest) => {
    setManifest(next);
    saveStoredManifest(next);
  }, []);

  const handleResetManifest = useCallback(() => {
    setManifest(DEFAULT_MANIFEST);
    saveStoredManifest(DEFAULT_MANIFEST);
  }, []);

  const handleSaveProgress = useCallback((progress: WatchProgress) => {
    setProgressMap((prev) => {
      const next = { ...prev, [progress.episodeId]: progress };
      saveWatchProgress(next);
      return next;
    });
  }, []);

  const handlePlayEpisode = useCallback((episode: Episode) => {
    audioEngine.stop();
    if (episode.kind === 'interactive') {
      setActiveEpisode(null);
      setActiveView('artwork');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    setActiveEpisode(episode);
  }, []);

  const handleNavigate = useCallback((view: AppView, sectionId?: string) => {
    audioEngine.stop();
    setActiveEpisode(null);
    setActiveView(view);

    if (view === 'home' && sectionId) {
      window.setTimeout(() => {
        if (sectionId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const handleOpenStudio = useCallback(
    (tab: 'episodes' | 'letter' | 'bts' | 'deploy' = 'episodes', epId?: string) => {
      setActiveEpisode(null);
      audioEngine.stop();
      setStudioTab(tab);
      setStudioEpisodeId(epId ?? null);
      setStudioOpen(true);
    },
    []
  );

  const sortedEpisodes = useMemo(
    () => [...manifest.episodes].sort((a, b) => a.order - b.order),
    [manifest.episodes]
  );

  const featuredEpisodes = useMemo(
    () => sortedEpisodes.filter((ep) => ep.category === 'featured'),
    [sortedEpisodes]
  );

  const finaleEpisode = useMemo(
    () => sortedEpisodes.find((ep) => ep.category === 'finale') ?? sortedEpisodes[sortedEpisodes.length - 1],
    [sortedEpisodes]
  );

  const continueWatching = useMemo(
    () =>
      Object.values(progressMap)
        .filter((p) => !p.completed && p.positionSec > 0)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map((p) => sortedEpisodes.find((e) => e.id === p.episodeId))
        .filter((e): e is Episode => Boolean(e)),
    [progressMap, sortedEpisodes]
  );

  const heroPoster = heroPosterUrl || manifest.hero.posterPath;
  const heroVid = heroVideoUrl || manifest.hero.videoPath;

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f5efe6] film-grain overflow-x-clip">
      {showIntro && <IntroSequence onComplete={handleIntroComplete} />}

      <TopNav
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenStudio={() => handleOpenStudio('episodes')}
      />

      {activeView === 'artwork' && (
        <WebGlErrorBoundary
          fallback={
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#0c0609] px-6 text-center">
              <h1 className="font-display text-4xl text-[#f5efe6]">SORRY</h1>
              <p className="mt-2 font-display italic text-[#d4b584]">— Animated By Baggo</p>
              <p className="mt-4 max-w-md text-sm text-[#c8bfb2]">
                WebGL is unavailable in this browser. Please try opening Episode 04 on a modern desktop or mobile browser with hardware acceleration enabled.
              </p>
              <button
                type="button"
                onClick={() => handleNavigate('home', 'episodes')}
                className="mt-6 px-5 py-2.5 text-sm bg-[#6e1b2f] text-[#f5efe6] rounded-sm cursor-pointer"
              >
                Back to Episodes
              </button>
            </div>
          }
        >
          <InteractiveSorryArt onBack={() => handleNavigate('home', 'episodes')} />
        </WebGlErrorBoundary>
      )}

      {activeView === 'bts' && (
        <BtsScrollPage
          entries={manifest.btsEntries}
          resolvedVideoUrls={btsVideoUrls}
          onBack={() => handleNavigate('home', 'letters')}
          onOpenStudio={() => handleOpenStudio('bts')}
        />
      )}

      {activeView === 'home' && (
        <main id="top">
          {/* HERO SECTION — Netflix-style cinematic introduction */}
          <section className="relative w-full min-h-[84vh] lg:min-h-[90vh] flex items-end overflow-hidden bg-[#09090b]">
            <div className="absolute inset-0">
              {heroVid ? (
                <video
                  src={heroVid}
                  autoPlay
                  muted
                  loop
                  playsInline
                  poster={heroPoster}
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={heroPoster}
                  alt="A single deep burgundy rose held softly in warm cinema light"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-right md:object-center"
                />
              )}

              {/* Layered cinema scrim for effortless legibility */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#09090b]/95 via-[#09090b]/68 to-[#09090b]/18"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-transparent to-[#09090b]/45"
              />
            </div>

            <div className="relative z-10 max-w-[1400px] w-full mx-auto px-5 sm:px-8 lg:px-12 pb-16 sm:pb-24 pt-32">
              <div className="max-w-xl">
                <p className="text-xs sm:text-[13px] tracking-[0.2em] text-[#d4b584] uppercase">
                  {manifest.hero.eyebrow}
                </p>

                <h1
                  className="mt-4 font-display font-medium text-[#f5efe6] leading-[1.08] tracking-tight"
                  style={{
                    fontSize: 'clamp(2.5rem, 5vw, 4.25rem)',
                    textWrap: 'balance',
                  }}
                >
                  {manifest.hero.heading}
                </h1>

                <p className="mt-5 text-base sm:text-lg text-[#c8bfb2] leading-relaxed max-w-lg">
                  {manifest.hero.supportingText}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => handlePlayEpisode(sortedEpisodes[0])}
                    className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-[#09090b] bg-[#f5efe6] hover:bg-[#e6cfa7] rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Watch</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-[#f5efe6] bg-[#141316]/80 hover:bg-[#4a1220] border border-[#f5efe6]/22 rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Explore Episodes</span>
                  </button>
                </div>

                <p className="mt-7 text-xs tracking-[0.18em] text-[#8f8679]">
                  — made by baggo
                </p>
              </div>
            </div>
          </section>

          {/* CONTINUE WATCHING — shown only when appropriate */}
          {continueWatching.length > 0 && (
            <section
              aria-label="Continue Watching"
              className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-14"
            >
              <div className="flex items-baseline justify-between gap-4 mb-6">
                <h2 className="font-display text-2xl sm:text-3xl text-[#f5efe6]">
                  Continue Watching
                </h2>
                <span className="text-xs text-[#8f8679] tabular-nums">
                  {continueWatching.length} in progress
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {continueWatching.map((ep) => (
                  <EpisodeCard
                    key={`cw-${ep.id}`}
                    episode={ep}
                    progress={progressMap[ep.id]}
                    resolvedThumbnailUrl={epThumbUrls[ep.id]}
                    onPlay={handlePlayEpisode}
                  />
                ))}
              </div>
            </section>
          )}

          {/* FEATURED EPISODES */}
          <section
            aria-label="Featured Apology Episodes"
            className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-16 sm:pt-20"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
              <div>
                <p className="text-xs tracking-[0.2em] text-[#d4b584] uppercase">
                  Curated Highlights
                </p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl text-[#f5efe6]">
                  Featured Episodes
                </h2>
              </div>
              <p className="text-xs text-[#8f8679]">
                Every episode opens manually when you press play
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredEpisodes.map((ep) => (
                <EpisodeCard
                  key={`feat-${ep.id}`}
                  episode={ep}
                  variant="featured"
                  progress={progressMap[ep.id]}
                  resolvedThumbnailUrl={epThumbUrls[ep.id]}
                  onPlay={handlePlayEpisode}
                />
              ))}
            </div>
          </section>

          {/* COMPLETE MAIN EPISODE COLLECTION */}
          <section
            id="episodes"
            aria-label="All Apology Episodes"
            className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-20 sm:pt-24 pb-20"
          >
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8 pb-4 border-b border-[#f5efe6]/10">
              <div>
                <p className="text-xs tracking-[0.2em] text-[#d4b584] uppercase">
                  Complete Collection
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl text-[#f5efe6]">
                  Eight Ways to Say Sorry
                </h2>
              </div>
              <p className="text-xs text-[#c8bfb2] tabular-nums">
                {sortedEpisodes.length} episodes · Handmade films &amp; interactive sculpture
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {sortedEpisodes.map((ep) => (
                <EpisodeCard
                  key={ep.id}
                  episode={ep}
                  progress={progressMap[ep.id]}
                  resolvedThumbnailUrl={epThumbUrls[ep.id]}
                  onPlay={handlePlayEpisode}
                />
              ))}
            </div>
          </section>

          {/* FINAL THOUGHTS FEATURE */}
          {finaleEpisode && (
            <section
              aria-label="Final Thoughts Feature"
              className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pb-20"
            >
              <div className="relative overflow-hidden rounded-sm border border-[#d4b584]/25 bg-gradient-to-br from-[#230b13] via-[#141316] to-[#09090b] p-8 sm:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                <div className="max-w-2xl">
                  <p className="text-xs tracking-[0.22em] text-[#d4b584] uppercase">
                    Episode {finaleEpisode.number} · Closing Chapter
                  </p>
                  <h2 className="mt-3 font-display text-3xl sm:text-4xl text-[#f5efe6]">
                    {finaleEpisode.title}
                  </h2>
                  <p className="mt-4 text-sm sm:text-base text-[#c8bfb2] leading-relaxed">
                    {finaleEpisode.description} No pressure, no expectation — just the honest closing chapter before the sealed letter below.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePlayEpisode(finaleEpisode)}
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#f5efe6] bg-[#6e1b2f] hover:bg-[#8f263e] rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Watch Finale</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('artwork')}
                    className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-[#d4b584] hover:text-[#f5efe6] border border-[#d4b584]/35 hover:border-[#d4b584] rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Open EP 04 Art</span>
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* TWO ANIMATED ENVELOPES (Final Letter & BTS Invitation) */}
          <EnvelopeLetterSection
            letter={manifest.finalLetter}
            btsInvitation={manifest.btsInvitation}
            onEnterBts={() => handleNavigate('bts')}
            onEditLetter={() => handleOpenStudio('letter')}
          />

          {/* QUIET FOOTER */}
          <footer className="border-t border-[#f5efe6]/8 bg-[#09090b] px-5 sm:px-8 lg:px-12 py-12">
            <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="text-center sm:text-left">
                <p className="font-display text-lg tracking-[0.2em] text-[#f5efe6]">
                  SORRYFLIX
                </p>
                <p className="mt-1 text-xs tracking-[0.16em] text-[#d4b584]">
                  — made by baggo
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#c8bfb2]">
                <button
                  type="button"
                  onClick={() => handleNavigate('home', 'episodes')}
                  className="hover:text-[#f5efe6] transition-colors cursor-pointer"
                >
                  Episodes
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('artwork')}
                  className="hover:text-[#f5efe6] transition-colors cursor-pointer"
                >
                  Interactive Artwork
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('bts')}
                  className="inline-flex items-center gap-1 hover:text-[#f5efe6] transition-colors cursor-pointer"
                >
                  <span>BTS Reel</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowIntro(true)}
                  className="hover:text-[#f5efe6] transition-colors cursor-pointer"
                >
                  Replay Intro
                </button>
              </div>
            </div>
          </footer>
        </main>
      )}

      {/* Episode Cinema Player Modal (manual play only) */}
      {activeEpisode && (
        <EpisodePlayerModal
          episode={activeEpisode}
          allEpisodes={sortedEpisodes}
          resolvedVideoUrl={epVideoUrls[activeEpisode.id]}
          resolvedThumbnailUrl={epThumbUrls[activeEpisode.id]}
          onClose={() => {
            audioEngine.stop();
            setActiveEpisode(null);
          }}
          onSelectEpisode={(ep) => {
            if (ep.kind === 'interactive') {
              handlePlayEpisode(ep);
            } else {
              setActiveEpisode(ep);
            }
          }}
          onSaveProgress={handleSaveProgress}
          onOpenStudioForEpisode={(epId) => handleOpenStudio('episodes', epId)}
        />
      )}

      {/* Private Studio CMS Drawer */}
      {studioOpen && (
        <StudioDrawer
          manifest={manifest}
          initialTab={studioTab}
          initialEpisodeId={studioEpisodeId}
          onUpdateManifest={handleUpdateManifest}
          onResetManifest={handleResetManifest}
          onMediaUpdated={() => setMediaRevision((r) => r + 1)}
          onClose={() => setStudioOpen(false)}
        />
      )}
    </div>
  );
}
