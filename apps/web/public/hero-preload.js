if (window.location.pathname === '/') {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = '/media/hero-gemini.gif';
  link.type = 'image/gif';
  link.fetchPriority = 'high';
  document.head.append(link);
}
