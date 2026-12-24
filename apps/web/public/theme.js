// Applique le thème enregistré avant le premier affichage, pour éviter un flash.
try {
  const theme = JSON.parse(localStorage.getItem('kinetix-lab'))?.state?.theme;
  if (theme === 'studio' || theme === 'cathedrale') document.documentElement.dataset.theme = theme;
} catch (error) {
  console.warn('Thème enregistré illisible, thème par défaut conservé.', error);
}
