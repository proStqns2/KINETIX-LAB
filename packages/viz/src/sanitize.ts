const BLOCKED_ELEMENTS = [
  'script',
  'foreignObject',
  'iframe',
  'object',
  'embed',
  'image',
  'audio',
  'video',
  'canvas',
  'style',
  'animate',
  'set',
  'animateMotion',
  'animateTransform',
  'discard',
  'handler',
  'listener',
  'feImage',
] as const;

const ALLOWED_ELEMENTS = new Set([
  'svg',
  'g',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'defs',
  'marker',
  'pattern',
  'clipPath',
  'mask',
  'linearGradient',
  'radialGradient',
  'stop',
  'title',
  'desc',
]);

function stripBlockedMarkup(source: string): string {
  let clean = source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<![\s\S]*?>/g, '')
    .replace(/<\?[\s\S]*?\?>/g, '');
  for (const tag of BLOCKED_ELEMENTS) {
    clean = clean
      .replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}\\s*>`, 'gi'), '')
      .replace(new RegExp(`<${tag}\\b[^>]*\\/>`, 'gi'), '')
      .replace(new RegExp(`<\\/?${tag}\\b[^>]*>`, 'gi'), '');
  }
  return clean
    .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s+(?:src|srcset)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s+(?:href|xlink:href)\s*=\s*(?:"(?!#)[^"]*"|'(?!#)[^']*'|[^\s>]+)/gi, '')
    .replace(
      /\s+style\s*=\s*(?:"[^"]*(?:url\s*\(|expression|javascript:|@import|behavior)[^"]*"|'[^']*(?:url\s*\(|expression|javascript:|@import|behavior)[^']*'|[^\s>]+)/gi,
      '',
    )
    .replace(
      /\s+[\w:.-]+\s*=\s*(?:"[^"]*url\(\s*(?!#)[^"]*"|'[^']*url\(\s*(?!#)[^']*'|[^\s>]*url\([^\s>]*)/gi,
      '',
    );
}

/**
 * Nettoie un SVG avant export. Le rendu KINETIX est volontairement sans foreignObject ;
 * les éléments actifs ou les références externes sont refusés, jamais exécutés.
 */
export function sanitizeSvg(source: string): string {
  if (typeof source !== 'string' || source.length > 2_000_000) {
    throw new Error('SVG invalide ou trop volumineux pour l’export.');
  }
  const clean = stripBlockedMarkup(source).trim();
  if (!/^<svg\b/i.test(clean)) throw new Error('Le document exporté n’est pas un SVG.');
  if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') {
    if (
      /<\/?(?:script|foreignObject|iframe|object|embed|image|audio|video|canvas|style|animate|set|animateMotion|animateTransform|discard|handler|listener|feImage)\b/i.test(
        clean,
      ) ||
      /\son[a-z0-9_-]+\s*=/i.test(clean) ||
      /javascript\s*:|data\s*:\s*text\/html|url\(\s*(?!#)/i.test(clean)
    ) {
      throw new Error('Le SVG contient encore un contenu actif refusé.');
    }
    return clean;
  }
  const document = new DOMParser().parseFromString(clean, 'image/svg+xml');
  if (document.querySelector('parsererror')) throw new Error('Le SVG exporté est mal formé.');
  const root = document.documentElement;
  if (root.tagName.toLowerCase() !== 'svg') throw new Error('Le document exporté n’est pas un SVG.');
  for (const element of [root, ...root.querySelectorAll('*')]) {
    if (!ALLOWED_ELEMENTS.has(element.tagName)) {
      element.remove();
      continue;
    }
    for (const attribute of [...element.attributes]) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();
      const blocked =
        name.startsWith('on') ||
        name === 'src' ||
        name === 'srcset' ||
        ((name === 'href' || name === 'xlink:href') && !value.startsWith('#')) ||
        (name === 'style' && /(?:expression|javascript:|@import|behavior)/i.test(value)) ||
        /javascript\s*:|data\s*:\s*text\/html/i.test(value) ||
        /url\(\s*(?!#)/i.test(value);
      if (blocked) element.removeAttribute(attribute.name);
    }
  }
  const serialized = new XMLSerializer().serializeToString(root);
  if (
    /<\/?(?:script|foreignObject|iframe|object|embed|image|audio|video|canvas|style|animate|set|animateMotion|animateTransform|discard|handler|listener|feImage)\b/i.test(
      serialized,
    )
  ) {
    throw new Error('Le SVG assaini contient un élément refusé.');
  }
  return serialized;
}
