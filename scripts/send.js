(() => {
  const $ = id => document.getElementById(id);
  const local = location.protocol === 'file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const base = $('base'), link = $('url'), feedback = $('feedback');
  const root = new URL(location.protocol === 'file:' ? 'index.html' : './', location.href);
  $('baseLabel').hidden = !local;

  const language = $('lang');
  const params = new URLSearchParams(location.search);
  language.value = params.has('lang') || params.has('language') ? window.cardLanguage.lang : 'de';
  $('first').value = $('firstName').textContent;
  $('last').value = $('lastName').textContent;

  function update() {
    const first = $('first').value.trim().replace(/\s+/gu, ' ');
    const last = $('last').value.trim().replace(/\s+/gu, ' ');
    window.addressCard(first, last, language.value);
    let href = new URL(root);
    if (local && base.value.trim()) {
      try {
        href = new URL(base.value.trim());
        if (!['https:','http:'].includes(href.protocol)) throw new TypeError();
        href.search = href.hash = '';
        if (!href.pathname.endsWith('/') && !href.pathname.endsWith('.html')) href.pathname += '/';
      } catch {
        feedback.textContent = 'Enter a complete web address beginning with https://';
        link.value = '';
        $('preview').removeAttribute('href');
        return;
      }
    }
    href.searchParams.set('lang', language.value);
    if (first) href.searchParams.set('firstName', first);
    if (last) href.searchParams.set('lastName', last);
    link.value = href.href;
    $('preview').href = href.href;
    feedback.textContent = local && !base.value.trim()
      ? 'This preview link only works on this device. Enter your GitHub Pages URL to make a shareable link.'
      : 'Anyone with the link can see the names you enter.';
  }
  document.querySelector('form').addEventListener('input',update);
  link.addEventListener('click',()=>link.select());
  document.querySelector('form').addEventListener('submit',async e => {
    e.preventDefault();
    if (!link.value) { base.focus(); return; }
    try {
      await navigator.clipboard.writeText(link.value);
      feedback.textContent = local && !base.value.trim() ? 'Local preview link copied.' : 'Link copied.';
    } catch {
      link.focus();
      link.select();
      feedback.textContent = 'The link is selected. Use Copy to copy it.';
    }
  });
  update();
})();
