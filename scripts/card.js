(() => {
  const $ = id => document.getElementById(id);
  const stage = $('stage'), letter = $('letter'), face = $('face'), back = $('back');
  const inside = $('inside'), flap = $('flap'), pocket = $('pocket'), card = $('card');
  const openButton = $('open'), actions = $('actions'), expand = $('expand');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = n => Math.max(0, Math.min(1, n));
  function ease(t, a, b) {
    const u = clamp((t-a)/(b-a));
    return u*u*(3-2*u);
  }
  const ratio = 4032/2577;
  let progress = 0, target = 0, frame = 0, drag, big = false, keyboard = false;
  let width, height, baseWidth, baseHeight, lift, finalWidth, finalY, angle;
  let noticeTimer;
  function notice(message) {
    clearTimeout(noticeTimer);
    $('status').textContent = message;
    if (message) noticeTimer = setTimeout(() => $('status').textContent = '', 3800);
  }
  const spatial = window.createSpatialView?.($('photo'), $('view'), $('motion'), notice);
  if (!spatial) $('motion').hidden = true;

  function layout() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    baseWidth = letter.offsetWidth;
    baseHeight = letter.offsetHeight;
    lift = parseFloat(getComputedStyle(letter).marginBottom) / 2;
    const inset = parseFloat(getComputedStyle(stage).paddingBottom);
    angle = big && height > width * 1.15 ? 90 : 0;
    if (big) {
      finalWidth = angle ? Math.min(height, width*ratio) : Math.min(width, height*ratio);
      finalY = lift;
      actions.style.top = (height - 56 - inset) + 'px';
    } else {
      const room = Math.max(84, Math.min(110, height * .21)) + inset;
      finalWidth = Math.min(width * .94, (height - room)*ratio, 1700);
      finalY = lift - room * .33;
      const bottom = (height + finalWidth/ratio) / 2 - room * .33;
      actions.style.top = Math.min(height - 50 - inset, bottom + Math.min(height * .034, 36)) + 'px';
    }
    window.sizeGreeting?.(finalWidth);
    render(progress);
    spatial?.resize(finalWidth, angle);
  }

  // Every moving part follows the same reversible playhead. Swiping controls
  // the start of the turn, and releasing lets it continue along the same curve.
  function render(t) {
    progress = t;
    const turn = ease(t, 0, .34);
    const front = turn < .5;
    const liftOff = Math.sin(turn*Math.PI);
    const open = ease(t, .35, .59);
    const lower = ease(t, .25, .53);
    const extract = ease(t, .49, .81);
    const settle = ease(t, .71, 1);
    const shrink = 1 - .16 * (lower - settle) - .055 * liftOff;
    const fall = baseHeight * (.32 * lower + 1.46 * ease(t, .53, .88));
    const turnAngle = 180*(turn - (front ? 0 : 1));
    openButton.style.opacity = 1 - ease(t,0,.105);
    letter.style.transform = t === 0 || t === 1 ? 'none' :
      'translateY(' + (-.095 * baseHeight * liftOff) + 'px) perspective(' + (baseWidth*2.35) +
      'px) rotateZ(' + (-4*liftOff) + 'deg) rotateY(' + turnAngle + 'deg) scale(' + shrink + ')';
    face.hidden = !front;
    back.hidden = front;
    if (front) return;

    inside.hidden = flap.hidden = pocket.hidden = t >= .875;
    const drop = 'translateY(' + fall + 'px)';
    inside.style.transform = pocket.style.transform = drop;
    flap.style.transform = drop + ' perspective(' + baseWidth*2.25 + 'px) rotateX(' + open*179.8 + 'deg)';
    flap.style.zIndex = open > .5 ? 1 : 4;
    if (flap.lastElementChild.hidden !== (open > .5)) {
      flap.firstElementChild.className = 'surface fold ' + (open > .5 ? 'lining' : 'paper');
      flap.lastElementChild.hidden = open > .5;
    }
    flap.style.setProperty('--shadow', 1 - ease(open,0,.36));
    inside.style.opacity = pocket.style.opacity = flap.style.opacity = 1 - ease(t,.74,.875);
    const y = (.32*lower - .5*extract)*baseHeight*(1-settle) + finalY*settle;
    const zoom = 1 + (finalWidth/(baseWidth*.94) - 1)*settle;
    card.style.transform = 'translate(-50%, -50%) translateY(' + y + 'px) rotate(' +
      (angle*settle - 2.3*Math.sin(extract*Math.PI)) + 'deg) scale(' + zoom + ')';
    card.style.visibility = t < .32 ? 'hidden' : 'visible';
  }

  function finish() {
    frame = 0;
    openButton.hidden = !!target;
    actions.hidden = !target;
    if (target) spatial?.enter();
    if (keyboard) (target ? $('close') : openButton).focus({preventScroll:true});
  }

  const choice = $('choice');
  let chosen = !spatial || !choice.showModal;
  const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
  const texts = {
    en: ['Open in 3D?', 'Tilt your phone or drag to look around. Your browser may ask for motion access.', 'Move your mouse to explore the scene.', '3D off', '3D on'],
    de: ['In 3D öffnen?', 'Neige dein Handy oder wische über das Foto. Dein Browser fragt eventuell nach Zugriff auf die Bewegungssensoren.', 'Bewege die Maus, um dich umzusehen.', 'Ohne 3D', 'Mit 3D'],
    pl: ['Otworzyć w 3D?', 'Przechyl telefon lub przesuń palcem po zdjęciu. Przeglądarka może poprosić o dostęp do czujników ruchu.', 'Poruszaj myszką, żeby się rozejrzeć.', 'Bez 3D', 'Włącz 3D']
  }[window.cardLanguage.lang];
  $('choiceTitle').textContent = texts[0];
  $('choiceNote').textContent = texts[touch ? 1 : 2];
  $('still').textContent = texts[3];
  $('depth').textContent = texts[4];
  async function choose(on) {
    if (chosen) return;
    chosen = true;
    await spatial.choose(on);
    choice.close();
    run(1);
  }
  $('still').onclick = () => choose(false);
  $('depth').onclick = () => choose(true);
  choice.oncancel = e => { if (chosen) e.preventDefault(); };

  function run(end) {
    if (choice.open) return;
    if (end && !chosen) {
      choice.showModal();
      $(reduced.matches ? 'still' : 'depth').focus();
      return;
    }
    cancelAnimationFrame(frame);
    target = end;
    const start = progress;
    const duration = Math.abs(end - start) * (end ? 2120 : 1500);
    const began = performance.now();
    function tick(now) {
      const dt = reduced.matches || !duration ? 1 : clamp((now-began)/duration);
      render(start + (end-start)*dt);
      if (dt < 1) frame = requestAnimationFrame(tick);
      else finish();
    }
    frame = requestAnimationFrame(tick);
  }
  function enlarge(on) {
    notice('');
    big = on;
    stage.classList.toggle('big', on);
    expand.setAttribute('aria-pressed', String(on));
    expand.setAttribute('aria-label', expand.title = on ? window.cardLanguage.copy.fit : window.cardLanguage.copy.enlarge);
    expand.querySelector('path').setAttribute('d',on ?
      'M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4' : 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6');
    const before = card.style.transform;
    layout();
    if (!reduced.matches) card.animate([{transform:before}, {transform:card.style.transform}],
      {duration:460,easing:'cubic-bezier(.22,.74,.18,1)'});
  }
  function closeCard() {
    if (!target || frame) return;
    if (big) { enlarge(false); card.getAnimations().forEach(a => a.cancel()); }
    spatial?.leave();
    notice('');
    actions.hidden = true;
    openButton.hidden = false;
    run(0);
  }

  openButton.addEventListener('click', event => {
    if (!frame && !target && (event.detail === 0 || !suppressClick)) run(1);
  });
  $('close').addEventListener('click', closeCard);
  expand.addEventListener('click', () => enlarge(!big));
  let suppressClick = false;
  stage.addEventListener('pointerdown', e => {
    keyboard = false;
    if (frame || target || e.button !== 0 || !e.isPrimary) return;
    suppressClick = false;
    drag = {x:e.clientX, y:e.clientY, id:e.pointerId};
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dy = drag.y - e.clientY;
    if (Math.hypot(dy, e.clientX-drag.x) > 8) suppressClick = true;
    if (chosen && suppressClick && !reduced.matches) {
      render(.33 * (1 - Math.exp(-Math.max(0,dy-5) / Math.min(195, height*.24))));
    }
  });
  function release(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const dy = drag.y - e.clientY;
    const up = e.type === 'pointerup' && dy > Math.min(38,height*.057) && dy > Math.abs(e.clientX-drag.x)*.8;
    drag = null;
    if (up || progress) run(up ? 1 : 0);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('wheel', e => {
    if (!target && !frame && !drag && !e.ctrlKey && e.deltaY > 8) run(1);
  }, {passive:true});
  window.addEventListener('keydown', e => {
    if (choice.open) return;
    keyboard = true;
    if (e.key === 'Escape') big ? enlarge(false) : closeCard();
    if (!frame && !target && ['ArrowUp','Enter',' '].includes(e.key)) {
      e.preventDefault(); run(1);
    }
  });
  window.addEventListener('resize',layout);
  layout();
})();
