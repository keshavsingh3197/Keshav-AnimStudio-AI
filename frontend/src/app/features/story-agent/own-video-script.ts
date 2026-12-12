/**
 * "Make a script from my YouTube video": the page's own checks before anything is sent. The server checks everything
 * again (the link, and that the video is on one of your connected channels); these only give a quick answer while typing
 * and keep what is shown safe.
 */

/** The longest script guide the server takes as the prompt (OwnVideoScriptRules.MaxGuideChars). */
export const MAX_GUIDE_CHARS = 96 * 1024;

/** Hosts a video link may use, compared whole (never by suffix). */
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtu.be']);
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** The 11-character video id from a YouTube video link (watch, youtu.be, shorts, live, embed) or a bare id; else null. */
export function youtubeVideoId(input: string | null | undefined): string | null {
  const text = (input ?? '').trim();
  if (!text || text.length > 2048) return null;
  if (VIDEO_ID.test(text)) return text;
  let url: URL;
  try {
    url = new URL(text.includes('://') ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.username || url.password || url.port) return null;
  const host = url.hostname.replace(/\.$/, '').toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  let id: string | null = null;
  if (host.endsWith('youtu.be')) id = parts[0] ?? null;
  else if (url.pathname.toLowerCase() === '/watch') id = url.searchParams.get('v');
  else if (parts.length >= 2 && ['shorts', 'live', 'embed'].includes(parts[0])) id = parts[1];
  return id && VIDEO_ID.test(id) ? id : null;
}

/** The sentence to show for a failed request: the server's own message when it sent one, else a plain fallback. */
export function videoScriptError(err: unknown): string {
  const e = err as { status?: number; error?: { message?: unknown; errors?: { message?: unknown }[] } } | null;
  const message = e?.error?.message ?? e?.error?.errors?.[0]?.message;
  if (typeof message === 'string' && message.trim()) return message.trim().slice(0, 300);
  if (e?.status === 0) return 'The server could not be reached. Check your connection and try again.';
  if (e?.status === 401) return 'Sign in first: only your own videos can be made into a script.';
  if (e?.status === 413) return 'The request was too big.';
  return 'The script could not be made from that video. Try again.';
}

/** "1:05" for 65 seconds, for the progress line. */
export function elapsedLabel(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
