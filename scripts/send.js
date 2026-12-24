(() => {
  const $ = id => document.getElementById(id);
  const local = location.protocol === 'file:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const base = $('base'), link = $('url'), feedback = $('feedback');
  const root = new URL(location.protocol === 'file:' ? 'index.html' : './', location.href);
  $('baseLabel').hidden = !local;

  function update() {
    const first = $('first').value.trim(), last = $('last').value.trim();
    window.addressCard(first, last);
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
    if (first) href.searchParams.set('firstName', first);
    if (last) href.searchParams.set('lastName', last);
    $('preview').href = link.value = href.href;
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
