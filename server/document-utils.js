const ALLOWED_TAGS = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'h1', 'h2', 'h3', 'ul', 'ol', 'li', 'div']);

export function sanitizeHtml(value) {
  if (typeof value !== 'string') return '';
  const tags = [];
  const withoutUnsafeTags = value.replace(/<\/?([a-z0-9]+)(?:\s[^>]*)?>/gi, (tag, name) => {
      const normalized = name.toLowerCase();
      if (!ALLOWED_TAGS.has(normalized)) return '';
      tags.push(tag.match(/^<\//) ? `</${normalized}>` : `<${normalized}>`);
      return `@@papertrail-tag-${tags.length - 1}@@`;
    });
  return withoutUnsafeTags.replace(/<[^>]*>/g, '').replace(/@@papertrail-tag-(\d+)@@/g, (_token, index) => tags[Number(index)] || '').slice(0, 200000);
}

export function documentInput(input) {
  const title = typeof input?.title === 'string' ? input.title.trim().replace(/\s+/g, ' ').slice(0, 120) : '';
  if (!title) return { error: 'A document title is required.' };
  return { title, content: sanitizeHtml(input.content) };
}

export function isSupportedImport(file) {
  return Boolean(file && ['text/plain', 'text/markdown'].includes(file.mimetype) && /\.(txt|md)$/i.test(file.originalname));
}
