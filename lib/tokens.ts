export function previewText(s: string): string {
  return s
    .replace(/\[\[graph:[^\]\n]*\]\]/g, '[graph]')
    .replace(/\[\[data:[^\]\n]*\]\]/g, '[chart]')
    .replace(/\[\[element:\s*([^\]\n]*)\]\]/g, '[element $1]');
}
