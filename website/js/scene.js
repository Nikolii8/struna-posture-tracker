/*
 * The STRUNA 3D scene, with no external libraries.
 *
 * The seven logo elements are described by signed distance functions
 * and drawn by raymarching in a fragment shader. This lets them merge,
 * bend like a spine and turn into components.
 *
 * Units: 1 = 50 pixels of logo.png; the origin is point (55, 128) in the logo.
 */
(function () {
  'use strict';

  // ---------- Logo elements: x, y, half width, half height, half depth (px) ----------
  const LOGO = [
    [52, 9, 9, 9, 9],
    [69.5, 41, 17, 15, 16],
    [70, 84.5, 31.5, 14, 20],
    [55.5, 129.5, 46.5, 16, 22],
    [30.5, 174.5, 30.5, 14.5, 20],
    [29, 214.5, 17, 15, 16],
    [52, 247, 9, 9, 9]
  ].map(([x, y, w, h, d]) => ({ x: (x - 55) / 50, y: (128 - y) / 50, w: w / 50, h: h / 50, d: d / 50 }));
  const NECKS = [[76, 2, 3], [35, 3, 4]].map(([x, a, b]) => ({ x: (x - 55) / 50, a, b }));

  // Exploded components: half width, half height, half depth, corner radius, edge radius, chip on top
  const PARTS = [
    [.56, .05, .46, .08, .03, .2],
    [1.35, .04, .2, .2, .03, 0],
    [.88, .06, .62, .1, .04, .3],
    [.46, .09, .38, .04, .03, 0],
    [.4, .13, .4, .4, .05, 0],
    [.95, .17, .6, .14, .1, 0],
    [.56, .05, .46, .08, .03, .2]
  ];

  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `
  precision highp float;
  uniform vec2 uCenter; uniform float uScale; uniform mat3 uRot;
  uniform vec4 uP[7]; uniform vec4 uH[7]; uniform vec4 uE[7];
  uniform vec4 uN[4]; uniform vec4 uC[7]; uniform float uK; uniform vec2 uZ;
  const float D = 14.;

  float slab(vec3 p, vec3 h, float rc, float re){
    vec2 q = abs(p.xz) - h.xz + rc;
    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - rc;
    vec2 w = vec2(d + re, abs(p.y) - h.y + re);
    return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - re;
  }
  float cap(vec3 p, vec4 a, vec4 b){
    vec3 pa = p - a.xyz, ba = b.xyz - a.xyz;
    return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0., 1.)) - a.w;
  }
  float smin(float a, float b, float k){
    float h = max(k - abs(a - b), 0.) / k;
    return min(a, b) - h * h * k * .25;
  }
  // c: cosine, sine and bounding sphere radius, precomputed in JS
  vec3 local(vec3 p, vec4 P, vec4 c){
    p -= P.xyz;
    return vec3(c.x * p.x + c.y * p.y, -c.y * p.x + c.x * p.y, p.z);
  }
  float bead(vec3 p, vec4 P, vec4 H, vec4 E, vec4 C){
    float far = length(p - P.xyz) - C.z;
    if (far > .25) return far;              // far away: the rough bound is enough
    vec3 q = local(p, P, C);
    float d = slab(q, H.xyz, H.w, E.x);
    if (E.y > .01) d = min(d, slab(q - vec3(0., H.y + E.y * .22, 0.), vec3(E.y, E.y * .25, E.y), .03, .02));
    return d;
  }
  float map(vec3 p){
    float d = 1e3;
    for (int i = 0; i < 7; i++) d = smin(d, bead(p, uP[i], uH[i], uE[i], uC[i]), uK);
    if (uN[0].w > .004) {
      d = smin(d, cap(p, uN[0], uN[1]), .2);
      d = smin(d, cap(p, uN[2], uN[3]), .2);
    }
    return d;
  }
  // The logo.png gradient, by height in the logo
  vec3 ramp(float y){
    vec3 c = mix(vec3(.024,.200,.173), vec3(.110,.247,.220), smoothstep(62., 82., y));
    c = mix(c, vec3(.302,.439,.424), smoothstep(80., 121., y));
    c = mix(c, vec3(.667,.624,.600), smoothstep(121., 145., y));
    return mix(c, vec3(.976,.757,.698), smoothstep(143., 172., y));
  }
  void main(){
    vec2 s = (gl_FragCoord.xy - uCenter) / uScale;
    vec3 ro = uRot * vec3(0., 0., D);
    vec3 rd = normalize(uRot * vec3(s, -D));
    float t = D - uZ.y, tEdge = t, px = .75 / uScale, edge = 1e3, d; bool hit = false;
    for (int i = 0; i < 56; i++) {
      d = map(ro + rd * t);
      if (d < .0015) { hit = true; break; }
      if (d < edge) { edge = d; tEdge = t; }
      t += d * .94;
      if (t > D - uZ.x) break;
    }
    float a = hit ? 1. : 1. - smoothstep(0., px * 1.6, edge);
    if (a < .01) { gl_FragColor = vec4(0.); return; }
    vec3 p = ro + rd * (hit ? t : tEdge);
    vec2 e = vec2(1., -1.) * .003;
    vec3 n = normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
    float ao = clamp(.5 + map(p + n * .22) / .44, 0., 1.);

    float sum = 0., fade = 0.; vec3 col = vec3(0.);
    for (int i = 0; i < 7; i++) {
      vec3 q = local(p, uP[i], uC[i]);
      float w = exp(-26. * max(bead(p, uP[i], uH[i], uE[i], uC[i]), 0.)) + 1e-5;
      col += w * ramp(uE[i].w - q.y * 50.); fade += w * uE[i].z; sum += w;
    }
    col /= sum; fade /= sum;

    vec3 N = n * uRot;                       // normal in camera space
    float key = max(dot(N, normalize(vec3(-.45, .75, .6))), 0.);
    float hemi = .5 + .5 * N.y;
    float fres = pow(1. - max(N.z, 0.), 3.);
    vec3 r = reflect(vec3(0., 0., -1.), N);
    float box = smoothstep(.62, .78, r.y) * smoothstep(.95, .6, abs(r.x + .15));   // softbox reflection
    vec3 c = col * (.6 + .27 * hemi + .24 * key) * mix(.72, 1., ao);
    float gloss = smoothstep(0., .14, uK);   // flat components are matte
    c += box * .2 * gloss + pow(max(dot(r, normalize(vec3(-.4, .7, .6))), 0.), 40.) * .28 * gloss;
    c = mix(c, mix(col, vec3(1.), .55), fres * .5);
    c = mix(c, vec3(.93, .955, .945) * (.86 + .14 * hemi + .06 * key), fade);
    gl_FragColor = vec4(min(c, 1.) * a, a);
  }`;

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

  // ---------- Bending: tilt of the spine at height y ----------
  const theta = (y, bend) => bend * (-.16 + 1.12 * Math.pow(clamp((y + 2.4) / 4.8), 1.5));
  function chain(bend) {
    const pts = []; let x = 0, yy = -2.4; const step = .08;
    for (let y = -2.4; y <= 2.41; y += step) {
      const a = theta(y, bend);
      pts.push([x, yy, a]); x += Math.sin(a) * step; yy += Math.cos(a) * step;
    }
    return (ox, y) => {
      const f = clamp((y + 2.4) / step, 0, pts.length - 1.001), i = f | 0, k = f - i;
      const a = lerp(pts[i][2], pts[i + 1][2], k);
      const over = y > 2.4 ? y - 2.4 : y < -2.4 ? y + 2.4 : 0;
      return {
        x: lerp(pts[i][0], pts[i + 1][0], k) + Math.cos(a) * ox + Math.sin(a) * over,
        y: lerp(pts[i][1], pts[i + 1][1], k) - Math.sin(a) * ox + Math.cos(a) * over, a
      };
    };
  }

  function Scene(glCanvas, lineCanvas, reduced) {
    const ctx = lineCanvas.getContext('2d');
    const gl = glCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    let U = null, W = 1, H = 1, quality = Math.min(devicePixelRatio || 1, 1.5), slow = 0, frames = 0;
    this.ok = false;

    if (gl) {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const a = gl.getAttribLocation(prog, 'a');
        gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        const names = ['uCenter', 'uScale', 'uRot', 'uP', 'uH', 'uE', 'uN', 'uC', 'uK', 'uZ'], loc = {};
        names.forEach(n => { loc[n] = gl.getUniformLocation(prog, n); });
        U = loc; this.ok = true;
      } else console.warn('STRUNA: the shader failed to compile', gl.getProgramInfoLog(prog));
    }

    const P = new Float32Array(28), Hh = new Float32Array(28), E = new Float32Array(28), N = new Float32Array(16), Cc = new Float32Array(28);

    this.resize = () => {
      W = lineCanvas.clientWidth; H = lineCanvas.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      lineCanvas.width = W * dpr; lineCanvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      glCanvas.width = Math.round(W * quality); glCanvas.height = Math.round(H * quality);
    };

    let pluck = 0;                                  // how strongly the string vibrates
    this.pluck = v => { if (!reduced) pluck = Math.min(1, pluck + v); };

    /*
     * s: cx, cy (fraction of the screen), k (pixels per unit), yaw, pitch, bend, ex (explode),
     *    sil (silhouette), sens, meas, vib, str (string reaching the screen edges), focus (0..6)
     */
    this.draw = (s, time, dt, intro) => {
      const cx = s.cx * W, cy = s.cy * H, k = s.k;
      const slim = 1 - .5 * s.sil, at = chain(s.bend), ex = smooth(s.ex);
      const shake = reduced ? 0 : s.vib;

      // Rotation matrix: yaw first, then pitch
      const sy = Math.sin(s.yaw), cyw = Math.cos(s.yaw), sp = Math.sin(s.pitch), cp = Math.cos(s.pitch);
      const R = [[cyw, 0, sy], [sp * sy, cp, -sp * cyw], [-cp * sy, sp, cp * cyw]];
      const project = (x, y, z = 0) => {
        const vx = R[0][0] * x + R[0][2] * z, vy = R[1][0] * x + R[1][1] * y + R[1][2] * z, vz = R[2][0] * x + R[2][1] * y + R[2][2] * z;
        const f = 14 / (14 - vz) * k;
        return [cx + vx * f, cy - vy * f];
      };

      const pos = [];
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < 7; i++) {
        const b = LOGO[i], c = PARTS[i], e = smooth((intro - i * .07) / .55);
        const q = at(b.x * slim, b.y);
        const near = ex * clamp(1 - Math.abs(i - s.focus));
        const spread = ex * clamp(i - s.focus, -1, 1) * -.22;
        const idle = reduced ? 0 : Math.sin(time * 1.1 + i * .8) * .025 * (1 - s.sil * .7);
        const jit = shake * Math.sin(time * 95 + i * 1.7) * .035;
        const grow = (1 + near * .16) * lerp(.001, 1, e);
        const x = lerp(q.x, near * .25, ex) + idle + jit;
        const y = lerp(q.y, (3 - i) * .8 + spread, ex) + (1 - e) * (3 - i) * 1.1;
        const z = near * .3;
        pos.push([x, y, z]);
        const ang = lerp(-q.a, 0, ex);
        P.set([x, y, z, ang], i * 4);
        const w = lerp(b.w * lerp(1, .62, s.sil * (b.w > .4 ? 1 : .25)), c[0], ex) * grow;
        const h = lerp(b.h, c[1], ex) * grow, d = lerp(b.d, c[2], ex) * grow;
        const rc = Math.min(lerp(b.d, c[3], ex) * grow, w, d);
        Hh.set([w, h, d, rc], i * 4);
        E.set([Math.min(lerp(b.h, c[4], ex) * grow, h, rc), smooth(ex * 2 - 1) * c[5] * grow, ex * .5 * (1 - near), 128 - b.y * 50], i * 4);
        const rad = Math.hypot(w, h + E[i * 4 + 1] * .5, d), vz = R[2][0] * x + R[2][1] * y + R[2][2] * z;
        Cc.set([Math.cos(ang), Math.sin(ang), rad, 0], i * 4);
        z0 = Math.min(z0, vz - rad); z1 = Math.max(z1, vz + rad);
        const m = rad * 1.12 + .05;
        [[-m, -m], [m, m]].forEach(([dx, dy]) => {
          const [px, py] = project(x, y, z);
          x0 = Math.min(x0, px + dx * k); x1 = Math.max(x1, px + dx * k); y0 = Math.min(y0, py + dy * k); y1 = Math.max(y1, py + dy * k);
        });
      }
      const neck = .105 * (1 - smooth(ex * 3)) * smooth((intro - .75) * 4);
      NECKS.forEach((n, j) => {
        const A = at(n.x * slim, LOGO[n.a].y), B = at(n.x * slim, LOGO[n.b].y);
        const ja = pos[n.a][0] - at(LOGO[n.a].x * slim, LOGO[n.a].y).x, jb = pos[n.b][0] - at(LOGO[n.b].x * slim, LOGO[n.b].y).x;
        N.set([A.x + ja, A.y, 0, neck, B.x + jb, B.y, 0, neck], j * 8);
      });

      if (this.ok) {
        const q = quality;
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
        gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        // Only shade the rectangle around the object
        const sx = Math.max(0, Math.floor(x0 * q)), sw = Math.min(glCanvas.width, Math.ceil(x1 * q)) - sx;
        const syy = Math.max(0, Math.floor((H - y1) * q)), shh = Math.min(glCanvas.height, Math.ceil((H - y0) * q)) - syy;
        if (sw > 0 && shh > 0) {
          gl.enable(gl.SCISSOR_TEST); gl.scissor(sx, syy, sw, shh);
          gl.uniform2f(U.uCenter, cx * q, (H - cy) * q); gl.uniform1f(U.uScale, k * q);
          gl.uniformMatrix3fv(U.uRot, false, [...R[0], ...R[1], ...R[2]]);
          gl.uniform4fv(U.uP, P); gl.uniform4fv(U.uH, Hh); gl.uniform4fv(U.uE, E); gl.uniform4fv(U.uN, N); gl.uniform4fv(U.uC, Cc);
          gl.uniform2f(U.uZ, z0 - .1, z1 + .1);
          gl.uniform1f(U.uK, lerp(.14, .01, smooth(ex * 3)));
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
        // Slower computer or phone: lower the resolution, not the smoothness
        if (++frames > 30 && dt < .1) {
          slow = slow * .93 + dt * .07;
          if (slow > .04 && quality > .55) { quality = Math.max(.55, quality * .82); frames = 0; slow = 0; this.resize(); }
        }
      }

      // ---------- 2D layer ----------
      ctx.clearRect(0, 0, W, H);
      const pt = (ox, y) => { const q = at(ox, y); return project(q.x, q.y); };

      if (s.sil > .01) { // human silhouette that bends with the spine
        const back = [[-.8, -3.4], [-.95, -2.5], [-.7, -1.3], [-.8, 0], [-.86, 1], [-.62, 1.9], [-.28, 2.45], [-.3, 2.8]];
        const front = [[.5, 2.75], [.42, 2.35], [.8, 1.75], [1.05, .9], [.98, -.2], [.92, -1.4], [1.02, -2.5], [1.1, -3.4]];
        const top = pt(0, 3.3)[1], bot = pt(0, -3.4)[1];
        const g = ctx.createLinearGradient(0, top, 0, bot);
        g.addColorStop(0, '#e3ece8'); g.addColorStop(.6, '#edf3f0'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = s.sil; ctx.fillStyle = g;
        const body = back.concat(front).map(p => pt(p[0], p[1]));
        ctx.beginPath(); ctx.moveTo(...body[0]);
        for (let i = 1; i < body.length - 1; i++) {
          ctx.quadraticCurveTo(body[i][0], body[i][1], (body[i][0] + body[i + 1][0]) / 2, (body[i][1] + body[i + 1][1]) / 2);
        }
        ctx.lineTo(...body[body.length - 1]); ctx.closePath(); ctx.fill();
        // head in profile: nape, forehead, nose, chin
        const head = [[-.36, 2.6], [-.5, 3.1], [-.44, 3.72], [.08, 4.02], [.58, 3.78], [.66, 3.42], [.84, 3.14], [.66, 3.04], [.62, 2.72], [.3, 2.62], [.42, 2.2], [-.2, 2.2]];
        const hp = head.map(p => pt(p[0], p[1])), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        ctx.fillStyle = '#e3ece8'; ctx.beginPath(); ctx.moveTo(...mid(hp[hp.length - 1], hp[0]));
        hp.forEach((p, i) => ctx.quadraticCurveTo(p[0], p[1], ...mid(p, hp[(i + 1) % hp.length])));
        ctx.fill();
        // the arm hangs from the shoulder
        const sh = pt(.2, 1.45), sw = s.bend * .35 * k;
        ctx.strokeStyle = '#d3e0db'; ctx.lineWidth = .42 * k; ctx.lineCap = ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(...sh); ctx.quadraticCurveTo(sh[0] - .1 * k + sw * .3, sh[1] + 1.3 * k, sh[0] + .1 * k + sw, sh[1] + 2.1 * k);
        ctx.quadraticCurveTo(sh[0] + .5 * k + sw, sh[1] + 2.5 * k, sh[0] + 1.15 * k + sw, sh[1] + 2.45 * k); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (s.meas > .01) { // upright posture for comparison
        const up = chain(0);
        ctx.globalAlpha = s.meas; ctx.strokeStyle = '#4d7c72'; ctx.lineWidth = 2; ctx.setLineDash([3, 9]); ctx.lineCap = 'round';
        ctx.beginPath();
        for (let y = -2.4; y <= 3.9; y += .3) { const q = up(0, y); ctx.lineTo(...project(q.x, q.y)); }
        ctx.stroke(); ctx.setLineDash([]);
        const o = pt(0, -2.4), a0 = -Math.PI / 2, tip = pt(0, 2.4), a1 = Math.atan2(tip[1] - o[1], tip[0] - o[0]);
        ctx.strokeStyle = '#f0a08b'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(o[0], o[1], 5.1 * k, a0, Math.max(a0, a1)); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // The string
      pluck *= Math.exp(-dt * 1.9);
      const amp = Math.max(pluck, shake * .45) * 16, ext = s.str;
      if (ext > .01 || amp > .3) {
        const top = cy / k + .2, bot = (H - cy) / k + .2;
        // Fades out under the menu and, on phones, before the text
        const end = W < 860 ? Math.min(H, cy + 2.75 * k) : H, sg = ctx.createLinearGradient(0, 0, 0, H);
        const rgb = 'rgba(77,124,114,';
        sg.addColorStop(clamp(70 / H), rgb + '0)'); sg.addColorStop(clamp(150 / H), rgb + '1)');
        if (end < H) { sg.addColorStop(clamp((end - 40) / H), rgb + '1)'); sg.addColorStop(clamp(end / H), rgb + '0)'); }
        ctx.strokeStyle = sg; ctx.lineWidth = 1.6;
        const n = 90, from = ext > .5 ? -bot : -2.4, to = ext > .5 ? top : 2.4;
        ctx.globalAlpha = Math.max(ext, clamp(amp / 6)) * .75 * smooth(intro * 2);
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const f = i / n, q = pt(0, lerp(from, to, f));
          const w = amp * Math.sin(Math.PI * f) * (Math.sin(time * 58) + .45 * Math.sin(Math.PI * 3 * f) * Math.sin(time * 91));
          ctx.lineTo(q[0] + w, q[1]);
        }
        ctx.stroke(); ctx.globalAlpha = 1;
      }

      const rings = (p, alpha, speed, size, color) => {
        for (let i = 0; i < 3; i++) {
          const f = reduced ? (i + 1) / 3.5 : (time * speed + i / 3) % 1;
          ctx.globalAlpha = alpha * (1 - f); ctx.strokeStyle = color; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(p[0], p[1], (.3 + f * size) * k, 0, 7); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      };
      const upper = project(...pos[1]), lower = project(...pos[5]);
      if (s.vib > .01) rings(project(...pos[2]), s.vib, 1.1, 2.6, '#f0a08b');

      // Sensor labels
      const shoulder = pt(.62, 1.5), tx = cx + 1.55 * k;
      const anchors = { upper: { p: upper, y: upper[1] - .35 * k }, stretch: { p: shoulder, y: shoulder[1] + .75 * k }, lower: { p: lower, y: lower[1] } };
      if (s.sens > .01) {
        rings(upper, s.sens, .45, 1, '#4d7c72'); rings(lower, s.sens, .45, 1, '#4d7c72');
        ctx.globalAlpha = s.sens;
        // the stretch band, from the shoulder blades to the shoulder
        const a = pt(-.7, 1.35), pulse = reduced ? 0 : Math.sin(time * 2) * .06;
        ctx.strokeStyle = '#f0a08b'; ctx.lineWidth = .13 * k; ctx.lineCap = 'round';
        const mid = pt(0, .95 - pulse * 2);
        ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo(mid[0], mid[1], shoulder[0] + pulse * k, shoulder[1]); ctx.stroke();
        ctx.strokeStyle = '#06332c'; ctx.lineWidth = 1.5;
        for (const n in anchors) {
          const A = anchors[n];
          ctx.beginPath(); ctx.moveTo(A.p[0] + (n === 'stretch' ? 6 : .4 * k), A.p[1]); ctx.lineTo(tx - 20, A.y); ctx.lineTo(tx - 8, A.y); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      const fi = clamp(Math.round(s.focus), 0, 6), fp = project(pos[fi][0], pos[fi][1], pos[fi][2]);
      const edgeX = fp[0] + Hh[fi * 4] * k * 1.12 + 8, partX = Math.min(edgeX + (W < 860 ? 14 : 40), W - (W < 860 ? 130 : 190));
      const partA = smooth(ex * 3 - 2) * clamp(1.6 - Math.abs(s.focus - fi) * 3.4);
      if (partA > .01) {
        ctx.globalAlpha = partA; ctx.strokeStyle = '#06332c'; ctx.lineWidth = 1.5;
        if (partX - 8 > edgeX) { ctx.beginPath(); ctx.moveTo(edgeX, fp[1]); ctx.lineTo(partX - 8, fp[1]); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }

      return {
        tags: {
          upper: [tx, anchors.upper.y, s.sens], stretch: [tx, anchors.stretch.y, s.sens], lower: [tx, anchors.lower.y, s.sens]
        },
        part: [partX, fp[1], partA, fi],
        // the wordmark lands exactly where it is in logo.png
        word: [cx + (54 - 55) / 50 * k, cy - (128 - 224) / 50 * k, k / 50],
        stringX: cx
      };
    };
  }

  window.StrunaScene = Scene;
})();
