(() => {
  const $ = id => document.getElementById(id);
  const { lang, copy } = window.cardLanguage;
  const first = $('firstName').textContent;
  const last = $('lastName').textContent;
  const title = copy.greeting + (first ? ',' : '!');
  const salutation = first ? first + '!' : '';
  const label = [title, salutation].filter(Boolean).join(' ');
  const fullSize = 'assets/card.jpg?v=1.1';
  const photo = $('photo');

  document.documentElement.lang = lang;
  document.title = copy.greeting;
  document.querySelector('.prompt').textContent = copy.swipe;
  photo.alt = copy.alt;
  if (photo.complete && !photo.naturalWidth) photo.src = fullSize;
  else photo.addEventListener('error', () => { photo.src = fullSize; }, {once:true});
  document.querySelector('figcaption').textContent = label + ' © Antoni Barański';
  $('open').setAttribute('aria-label', [copy.open, first, last].filter(Boolean).join(' '));
  for (const id of ['close', 'expand', 'save']) {
    const text = id === 'expand' ? copy.enlarge : copy[id];
    $(id).setAttribute('aria-label', text);
    $(id).title = text;
  }

  // Draw the same typography at screen and export resolutions. Both image
  // files already include the credit, so it only appears once.
  function draw(canvas, source) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (source) ctx.drawImage(source, 0, 0, w, h);
    const shade = ctx.createRadialGradient(.1*w, .08*h, 0, .1*w, .08*h, .52*w);
    shade.addColorStop(0, 'rgba(4,15,28,.46)');
    shade.addColorStop(1, 'rgba(4,15,28,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.fillStyle = 'white';
    ctx.shadowColor = 'rgba(0,0,0,.76)';
    ctx.shadowBlur = .007*w;
    ctx.shadowOffsetY = .002*w;
    function line(text, size, baseline, maxWidth) {
      const font = pixels => '500 ' + pixels + 'px "Playfair Display", Georgia, serif';
      ctx.font = font(size*w);
      const natural = ctx.measureText(text).width;
      if (natural > maxWidth*w) ctx.font = font(size*w*(maxWidth*w/natural));
      ctx.fillText(text, .046*w, baseline*h, maxWidth*w);
    }
    line(title, .047, .143, .545);
    if (salutation) line(salutation, .063, .264, .51);
    ctx.restore();
  }

  const greeting = $('greeting');
  const fonts = document.fonts.load('500 80px "Playfair Display"', label).catch(() => []);
  // Match the resting card to the device's pixels. During a swipe the browser
  // composites this layer with the photograph without repainting the type.
  window.sizeGreeting = width => {
    const pixels = Math.min(2560, Math.max(1, Math.round(width * devicePixelRatio)));
    if (pixels === greeting.width) return;
    greeting.width = pixels;
    greeting.height = Math.round(pixels * 2577 / 4032);
    draw(greeting);
  };
  fonts.then(() => draw(greeting));

  async function exportCard() {
    const source = new Image();
    source.src = fullSize;
    await Promise.all([source.decode(), fonts]);
    const canvas = document.createElement('canvas');
    canvas.width = source.naturalWidth;
    canvas.height = source.naturalHeight;
    try {
      draw(canvas, source);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .97));
      if (!blob) throw Error('JPEG encoding failed');
      return URL.createObjectURL(blob);
    } finally {
      // Release the full-size drawing surface promptly on memory-limited phones.
      canvas.width = canvas.height = 1;
    }
  }

  const button = $('save'), status = $('downloadStatus');
  let output, dismiss;
  button.addEventListener('click', async () => {
    clearTimeout(dismiss);
    button.disabled = true;
    status.classList.add('sr-only');
    status.textContent = copy.preparing;
    try {
      output ??= await exportCard();
      const link = document.createElement('a');
      link.href = output;
      link.download = copy.greeting + ' - Antoni Barański.jpg';
      document.body.append(link);
      link.click();
      link.remove();
      status.textContent = '';
    } catch {
      status.classList.remove('sr-only');
      status.textContent = copy.failed;
      dismiss = setTimeout(() => { status.textContent = ''; }, 4000);
    } finally {
      button.disabled = false;
    }
  });
})();
