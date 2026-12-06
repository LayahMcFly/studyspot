export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_LINKS_PER_MESSAGE = 3;

export const REPORT_REASONS = ['spam', 'harassment', 'inappropriate', 'cheating', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export type ReportTarget = 'post' | 'answer' | 'message' | 'profile';

export function checkMessage(text: string): string | null {
  const t = text.trim();
  if (t.length === 0) return 'Write something first.';
  if (t.length > MAX_MESSAGE_LENGTH) return `Messages can be up to ${MAX_MESSAGE_LENGTH} characters.`;
  const links = t.match(/https?:\/\//gi)?.length ?? 0;
  if (links > MAX_LINKS_PER_MESSAGE) return `Please share at most ${MAX_LINKS_PER_MESSAGE} links per message.`;
  if (/(.)\1{14,}/.test(t)) return 'That looks like spam. Please rewrite it.';
  return null;
}
