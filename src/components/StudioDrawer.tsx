import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AudioPresetId, BtsEntry, Episode, SorryflixManifest } from '../types/sorryflix';
import {
  exportManifestJson,
  formatDuration,
  parseImportedManifestJson,
  reorderEpisodes,
  suggestEpisodeFromFilename,
} from '../utils/manifest';
import {
  DEFAULT_STUDIO_PASSCODE,
  getStudioPasscode,
  inspectVideoAndExtractThumbnail,
  saveMediaBlob,
  setStudioPasscode,
} from '../utils/mediaStore';

interface StudioDrawerProps {
  manifest: SorryflixManifest;
  initialTab?: 'episodes' | 'letter' | 'bts' | 'deploy';
  initialEpisodeId?: string | null;
  onUpdateManifest: (next: SorryflixManifest) => void;
  onResetManifest: () => void;
  onMediaUpdated: () => void;
  onClose: () => void;
}

const AUDIO_PRESET_OPTIONS: { id: AudioPresetId; label: string }[] = [
  { id: 'sincere_piano', label: 'Original Piano Nocturne' },
  { id: 'nature_ambient', label: 'Warm Earth & Breeze Ambient' },
  { id: 'written_cello', label: 'Soft Chamber Strings' },
  { id: 'artwork_ethereal', label: 'Glass Pad & Botanical Chimes' },
  { id: 'heartfelt_strings', label: 'Gentle Piano & Strings' },
  { id: 'playful_celesta', label: 'Warm Music Box & Plucked Keys' },
  { id: 'reflective_pad', label: 'Reflective Dusk Ambient' },
  { id: 'finale_orchestral', label: 'Evening Finale Suite' },
];

export function StudioDrawer({
  manifest,
  initialTab = 'episodes',
  initialEpisodeId = null,
  onUpdateManifest,
  onResetManifest,
  onMediaUpdated,
  onClose,
}: StudioDrawerProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState<string | null>(null);
  const [newPasscode, setNewPasscode] = useState('');
  const [activeTab, setActiveTab] = useState<'episodes' | 'letter' | 'bts' | 'deploy'>(initialTab);
  const [selectedEpId, setSelectedEpId] = useState<string>(
    initialEpisodeId || manifest.episodes[0]?.id || 'ep-01'
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [inspectReport, setInspectReport] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = getStudioPasscode();
    if (passInput.trim() === expected) {
      setUnlocked(true);
      setPassError(null);
    } else {
      setPassError('Incorrect passcode. Please try again.');
    }
  };

  const selectedEpisode =
    manifest.episodes.find((ep) => ep.id === selectedEpId) || manifest.episodes[0];

  const notify = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(null), 4500);
  };

  const updateEpisodeField = <K extends keyof Episode>(
    epId: string,
    field: K,
    value: Episode[K]
  ) => {
    onUpdateManifest({
      ...manifest,
      updatedAt: new Date().toISOString(),
      episodes: manifest.episodes.map((ep) =>
        ep.id === epId ? { ...ep, [field]: value } : ep
      ),
    });
  };

  const handleMoveEpisode = (epId: string, dir: 'up' | 'down') => {
    onUpdateManifest({
      ...manifest,
      updatedAt: new Date().toISOString(),
      episodes: reorderEpisodes(manifest.episodes, epId, dir),
    });
  };

  const handleHeroVideoUpload = async (file: File) => {
    setInspectReport(`Inspecting "${file.name}"...`);
    try {
      const inspected = await inspectVideoAndExtractThumbnail(file);
      const vidKey = `hero-video-${Date.now()}`;
      await saveMediaBlob(vidKey, file);
      let posterKey = manifest.hero.posterMediaKey;
      if (inspected.thumbnailBlob) {
        posterKey = `hero-thumb-${Date.now()}`;
        await saveMediaBlob(posterKey, inspected.thumbnailBlob);
      }
      onUpdateManifest({
        ...manifest,
        updatedAt: new Date().toISOString(),
        hero: {
          ...manifest.hero,
          videoMediaKey: vidKey,
          posterMediaKey: posterKey,
        },
      });
      onMediaUpdated();
      setInspectReport(
        `Saved hero video "${file.name}" (${formatDuration(inspected.durationSec)}, ${inspected.width}×${inspected.height}${inspected.thumbnailBlob ? ', 16:9 frame extracted' : ''}).`
      );
      notify('Hero video updated.');
    } catch {
      const vidKey = `hero-video-${Date.now()}`;
      await saveMediaBlob(vidKey, file);
      onUpdateManifest({
        ...manifest,
        hero: { ...manifest.hero, videoMediaKey: vidKey },
      });
      onMediaUpdated();
      setInspectReport(`Stored "${file.name}" locally. Browser could not decode its dimensions automatically.`);
    }
  };

  const handleEpisodeVideoUpload = async (epId: string, file: File) => {
    const suggestion = suggestEpisodeFromFilename(file.name);
    setInspectReport(`Inspecting "${file.name}" (${suggestion.extension.toUpperCase() || 'video'})...`);
    try {
      const inspected = await inspectVideoAndExtractThumbnail(file);
      const vidKey = `ep-video-${epId}-${Date.now()}`;
      await saveMediaBlob(vidKey, file);
      let thumbKey: string | undefined;
      if (inspected.thumbnailBlob) {
        thumbKey = `ep-thumb-${epId}-${Date.now()}`;
        await saveMediaBlob(thumbKey, inspected.thumbnailBlob);
      }

      onUpdateManifest({
        ...manifest,
        updatedAt: new Date().toISOString(),
        episodes: manifest.episodes.map((ep) =>
          ep.id === epId
            ? {
                ...ep,
                videoMediaKey: vidKey,
                thumbnailMediaKey: thumbKey ?? ep.thumbnailMediaKey,
                durationSec: inspected.durationSec > 0 ? Math.round(inspected.durationSec) : ep.durationSec,
                aspectHint: inspected.width && inspected.height ? `${inspected.width}×${inspected.height}` : ep.aspectHint,
                isUploaded: true,
              }
            : ep
        ),
      });
      onMediaUpdated();
      const targetHint = suggestion.suggestedEpisodeNumber
        ? ` Suggested slot: EP ${suggestion.suggestedEpisodeNumber}.`
        : suggestion.suggestedCategory === 'bts'
          ? ' Filename looks like a BTS clip.'
          : '';
      setInspectReport(
        `Uploaded "${file.name}" · ${formatDuration(inspected.durationSec)} · ${inspected.width}×${inspected.height}${thumbKey ? ' · Auto-extracted 16:9 thumbnail.' : '.'}${targetHint}`
      );
      notify('Episode video saved.');
    } catch {
      const vidKey = `ep-video-${epId}-${Date.now()}`;
      await saveMediaBlob(vidKey, file);
      updateEpisodeField(epId, 'videoMediaKey', vidKey);
      updateEpisodeField(epId, 'isUploaded', true);
      onMediaUpdated();
      setInspectReport(`Stored "${file.name}". Codec preview could not be extracted automatically.`);
    }
  };

  const handleEpisodeThumbUpload = async (epId: string, file: File) => {
    const thumbKey = `ep-thumb-${epId}-${Date.now()}`;
    await saveMediaBlob(thumbKey, file);
    updateEpisodeField(epId, 'thumbnailMediaKey', thumbKey);
    onMediaUpdated();
    notify('Custom thumbnail saved.');
  };

  const handleEpisodeAudioUpload = async (epId: string, file: File) => {
    const audioKey = `ep-audio-${epId}-${Date.now()}`;
    await saveMediaBlob(audioKey, file);
    onUpdateManifest({
      ...manifest,
      updatedAt: new Date().toISOString(),
      episodes: manifest.episodes.map((ep) =>
        ep.id === epId
          ? {
              ...ep,
              audioMediaKey: audioKey,
              audioPreset: 'custom_upload',
              audioLabel: file.name,
            }
          : ep
      ),
    });
    onMediaUpdated();
    notify('Custom soundtrack saved.');
  };

  const handleBtsVideoUpload = async (btsId: string, file: File) => {
    const vidKey = `bts-video-${btsId}-${Date.now()}`;
    await saveMediaBlob(vidKey, file);
    let dur = 0;
    try {
      const info = await inspectVideoAndExtractThumbnail(file);
      dur = Math.round(info.durationSec);
    } catch {
      dur = 0;
    }
    onUpdateManifest({
      ...manifest,
      updatedAt: new Date().toISOString(),
      btsEntries: manifest.btsEntries.map((item) =>
        item.id === btsId
          ? { ...item, videoMediaKey: vidKey, durationSec: dur > 0 ? dur : item.durationSec }
          : item
      ),
    });
    onMediaUpdated();
    notify('BTS video clip saved.');
  };

  const handleAddBtsEntry = () => {
    const nextOrder = manifest.btsEntries.length + 1;
    const newEntry: BtsEntry = {
      id: `bts-${Date.now()}`,
      order: nextOrder,
      heading: `New Moment ${String(nextOrder).padStart(2, '0')}`,
      description: 'Describe what happened in this behind-the-scenes clip.',
      caption: '',
      durationSec: 25,
      momentTag: 'Outtake',
      artworkVariant: 'setup',
    };
    onUpdateManifest({
      ...manifest,
      updatedAt: new Date().toISOString(),
      btsEntries: [...manifest.btsEntries, newEntry],
    });
    notify('Added BTS reel entry.');
  };

  const handleDeleteBts = (id: string) => {
    const remaining = manifest.btsEntries
      .filter((b) => b.id !== id)
      .map((b, i) => ({ ...b, order: i + 1 }));
    onUpdateManifest({
      ...manifest,
      updatedAt: new Date().toISOString(),
      btsEntries: remaining,
    });
  };

  const handleExportManifest = () => {
    const blob = new Blob([exportManifestJson(manifest)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sorryflix-manifest.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported sorryflix-manifest.json');
  };

  const handleImportManifest = async (file: File) => {
    const text = await file.text();
    const res = parseImportedManifestJson(text);
    if (res.ok === true) {
      onUpdateManifest(res.manifest);
      notify('Manifest imported successfully.');
    } else {
      notify(res.error);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SORRYFLIX Studio Content Manager"
      className="fixed inset-0 z-50 bg-[#09090b]/85 flex justify-end"
    >
      <div className="w-full max-w-[720px] h-full bg-[#111014] border-l border-[#f5efe6]/12 flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#f5efe6]/10 bg-[#0d0c0f]">
          <div>
            <h2 className="font-display text-xl text-[#f5efe6]">SORRYFLIX Studio</h2>
            <p className="text-xs text-[#8f8679]">
              Private media manager & editable manifest
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio"
            className="p-2 text-[#c8bfb2] hover:text-[#f5efe6] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!unlocked ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <form onSubmit={handleUnlock} className="w-full max-w-sm space-y-5">
              <div className="w-11 h-11 rounded-sm bg-[#4a1220] flex items-center justify-center text-[#d4b584]">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-2xl text-[#f5efe6]">Unlock Studio</h3>
                <p className="mt-1.5 text-sm text-[#c8bfb2]">
                  Enter your creator passcode to upload personal videos, extract thumbnails, edit episodes, or revise the letter.
                </p>
              </div>
              <div>
                <label htmlFor="studio-passcode" className="block text-xs text-[#c8bfb2] mb-1.5">
                  Passcode
                </label>
                <input
                  id="studio-passcode"
                  type="password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="Enter passcode"
                  autoFocus
                  className="w-full px-3.5 py-2.5 text-sm bg-[#19181d] border border-[#f5efe6]/15 rounded-sm text-[#f5efe6] focus:border-[#d4b584] outline-none"
                />
                {passError && (
                  <p className="mt-2 text-xs text-[#f0949f]">{passError}</p>
                )}
                <p className="mt-2 text-[11px] text-[#8f8679]">
                  Default local passcode: <span className="text-[#d4b584]">{DEFAULT_STUDIO_PASSCODE}</span> (can be changed inside Studio).
                </p>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-medium text-[#f5efe6] bg-[#6e1b2f] hover:bg-[#8f263e] rounded-sm transition-colors cursor-pointer"
              >
                Enter Studio
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="flex items-center gap-1 px-6 py-2.5 border-b border-[#f5efe6]/10 bg-[#141316] overflow-x-auto">
              {(
                [
                  { id: 'episodes', label: 'Episodes & Hero' },
                  { id: 'letter', label: 'Final Letter' },
                  { id: 'bts', label: 'BTS Reel' },
                  { id: 'deploy', label: 'Manifest & Hosting' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-sm whitespace-nowrap transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#4a1220] text-[#f5efe6]'
                      : 'text-[#c8bfb2] hover:text-[#f5efe6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {statusMsg && (
              <div className="px-6 py-2 text-xs bg-[#2c151c] text-[#e6cfa7] border-b border-[#d4b584]/25">
                {statusMsg}
              </div>
            )}

            {/* Main Panel Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {activeTab === 'episodes' && (
                <div className="space-y-6">
                  {/* Hero Intro Upload */}
                  <div className="p-4 bg-[#17161b] border border-[#f5efe6]/10 rounded-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-base text-[#f5efe6]">Hero Intro Video</h3>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#f5efe6] bg-[#6e1b2f] hover:bg-[#8f263e] rounded-sm cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Hero Video</span>
                        <input
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleHeroVideoUpload(f);
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      aria-label="Hero heading"
                      value={manifest.hero.heading}
                      onChange={(e) =>
                        onUpdateManifest({
                          ...manifest,
                          hero: { ...manifest.hero, heading: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6]"
                    />
                    <textarea
                      rows={2}
                      aria-label="Hero supporting text"
                      value={manifest.hero.supportingText}
                      onChange={(e) =>
                        onUpdateManifest({
                          ...manifest,
                          hero: { ...manifest.hero, supportingText: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-xs bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#c8bfb2]"
                    />
                  </div>

                  {inspectReport && (
                    <div className="p-3 text-xs bg-[#1e1518] border border-[#d4b584]/35 text-[#e6cfa7] rounded-sm">
                      {inspectReport}
                    </div>
                  )}

                  {/* Episode Selector List */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-medium text-[#c8bfb2] uppercase tracking-wider">
                      Episodes Order & Selection
                    </h3>
                    <div className="divide-y divide-[#f5efe6]/8 border border-[#f5efe6]/10 rounded-sm bg-[#141316]">
                      {[...manifest.episodes]
                        .sort((a, b) => a.order - b.order)
                        .map((ep, idx, arr) => (
                          <div
                            key={ep.id}
                            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
                              ep.id === selectedEpId ? 'bg-[#2a131a]' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedEpId(ep.id)}
                              className="flex-1 text-left min-w-0 cursor-pointer"
                            >
                              <p className="text-xs text-[#d4b584] tabular-nums">
                                EP {ep.number} · {ep.kind === 'interactive' ? '3D Artwork' : formatDuration(ep.durationSec)}
                              </p>
                              <p className="text-sm text-[#f5efe6] truncate">{ep.title}</p>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveEpisode(ep.id, 'up')}
                                aria-label={`Move ${ep.title} up`}
                                className="p-1.5 text-[#c8bfb2] hover:text-[#f5efe6] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === arr.length - 1}
                                onClick={() => handleMoveEpisode(ep.id, 'down')}
                                aria-label={`Move ${ep.title} down`}
                                className="p-1.5 text-[#c8bfb2] hover:text-[#f5efe6] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Selected Episode Editor */}
                  {selectedEpisode && (
                    <div className="p-4 bg-[#17161b] border border-[#f5efe6]/10 rounded-sm space-y-4">
                      <h3 className="font-display text-lg text-[#f5efe6]">
                        Editing EP {selectedEpisode.number} — {selectedEpisode.title}
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-[#8f8679] mb-1">Title</label>
                          <input
                            type="text"
                            value={selectedEpisode.title}
                            onChange={(e) =>
                              updateEpisodeField(selectedEpisode.id, 'title', e.target.value)
                            }
                            className="w-full px-3 py-2 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#8f8679] mb-1">
                            Duration (seconds)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={selectedEpisode.durationSec}
                            onChange={(e) =>
                              updateEpisodeField(
                                selectedEpisode.id,
                                'durationSec',
                                Number(e.target.value) || 0
                              )
                            }
                            className="w-full px-3 py-2 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6] tabular-nums"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#8f8679] mb-1">
                          Card Description
                        </label>
                        <textarea
                          rows={2}
                          value={selectedEpisode.description}
                          onChange={(e) =>
                            updateEpisodeField(selectedEpisode.id, 'description', e.target.value)
                          }
                          className="w-full px-3 py-2 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#c8bfb2]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#8f8679] mb-1">
                          Theater Story Note
                        </label>
                        <textarea
                          rows={3}
                          value={selectedEpisode.longNote}
                          onChange={(e) =>
                            updateEpisodeField(selectedEpisode.id, 'longNote', e.target.value)
                          }
                          className="w-full px-3 py-2 text-xs bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#c8bfb2]"
                        />
                      </div>

                      {selectedEpisode.kind === 'video' && (
                        <div className="flex flex-wrap gap-2.5 pt-2">
                          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#f5efe6] bg-[#6e1b2f] hover:bg-[#8f263e] rounded-sm cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Replace Video</span>
                            <input
                              type="file"
                              accept="video/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void handleEpisodeVideoUpload(selectedEpisode.id, f);
                              }}
                            />
                          </label>

                          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#f5efe6] bg-[#242229] hover:bg-[#322f38] border border-[#f5efe6]/15 rounded-sm cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Replace Thumbnail</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void handleEpisodeThumbUpload(selectedEpisode.id, f);
                              }}
                            />
                          </label>

                          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#f5efe6] bg-[#242229] hover:bg-[#322f38] border border-[#f5efe6]/15 rounded-sm cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Audio Track</span>
                            <input
                              type="file"
                              accept="audio/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void handleEpisodeAudioUpload(selectedEpisode.id, f);
                              }}
                            />
                          </label>
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] text-[#8f8679] mb-1">
                          Original Soundtrack Preset
                        </label>
                        <select
                          value={selectedEpisode.audioPreset}
                          onChange={(e) => {
                            const preset = e.target.value as AudioPresetId;
                            const label =
                              AUDIO_PRESET_OPTIONS.find((p) => p.id === preset)?.label ??
                              'Procedural Score';
                            onUpdateManifest({
                              ...manifest,
                              episodes: manifest.episodes.map((ep) =>
                                ep.id === selectedEpisode.id
                                  ? { ...ep, audioPreset: preset, audioLabel: `${label} (Procedural)` }
                                  : ep
                              ),
                            });
                          }}
                          className="w-full px-3 py-2 text-xs bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6]"
                        >
                          {AUDIO_PRESET_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'letter' && (
                <div className="space-y-4">
                  <p className="text-xs text-[#c8bfb2]">
                    Edit the letter shown inside the burgundy envelope. Changes save automatically in this browser.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#8f8679] mb-1">Salutation</label>
                      <input
                        type="text"
                        value={manifest.finalLetter.salutation}
                        onChange={(e) =>
                          onUpdateManifest({
                            ...manifest,
                            finalLetter: { ...manifest.finalLetter, salutation: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#8f8679] mb-1">Heading</label>
                      <input
                        type="text"
                        value={manifest.finalLetter.heading}
                        onChange={(e) =>
                          onUpdateManifest({
                            ...manifest,
                            finalLetter: { ...manifest.finalLetter, heading: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6]"
                      />
                    </div>
                  </div>

                  {manifest.finalLetter.paragraphs.map((para, idx) => (
                    <div key={idx}>
                      <label className="block text-[11px] text-[#8f8679] mb-1">
                        Paragraph {idx + 1}
                      </label>
                      <textarea
                        rows={4}
                        value={para}
                        onChange={(e) => {
                          const next = [...manifest.finalLetter.paragraphs];
                          next[idx] = e.target.value;
                          onUpdateManifest({
                            ...manifest,
                            finalLetter: { ...manifest.finalLetter, paragraphs: next },
                          });
                        }}
                        className="w-full px-3 py-2 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6] leading-relaxed"
                      />
                    </div>
                  ))}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#8f8679] mb-1">Closing Line</label>
                      <input
                        type="text"
                        value={manifest.finalLetter.closing}
                        onChange={(e) =>
                          onUpdateManifest({
                            ...manifest,
                            finalLetter: { ...manifest.finalLetter, closing: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#8f8679] mb-1">Signature</label>
                      <input
                        type="text"
                        value={manifest.finalLetter.signature}
                        onChange={(e) =>
                          onUpdateManifest({
                            ...manifest,
                            finalLetter: { ...manifest.finalLetter, signature: e.target.value },
                          })
                        }
                        className="w-full px-3 py-2 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#8f8679] mb-1">Postscript (P.S.)</label>
                    <input
                      type="text"
                      value={manifest.finalLetter.postscript}
                      onChange={(e) =>
                        onUpdateManifest({
                          ...manifest,
                          finalLetter: { ...manifest.finalLetter, postscript: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6]"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'bts' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[#c8bfb2]">
                      Manage entries on the long-scrolling Behind the Scenes page.
                    </p>
                    <button
                      type="button"
                      onClick={handleAddBtsEntry}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#f5efe6] bg-[#6e1b2f] hover:bg-[#8f263e] rounded-sm cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Moment</span>
                    </button>
                  </div>

                  {manifest.btsEntries.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 bg-[#17161b] border border-[#f5efe6]/10 rounded-sm space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[#d4b584] tabular-nums">
                          Moment {String(item.order).padStart(2, '0')}
                        </span>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] text-[#f5efe6] bg-[#26232b] hover:bg-[#4a1220] rounded-sm cursor-pointer">
                            <Upload className="w-3 h-3" />
                            <span>Upload Clip</span>
                            <input
                              type="file"
                              accept="video/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void handleBtsVideoUpload(item.id, f);
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleDeleteBts(item.id)}
                            aria-label={`Delete ${item.heading}`}
                            className="p-1 text-[#8f8679] hover:text-[#f0949f] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={item.heading}
                        onChange={(e) =>
                          onUpdateManifest({
                            ...manifest,
                            btsEntries: manifest.btsEntries.map((b) =>
                              b.id === item.id ? { ...b, heading: e.target.value } : b
                            ),
                          })
                        }
                        className="w-full px-3 py-1.5 text-sm bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6]"
                      />
                      <textarea
                        rows={2}
                        value={item.description}
                        onChange={(e) =>
                          onUpdateManifest({
                            ...manifest,
                            btsEntries: manifest.btsEntries.map((b) =>
                              b.id === item.id ? { ...b, description: e.target.value } : b
                            ),
                          })
                        }
                        className="w-full px-3 py-1.5 text-xs bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#c8bfb2]"
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'deploy' && (
                <div className="space-y-5 text-sm text-[#c8bfb2]">
                  <div className="p-4 bg-[#17161b] border border-[#f5efe6]/10 rounded-sm space-y-3">
                    <h3 className="font-display text-lg text-[#f5efe6]">Episode Manifest JSON</h3>
                    <p className="text-xs leading-relaxed">
                      Export your editable titles, descriptions, order, and letter as JSON, or import a saved manifest anytime.
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={handleExportManifest}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#09090b] bg-[#d4b584] hover:bg-[#e6cfa7] rounded-sm cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export manifest.json</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => importInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#f5efe6] bg-[#242229] hover:bg-[#322f38] border border-[#f5efe6]/15 rounded-sm cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Import manifest.json</span>
                      </button>
                      <input
                        ref={importInputRef}
                        type="file"
                        accept="application/json"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleImportManifest(f);
                        }}
                      />

                      <button
                        type="button"
                        onClick={() => {
                          onResetManifest();
                          notify('Reset to default manifest.');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#c8bfb2] hover:text-[#f5efe6] border border-[#f5efe6]/15 rounded-sm cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset Defaults</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-[#17161b] border border-[#f5efe6]/10 rounded-sm space-y-2.5">
                    <h3 className="font-display text-lg text-[#f5efe6]">Change Studio Passcode</h3>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        value={newPasscode}
                        onChange={(e) => setNewPasscode(e.target.value)}
                        placeholder="New passcode (min 3 chars)"
                        className="flex-1 px-3 py-2 text-xs bg-[#0f0e12] border border-[#f5efe6]/12 rounded-sm text-[#f5efe6]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (newPasscode.trim().length >= 3) {
                            setStudioPasscode(newPasscode);
                            setNewPasscode('');
                            notify('Studio passcode updated locally.');
                          }
                        }}
                        className="px-4 py-2 text-xs font-medium text-[#f5efe6] bg-[#4a1220] hover:bg-[#6e1b2f] rounded-sm cursor-pointer"
                      >
                        Update
                      </button>
                    </div>
                  </div>

                  <div className="p-4 bg-[#17161b] border border-[#f5efe6]/10 rounded-sm space-y-2 text-xs leading-relaxed">
                    <h3 className="font-display text-base text-[#f5efe6]">
                      Free Deployment & Video Storage Notes
                    </h3>
                    <p>
                      Uploaded videos, custom audio tracks, and extracted thumbnails are stored privately inside this browser&apos;s IndexedDB so previews persist across reloads without sending large files to GitHub.
                    </p>
                    <p>
                      For sharing across devices on the free tier: push source code to GitHub, deploy the Vite build (<code className="text-[#d4b584]">dist/</code>) on Cloudflare Pages, and host your large MP4 files in Cloudflare R2 (10 GB free storage, zero egress fees) or a public CDN bucket — then paste those URLs into <code className="text-[#d4b584]">manifest.json</code>.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
