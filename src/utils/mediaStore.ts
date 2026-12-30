import type { SorryflixManifest, WatchProgress } from '../types/sorryflix';

const DB_NAME = 'sorryflix_media_v1';
const DB_VERSION = 1;
const STORE_MEDIA = 'media_blobs';

const MANIFEST_STORAGE_KEY = 'sorryflix_manifest_v1';
const PROGRESS_STORAGE_KEY = 'sorryflix_progress_v1';
const PASSCODE_STORAGE_KEY = 'sorryflix_studio_passcode_v1';

export const DEFAULT_STUDIO_PASSCODE = 'baggo';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveMediaBlob(key: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).put(blob, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getMediaBlob(key: string): Promise<Blob | null> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readonly');
    const req = tx.objectStore(STORE_MEDIA).get(key);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as Blob | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function deleteMediaBlob(key: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).delete(key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export function loadStoredManifest(): SorryflixManifest | null {
  try {
    const raw = localStorage.getItem(MANIFEST_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SorryflixManifest;
  } catch {
    return null;
  }
}

export function saveStoredManifest(manifest: SorryflixManifest): void {
  try {
    localStorage.setItem(MANIFEST_STORAGE_KEY, JSON.stringify(manifest));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadWatchProgress(): Record<string, WatchProgress> {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, WatchProgress>;
  } catch {
    return {};
  }
}

export function saveWatchProgress(map: Record<string, WatchProgress>): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getStudioPasscode(): string {
  try {
    return localStorage.getItem(PASSCODE_STORAGE_KEY) || DEFAULT_STUDIO_PASSCODE;
  } catch {
    return DEFAULT_STUDIO_PASSCODE;
  }
}

export function setStudioPasscode(next: string): void {
  try {
    if (next.trim().length >= 3) {
      localStorage.setItem(PASSCODE_STORAGE_KEY, next.trim());
    }
  } catch {
    // Ignore storage errors
  }
}

export interface InspectedVideo {
  durationSec: number;
  width: number;
  height: number;
  thumbnailBlob: Blob | null;
  thumbnailPreviewUrl: string | null;
}

/**
 * Reads genuine duration, resolution, and extracts a real 16:9 representative
 * frame directly from an uploaded local video file using HTML5 Video + Canvas.
 * Never fabricates metadata if a codec cannot be decoded in the browser.
 */
export async function inspectVideoAndExtractThumbnail(
  file: File
): Promise<InspectedVideo> {
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        reject(new Error('Video metadata timed out.'));
      }, 10000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('Could not decode video metadata in this browser.'));
      };
    });

    const durationSec = Number.isFinite(video.duration) ? video.duration : 0;
    const width = video.videoWidth || 0;
    const height = video.videoHeight || 0;

    let thumbnailBlob: Blob | null = null;
    let thumbnailPreviewUrl: string | null = null;

    if (width > 0 && height > 0) {
      const seekTime = durationSec > 2 ? Math.min(durationSec * 0.28, 6) : 0.2;
      try {
        await new Promise<void>((resolve, reject) => {
          const timeout = window.setTimeout(() => reject(new Error('Seek timeout')), 6000);
          video.onseeked = () => {
            window.clearTimeout(timeout);
            resolve();
          };
          video.currentTime = Math.min(Math.max(seekTime, 0), Math.max(durationSec - 0.1, 0));
        });

        const targetW = 1280;
        const targetH = 720;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#09090b';
          ctx.fillRect(0, 0, targetW, targetH);

          const srcRatio = width / height;
          const dstRatio = targetW / targetH;
          let sx = 0;
          let sy = 0;
          let sw = width;
          let sh = height;

          if (srcRatio > dstRatio) {
            sw = height * dstRatio;
            sx = (width - sw) / 2;
          } else if (srcRatio < dstRatio) {
            sh = width / dstRatio;
            sy = (height - sh) / 2;
          }

          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);

          // Subtle cinematic bottom vignette
          const grad = ctx.createLinearGradient(0, targetH * 0.65, 0, targetH);
          grad.addColorStop(0, 'rgba(9, 9, 11, 0)');
          grad.addColorStop(1, 'rgba(9, 9, 11, 0.45)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, targetH * 0.65, targetW, targetH * 0.35);

          thumbnailBlob = await new Promise<Blob | null>((res) =>
            canvas.toBlob((blob) => res(blob), 'image/jpeg', 0.88)
          );
          if (thumbnailBlob) {
            thumbnailPreviewUrl = URL.createObjectURL(thumbnailBlob);
          }
        }
      } catch {
        thumbnailBlob = null;
        thumbnailPreviewUrl = null;
      }
    }

    return {
      durationSec,
      width,
      height,
      thumbnailBlob,
      thumbnailPreviewUrl,
    };
  } finally {
    video.src = '';
    URL.revokeObjectURL(objectUrl);
  }
}
