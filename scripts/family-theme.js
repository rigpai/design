// Local file previews have separate origins. Exchange only the theme with the embedding page.
if (window.parent !== window) {
  window.addEventListener('message', event => {
    if (event.source !== window.parent) return;
    const theme = event.data?.theme;
    if (theme !== 'light' && theme !== 'dark') return;
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const artwork = document.querySelector('.ds-masthead picture source');
    if (artwork) artwork.media = theme === 'dark' ? 'all' : 'not all';
  });
}
