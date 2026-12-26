if (window.location.pathname === '/') {
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = '/media/fond-1.webp';
  link.type = 'image/webp';
  link.fetchPriority = 'high';
  document.head.append(link);
}
