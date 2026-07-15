/* ════════════════════════════════════════════════════════
   LENK — scroll'a bağlı 6 sahneli 3D parçacık kurgusu
   000 Enerji çekirdeği → 001 Danışmanlık ağı → 002 Proje ızgarası
   → 003 Akıllı bina → 004 Süreç helezonu → 005 İletişim halkası
   ════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var canvas = document.getElementById('scene');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ─── Temel sahne ─── */
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 6.4);

  var world = new THREE.Group();
  scene.add(world);

  /* ─── Parçacık sayıları ─── */
  var N = 6000;          // toplam parçacık
  var AM = 1200;         // mavi (enerjili) parçacık: 0..AM-1
  var STATES = 6;

  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var gauss = function () {
    return (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2;
  };

  /* ════════ HEDEF ŞEKİLLER ════════ */
  var targets = [];
  for (var s = 0; s < STATES; s++) targets.push(new Float32Array(N * 3));

  function set(arr, i, x, y, z) { arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z; }

  /* 000 · ENERJİ ÇEKİRDEĞİ — küresel kabuk + amber çekirdek */
  (function () {
    var a = targets[0];
    for (var i = 0; i < N; i++) {
      if (i < AM) {                              // çekirdek
        var r0 = Math.abs(gauss()) * 0.75;
        var u0 = Math.random() * Math.PI * 2, v0 = Math.acos(rnd(-1, 1));
        set(a, i, r0 * Math.sin(v0) * Math.cos(u0), r0 * Math.cos(v0), r0 * Math.sin(v0) * Math.sin(u0));
      } else {                                   // kabuk + toz
        var far = Math.random() < 0.12;
        var r = far ? rnd(2.9, 4.4) : 2.25 + gauss() * 0.42;
        var u = Math.random() * Math.PI * 2, v = Math.acos(rnd(-1, 1));
        set(a, i, r * Math.sin(v) * Math.cos(u), r * Math.cos(v), r * Math.sin(v) * Math.sin(u));
      }
    }
  })();

  /* 002 · PROJE IZGARASI — teknik plan düzlemi + yükselen yapı */
  (function () {
    var a = targets[2];
    var tilt = -0.62;                            // düzlemi kameraya doğru yatır
    var ct = Math.cos(tilt), st = Math.sin(tilt);
    function put(i, x, y, z) {                   // X ekseni etrafında döndürerek yerleştir
      set(a, i, x, y * ct - z * st, y * st + z * ct);
    }
    // yapı (trafo binası) kenarları — amber
    var W = 1.5, H = 1.1, D = 1.0;
    var edges = [
      [-W,0,-D,  W,0,-D], [ W,0,-D,  W,0, D], [ W,0, D, -W,0, D], [-W,0, D, -W,0,-D],
      [-W,H,-D,  W,H,-D], [ W,H,-D,  W,H, D], [ W,H, D, -W,H, D], [-W,H, D, -W,H,-D],
      [-W,0,-D, -W,H,-D], [ W,0,-D,  W,H,-D], [ W,0, D,  W,H, D], [-W,0, D, -W,H, D]
    ];
    for (var i = 0; i < AM; i++) {
      var e = edges[i % edges.length], t = Math.random();
      put(i, e[0] + (e[3] - e[0]) * t + gauss() * 0.02,
             e[1] + (e[4] - e[1]) * t + gauss() * 0.02,
             e[2] + (e[5] - e[2]) * t + gauss() * 0.02);
    }
    // zemin ızgarası — karbon
    var EXT = 4.2, LINES = 9;
    for (var j = AM; j < N; j++) {
      var alongX = Math.random() < 0.5;
      var li = Math.floor(rnd(0, LINES)) - (LINES - 1) / 2;
      var lp = li * (EXT * 2 / (LINES - 1));
      var tt = rnd(-EXT, EXT);
      if (alongX) put(j, tt, gauss() * 0.03, lp);
      else        put(j, lp, gauss() * 0.03, tt);
    }
  })();

  /* 001 · DANIŞMANLIK AĞI — düğümler + kümeler */
  var netNodes = [];
  (function () {
    var a = targets[1];
    var K = 14, tries = 0;
    while (netNodes.length < K && tries++ < 4000) {
      var p = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1));
      if (p.length() > 1) continue;
      p.multiplyScalar(2.3);
      var ok = true;
      for (var q = 0; q < netNodes.length; q++)
        if (netNodes[q].distanceTo(p) < 1.15) { ok = false; break; }
      if (ok) netNodes.push(p);
    }
    for (var i = 0; i < N; i++) {
      var node = netNodes[i % netNodes.length];
      var spread = i < AM ? 0.09 : 0.42;         // amber = düğüm çekirdeği
      set(a, i, node.x + gauss() * spread, node.y + gauss() * spread, node.z + gauss() * spread);
    }
  })();

  /* 003 · AKILLI BİNA — kat düzlemleri + veri kolonları */
  (function () {
    var a = targets[3];
    var FLOORS = 7, Wb = 1.35, Db = 1.0, Hb = 4.6;
    var cols = [[-Wb, -Db], [Wb, -Db], [Wb, Db], [-Wb, Db], [0, 0]];
    for (var i = 0; i < AM; i++) {               // mavi: veri kolonları
      var c2 = cols[i % cols.length];
      set(a, i, c2[0] + gauss() * 0.05, rnd(-Hb / 2, Hb / 2), c2[1] + gauss() * 0.05);
    }
    for (var j = AM; j < N; j++) {               // karbon: kat plakaları
      var fl = Math.floor(rnd(0, FLOORS));
      var y = -Hb / 2 + fl * (Hb / (FLOORS - 1));
      set(a, j, rnd(-Wb, Wb), y + gauss() * 0.02, rnd(-Db, Db));
    }
  })();

  /* 004 · SÜREÇ HELEZONU — çift sarmal + merkez ışın */
  (function () {
    var a = targets[4];
    for (var i = 0; i < N; i++) {
      if (i < AM) {                              // merkez enerji ışını
        var y0 = rnd(-2.5, 2.5);
        set(a, i, gauss() * 0.12, y0, gauss() * 0.12);
      } else {
        var t = Math.random();
        var strand = Math.random() < 0.5 ? 0 : Math.PI;
        var ang = t * Math.PI * 4 + strand;
        var y = (t - 0.5) * 5;
        var r = 1.15 + gauss() * 0.14;
        set(a, i, Math.cos(ang) * r + gauss() * 0.05, y, Math.sin(ang) * r + gauss() * 0.05);
      }
    }
  })();

  /* 005 · İLETİŞİM HALKASI — kameraya bakan torus */
  (function () {
    var a = targets[5];
    for (var i = 0; i < N; i++) {
      var u = Math.random() * Math.PI * 2;
      var minor = i < AM ? 0.06 : 0.26;
      var v = Math.random() * Math.PI * 2;
      var R = 1.95 + Math.cos(v) * minor * (i < AM ? 0.4 : 1);
      set(a, i, Math.cos(u) * R, Math.sin(u) * R, Math.sin(v) * minor + gauss() * 0.04);
    }
  })();

  /* ════════ PARÇACIK MATERYALİ ════════ */
  var positions = new Float32Array(targets[0]);   // başlangıç: çekirdek
  var colors = new Float32Array(N * 3);
  var sizes = new Float32Array(N);
  var stagger = new Float32Array(N);
  var phase = new Float32Array(N);

  var cInk = new THREE.Color(0x15181a);
  var cInk2 = new THREE.Color(0x3d4449);
  var cAccent = new THREE.Color(0x2f66d6);
  var cAccent2 = new THREE.Color(0x8fb4ff);

  for (var i = 0; i < N; i++) {
    var c;
    if (i < AM) c = cAccent.clone().lerp(cAccent2, Math.random());
    else        c = cInk.clone().lerp(cInk2, Math.random() * 0.8);
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    sizes[i] = i < AM ? rnd(9, 22) : rnd(5, 13);
    stagger[i] = Math.random();
    phase[i] = Math.random() * Math.PI * 2;
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  var mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uPR: { value: Math.min(window.devicePixelRatio || 1, 2) } },
    vertexShader: [
      'attribute vec3 aColor;',
      'attribute float aSize;',
      'varying vec3 vColor;',
      'uniform float uPR;',
      'void main() {',
      '  vColor = aColor;',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  gl_PointSize = aSize * uPR * (2.6 / -mv.z);',
      '  gl_Position = projectionMatrix * mv;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'varying vec3 vColor;',
      'void main() {',
      '  vec2 uv = gl_PointCoord - 0.5;',
      '  float d = length(uv);',
      '  float a = smoothstep(0.5, 0.12, d);',
      '  if (a < 0.02) discard;',
      '  gl_FragColor = vec4(vColor, a * 0.92);',
      '}'
    ].join('\n')
  });

  var points = new THREE.Points(geo, mat);
  world.add(points);

  /* ════════ ARK / ŞİMŞEK ÇİZGİLERİ (sahne 000) ════════ */
  var boltGeo = new THREE.BufferGeometry();
  (function () {
    var segs = [];
    for (var b = 0; b < 14; b++) {
      var dir = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
      var prev = dir.clone().multiplyScalar(0.3);
      var steps = 6;
      for (var st = 1; st <= steps; st++) {
        var nx = dir.clone().multiplyScalar(0.3 + (st / steps) * rnd(1.6, 2.3));
        nx.x += gauss() * 0.22; nx.y += gauss() * 0.22; nx.z += gauss() * 0.22;
        segs.push(prev.x, prev.y, prev.z, nx.x, nx.y, nx.z);
        prev = nx;
      }
    }
    boltGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segs), 3));
  })();
  var boltMat = new THREE.LineBasicMaterial({ color: 0x4d84f0, transparent: true, opacity: 0 });
  world.add(new THREE.LineSegments(boltGeo, boltMat));

  /* ════════ AĞ BAĞLANTI ÇİZGİLERİ (sahne 002) ════════ */
  var netGeo = new THREE.BufferGeometry();
  (function () {
    var segs = [];
    for (var a2 = 0; a2 < netNodes.length; a2++)
      for (var b2 = a2 + 1; b2 < netNodes.length; b2++)
        if (netNodes[a2].distanceTo(netNodes[b2]) < 2.3)
          segs.push(netNodes[a2].x, netNodes[a2].y, netNodes[a2].z,
                    netNodes[b2].x, netNodes[b2].y, netNodes[b2].z);
    netGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segs), 3));
  })();
  var netMat = new THREE.LineBasicMaterial({ color: 0x22262a, transparent: true, opacity: 0 });
  world.add(new THREE.LineSegments(netGeo, netMat));

  /* ════════ MERKEZ IŞIMA (sprite) ════════ */
  function glowTexture(inner, outer) {
    var cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    var g = cv.getContext('2d');
    var gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, inner);
    gr.addColorStop(0.35, outer);
    gr.addColorStop(1, 'rgba(60,110,220,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(cv);
  }
  var glowBig = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture('rgba(170,200,255,0.85)', 'rgba(47,102,214,0.28)'),
    transparent: true, depthWrite: false
  }));
  glowBig.scale.set(5.4, 5.4, 1);
  world.add(glowBig);
  var glowHot = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture('rgba(245,250,255,0.95)', 'rgba(110,150,232,0.5)'),
    transparent: true, depthWrite: false
  }));
  glowHot.scale.set(1.6, 1.6, 1);
  world.add(glowHot);

  /* ════════ SCROLL / DURUM ════════ */
  var pTarget = 0, pCur = 0;
  function onScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    pTarget = max > 0 ? (window.scrollY / max) * (STATES - 1) : 0;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var mouseX = 0, mouseY = 0;
  window.addEventListener('mousemove', function (e) {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  function bell(s) { return Math.max(0, 1 - Math.abs(pCur - s) * 1.7); }
  function smooth(t) { return t * t * (3 - 2 * t); }

  /* durum başına kamera z / ışıma gücü */
  var camZ  = [6.4, 6.6, 7.6, 7.4, 7.8, 6.2];
  var glowA = [1.0, 0.4, 0.18, 0.3, 0.65, 0.5];

  var clock = new THREE.Clock();

  function tick() {
    var t = clock.getElapsedTime();
    pCur += (pTarget - pCur) * 0.065;
    var idx = Math.min(Math.floor(pCur), STATES - 2);
    var f = Math.min(Math.max(pCur - idx, 0), 1);
    var A = targets[idx], B = targets[idx + 1];

    var pos = geo.attributes.position.array;
    var wob = reduced ? 0 : 1;
    for (var i = 0; i < N; i++) {
      var tt = smooth(Math.min(Math.max(f * 1.45 - stagger[i] * 0.45, 0), 1));
      var i3 = i * 3;
      var w = Math.sin(t * 1.4 + phase[i]) * 0.045 * wob;
      pos[i3]     = A[i3]     + (B[i3]     - A[i3])     * tt + w;
      pos[i3 + 1] = A[i3 + 1] + (B[i3 + 1] - A[i3 + 1]) * tt + Math.cos(t * 1.1 + phase[i]) * 0.045 * wob;
      pos[i3 + 2] = A[i3 + 2] + (B[i3 + 2] - A[i3 + 2]) * tt + w;
    }
    geo.attributes.position.needsUpdate = true;

    /* dünya dönüşü: zaman + scroll'la yolculuk hissi */
    world.rotation.y = t * (reduced ? 0 : 0.07) + pCur * 1.25;
    world.rotation.x = Math.sin(pCur * 0.9) * 0.12;

    /* kamera */
    var cz = camZ[idx] + (camZ[Math.min(idx + 1, STATES - 1)] - camZ[idx]) * smooth(f);
    camera.position.z += (cz - camera.position.z) * 0.05;
    camera.position.x += (mouseX * 0.45 - camera.position.x) * 0.04;
    camera.position.y += (-mouseY * 0.35 - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);

    /* ışıma */
    var ga = glowA[idx] + (glowA[Math.min(idx + 1, STATES - 1)] - glowA[idx]) * smooth(f);
    var pulse = reduced ? 1 : (0.9 + Math.sin(t * 2.3) * 0.1);
    glowBig.material.opacity = ga * 0.75 * pulse;
    glowHot.material.opacity = ga * 0.95 * pulse;
    glowHot.scale.setScalar(1.6 * pulse);

    /* arklar: sadece çekirdek sahnesinde, titreşerek */
    var flick = reduced ? 0.5 : (Math.random() < 0.08 ? 1 : 0.28 + 0.2 * Math.sin(t * 17));
    boltMat.opacity = bell(0) * 0.55 * flick;

    /* ağ çizgileri: danışmanlık sahnesinde */
    netMat.opacity = bell(1) * 0.32;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  tick();

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /* ════════ UI: sayaç, noktalar, reveal, istatistik ════════ */
  var secNow = document.getElementById('secNow');
  var dotEls = document.querySelectorAll('.dots a');
  var panels = document.querySelectorAll('.panel');
  var counted = false;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      var i2 = en.target.getAttribute('data-i');
      secNow.textContent = '00' + i2;
      dotEls.forEach(function (d) { d.classList.toggle('on', d.getAttribute('data-i') === i2); });
      if (i2 === '2' && !counted) { counted = true; runCounters(); }
    });
  }, { threshold: 0.45 });
  panels.forEach(function (p2) { io.observe(p2); });

  function runCounters() {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var end = parseInt(el.getAttribute('data-count'), 10);
      var suf = el.getAttribute('data-suffix') || '';
      var t0 = performance.now(), dur = 1600;
      (function step(now) {
        var k = Math.min((now - t0) / dur, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suf;
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    });
  }

  /* ════════ LOADER ════════ */
  var loader = document.getElementById('loader');
  var bar = document.getElementById('loaderBar');
  var pct = document.getElementById('loaderPct');
  var lp = 0;
  var li = setInterval(function () {
    lp = Math.min(lp + rnd(9, 22), 100);
    bar.style.width = lp + '%';
    pct.textContent = ('00' + Math.round(lp)).slice(-3);
    if (lp >= 100) {
      clearInterval(li);
      setTimeout(function () {
        loader.classList.add('done');
        document.getElementById('hero').classList.add('in');
      }, 350);
    }
  }, 130);

})();
