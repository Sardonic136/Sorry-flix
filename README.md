# SORRYFLIX

*— made by baggo*

A personal, cinematic apology streaming experience crafted with React, TypeScript, Tailwind CSS, and Three.js.

## Features Built

1. **Animated Cinema Intro (`src/components/IntroSequence.tsx`)**: 3.9-second obsidian & champagne-gold particle reveal with light sweep, exact signature `— made by baggo`, Skip Intro control, session-once playback, `?autostart=1` bypass, and `prefers-reduced-motion` support.
2. **Netflix-Inspired Homepage (`src/App.tsx`)**: Full-bleed hero (supports uploaded intro video or bundled cinema still), Continue Watching row (shown when an episode has progress), Featured Episodes, Complete 8-Episode Collection, Final Thoughts spotlight, and two animated envelope sections.
3. **Manual Cinema Episode Player (`src/components/EpisodePlayerModal.tsx`)**: Never autoplays main episodes on scroll. Supports real uploaded videos, custom thumbnails, per-episode procedural Web Audio original scores or uploaded audio tracks, speech ducking, volume/mute controls, progress tracking, and chapter navigation.
4. **Episode 04 — Interactive 3D Botanical Sculpture (`src/components/ep04/`)**: Standalone Three.js WebGL artwork (zero video players). Features procedurally extruded beveled `SORRY` typography, 8 composite multi-petal 3D roses, instanced floating petals, cursor/touch-reactive golden gathering particles, smooth exponential parallax damping, traveling spotlight, software-WebGL guard, ambient soundtrack toggle, collapsible bottom dock, and exact signature `— Animated By Baggo`.
5. **Two Distinct Animated Envelopes & Final Letter (`src/components/EnvelopeLetterSection.tsx`)**:
   - **Burgundy Wax-Seal Envelope**: Opens its hinged flap, slides out the ivory cotton paper letter, and unfolds smoothly into the editable personal apology letter.
   - **Midnight Charcoal BTS Envelope**: Distinct slate/ivory design that unfolds an invitation into the dedicated BTS & Bloopers reel.
6. **BTS & Bloopers Long-Scroll Page (`src/components/BtsScrollPage.tsx`)**: Single vertical scroll with heading, video, paragraph, and caption per moment. Zero individual play buttons. Uses `IntersectionObserver` for muted scroll-triggered playback (one active clip at a time, never restarts while visible, accessible fallback if autoplay is blocked) plus lightweight falling flower petals.
7. **Passcode-Protected Studio CMS (`src/components/StudioDrawer.tsx`)**:
   - Default local passcode: `baggo` (changeable inside Studio → Manifest & Hosting).
   - Real video upload & inspection: reads filename, extension, duration, resolution, and auto-extracts a real 16:9 thumbnail frame via HTML5 Video + Canvas.
   - Filename suggestion helper (detects EP 01–08 / BTS cues without inventing video contents).
   - Edit episode titles, descriptions, story notes, order, thumbnails, audio tracks, final letter, and BTS entries.
   - Export/Import `sorryflix-manifest.json`.

## Folder Structure

```
src/
├── App.tsx                             # Main streaming shell, routing & media resolution
├── index.css                           # Tailwind v4 tokens, typography & envelope 3D CSS
├── main.tsx
├── types/sorryflix.ts                  # Shared manifest & episode types
├── data/defaultManifest.ts             # Default 8 episodes, BTS reel & apology letter
├── utils/
│   ├── audioEngine.ts                  # Single-track Web Audio + custom audio player
│   ├── manifest.ts                     # Pure filename cues, reorder, BTS selection & JSON helpers
│   ├── manifest.test.ts                # node:test unit tests
│   └── mediaStore.ts                   # IndexedDB blob storage & video frame extractor
└── components/
    ├── IntroSequence.tsx
    ├── TopNav.tsx
    ├── EpisodeArtwork.tsx
    ├── EpisodeCard.tsx
    ├── EpisodePlayerModal.tsx
    ├── EnvelopeLetterSection.tsx
    ├── BtsScrollPage.tsx
    ├── PetalCanvas.tsx
    ├── StudioDrawer.tsx
    └── ep04/
        ├── flowerBuilder.ts            # Composite multi-petal 3D rose builder
        ├── letterBuilder.ts            # Beveled extruded SORRY 3D typography
        └── InteractiveSorryArt.tsx     # Full-viewport interactive Three.js experience
```

## Adding / Replacing Your Real Media

1. Click **Studio** in the top navigation bar.
2. Enter passcode `baggo`.
3. Upload your **Hero intro video**, **Episode 01–08 videos**, custom thumbnails, custom music tracks (MP3/M4A/WAV), and **BTS clips**.
4. Studio automatically detects real duration/dimensions and captures a 16:9 thumbnail frame from uploaded videos.
5. Note on **Audio**: No commercial music is bundled. Each episode ships with its own original procedural Web Audio soundtrack preset. You can upload your own licensed/original audio file for any episode inside Studio.

## Free Deployment & Media Storage Guide

- **Source Code**: Push this repository to GitHub. **Do not commit large video files to Git**.
- **Frontend Hosting**: Deploy via **Cloudflare Pages** (Build command: `npm run build`, Output directory: `dist`). Free tier includes unlimited bandwidth and static hosting.
- **Multi-Device Video Hosting**: Uploaded files inside Studio are saved locally in IndexedDB (`sorryflix_media_v1`) for instant private browser previews. When sharing the live link across phones/laptops, upload your MP4/WebM files to **Cloudflare R2** (10 GB free storage, zero egress fees) or another public object bucket, add their URLs to `videoPath` / `audioPath` in `sorryflix-manifest.json`, and import or commit that JSON manifest.

## Environment Variables

See `.env.example`. No private keys are hardcoded anywhere in the frontend bundle.

## Testing Checklist

- Run unit tests: `npx --yes tsx --test src/utils/manifest.test.ts`
- Intro animation, Skip Intro button, and `?autostart=1` bypass
- Homepage Hero buttons (`Watch`, `Explore Episodes`)
- Opening EP 01–08 manually in the Cinema Player modal + soundtrack play/mute/volume/ducking
- EP 04 mouse parallax, individual letter hover, flower petal bloom hover, central bloom button/touch toggle, ambient score toggle, Back to Episodes
- Envelope 1 wax seal opening & unfolded letter readability
- Envelope 2 charcoal seal opening & transition to BTS scroll reel
- BTS scroll playback switching cleanly up and down with falling petals
- Studio CMS passcode unlock, episode reorder, letter editing, manifest export/import
- Mobile viewport responsiveness (no horizontal overflow) & reduced-motion compliance
