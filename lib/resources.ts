export const MAX_PDF_BYTES = 20 * 1024 * 1024;

export type ResourceKind = 'link' | 'video' | 'pdf';

export interface ClassifiedUrl {
  kind: ResourceKind;
  url: string;
  embedUrl?: string;
}

export function classifyUrl(input: string): ClassifiedUrl | null {
  let u: URL;
  try {
    u = new URL(input.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.replace(/^www\./, '');

  let id: string | null = null;
  if (host === 'youtu.be') id = u.pathname.slice(1);
  else if (host === 'youtube.com' || host === 'm.youtube.com') {
    id = u.pathname === '/watch' ? u.searchParams.get('v') : u.pathname.startsWith('/embed/') ? u.pathname.slice(7) : null;
  }
  if (id && /^[\w-]{6,20}$/.test(id)) {
    return { kind: 'video', url: u.toString(), embedUrl: `https://www.youtube-nocookie.com/embed/${id}` };
  }

  if (host === 'vimeo.com') {
    const vid = u.pathname.slice(1);
    if (/^\d+$/.test(vid)) {
      return { kind: 'video', url: u.toString(), embedUrl: `https://player.vimeo.com/video/${vid}` };
    }
  }

  if (u.pathname.toLowerCase().endsWith('.pdf')) return { kind: 'pdf', url: u.toString() };
  return { kind: 'link', url: u.toString() };
}

export function validatePdf(file: { name: string; type: string; size: number }): string | null {
  if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) return 'Only PDF files are allowed.';
  if (file.size > MAX_PDF_BYTES) return 'PDFs must be 20MB or smaller.';
  if (file.size === 0) return 'That file is empty.';
  return null;
}

export function safeFileName(name: string): string {
  return name.replace(/[^\w.-]+/g, '_').slice(-80);
}
