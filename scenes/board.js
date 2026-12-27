/* The services board: one solid 4 by 5 board. A new service comes round on its back in half a turn. */
import { THREE, EQ, picture, color, clamp } from './engine.js';
import { slab, SLAB_VERTEX, cover, focal } from './slab.js';

const EYE = 1500;
const TURN = 240;
/* cubic-bezier(0.65, 0, 0.35, 1), the same curve the page uses */
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/* Paints the live Canopy guide onto the board: the same boxes, pictures and words, taken from the page itself. */
function paintGuide(guide) {
  const scale = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
  const home = guide.getBoundingClientRect();
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(home.width * scale), height: Math.round(home.height * scale) });
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  c.translate(-home.left, -home.top);
  const box = (r, radius) => { c.beginPath(); c.roundRect(r.left, r.top, r.width, r.height, Math.min(radius, r.width / 2, r.height / 2)); };
  const visit = (el) => {
    if (el.hidden) return;
    const style = getComputedStyle(el);
    if (style.display === 'none' || Number(style.opacity) === 0 && el !== guide) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    c.save();
    const radius = parseFloat(style.borderTopLeftRadius) || 0;
    if (style.backgroundColor !== 'rgba(0, 0, 0, 0)') { c.fillStyle = style.backgroundColor; box(r, radius); c.fill(); }
    const line = parseFloat(style.borderTopWidth);
    if (line && style.borderTopStyle !== 'none') {
      c.strokeStyle = style.borderTopColor;
      c.lineWidth = line;
      c.setLineDash(style.borderTopStyle === 'dotted' ? [line, line] : []);
      c.beginPath(); c.moveTo(r.left, r.top + line / 2); c.lineTo(r.right, r.top + line / 2); c.stroke();
    }
    const dot = getComputedStyle(el, '::before');
    if (dot.content === '""' && dot.position === 'static') {
      const w = parseFloat(dot.width); const h = parseFloat(dot.height);
      c.beginPath(); c.roundRect(r.left + 0.5, r.top + (r.height - h) / 2, w - 1, h - 1, parseFloat(dot.borderTopLeftRadius) || 0);
      c.fillStyle = dot.backgroundColor; c.fill();
      c.strokeStyle = dot.borderTopColor; c.lineWidth = 1; c.setLineDash([]); c.stroke();
    }
    if (style.overflow !== 'visible') { box(r, radius); c.clip(); }
    if (el.tagName === 'IMG' && el.naturalWidth) {
      const k = Math.max(r.width / el.naturalWidth, r.height / el.naturalHeight);
      const [ax, ay] = focal(el);
      const w = el.naturalWidth * k; const h = el.naturalHeight * k;
      c.beginPath(); c.rect(r.left, r.top, r.width, r.height); c.clip();
      c.drawImage(el, r.left + (r.width - w) * ax, r.top + (r.height - h) * ay, w, h);
    } else if (el.tagName === 'CANVAS' && el.width) c.drawImage(el, r.left, r.top, r.width, r.height);
    for (const node of el.childNodes) {
      if (node.nodeType === 1) visit(node);
      else if (node.nodeType === 3 && node.data.trim()) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const t = range.getBoundingClientRect();
        c.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        c.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
        c.fillStyle = style.color;
        c.textBaseline = 'alphabetic';
        const m = c.measureText(node.data.trim());
        c.fillText(node.data.trim(), t.left, t.top + (t.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
      }
    }
    c.restore();
  };
  visit(guide);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export default async ({ canvas, wake }) => {
  const box = canvas.parentElement;
  const body = box.closest('.services__body');
  const guide = body.querySelector('[data-guide]');
  const sets = Object.fromEntries([...body.querySelectorAll('[data-service]')].map((li) => [li.dataset.service, [...li.querySelectorAll('.preview__frame img')]]));
  const store = new Map();
  let gone = false;
  /* A face is a texture with the part of it that shows. */
  const load = (img) => {
    if (!store.has(img)) store.set(img, (async () => {
      img.loading = 'eager';
      await img.decode();
      return picture(img.currentSrc || img.src);
    })());
    return store.get(img);
  };
  let painted = null;
  const faceFor = async (service, i) => {
    const img = sets[service]?.[i];
    if (!img) {
      const photo = guide.querySelector('img');
      photo.loading = 'eager';
      await photo.decode();
      painted?.dispose();
      painted = paintGuide(guide);
      return { map: painted, fit: new THREE.Vector4(1, 1, 0, 0) };
    }
    const map = await load(img);
    const fit = cover(map, 0.6, focal(img));
    const style = getComputedStyle(img);
    const zoom = parseFloat(style.scale) || 1;
    if (zoom > 1) {
      // A close-up is the same picture enlarged from one corner.
      const [ox, oy] = style.transformOrigin.split(' ').map((v, n) => parseFloat(v) / (n ? img.offsetHeight : img.offsetWidth) || 0);
      const at = [ox, 1 - oy];
      fit.set(fit.x / zoom, fit.y / zoom, fit.z + fit.x * at[0] * (1 - 1 / zoom), fit.w + fit.y * at[1] * (1 - 1 / zoom));
    }
    return { map, fit };
  };

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 200, 4000);
  camera.position.z = EYE;
  const first = await faceFor(EQ.service.name, EQ.service.picture);
  const slot = () => ({ value: null });
  const uniforms = {
    bend: { value: 0 }, wave: { value: 0 }, wide: { value: 1 }, lamp: { value: new THREE.Vector3(-160, 260, 620) }, edge: { value: color('text') }, shine: { value: 0 },
    a0: slot(), a1: slot(), b0: slot(), b1: slot(), fa0: slot(), fa1: slot(), fb0: slot(), fb1: slot(), ka: { value: 0 }, kb: { value: 0 },
  };
  const put = (key, face) => { uniforms[key].value = face.map; uniforms[`f${key}`].value = face.fit; };
  ['a0', 'a1', 'b0', 'b1'].forEach((key) => put(key, first));
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    uniforms, vertexShader: SLAB_VERTEX,
    fragmentShader: /* glsl */`
      uniform sampler2D a0, a1, b0, b1; uniform vec4 fa0, fa1, fb0, fb1; uniform float ka, kb, shine; uniform vec3 lamp, edge;
      varying vec2 u; varying vec3 W; varying float S; varying vec3 F;
      void main() {
        vec3 N = normalize(F);
        vec3 to = normalize(lamp - W);
        if (S > 1.5) { gl_FragColor = vec4(edge * (0.34 + 0.4 * max(0.0, to.x * sign(W.x) * 0.5 + 0.5)), 1.0); }
        else {
          vec3 c;
          if (S < 0.5) c = mix(texture2D(a0, u * fa0.xy + fa0.zw).rgb, texture2D(a1, u * fa1.xy + fa1.zw).rgb, ka);
          else { vec2 q = vec2(1.0 - u.x, u.y); c = mix(texture2D(b0, q * fb0.xy + fb0.zw).rgb, texture2D(b1, q * fb1.xy + fb1.zw).rgb, kb); }
          float side = clamp(abs(N.z), 0.0, 1.0);
          float shade = mix(0.3, 1.0, smoothstep(0.0, 0.985, side));
          /* The light rests on the surface where the pointer is, and leaves the picture alone when nobody points at it. */
          float spot = exp(-dot(W.xy - lamp.xy, W.xy - lamp.xy) / 52000.0) * shine;
          vec3 half3 = normalize(to + vec3(0.0, 0.0, 1.0));
          float sheen = pow(max(0.0, dot(half3, N)), 60.0) * (1.0 - smoothstep(0.985, 1.0, side) * (1.0 - shine)) * 0.05;
          gl_FragColor = vec4(c * shade * (1.0 + spot * 0.13) + sheen, 1.0);
        }
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);

  let half = 0;                      // how many half turns the board has been asked to make
  let angle = 0; let from = 0; let begin = 0; let turning = false;
  let fade = null;                   // a change of picture on the side that faces the visitor
  let asked = 0;
  let service = EQ.service.name;
  const facing = () => (((Math.round(angle / Math.PI) % 2) + 2) % 2 ? 'b' : 'a');
  const aim = { x: 0, y: 0 }; const tilt = { x: 0, y: 0 }; const lamp = { x: -160, y: 260 };
  const settled = (on) => body.classList.toggle('is-faced', on);
  settled(true);

  const onService = async () => {
    const mine = ++asked;
    const name = EQ.service.name;
    const way = EQ.service.way || 1;
    settled(false);
    const face = await faceFor(name, EQ.service.picture);
    if (gone || mine !== asked) return;
    service = name;
    // The side that faces away takes the new picture, then the board turns to it.
    const show = facing();
    const hidden = show === 'a' ? 'b' : 'a';
    if (fade) { put(`${fade.side}0`, fade.face); uniforms[`k${fade.side}`].value = 0; fade = null; }
    put(`${hidden}0`, face);
    uniforms[`k${hidden}`].value = 0;
    const now = Math.round(angle / Math.PI);
    half = now + way;
    from = angle;
    begin = 0;
    turning = true;
    wake();
  };
  const onPicture = async () => {
    const mine = ++asked;
    const face = await faceFor(EQ.service.name, EQ.service.picture);
    if (gone || mine !== asked) return;
    const side = half % 2 ? 'b' : 'a';
    if (fade) { put(`${side}0`, fade.k > 0.5 ? fade.face : { map: uniforms[`${side}0`].value, fit: uniforms[`f${side}0`].value }); }
    put(`${side}1`, face);
    fade = { side, face, k: 0 };
    wake();
  };
  const unhear = [EQ.hear('service', onService), EQ.hear('picture', onPicture)];
  // The remaining first pictures are fetched ahead, so the first turn has something to show.
  Object.values(sets).forEach((list) => { if (list[0]) load(list[0]).catch(() => {}); });

  const move = (e) => {
    if (e.pointerType !== 'mouse' || !EQ.hover.matches) return;
    const r = box.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 2 - 1;
    const y = (e.clientY - r.top) / r.height * 2 - 1;
    const on = Math.abs(x) < 1 && Math.abs(y) < 1;
    aim.x = on ? x : 0; aim.y = on ? y : 0; aim.on = on;
    wake();
  };
  const leave = () => { aim.x = aim.y = 0; aim.on = false; wake(); };
  body.addEventListener('pointermove', move);
  body.addEventListener('pointerleave', leave);

  let w0 = 0;
  return {
    resize(w, h) {
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / EYE));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const bw = box.offsetWidth; const bh = box.offsetHeight;
      if (bw !== w0) {
        w0 = bw;
        mesh.geometry.dispose();
        mesh.geometry = slab(bw, bh, 20, 16, 8);
        uniforms.wide.value = bw;
        if (painted && service === 'development') onPicture();
      }
      mesh.position.set(0, 0, -8);
    },
    update(time, dt) {
      let busy = false;
      if (turning) {
        begin += dt * 1000;
        const t = clamp(begin / TURN);
        angle = from + (half * Math.PI - from) * ease(t);
        if (t >= 1) { turning = false; angle = half * Math.PI; settled(true); } else busy = true;
      }
      if (fade) {
        fade.k = Math.min(1, fade.k + dt / 0.22);
        uniforms[`k${fade.side}`].value = fade.k;
        if (fade.k >= 1) { put(`${fade.side}0`, fade.face); uniforms[`k${fade.side}`].value = 0; fade = null; } else busy = true;
      }
      // The live guide lies flat on its board, so its buttons stay where they look.
      const still = service === 'development';
      const k = 1 - Math.exp(-dt * 9);
      const goal = { x: still ? 0 : aim.y * 0.1, y: still ? 0 : aim.x * 0.1 };
      for (const axis of ['x', 'y']) { tilt[axis] += (goal[axis] - tilt[axis]) * k; if (Math.abs(goal[axis] - tilt[axis]) > 0.0004) busy = true; else tilt[axis] = goal[axis]; }
      const spot = aim.on ? { x: aim.x * box.offsetWidth / 2, y: -aim.y * box.offsetHeight / 2 } : { x: -160, y: 260 };
      lamp.x += (spot.x - lamp.x) * k; lamp.y += (spot.y - lamp.y) * k;
      uniforms.lamp.value.set(lamp.x, lamp.y, 620);
      const shine = uniforms.shine;
      shine.value += ((aim.on && !still ? 1 : 0) - shine.value) * k;
      if (Math.abs(spot.x - lamp.x) + Math.abs(spot.y - lamp.y) > 0.5 || Math.abs(shine.value - (aim.on && !still ? 1 : 0)) > 0.004) busy = true;
      mesh.rotation.set(tilt.x, angle + tilt.y, 0);
      // Passing edge-on, the board steps back so it never swings out at the visitor.
      mesh.position.z = -8 - Math.abs(Math.sin(angle)) * box.offsetWidth * 0.32;
      return busy;
    },
    draw(gl) { gl.setRenderTarget(null); gl.render(scene, camera); },
    dispose() {
      gone = true;
      unhear.forEach((fn) => fn());
      body.removeEventListener('pointermove', move);
      body.removeEventListener('pointerleave', leave);
      settled(false);
      mesh.geometry.dispose();
      mesh.material.dispose();
      painted?.dispose();
      store.forEach((promise) => promise.then((texture) => texture.dispose()).catch(() => {}));
    },
  };
};
