/**
 * Checks a pasted video link before Motion Copy asks the server to fetch it. The server checks
 * the link again against its own list of supported sites; this only catches the obvious mistakes
 * early, with a clear message.
 */

/** Longest link accepted, matching what the server reads. */
export const MAX_LINK_LENGTH = 2048;
/** Largest fetched video Motion Copy loads into the browser for analysis. */
export const MAX_LINK_VIDEO_BYTES = 500 * 1024 * 1024;

export type LinkCheck = { ok: true; url: string } | { ok: false; message: string };

/** A trimmed http(s) link, or why it can't be used. */
export function checkVideoLink(raw: string | null | undefined): LinkCheck {
  const text = (raw ?? '').trim();
  if (!text) return { ok: false, message: 'Paste a video link first.' };
  if (text.length > MAX_LINK_LENGTH) return { ok: false, message: 'That link is too long.' };
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { ok: false, message: 'That is not a link. It should start with https://' };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { ok: false, message: 'Only http and https links can be fetched.' };
  }
  if (!url.hostname.includes('.')) return { ok: false, message: 'That link has no website in it.' };
  return { ok: true, url: url.toString() };
}

/** Why a fetched file can't be used for Motion Copy, or null when it can. */
export function checkFetchedVideo(file: { fileSizeBytes: number; isAudioOnly: boolean }): string | null {
  if (file.fileSizeBytes > MAX_LINK_VIDEO_BYTES) return 'That video is larger than 500 MB. Pick a shorter clip.';
  if (file.isAudioOnly) return 'That link only had audio. Motion Copy needs a video with people in it.';
  return null;
}
