// The stationery is drawn once. Only the paper folds move during the reveal.
(() => {
  const stock = document.querySelector('#stock');
  const wear = document.querySelector('#wear');
  const W = 1800, H = 1200;
  const scale = Math.min(1, Math.max(.55, document.querySelector('#letter').offsetWidth * devicePixelRatio / W));
  wear.width = stock.width = Math.round(W * scale);
  wear.height = stock.height = Math.round(H * scale);
  const c = stock.getContext('2d'), ink = wear.getContext('2d');
  for (const ctx of [c, ink]) ctx.scale(scale, scale);

  // A fixed seed keeps the foxing in the same spots on every visit.
  let seed = 127;
  function random() {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
    return seed / 4294967296;
  }

  c.fillStyle = '#faebcb';
  c.fillRect(0, 0, W, H);
  function stain(x, y, radius, alpha) {
    const s = c.createRadialGradient(x, y, 0, x, y, radius);
    s.addColorStop(0, 'rgba(161,86,19,' + alpha + ')');
    s.addColorStop(.83, 'rgba(170,87,20,' + alpha * .5 + ')');
    s.addColorStop(1, 'rgba(213,150,76,0)');
    c.fillStyle = s;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (const x of [0, W]) for (const y of [0, H]) stain(x, y, 375, .24);
  for (let i = 0; i < 245; i++) {
    const x = random() * W, y = random() * H;
    const edge = Math.min(x, W-x, y, H-y);
    stain(x, y, 12 + random() ** 3 * 260, (.016 + .055 * random()) * (edge < 180 ? 1 : .45));
  }
  for (let i = 0; i < 34; i++) {
    c.strokeStyle = 'rgba(131,74,25,' + .105 * (1 - i/34) ** 3 + ')';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(i, i, W - i*2, H - i*2, Math.max(1, 29-i));
    c.stroke();
  }

  // Alternating bands follow the perimeter, with mitres where the edges meet.
  const inset = 11, band = 39;
  function stripes(length, count) {
    const step = (length - 2*inset) / count;
    c.save();
    c.translate(inset, inset);
    const L = length-2*inset;
    c.beginPath();
    c.moveTo(0, 0); c.lineTo(L, 0); c.lineTo(L-band, band); c.lineTo(band, band);
    c.clip();
    for (let i = -1; i <= count; i++) {
      const x = (i + .46) * step;
      c.beginPath();
      c.moveTo(x, 0); c.lineTo(x + .68 * step, 0);
      c.lineTo(x + .68 * step - 33, band); c.lineTo(x - 33, band);
      c.closePath();
      c.fillStyle = i % 2 ? '#294765' : '#b03b35';
      c.fill();
    }
    c.restore();
  }
  c.save();
  c.beginPath(); c.roundRect(inset, inset, W-2*inset, H-2*inset, 19); c.clip();
  for (const length of [W, H, W, H]) {
    stripes(length, length === W ? 24 : 16);
    c.translate(length, 0); c.rotate(Math.PI/2);
  }
  c.restore();

  // Slightly imperfect printed sender lines.
  for (let row = 0; row < 4; row++) {
    const y = 152 + row * 61.5;
    c.beginPath(); c.moveTo(128,y);
    for (let x = 128; x <= 600; x += 3) c.lineTo(x,y + random()*1.25);
    c.strokeStyle = '#b4503ad9'; c.lineWidth = 2.8; c.stroke();
  }
  c.strokeStyle = '#b4503a99';
  c.lineWidth = 2.5;
  c.strokeRect(1440,83,254,286);
  c.lineWidth = 1;
  c.strokeRect(1445,88,244,276);

  // Multi-scale pigment noise runs over the printing as well as over the paper.
  const grain = document.createElement('canvas');
  const g = grain.getContext('2d');
  for (const [size, strength] of [[11,.054],[24,.043],[60,.04],[175,.04],[460,.075],[wear.width,.14]]) {
    grain.width = size; grain.height = Math.round(size*H/W);
    const data = g.createImageData(grain.width,grain.height);
    const pixels = new Uint32Array(data.data.buffer);
    for (let i = 0; i < pixels.length; i++) {
      const n = random() * 2 - 1;
      pixels[i] = ((Math.abs(n)*255*strength) << 24) | (n > 0 ? 0x25447a : 0xe9f9ff);
    }
    g.putImageData(data, 0, 0);
    ink.drawImage(grain, 0, 0, W, H);
  }
  for (let i = 0; i < 14000; i++) {
    const x = random()*W, y = random()*H;
    const edge = Math.min(x, W-x, y, H-y);
    const r = random() ** 6;
    ink.globalAlpha = (.08 + random() * .28) * (edge < 75 ? 1.7 : .83);
    ink.fillStyle = random() > .52 ? '#925426' : '#fff3d4';
    ink.beginPath();
    ink.ellipse(x,y,.6+r*2.7,.45+r*1.5,random()*Math.PI,0,Math.PI*2);
    ink.fill();
  }
  for (let i = 0; i < 4900; i++) {
    const x = random() * W, y = random() * H;
    ink.globalAlpha = .06 + .26*random();
    ink.strokeStyle = random() > .4 ? '#fff9df' : '#905326';
    ink.lineWidth = .4 + random();
    ink.beginPath(); ink.moveTo(x,y);
    ink.quadraticCurveTo(x + random()*7, y + random()*4, x+random()*15-4, y+random()*14-7);
    ink.stroke();
  }
  ink.globalAlpha = 1;
  // Share the same paper fibres between all the pieces on the back.
  grain.width = 750; grain.height = 500;
  g.drawImage(wear, 0, 0, 750, 500);
  document.querySelector('#back')?.style.setProperty('--grain','url(' + grain.toDataURL('image/webp',.84) + ')');
})();
