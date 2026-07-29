/* LINCE — íris em WebGL (única cena 3D/GL da página, DESIGN.md §7.5).
   · escrita à mão, sem biblioteca
   · pausa o rAF quando fora da viewport
   · desligada em <1024px e em prefers-reduced-motion (fallback CSS assume)
   · em falha de contexto, remove o canvas e deixa o gradiente de fallback */

(function () {
  'use strict';

  var canvas = document.querySelector('[data-iris]');
  if (!canvas) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 1023px)').matches;

  function bail() { canvas.remove(); }
  if (small) return bail();

  var gl = canvas.getContext('webgl', {
    alpha: true, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: false, powerPreference: 'high-performance'
  });
  if (!gl) return bail();

  var VERT = [
    'attribute vec2 p;',
    'void main(){ gl_Position = vec4(p, 0.0, 1.0); }'
  ].join('\n');

  var FRAG = [
    'precision highp float;',
    'uniform vec2  uRes;',
    'uniform float uTime;',
    'uniform vec2  uMouse;',

    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }',

    'float noise(vec2 p){',
    '  vec2 i = floor(p), f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),',
    '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
    '}',

    'float fbm(vec2 p){',
    '  float v = 0.0, a = 0.5;',
    '  for(int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.02; a *= 0.5; }',
    '  return v;',
    '}',

    'void main(){',
    '  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;',

    /* a íris vive à direita do hero e reage suavemente ao ponteiro */
    '  vec2 c = vec2(0.40, 0.02) + uMouse * 0.040;',
    '  vec2 q = uv - c;',
    '  float r = length(q) * 1.62;',
    '  float a = atan(q.y, q.x);',

    '  float t = uTime * 0.10;',

    /* fibras radiais da íris */
    '  float fib = fbm(vec2(a * 7.5, r * 9.0 - t * 1.4)) ;',
    '  fib += 0.42 * fbm(vec2(a * 19.0, r * 16.0 + t * 0.7));',
    '  fib = pow(clamp(fib, 0.0, 1.4), 1.7);',

    /* respiração da pupila */
    '  float breathe = 0.128 + 0.016 * sin(uTime * 0.55) + 0.010 * sin(uTime * 0.23);',
    '  float pupil  = smoothstep(breathe, breathe + 0.045, r);',
    '  float irisIn = smoothstep(0.44, 0.30, r);',
    '  float limbal = smoothstep(0.455, 0.395, r) * smoothstep(0.335, 0.425, r);',

    /* paleta da marca */
    '  vec3 deep  = vec3(0.024, 0.086, 0.074);',
    '  vec3 brand = vec3(0.125, 0.667, 0.561);',
    '  vec3 lite  = vec3(0.247, 0.831, 0.690);',
    '  vec3 sand  = vec3(0.976, 0.902, 0.741);',

    '  vec3 col = deep;',
    '  col = mix(col, brand, irisIn * (0.30 + 0.62 * fib));',
    '  col = mix(col, lite,  irisIn * pow(fib, 2.6) * 0.72);',
    '  col = mix(col, sand,  irisIn * smoothstep(0.30, 0.10, r) * pow(fib, 3.4) * 0.30);',
    '  col *= pupil;',                              /* pupila escura */
    '  col += vec3(0.055, 0.32, 0.27) * limbal * 0.9;', /* anel limbal */

    /* brilho especular fixo, como a luz da lâmpada de fenda */
    '  vec2 sp = q - vec2(-0.046, 0.051);',
    '  col += vec3(0.72, 0.94, 0.90) * smoothstep(0.034, 0.0, length(sp)) * 0.42;',
    '  vec2 sp2 = q - vec2(0.062, -0.034);',
    '  col += vec3(0.30, 0.55, 0.52) * smoothstep(0.019, 0.0, length(sp2)) * 0.30;',

    /* halo externo + campo ambiente */
    '  col += brand * 0.085 * smoothstep(0.95, 0.40, r);',
    '  float amb = fbm(uv * 1.9 + vec2(t * 0.4, -t * 0.25));',
    '  col += vec3(0.020, 0.075, 0.065) * amb;',

    /* vinheta e recorte suave */
    '  col *= 1.0 - smoothstep(0.55, 1.25, length(uv));',
    '  float alpha = clamp(max(max(col.r, col.g), col.b) * 2.4, 0.0, 1.0);',
    '  gl_FragColor = vec4(col, alpha);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('[iris]', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  var vs = compile(gl.VERTEX_SHADER, VERT);
  var fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return bail();

  var prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('[iris]', gl.getProgramInfoLog(prog)); return bail(); }
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  var uRes = gl.getUniformLocation(prog, 'uRes');
  var uTime = gl.getUniformLocation(prog, 'uTime');
  var uMouse = gl.getUniformLocation(prog, 'uMouse');

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  function resize() {
    var w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    var h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(uRes, canvas.width, canvas.height);
  }
  window.addEventListener('resize', resize, { passive: true });
  resize();

  var mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', function (e) {
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = -((e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });

  gl.uniform2f(uMouse, 0, 0);

  function draw(t) {
    gl.uniform1f(uTime, t);
    gl.uniform2f(uMouse, mx, my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* movimento reduzido: um único quadro estático */
  if (reduce) { resize(); draw(2.0); return; }

  var visible = true;
  var raf = 0;
  var t0 = performance.now();

  function loop(now) {
    raf = 0;
    mx += (tx - mx) * 0.045;
    my += (ty - my) * 0.045;
    resize();
    draw((now - t0) / 1000);
    if (visible) raf = requestAnimationFrame(loop);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
      if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0 }).observe(canvas);
  }

  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); if (raf) cancelAnimationFrame(raf); bail(); });

  raf = requestAnimationFrame(loop);
})();
