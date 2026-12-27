/* The name in the footer as solid letters, cut from the page typeface and standing exactly where the text stands. */
import * as CANNON from 'cannon-es';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { THREE, EQ, color, clamp } from './engine.js';

const EYE = 1700;
const STEP = 1 / 120;

export default async ({ canvas, wake }) => {
  const fit = canvas.parentElement;
  const text = fit.querySelector('[data-fit]');
  const spans = [...text.children];
  const file = await (await fetch('assets/fonts/syne/Syne-600-outlines.json')).json();
  const font = new FontLoader().parse(file);
  if (spans.some((span) => span.textContent.trim() && !font.data.glyphs[span.textContent])) throw new Error('a letter of the name is missing from the outline file');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const face = new THREE.MeshStandardMaterial({ color: color('text'), roughness: 0.5, metalness: 0 });
  const side = new THREE.MeshStandardMaterial({ color: color('text'), roughness: 0.38 });
  const lamp = new THREE.PointLight('#fff3e4', 1, 0, 0);
  scene.add(new THREE.HemisphereLight('#f4efe8', '#2a1c12', 0.8), lamp);
  const front = new THREE.DirectionalLight('#fffdfa', 2.2);
  front.position.set(0.1, 0.25, 1);
  scene.add(front);

  let letters = [];
  let size = 0;
  let world = null;
  let W = 1; let H = 1;
  const build = () => {
    letters.forEach(({ mesh }) => { scene.remove(mesh); mesh.geometry.dispose(); });
    const style = getComputedStyle(text);
    size = parseFloat(style.fontSize);
    const ruler = document.createElement('canvas').getContext('2d');
    ruler.font = `600 ${size}px ${style.fontFamily}`;
    const m = ruler.measureText('E');
    const own = canvas.getBoundingClientRect();
    // Weight is worked out in letter heights, so the name behaves the same at every size.
    world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9, 0) });
    world.solver.iterations = 14;
    world.defaultContactMaterial.friction = 0.5;
    world.defaultContactMaterial.restitution = 0.12;
    const floor = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
    floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(floor);
    const base = fit.getBoundingClientRect();
    letters = spans.filter((span) => span.textContent.trim()).map((span) => {
      const box = { left: base.left + span.offsetLeft, top: base.top + span.offsetTop, height: span.offsetHeight };
      const baseline = box.top + (box.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      const geometry = new TextGeometry(span.textContent, { font, size: size * 0.72, depth: size * 0.16, curveSegments: 14, bevelEnabled: true, bevelThickness: size * 0.012, bevelSize: size * 0.006, bevelSegments: 3 });
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox;
      const mid = { x: (min.x + max.x) / 2, y: Math.max(0, max.y) / 2 };
      geometry.translate(-mid.x, -mid.y, -max.z);
      const mesh = new THREE.Mesh(geometry, [face, side]);
      const home = { x: box.left - own.left - W / 2 + mid.x, y: H / 2 - (baseline - own.top) + mid.y };
      scene.add(mesh);
      // The solid core of a letter is narrower than its outline, which leaves room to lean on a neighbour.
      const half = new CANNON.Vec3((max.x - min.x) / 2 / size * 0.62, max.y / 2 / size, 0.08);
      const body = new CANNON.Body({ mass: half.x * half.y * 8, shape: new CANNON.Box(half), linearDamping: 0.05, angularDamping: 0.12 });
      // Letters tip along the row, as if they stood in a groove.
      body.angularFactor.set(0, 0, 1);
      body.linearFactor.set(1, 1, 0);
      body.position.set(home.x / size, mid.y / size, 0);
      world.addBody(body);
      return { mesh, home, body, half, start: { x: home.x / size, y: mid.y / size }, base: home.y - mid.y, w: max.x - min.x, h: max.y };
    });
    // The end walls keep every letter inside the panel.
    for (const way of [-1, 1]) {
      const wall = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
      wall.position.set(way * (W / 2) / size, 0, 0);
      wall.quaternion.setFromEuler(0, -way * Math.PI / 2, 0);
      world.addBody(wall);
    }
  };

  /* ---------- Tipping, falling and standing up again ---------- */
  let mode = 'rest';
  let clock = 0;
  let left = 0;
  let from = [];
  let grabbed = null;
  let pull = 0;
  const light = { x: -0.3, y: 0.9 }; const aim = { ...light };
  const FALL = 0.62; const RISE = 0.5;       // together under 1200ms
  const begin = () => {
    if (mode === 'rest') { letters.forEach(({ body, start }) => { body.position.set(start.x, start.y, 0); body.quaternion.set(0, 0, 0, 1); body.velocity.setZero(); body.angularVelocity.setZero(); }); left = 0; }
    mode = 'fall';
    clock = 0;
    wake();
  };
  const find = (e) => {
    const own = canvas.getBoundingClientRect();
    const x = e.clientX - own.left - W / 2;
    const y = H / 2 - (e.clientY - own.top);
    return { x, y, letter: letters.find((l) => Math.abs(l.mesh.position.x - x) < l.w / 2 && y > l.base - size * 0.1 && y < l.base + Math.max(l.h, size * 0.55)) };
  };
  const push = (letter, way, power) => {
    begin();
    letter.body.wakeUp();
    letter.body.angularVelocity.z = -way * power;
    letter.body.velocity.x += way * power * letter.half.y * 0.9;
  };
  const down = (e) => {
    if (e.button) return;
    const { x, letter } = find(e);
    if (!letter) return;
    grabbed = { letter, x, touch: e.pointerType !== 'mouse', moved: false };
    if (!grabbed.touch) fit.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const own = fit.getBoundingClientRect();
    if (e.pointerType === 'mouse' && EQ.hover.matches) { aim.x = ((e.clientX - own.left) / own.width - 0.5) * 2; aim.y = clamp(1.3 - (e.clientY - own.top) / own.height * 1.6, -0.2, 1.3); wake(); }
    if (!grabbed || grabbed.touch) return;
    const { x } = find(e);
    pull = clamp((x - grabbed.x) / size, -1.4, 1.4);
    if (Math.abs(pull) > 0.04) { if (!grabbed.moved) { grabbed.moved = true; begin(); } }
  };
  const up = (e) => {
    if (!grabbed) return;
    const { letter, x, moved } = grabbed;
    // A press tips the letter away from the side that was pressed.
    if (!moved && e.type === 'pointerup') push(letter, x > letter.mesh.position.x ? -1 : 1, 6.2);
    grabbed = null;
    pull = 0;
    if (moved) { clock = 0; wake(); }
  };
  const leave = () => { aim.x = -0.3; aim.y = 0.9; wake(); };
  fit.addEventListener('pointerdown', down);
  fit.addEventListener('pointermove', move);
  fit.addEventListener('pointerup', up);
  fit.addEventListener('pointercancel', up);
  fit.addEventListener('pointerleave', leave);

  const release = fit.parentElement.querySelector('[data-release]');
  const reset = fit.parentElement.querySelector('[data-reset]');
  const play = () => { if (letters.length) push(letters[0], 1, 5); };
  const restore = () => { grabbed = null; mode = 'rest'; letters.forEach(rest); wake(); };
  release.addEventListener('click',play);
  reset.addEventListener('click',restore);

  const rest = (l) => { l.mesh.position.set(l.home.x, l.home.y, 0); l.mesh.rotation.set(0, 0, 0); };
  return {
    resize(w, h) {
      W = w; H = h;
      // The eye is above the name, but the front of every letter still lands exactly on the text.
      const rise = h * 0.42;
      const near = 200;
      camera.position.set(0, rise, EYE);
      camera.updateMatrixWorld();
      const k = near / EYE;
      camera.projectionMatrix.makePerspective(-w / 2 * k, w / 2 * k, (h / 2 - rise) * k, (-h / 2 - rise) * k, near, 5000);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      if (mode === 'fall' || mode === 'rise') mode = 'rest';
      build();
      letters.forEach(rest);
    },
    update(time, dt) {
      let busy = false;
      clock += dt;
      if (mode === 'fall') {
        if (grabbed?.moved) {
          const { body, half } = grabbed.letter;
          clock = 0;
          // The hand leans the letter over by its top edge.
          const lean = -pull * 1.1;
          const z = 2 * Math.atan2(body.quaternion.z, body.quaternion.w);
          body.angularVelocity.z = clamp((clamp(lean, -1.25, 1.25) - z) * 14, -9, 9);
          body.velocity.x += (clamp((grabbed.letter.start.x + pull * 0.5 - body.position.x) * 10, -5, 5) - body.velocity.x) * 0.4;
          body.position.y = Math.max(body.position.y, half.y * 0.6);
        }
        left = Math.min(left + dt, 0.05);
        while (left >= STEP) { world.step(STEP); left -= STEP; }
        letters.forEach((l, i) => {
          l.mesh.position.set(l.body.position.x * size, l.base + l.body.position.y * size, i * -0.8);
          l.mesh.rotation.set(0, 0, 2 * Math.atan2(l.body.quaternion.z, l.body.quaternion.w));
        });
        if (!grabbed && clock > FALL) {
          from = letters.map((l) => ({ x: l.mesh.position.x, y: l.mesh.position.y, r: Math.atan2(Math.sin(l.mesh.rotation.z), Math.cos(l.mesh.rotation.z)) }));
          mode = 'rise'; clock = 0;
        }
        busy = true;
      } else if (mode === 'rise') {
        const t = clamp(clock / RISE);
        const k = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
        letters.forEach((l, i) => {
          const a = from[i];
          l.mesh.position.set(a.x + (l.home.x - a.x) * k, a.y + (l.home.y - a.y) * k + Math.sin(k * Math.PI) * Math.abs(a.r) * l.w * 0.22, 0);
          l.mesh.rotation.z = a.r * (1 - k);
        });
        if (t >= 1) { mode = 'rest'; letters.forEach(rest); } else busy = true;
      }
      const k = 1 - Math.exp(-dt * 8);
      light.x += (aim.x - light.x) * k;
      light.y += (aim.y - light.y) * k;
      if (Math.abs(aim.x - light.x) + Math.abs(aim.y - light.y) > 0.003) busy = true;
      lamp.position.set(light.x * W * 0.55, light.y * H * 0.8, size * 0.62);
      lamp.intensity = 1.7;
      return busy;
    },
    draw(gl) { gl.setRenderTarget(null); gl.render(scene, camera); },
    dispose() {
      release.removeEventListener('click',play);
      reset.removeEventListener('click',restore);
      fit.removeEventListener('pointerdown', down);
      fit.removeEventListener('pointermove', move);
      fit.removeEventListener('pointerup', up);
      fit.removeEventListener('pointercancel', up);
      fit.removeEventListener('pointerleave', leave);
      letters.forEach(({ mesh }) => mesh.geometry.dispose());
      face.dispose(); side.dispose();
    },
  };
};
