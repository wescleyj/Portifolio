(function () {
  try {
    var allowed = /(^|; )wj_consent=all/.test(document.cookie);
    var theme = allowed ? localStorage.getItem('wj_a11y_theme') : null;
    var contrast = allowed && localStorage.getItem('wj_a11y_contrast') === 'true';
    if (contrast) document.documentElement.dataset.highContrast = 'true';
    else if (theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches)
      document.documentElement.dataset.theme = 'dark';
  } catch (e) {}
})();
