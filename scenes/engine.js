/* One WebGL renderer draws every scene in turn and copies each finished frame to that scene's own canvas.
   A scene draws only while something in it changes, it is on screen and the tab is visible. Otherwise its last frame stays. */
import * as THREE from 'three';

const EQ = window.EQ;
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const smooth = (from, to, value) => { const t = clamp((value - from) / (to - from)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export { THREE, EQ, clamp };

export const phone = matchMedia('(max-width: 767px), (pointer: coarse)');
/* 0: everything. 1: no finishing pass. 2 and 3: fewer pixels. */
export const quality = { level: 0 };

let renderer = null;
let frame = 0;
let last = 0;
let slow = 0;
const scenes = new Map();

/* ---------- Loading ---------- */
const loader = new THREE.TextureLoader();
export async function picture(url, { data = false, mipmaps = !data, flip = true, mirror = false } = {}) {
  const texture = await loader.loadAsync(url);
  try { await texture.image.decode?.(); } catch { /* already decoded */ }
  texture.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.flipY = flip;
  if (mirror) texture.wrapS = THREE.MirroredRepeatWrapping;
  texture.generateMipmaps = mipmaps;
  texture.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = mipmaps ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  renderer.initTexture(texture);
  return texture;
}
/* Page colours, read once from the design tokens. */
const tokens = getComputedStyle(document.getElementById('film_showcase'));
export const color = (name) => new THREE.Color(tokens.getPropertyValue(`--color-${name}`).trim());

/* ---------- Handover from the still to the live scene ---------- */
/* `is-live`: the canvas has its first frame and starts to fade in over the still. `is-covered`: it has fully arrived, so the still may go.
   A canvas without a transition swaps with its still in one frame, for scenes whose outline differs from the picture beneath.
   A scene can also answer matches(): false while its camera is away from the still. Then it swaps too, because a fade would show everything twice. */
const cover = (entry) => {
  clearTimeout(entry.timer);
  if (entry.live) entry.canvas.parentElement.classList.add('is-covered');
};
const apart = (entry) => entry.scene?.matches?.() === false;
const mode = (entry) => { entry.canvas.style.transition = apart(entry) ? 'none' : ''; };
const reveal = (entry) => {
  entry.live = true;
  // The first frame can take long to prepare. Starting one frame later gives the fade its full length.
  requestAnimationFrame(() => {
    if (!entry.live) return;
    mode(entry);
    entry.canvas.parentElement.classList.add('is-live');
    if (parseFloat(getComputedStyle(entry.canvas).transitionDuration)) entry.timer = setTimeout(cover, 1200, entry); else cover(entry);
    entry.onLive?.(true);
  });
};

/* ---------- Drawing ---------- */
const resize = (entry) => {
  const { canvas, limit } = entry;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return false;
  const small = phone.matches;
  let scale = Math.min(devicePixelRatio || 1, small ? 1.6 : 2);
  scale = Math.min(scale, Math.sqrt((small ? limit * 0.45 : limit) / (w * h)));
  if (quality.level >= 2) scale = Math.min(scale, quality.level === 2 ? 1.2 : 0.85);
  const W = Math.max(2, Math.round(w * scale));
  const H = Math.max(2, Math.round(h * scale));
  if (canvas.width === W && canvas.height === H && entry.w === w && entry.h === h) return true;
  canvas.width = W;
  canvas.height = H;
  Object.assign(entry, { w, h, scale });
  entry.scene.resize(w, h, W, H);
  return true;
};
const draw = (entry, time, dt) => {
  const { scene, canvas } = entry;
  if (!resize(entry)) return false;
  entry.dirty = false;
  const busy = scene.update(time, dt) === true;
  if (renderer.domElement.width !== canvas.width || renderer.domElement.height !== canvas.height) renderer.setSize(canvas.width, canvas.height, false);
  renderer.setRenderTarget(null);
  renderer.clear();                                   // the finishing pass switches automatic clearing off for everyone
  scene.draw(renderer, dt);
  entry.context.globalCompositeOperation = 'copy';
  entry.context.drawImage(renderer.domElement, 0, 0);
  if (!entry.live) reveal(entry);
  // The visitor scrolled on during the fade. It ends at once, before the two pictures drift apart.
  else if (apart(entry) && !canvas.parentElement.classList.contains('is-covered')) { mode(entry); cover(entry); }
  return busy;
};
const loop = (time) => {
  frame = 0;
  if (document.hidden || !renderer) return;
  const gap = time - last;
  const dt = Math.min(0.05, gap / 1000 || 0.016);
  let again = false;
  for (const entry of scenes.values()) {
    // The first frame is drawn as soon as the scene is ready, so the handover is normally over before it scrolls into view.
    if (!entry.scene || !(entry.visible || !entry.live) || !(entry.dirty || entry.busy)) continue;
    entry.busy = draw(entry, time / 1000, dt);
    again ||= entry.busy;
  }
  // When frames stay slow the finishing pass goes first, then pixels.
  if (again && last && gap < 400) {
    slow = gap > 26 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 34 && quality.level < 3) {
      quality.level += 1;
      slow = 0;
      scenes.forEach((entry) => { entry.w = 0; entry.scene?.quality?.(quality.level); });
    }
  }
  last = again ? time : 0;
  if (again) frame = requestAnimationFrame(loop);
};
export const wake = (name) => {
  const entry = scenes.get(name);
  if (entry) entry.dirty = true;
  if (!frame) frame = requestAnimationFrame(loop);
};
/* A single picture from any scene, used for the small Stack tile. */
export const snapshot = (scene, camera, canvas) => {
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(scene, camera);
  const context = canvas.getContext('2d');
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.drawImage(renderer.domElement, 0, 0);
};

/* ---------- Scenes come and go with the scroll position ---------- */
const drop = (entry) => {
  if (!entry.scene && !entry.live) return;
  mode(entry);
  entry.scene?.dispose?.();
  entry.scene = null;
  entry.busy = entry.live = false;
  entry.w = 0;
  clearTimeout(entry.timer);
  entry.canvas.parentElement.classList.remove('is-live', 'is-covered');
  entry.onLive?.(false);
};
const settle = async (entry) => {
  const wanted = entry.near && entry.when() && !entry.failed;
  if (!wanted) { entry.turn = (entry.turn ?? 0) + 1; drop(entry); return; }
  if (entry.scene || entry.loading) return;
  entry.loading = true;
  const turn = entry.turn = (entry.turn ?? 0) + 1;
  try {
    const { default: make } = await entry.load();
    const scene = await make({ canvas: entry.canvas, wake: () => wake(entry.name), renderer });
    if (turn === entry.turn) entry.scene = scene; else scene.dispose?.();
  } catch (error) {
    entry.failed = true;
    if (entry.name === 'stack') { EQ.stackUnavailable = true; EQ.say('scenes'); }
    console.info(`${entry.name} keeps its still:`, error.message);
  }
  entry.loading = false;
  if (entry.scene) wake(entry.name); else if (!entry.failed) settle(entry);
};
function register(name, { load, when, limit = 1.6e6, far = 2.2, onLive }) {
  const canvas = document.querySelector(`[data-scene="${name}"]`);
  if (!canvas) return;
  const entry = { name, canvas, load, when, limit, onLive, context: canvas.getContext('2d'), near: false, visible: false, dirty: true, w: 0, h: 0 };
  scenes.set(name, entry);
  const host = canvas.parentElement;
  canvas.addEventListener('transitionend', (e) => { if (e.propertyName === 'opacity') cover(entry); });
  new IntersectionObserver((list) => {
    entry.visible = list.at(-1).isIntersecting;
    if (entry.visible) wake(name);
  }).observe(host);
  // Prepared a screen and a half ahead, and released when it is far away.
  new IntersectionObserver((list) => { if (list.at(-1).isIntersecting) { entry.near = true; settle(entry); } }, { rootMargin: name === 'film' ? '85% 0px' : '150% 0px' }).observe(host);
  new IntersectionObserver((list) => { if (!list.at(-1).isIntersecting && entry.near) { entry.near = false; settle(entry); } }, { rootMargin: `${far * 200}% 0px` }).observe(host);
  new ResizeObserver(() => { entry.w = 0; wake(name); }).observe(canvas);
}
const review = () => scenes.forEach(settle);

export function boot() {
  const canvas = document.createElement('canvas');
  const options = { canvas, antialias: true, alpha: true, powerPreference: 'high-performance' };
  // A browser that draws 3D without a graphics card gets the lightest version.
  let context = canvas.getContext('webgl2', { ...options, failIfMajorPerformanceCaveat: true });
  if (!context) { context = canvas.getContext('webgl2', options); quality.level = 3; }
  if (!context) throw new Error('WebGL 2 is not available');
  renderer = new THREE.WebGLRenderer({ ...options, context });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const moving = () => !EQ.reduced.matches;
  const media = (query) => { const list = matchMedia(query); list.addEventListener('change', review); return list; };
  const wide = media('(min-width: 1200px)');
  EQ.reduced.addEventListener('change', review);
  // A responsive source change also changes the depth calibration.
  for (const name of ['hero','film']) {
    const image = document.querySelector('#' + (name === 'hero' ? 'agency_statement' : 'film_showcase') + ' .lamp__lit img');
    image.addEventListener('load', () => {
      const entry = scenes.get(name);
      if (!entry?.scene) return;
      drop(entry);
      settle(entry);
    });
  }

  register('orbit', { load: () => import('./orbit.js'), when: moving, limit: 2.4e6 });
  register('alloy', { load: () => import('./alloy.js'), when: moving, limit: 1.8e6,
    onLive: on => {
      const view=document.querySelector('[data-alloy]');
      view.tabIndex=on ? 0 : -1;
      view.setAttribute('aria-label', on ? 'Alloy. Drag or use arrow keys to rotate. Home resets.' : 'Alloy, a folded chrome knot.');
      document.querySelector('[data-alloy-reset]').hidden=!on;
    }
  });
  register('hero', { load: () => import('./relief.js').then((m) => ({ default: m.hero })), when: moving, limit: 3.4e6 });
  register('pair', { load: () => import('./pair.js'), when: moving, onLive: on=>document.querySelector('.match-control').hidden=!on });
  register('services', { load: () => import('./board.js'), when: () => moving() && wide.matches, limit: 2.2e6, onLive: (on) => { document.querySelector('.services__body').classList.toggle('has-board', on); } });
  register('film', { load: () => import('./relief.js').then((m) => ({ default: m.film })), when: moving, limit: 3.4e6 });
  register('process', { load: () => import('./process.js'), when: moving, limit: 2.4e6, onLive:on=>document.querySelector('.fold-control').hidden=!on });
  register('stack', { load: () => import('./stack.js'), when: () => moving() && EQ.lab?.kind === 'stack', limit: 2.2e6 });
  register('question', { load: () => import('./question.js'), when: moving, limit: 8e5 });
  register('name', { load: () => import('./name.js'), when: moving, limit: 2.4e6 });
  EQ.hear('lab', () => {
    const entry = scenes.get('stack');
    if (entry) { EQ.stackUnavailable = entry.failed = false; settle(entry); }
  });

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    frame = 0;
    // Every scene steps back to its still until the graphics card is available again.
    scenes.forEach((entry) => { entry.lost = entry.when; entry.when = () => false; settle(entry); });
    EQ.stackUnavailable = true;
    EQ.say('scenes');
    EQ.say('lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    EQ.stackUnavailable = false;
    EQ.say('scenes');
    scenes.forEach((entry) => { if (entry.lost) entry.when = entry.lost; entry.lost = null; settle(entry); });
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = 0; scenes.forEach((entry) => wake(entry.name)); } });
  EQ.scenes = 'on';
  EQ.engine = { scenes, quality, renderer };
  EQ.say('scenes');
}
