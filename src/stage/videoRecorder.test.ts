import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRecordingSupport,
  DEFAULT_RECORDING_SETTINGS,
  getVideoBitrate,
  pickRecordingMimeType,
} from './videoRecorder';

test('pickRecordingMimeType prioritizes VP8+Opus WebM capture for reliable FFmpeg progressive MP4 conversion', () => {
  const result = pickRecordingMimeType(
    true,
    'mp4',
    (mime) =>
      mime === 'video/mp4;codecs=avc1.42E01E,mp4a.40.2' ||
      mime === 'video/webm;codecs=vp8,opus'
  );
  assert.deepEqual(result, {
    mimeType: 'video/webm;codecs=vp8,opus',
    container: 'webm',
  });
});

test('pickRecordingMimeType falls back to VP9+Opus when VP8 is unavailable', () => {
  const result = pickRecordingMimeType(
    true,
    'mp4',
    (mime) => mime === 'video/webm;codecs=vp9,opus'
  );
  assert.deepEqual(result, {
    mimeType: 'video/webm;codecs=vp9,opus',
    container: 'webm',
  });
});

test('pickRecordingMimeType uses MP4 capture only when WebM is unavailable (e.g. Safari/iOS)', () => {
  const result = pickRecordingMimeType(
    true,
    'mp4',
    (mime) => mime === 'video/mp4;codecs=avc1.42E01E,mp4a.40.2'
  );
  assert.deepEqual(result, {
    mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    container: 'mp4',
  });
});

test('pickRecordingMimeType picks video-only codecs when audio is disabled', () => {
  const result = pickRecordingMimeType(
    false,
    'webm',
    (mime) => mime === 'video/webm;codecs=vp8'
  );
  assert.deepEqual(result, {
    mimeType: 'video/webm;codecs=vp8',
    container: 'webm',
  });
});

test('getVideoBitrate and DEFAULT_RECORDING_SETTINGS expose valid safe presets', () => {
  assert.equal(DEFAULT_RECORDING_SETTINGS.format, 'mp4');
  assert.equal(DEFAULT_RECORDING_SETTINGS.fps, 60);
  assert.equal(DEFAULT_RECORDING_SETTINGS.quality, 'medium');
  assert.equal(DEFAULT_RECORDING_SETTINGS.includeAudio, true);
  assert.equal(getVideoBitrate('low'), 1_800_000);
  assert.equal(getVideoBitrate('medium'), 3_500_000);
  assert.equal(getVideoBitrate('high'), 6_000_000);
});

test('checkRecordingSupport reports native MP4 support when video/mp4 is supported by browser', () => {
  const diag = checkRecordingSupport(
    (type) => type.includes('video/mp4') || type.includes('video/webm'),
    true
  );
  assert.equal(diag.mediaRecorderSupported, true);
  assert.equal(diag.nativeMp4Supported, true);
  assert.equal(diag.webmSupported, true);
  assert.equal(diag.warningMessage, null);
});

test('checkRecordingSupport reports warning suggesting WebM when browser only supports WebM', () => {
  const diag = checkRecordingSupport(
    (type) => type.includes('video/webm'),
    true
  );
  assert.equal(diag.mediaRecorderSupported, true);
  assert.equal(diag.nativeMp4Supported, false);
  assert.equal(diag.webmSupported, true);
  assert.ok(diag.warningMessage?.includes('WebM'));
});

test('checkRecordingSupport reports unsupported when MediaRecorder is completely absent', () => {
  const diag = checkRecordingSupport(() => false, false);
  assert.equal(diag.mediaRecorderSupported, false);
  assert.equal(diag.nativeMp4Supported, false);
  assert.equal(diag.webmSupported, false);
  assert.ok(diag.warningMessage?.includes('MediaRecorder'));
});
