// A small, fixed-view 3D renderer for this photograph. The depth map is packed
// inverse distance. No inference, sorting per frame, or network APIs are needed.
(() => {
  const words = {
    "en": {
      "allow": "Enable tilt",
      "on": "3D on",
      "off": "3D off",
      "permission": "Allow motion for this photo",
      "disable": "Turn off motion",
      "enable": "Turn on motion",
      "drag": "Drag the photo to look around.",
      "tilt": "Gently tilt your phone to look around.",
      "hint": "Drag the photo or enable tilt to look around."
    },
    "de": {
      "allow": "Neigung",
      "on": "3D an",
      "off": "3D aus",
      "permission": "Neigung erlauben",
      "disable": "3D ausschalten",
      "enable": "3D einschalten",
      "drag": "Ziehe über das Foto, um dich umzusehen.",
      "tilt": "Neige dein Handy leicht.",
      "hint": "Ziehe über das Foto oder aktiviere die Neigung."
    },
    "pl": {
      "allow": "Przechylanie",
      "on": "3D wł.",
      "off": "3D wył.",
      "permission": "Zezwól na przechylanie",
      "disable": "Wyłącz 3D",
      "enable": "Włącz 3D",
      "drag": "Przesuń palcem po zdjęciu, żeby się rozejrzeć.",
      "tilt": "Delikatnie przechyl telefon.",
      "hint": "Przesuń palcem po zdjęciu lub włącz przechylanie."
    }
  }[window.cardLanguage.lang];
  const ratio = 4032/2577;
  const depth = new Image();
  depth.src = 'assets/depth.png';

  function buildCloud(columns, rows) {
    // All camera movement is parallel to the image plane, so the back-to-front
    // order of these samples never changes. Counting sort them once by disparity.
    const source = document.createElement('canvas');
    source.width = columns;
    source.height = rows;
    const c = source.getContext('2d');
    c.drawImage(depth, 0, 0, columns, rows);
    const data = c.getImageData(0,0,columns,rows).data;
    const count = columns * rows;
    const offsets = new Uint32Array(256);
    for (let i=0; i<count; i++) offsets[data[4*i]]++;
    let total = 0;
    for (let i=0; i<256; i++) {
      const n = offsets[i];
      offsets[i] = total;
      total += n;
    }
    const cloud = new Float32Array(count*3);
    for (let i=0; i<count; i++) {
      const d = data[4*i];
      const index = 3 * offsets[d]++;
      const z = 1 / (.12 + d/255);
      cloud[index] = ((i%columns+.5)/columns-.5) * z;
      cloud[index+1] = (.5 - (Math.floor(i/columns)+.5)/rows) * z / ratio;
      cloud[index+2] = z;
    }
    return cloud;
  }

  // Lightweight canvas fallback. A coarser field keeps the inverse projection
  // continuous at object boundaries without a GPU depth buffer.
  function softwareView(canvas, photo) {
    const w=864, h=Math.round(w/ratio);
    canvas.width=w; canvas.height=h;
    const c=canvas.getContext('2d',{alpha:false});
    const frame=c.createImageData(w,h);
    const out=new Uint32Array(frame.data.buffer);
    const tex=document.createElement('canvas');
    const g=tex.getContext('2d',{willReadFrequently:true});
    tex.width=w; tex.height=h;
    g.drawImage(photo,0,0,w,h);
    const pixels=new Uint32Array(g.getImageData(0,0,w,h).data.buffer);
    const guide=document.createElement('canvas');
    guide.width=86; guide.height=55;
    guide.getContext('2d').drawImage(depth,0,0,guide.width,guide.height);
    g.drawImage(guide,0,0,w,h);
    const field=g.getImageData(0,0,w,h).data;
    const distance=new Float32Array(w*h);
    for(let i=0;i<distance.length;i++) distance[i]=field[4*i]/255-.39;

    // Interpolate colour channels in pairs. Padding by eight bits between
    // them keeps the integer sums independent.
    function mix(a,b,u) {
      const v=256-u;
      const rb=((a&0xff00ff)*v+(b&0xff00ff)*u)>>>8 & 0xff00ff;
      const green=((a&0xff00)*v+(b&0xff00)*u)>>>8 & 0xff00;
      return 0xff000000|rb|green;
    }
    const draw=(x,y)=>{
      const dx=x*w*.028, dy=y*h*.026;
      for(let j=0,i=0;j<h;j++) {
        const ey=dy*Math.min(1,j/16,(h-1-j)/16);
        for(let k=0;k<w;k++,i++) {
          const ex=dx*Math.min(1,k/24,(w-1-k)/24);
          const z=distance[i];
          const d=(z+distance[i-Math.round(z*ey)*w-Math.round(z*ex)])*.5;
          const u=k-d*ex,v=j-d*ey;
          const start=(v|0)*w+(u|0), weight=(u-(u|0))*256 | 0;
          const above=mix(pixels[start],pixels[start+1],weight);
          const below=mix(pixels[start+w],pixels[start+w+1],weight);
          out[i]=mix(above,below,(v-(v|0))*256 | 0);
        }
      }
      c.putImageData(frame,0,0);
    };
    draw.fixedSize=true;
    return draw;
  }

  function renderer(canvas, photo, compact) {
    const gl = canvas.getContext('webgl2', {alpha:false, antialias:false, depth:false, stencil:false});
    if (!gl) return softwareView(canvas,photo);
    function program(vertex, fragment) {
      const handle = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source);
        gl.compileShader(shader);
        gl.attachShader(handle, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(handle);
      if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(handle));
      return handle;
    }

    // Project the point cloud and alpha-composite Gaussian footprints into an
    // intermediate disparity buffer. Use a smaller buffer than the final photo.
    const points = program(`
      layout(location=0) in vec3 point;
      uniform vec2 camera;
      out float disparity;
      void main() {
        vec2 uv = point.xy * vec2(1., ${ratio}) / point.z;
        disparity = 1. / point.z - .12;
        uv += camera * (disparity - .39);
        gl_Position = vec4(uv*2.,0.,1.);
        gl_PointSize = 7.;
      }`, `
      in float disparity;
      out vec4 result;
      void main() {
        vec2 r = gl_PointCoord - .5;
        float coverage = exp(-12.0 * dot(r,r));
        result = vec4(disparity * coverage, 0., 0., coverage);
      }`);

    // Resolve the splats with the photographic texture so fine print and snow
    // stay sharp. At occlusions, search just that pixel's epipolar line for the
    // first visible surface. Extend the far-side colour into newly exposed gaps.
    const resolve = program(`
      out vec2 uv;
      void main() {
        uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
        gl_Position = vec4(uv*2.-1.,0.,1.);
      }`, `
      in vec2 uv;
      uniform sampler2D photograph, sourceDepth, projected;
      uniform vec2 camera;
      out vec4 color;
      float sampleZ(vec2 at) { return textureLod(sourceDepth,at,0.).r; }

      vec4 edgeSample(vec2 uv, vec2 delta) {
        float hi = 1., lo = 0.;
        for (int i=1; i<=16; i++) {
          float d = 1. - float(i)/16.;
          if (sampleZ(uv-delta*(d-.39)) >= d) { lo=d; break; }
          hi = d;
        }
        for (int i=0; i<5; i++) {
          float d = .5*(lo+hi);
          if (sampleZ(uv-delta*(d-.39)) >= d) lo=d;
          else hi=d;
        }
        vec2 hit = uv - delta*(hi-.39);
        vec2 along = normalize(delta+1e-8) * vec2(.003, .0047);
        float nearZ = sampleZ(hit+along), farZ = sampleZ(hit-along);
        float span = length(delta);
        float gap = span * (hi - farZ);
        float edge = smoothstep(.05,.16,nearZ-farZ);
        float visibility = smoothstep(.0,.002,span*(nearZ-hi));
        float blur = smoothstep(.0,.009,gap);
        float fade = smoothstep(.0,.0018,gap)*visibility*edge;
        vec4 actual = textureLod(photograph,hit,0.);
        if (fade <= .001) return actual;
        vec2 base = hit-along*(.75+blur);
        vec2 side = vec2(-along.y*.639,along.x*1.564) * blur * 1.65;
        vec4 sum = textureLod(photograph,base,blur*2.7);
        float total = 1.;
        for(int i=-2; i<=2; i++) {
          vec2 pos = base - along*blur + side*float(i);
          float w = (1.-smoothstep(.03,.12,sampleZ(pos)-farZ)) * (1.-.25*abs(float(i)));
          sum += textureLod(photograph,pos,blur*3.)*w;
          total += w;
        }
        return mix(actual,sum/total,fade);
      }
      void main() {
        vec2 delta = camera;
        vec4 field = texture(projected,uv);
        float d = field.r / max(.001,field.a);
        vec2 at = uv - delta*(d-.39);
        float z = sampleZ(at);
        if (field.a < .72 || abs(z-d) > .05) {
          vec2 pixel = 1. / vec2(textureSize(photograph,0));
          color = .5 * (edgeSample(uv + pixel*vec2(.45,.35),delta)
                      + edgeSample(uv - pixel*vec2(.45,.35),delta));
          return;
        } else {
          at = uv - delta*(mix(d,z,.63)-.39);
        }
        color = textureLod(photograph,at,0.);
      }`);

    function texture(unit, source, w, h) {
      const id = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D,id);
      for (const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      if (source) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      return id;
    }
    const cols = compact ? 352 : 512, rows = Math.round(cols/ratio);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    texture(0,photo);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    texture(1,depth);
    const field = texture(2,null,cols*2,rows*2);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,field,0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('No render target');
    gl.useProgram(resolve);
    ['photograph','sourceDepth','projected'].forEach((name, i) => gl.uniform1i(gl.getUniformLocation(resolve,name), i));
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,buildCloud(cols,rows),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const eye = gl.getUniformLocation(points,'camera');
    const ray = gl.getUniformLocation(resolve,'camera');
    gl.disable(gl.DITHER);
    gl.clearColor(0,0,0,0);

    return function draw(x, y) {
      const dx = x*.045, dy = -y*.039;
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
      gl.viewport(0,0,cols*2,rows*2);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(points);
      gl.uniform2f(eye,dx,dy);
      gl.enable(gl.BLEND);
      gl.drawArrays(gl.POINTS,0,cols*rows);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.useProgram(resolve);
      gl.uniform2f(ray,dx,dy);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }

  // Calibrate in the position the recipient is already holding the phone.
  // Using the camera normal avoids the jumps in Euler angles near vertical.
  function axes(event) {
    const rad = Math.PI/180;
    const a = (event.alpha || 0)*rad, b = event.beta*rad, g = event.gamma*rad;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const cg = Math.cos(g), sg = Math.sin(g);
    return {
      right:[ca*cg-sa*sb*sg, sa*cg+ca*sb*sg, -cb*sg],
      up:[-sa*cb, ca*cb, sb],
      normal:[ca*sg+sa*sb*cg, sa*sg-ca*sb*cg, cb*cg]
    };
  }
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const limit = n => Math.min(1,Math.max(-1,n));

  window.createSpatialView = function(photo,canvas,button,notice) {
    const coarse = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
    const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    const orientation = window.DeviceOrientationEvent;
    let ask = coarse && window.isSecureContext && typeof orientation?.requestPermission === 'function';
    let denied = false, enabled = !motionPreference.matches, firstLook = true;
    let mouse, requesting = false, width, rotation, active = false, ref, drag, draw, pending, failed = false;
    let x = 0, y = 0, aimX = 0, aimY = 0, frame = 0, last = 0;
    function label() {
      const text = ask && enabled ? words.allow : (enabled ? words.on : words.off);
      button.querySelector('span').textContent = text;
      button.title = ask && enabled ? words.permission : enabled ? words.disable : words.enable;
      button.setAttribute('aria-pressed',String(enabled && !ask));
    }
    function render(now) {
      frame = 0;
      if (!active || !enabled || document.hidden) return;
      const elapsed = now-last;
      const smooth = 1-Math.exp(-(elapsed > 90 ? 16 : elapsed)/85);
      last = now;
      x += (aimX-x)*smooth;
      y += (aimY-y)*smooth;
      const more = Math.abs(x-aimX)+Math.abs(y-aimY) > .002;
      if (!more) { x = aimX; y = aimY; }
      if (draw) {
        draw(x,y);
        canvas.classList.add('ready');
      }
      if (more) frame = requestAnimationFrame(render);
    }
    function schedule() {
      if (!frame && active && enabled) frame = requestAnimationFrame(render);
    }
    function aim(dx,dy) {
      const u = limit(rotation ? dy : dx), v = limit(rotation ? -dx : dy);
      if (Math.abs(u-aimX)+Math.abs(v-aimY)<.006 && (u || v)) return;
      aimX=u; aimY=v;
      schedule();
    }
    function resize(w,angle) {
      rotation=angle;
      width=Math.min(Math.round(w * devicePixelRatio), coarse ? 1440 : 1920);
      if (!draw?.fixedSize && canvas.width !== width) {
        canvas.width=width;
        canvas.height=Math.round(width/ratio);
      }
      ref=null;
      aim(0,0);
    }
    function prepare() {
      if (draw || pending || failed) return;
      pending = Promise.all([photo.decode(),depth.decode()]).then(() => {
        draw = renderer(canvas,photo,coarse);
      }).catch(() => {
        failed=true;
        button.hidden=true;
        photo.classList.remove('overscan');
      }).finally(() => {
        pending=null;
        schedule();
      });
    }
    function tilt(e) {
      if (!active || !enabled || drag || document.hidden ||
          !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
      const basis = axes(e);
      if (!ref) ref=basis;
      const a = (screen.orientation?.angle ?? window.orientation ?? 0)*Math.PI/180;
      const u = dot(basis.normal,ref.right), v = -dot(basis.normal,ref.up);
      const c = Math.cos(a), s = Math.sin(a);
      aim((u*c-v*s)*4.5, (v*c+u*s)*4.5);
    }
    function update() {
      label();
      photo.classList.toggle('overscan', enabled && !failed);
      ref=null;
      window.removeEventListener('deviceorientation',tilt);
      if (active && enabled) {
        prepare();
        if (coarse && orientation && !ask && !denied && isSecureContext)
          window.addEventListener('deviceorientation',tilt);
        schedule();
      } else {
        canvas.classList.remove('ready');
        photo.style.transform='';
        cancelAnimationFrame(frame);
        frame=0; x=y=aimX=aimY=0;
        drag=null;
      }
    }
    // Request during the opening gesture, before the animation consumes activation.
    async function requestTilt() {
      if (!ask || requesting || !enabled) return;
      requesting = true;
      try {
        denied = await orientation.requestPermission() !== 'granted';
        ask = false;
      } catch (error) {
        // A browser may require a direct tap instead of a swipe.
        if (error.name !== 'NotAllowedError') { denied=true; ask=false; }
      } finally {
        requesting = false;
        update();
        if (active) notice(ask ? words.hint : denied ? words.drag : words.tilt);
      }
    }
    button.addEventListener('click', () => {
      if (ask && !enabled) { enabled=true; requestTilt(); return; }
      enabled=!enabled;
      update();
    });
    function followMouse() {
      if (!mouse || !active || !enabled) return;
      const rect = photo.getBoundingClientRect();
      const dx = mouse.x - rect.left - rect.width/2;
      const dy = mouse.y - rect.top - rect.height/2;
      aim(Math.tanh(dx*3.6/rect.width), Math.tanh(dy*3.6/rect.height));
    }
    function canMove(e) {
      return active && enabled && e.isPrimary && !e.target.closest?.('button,a');
    }
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') {
        mouse={x:e.clientX,y:e.clientY};
        followMouse();
      } else if (canMove(e) && drag && drag.id === e.pointerId) {
        const sensitivity = Math.min(innerWidth,innerHeight)*.26;
        aim((e.clientX-drag.x)/sensitivity, (e.clientY-drag.y)/sensitivity);
      }
    });
    window.addEventListener('pointerdown', e => {
      if (canMove(e) && e.pointerType !== 'mouse') drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    });
    function release(e) {
      if (drag?.id !== e.pointerId) return;
      drag=null; ref=null; aim(0,0);
    }
    window.addEventListener('pointerup',release);
    window.addEventListener('pointercancel',release);
    window.addEventListener('keydown', e => {
      if (!active || !enabled || e.altKey || e.ctrlKey || e.metaKey) return;
      const step = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if (!step && e.key !== 'Home') return;
      e.preventDefault();
      if (!step) return aim(0,0);
      const u = rotation ? -aimY : aimX, v = rotation ? aimX : aimY;
      aim(u+step[0]*.28,v+step[1]*.28);
    });
    document.documentElement.addEventListener('pointerleave',()=>{ mouse=null; aim(0,0); });
    document.addEventListener('visibilitychange',() => { ref=null; aim(0,0); });
    motionPreference.addEventListener('change',()=>{ enabled=!motionPreference.matches; update(); });
    canvas.addEventListener('webglcontextlost',event => {
      event.preventDefault();
      canvas.classList.remove('ready');
      draw=null; failed=true;
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      failed=false;
      photo.style.transform='';
      if (active && enabled) prepare();
    });
    label();
    return {
      resize,
      async choose(on) {
        enabled = on;
        firstLook = false;
        if (on) {
          const permission = requestTilt();
          prepare();
          await permission;
        }
        update();
      },
      enter() {
        active=true;
        update();
        followMouse();
        if (enabled && !requesting && firstLook && coarse && innerHeight > innerWidth) {
          notice(ask ? words.hint : orientation && !denied ? words.tilt : words.drag);
          firstLook=false;
        }
      },
      leave() { active=false; update(); }
    };
  };
})();
