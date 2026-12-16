(() => {
  const theme = document.querySelector('#theme');
  const root = document.documentElement;
  theme.value = root.dataset.theme || 'auto';
  theme.addEventListener('change', () => {
    root.dataset.theme = theme.value;
    try { localStorage.setItem('aar-theme', theme.value); } catch {}
  });
  document.querySelector('#bookmark').onclick = () =>
    document.querySelector('#bookmark-help').showModal();
})();
