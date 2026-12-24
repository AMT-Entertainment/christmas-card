(() => {
  const $ = id => document.getElementById(id);
  const face = $('face'), letter = $('letter'), openButton = $('open');
  const params = new URLSearchParams(location.search);
  // Dedicated fields let a family name contain spaces. Keep single-name links
  // compatible with the earlier ?to= and ?name= format.
  const value = (...keys) => {
    for (const key of keys) {
      const field = params.get(key)?.trim().replace(/\s+/gu, ' ');
      if (field) return field;
    }
    return '';
  };
  let first = value('firstName', 'first'), last = value('lastName', 'last');
  if (!first && !last) {
    const [given, ...rest] = value('to', 'name').split(' ');
    first = given;
    last = rest.join(' ');
  }
  function setRecipient(first,last) {
    $('firstName').textContent = first;
    $('lastName').textContent = last;
    const recipient = [first,last].filter(Boolean).join(' ');
    if (openButton) openButton.setAttribute('aria-label', 'Open Christmas card' + (recipient ? ' for ' + recipient : ''));
    fitText();
  }

  function fitText() {
    // Scale down long names and fallback fonts only when their ink would overflow.
    if (face.hidden) return;
    for (const id of ['firstName','lastName','dedication']) {
      const el = $(id);
      el.style.fontSize = '';
      const width = id === 'dedication' ? letter.offsetWidth*.79 : $('address').offsetWidth*.97;
      if (el.offsetWidth > width) {
        el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize)*width/el.offsetWidth) + 'px';
      }
    }
  }
  document.fonts.ready.then(fitText);
  document.fonts.addEventListener('loadingdone', fitText);
  setRecipient(first,last);
  window.addressCard = setRecipient;
  new ResizeObserver(fitText).observe(letter);
  new ResizeObserver(fitText).observe(face);
})();
