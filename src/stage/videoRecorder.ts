export type RecordingFormat = 'mp4' | 'webm';
export type RecordingFps = 30 | 60;
export type RecordingQuality = 'low' | 'medium' | 'high';

export interface RecordingSettings {
  format: RecordingFormat;
  fps: RecordingFps;
  quality: RecordingQuality;
  includeAudio: boolean;
}

export const DEFAULT_RECORDING_SETTINGS: RecordingSettings = {
  format: 'mp4',
  fps: 60,
  quality: 'medium',
  includeAudio: true,
};

export interface SaveRecordingResult {
  filename: string;
  format: RecordingFormat;
  usedFallback: boolean;
  notice?: string;
}

export interface RecordingSupportDiagnostic {
  mediaRecorderSupported: boolean;
  nativeMp4Supported: boolean;
  webmSupported: boolean;
  warningMessage: string | null;
}

export interface ActiveRecorder {
  diagnostic: RecordingSupportDiagnostic;
  stopAndSave: () => Promise<SaveRecordingResult>;
  cancel: () => void;
}

export interface MimePickResult {
  mimeType: string;
  container: 'webm' | 'mp4';
}

const QUALITY_BITRATES: Record<RecordingQuality, number> = {
  low: 1_800_000,
  medium: 3_500_000,
  high: 6_000_000,
};
const AUDIO_BITRATE = 128_000;

export function getVideoBitrate(quality: RecordingQuality): number {
  return QUALITY_BITRATES[quality];
}

/**
 * Memeriksa dukungan codec perekaman browser (khususnya 'video/mp4' vs 'video/webm')
 * saat inisialisasi perekaman dan di menu Pengaturan.
 */
export function checkRecordingSupport(
  isSupported: (type: string) => boolean = (type) =>
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type),
  hasMediaRecorder: boolean = typeof MediaRecorder !== 'undefined'
): RecordingSupportDiagnostic {
  if (!hasMediaRecorder) {
    return {
      mediaRecorderSupported: false,
      nativeMp4Supported: false,
      webmSupported: false,
      warningMessage: 'Browser does not support MediaRecorder for video recording.',
    };
  }

  const nativeMp4Supported =
    isSupported('video/mp4') ||
    isSupported('video/mp4;codecs=avc1.42E01E,mp4a.40.2') ||
    isSupported('video/mp4;codecs=avc1');
  const webmSupported =
    isSupported('video/webm') ||
    isSupported('video/webm;codecs=vp8,opus') ||
    isSupported('video/webm;codecs=vp8');

  let warningMessage: string | null = null;
  if (!nativeMp4Supported && webmSupported) {
    warningMessage =
      "This browser does not support direct 'video/mp4' recording (server conversion is used). If saving MP4 fails, switch output to 'WebM' in Settings.";
  } else if (!nativeMp4Supported && !webmSupported) {
    warningMessage =
      "This browser does not support 'video/mp4' or 'video/webm' in MediaRecorder.";
  }

  return {
    mediaRecorderSupported: true,
    nativeMp4Supported,
    webmSupported,
    warningMessage,
  };
}

/**
 * Memilih format perekaman MediaRecorder yang stabil untuk kanvas + WebAudio.
 * Selalu memprioritaskan WebM (VP8/VP9 + Opus) saat tersedia karena Chrome MediaRecorder
 * menghasilkan WebM yang andal, lalu dikonversi FFmpeg menjadi MP4 progresif (+faststart)
 * yang kompatibel 100% di semua pemutar video (Windows/macOS/Android/iOS).
 */
export function pickRecordingMimeType(
  hasAudio: boolean,
  _format: RecordingFormat = 'mp4',
  isSupported: (type: string) => boolean = (type) =>
    typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)
): MimePickResult {
  const webmCandidates = hasAudio
    ? ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm']
    : ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm'];

  for (const type of webmCandidates) {
    if (isSupported(type)) {
      return { mimeType: type, container: 'webm' };
    }
  }

  // Fallback untuk browser yang hanya mendukung MP4 (mis. Safari / iOS)
  const mp4Candidates = hasAudio
    ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.4d401f,mp4a.40.2', 'video/mp4']
    : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4'];

  for (const type of mp4Candidates) {
    if (isSupported(type)) {
      return { mimeType: type, container: 'mp4' };
    }
  }

  return { mimeType: '', container: 'webm' };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => {
    if (anchor.parentNode) {
      anchor.parentNode.removeChild(anchor);
    }
    URL.revokeObjectURL(url);
  }, 10_000);
}

function createMediaRecorderSafe(
  stream: MediaStream,
  mimeType: string,
  videoBitsPerSecond: number,
  hasAudio: boolean
): MediaRecorder {
  const attempts: MediaRecorderOptions[] = [
    {
      videoBitsPerSecond,
      ...(hasAudio ? { audioBitsPerSecond: AUDIO_BITRATE } : {}),
      ...(mimeType ? { mimeType } : {}),
    },
    ...(mimeType ? [{ mimeType }] : []),
    {},
  ];

  let lastErr: unknown;
  for (const opts of attempts) {
    try {
      return new MediaRecorder(stream, opts);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error('MediaRecorder is not supported in this browser.');
}

/**
 * Starts WebGL canvas recording (puppet & background only, without HUD)
 * with synchronized WebAudio tracks and progressive FFmpeg transcode
 * so .mp4 videos can always be played and previewed across devices.
 */
export function startCanvasMp4Recording(
  canvas: HTMLCanvasElement,
  audioStream: MediaStream | null,
  settings: RecordingSettings = DEFAULT_RECORDING_SETTINGS
): ActiveRecorder {
  const diagnostic = checkRecordingSupport();
  if (!diagnostic.mediaRecorderSupported || typeof canvas.captureStream !== 'function') {
    throw new Error('This browser does not support canvas video recording.');
  }
  if (!diagnostic.nativeMp4Supported && diagnostic.warningMessage) {
    console.warn('[VideoRecorder]', diagnostic.warningMessage);
  }

  const canvasStream = canvas.captureStream(settings.fps);
  const combined = new MediaStream();

  for (const track of canvasStream.getVideoTracks()) {
    combined.addTrack(track);
  }

  let hasAudio = false;
  if (settings.includeAudio && audioStream) {
    for (const track of audioStream.getAudioTracks()) {
      if (track.readyState === 'live') {
        combined.addTrack(track);
        hasAudio = true;
      }
    }
  }

  const { mimeType, container } = pickRecordingMimeType(hasAudio, settings.format);
  const videoBitrate = getVideoBitrate(settings.quality);
  const recorder = createMediaRecorderSafe(combined, mimeType, videoBitrate, hasAudio);

  const chunks: BlobPart[] = [];
  let cancelled = false;
  let recorderFailure: Error | null = null;

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  recorder.onerror = () => {
    recorderFailure = new Error('An error occurred while recording video in the browser.');
  };

  recorder.start(500);

  const stopCanvasTracks = () => {
    for (const track of canvasStream.getTracks()) {
      track.stop();
    }
  };

  return {
    diagnostic,
    cancel: () => {
      cancelled = true;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore stop errors during cancel
        }
      }
      stopCanvasTracks();
    },
    stopAndSave: () =>
      new Promise<SaveRecordingResult>((resolve, reject) => {
        recorder.onstop = async () => {
          stopCanvasTracks();
          if (cancelled) {
            reject(new Error('Recording cancelled.'));
            return;
          }
          if (recorderFailure) {
            reject(recorderFailure);
            return;
          }

          try {
            const actualMime =
              recorder.mimeType || mimeType || (container === 'mp4' ? 'video/mp4' : 'video/webm');
            const rawBlob = new Blob(chunks, { type: actualMime });
            if (rawBlob.size === 0) {
              throw new Error('Recording is empty. Please record for at least 1 second.');
            }

            const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
            const rawExt: RecordingFormat = actualMime.toLowerCase().includes('mp4')
              ? 'mp4'
              : 'webm';

            // If user selected WebM and browser records WebM, save directly
            if (settings.format === 'webm' && rawExt === 'webm') {
              const filename = `angkrek-puppet-${stamp}.webm`;
              triggerBlobDownload(rawBlob, filename);
              resolve({ filename, format: 'webm', usedFallback: false });
              return;
            }

            // Always normalize to progressive MP4 via server FFmpeg (+faststart, Main yuv420p, AAC-LC)
            // for universal playback across Windows, macOS, Android, iOS, and social platforms
            try {
              const resp = await fetch(`/api/convert-mp4?fps=${settings.fps}&ext=${rawExt}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/octet-stream' },
                body: rawBlob,
              });
              if (!resp.ok) {
                let reason = `Status ${resp.status}`;
                try {
                  const errJson = (await resp.json()) as { error?: string };
                  if (errJson.error) reason = errJson.error;
                } catch {
                  // Ignore non-JSON body
                }
                throw new Error(reason);
              }
              const mp4Blob = await resp.blob();
              if (mp4Blob.size < 1024) {
                throw new Error('Invalid MP4 conversion result.');
              }
              const filename = `angkrek-puppet-${stamp}.mp4`;
              triggerBlobDownload(mp4Blob, filename);
              resolve({ filename, format: 'mp4', usedFallback: false });
            } catch (convErr) {
              const fallbackName = `angkrek-puppet-${stamp}.${rawExt}`;
              triggerBlobDownload(rawBlob, fallbackName);
              const detail = convErr instanceof Error ? convErr.message : 'MP4 conversion failed';
              resolve({
                filename: fallbackName,
                format: rawExt,
                usedFallback: true,
                notice: `Server MP4 conversion issue (${detail}). Video saved as .${rawExt}.`,
              });
            }
          } catch (err) {
            reject(err);
          }
        };

        if (recorder.state === 'inactive') {
          stopCanvasTracks();
          reject(new Error('Recorder stopped before saving.'));
        } else {
          try {
            recorder.requestData();
          } catch {
            // Sebagian browser otomatis flush pada stop()
          }
          recorder.stop();
        }
      }),
  };
}
