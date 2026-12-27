/* The Saltpan carton, built from its own printed sheet. Sizes are the millimetres of the real net: 360 by 288. */
import { THREE, picture, clamp } from './engine.js';

const SHEET = [360, 288];
const Q = Math.PI / 2;
export const CARTON = { w: 110, h: 170, d: 55 };

/* One printed colour: its sheet, the pressed salt pattern and the plain board inside. */
export async function paper(name = '') {
  const [map, normalMap] = await Promise.all([picture(`assets/images/saltpan-carton-faces${name && `-${name}`}.webp`), picture('assets/images/saltpan-carton-relief.webp', { data: true, mipmaps: true })]);
  const inside = new THREE.Color(name === 'black' ? '#1b1814' : name === 'pink' ? '#e0a797' : '#e4dccb');
  const make = (side) => {
    const material = new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(1.25, 1.25), roughness: 0.74, alphaTest: side === THREE.DoubleSide ? 0.5 : 0, side });
    if (side === THREE.DoubleSide) material.onBeforeCompile = (shader) => {
      shader.uniforms.inside = { value: inside };
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 inside;')
        .replace('#include <map_fragment>', '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = inside;');
    };
    return material;
  };
  const sheet = make(THREE.DoubleSide);
  const box = make(THREE.FrontSide);
  return { sheet, box, dispose: () => [map, normalMap, sheet, box].forEach((x) => x.dispose()) };
}

const panelGeometry = (x, y, w, h, ax, ay) => {
  const geometry = new THREE.PlaneGeometry(w, h);
  const { uv } = geometry.attributes;
  for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i) * w) / SHEET[0], 1 - (y + (1 - uv.getY(i)) * h) / SHEET[1]);
  geometry.translate(ax, ay, 0);
  return geometry;
};

/* The seal: one disc that lies on the front, stands over its edge and folds down onto the lid. */
const SEAL = { x: 26, r: 19, low: -23, high: 15 };
export function makeSeal(material) {
  const rows = [];
  const middle = (SEAL.low + SEAL.high) / 2;
  for (let i = 0; i <= 44; i++) rows.push(middle - SEAL.r * Math.cos(i / 44 * Math.PI));
  for (let v = -2; v <= 2; v += 0.5) rows.push(v);
  rows.sort((a, b) => a - b);
  const cols = 24;
  const across = rows.map((v) => Math.sqrt(Math.max(0, SEAL.r ** 2 - (v - middle) ** 2)));
  const geometry = new THREE.BufferGeometry();
  const position = new Float32Array(rows.length * (cols + 1) * 3);
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  const index = [];
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < cols; i++) { const a = r * (cols + 1) + i; index.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1); }
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material);
  const { h, d } = CARTON;
  /* fold: 0 stands straight up, 1 lies on the lid */
  mesh.fold = (fold, off = 0.5) => {
    const angle = Q * fold;
    const R = 2;
    rows.forEach((v, r) => {
      let y; let z;
      if (v <= -R) { y = h / 2 + v; z = 0; } else {
        const s = v + R;                              // length along the paper from the start of the bend
        const bent = Math.min(s, 2 * R) / (2 * R) * angle;
        const rad = angle > 1e-3 ? 2 * R / angle : 1e6;
        y = h / 2 - R + rad * Math.sin(bent);
        z = -rad * (1 - Math.cos(bent));
        const rest = Math.max(0, s - 2 * R);
        y += Math.cos(angle) * rest;
        z -= Math.sin(angle) * rest;
      }
      const lift = off * Math.sin(clamp((v + R) / (2 * R)) * angle);
      for (let i = 0; i <= cols; i++) {
        const k = (r * (cols + 1) + i) * 3;
        position[k] = SEAL.x + across[r] * (i / cols * 2 - 1);
        position[k + 1] = y + lift + off * 0.4;
        position[k + 2] = d / 2 + z + off;
      }
    });
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  mesh.fold(1);
  return mesh;
}
export const sealMaterial = (accent) => new THREE.MeshStandardMaterial({ color: accent, roughness: 0.42, side: THREE.DoubleSide, transparent: true });

/* The folding carton. fold() takes one number per part, each from 0 (flat) to 1 (closed). */
export function makeFolding({ sheet }) {
  const root = new THREE.Group();
  const parts = [];
  const add = (parent, geometry) => { const mesh = new THREE.Mesh(geometry, sheet); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };
  const hinge = (parent, x, y, axis, way, name, geometry) => {
    const joint = new THREE.Group();
    joint.position.set(x, y, 0);
    parent.add(joint);
    add(joint, geometry);
    parts.push({ joint, axis, way, name });
    return joint;
  };
  const caps = (parent, x, w, deep, cx, name) => {
    hinge(parent, cx, 85, 'x', -Q, `${name}Top`, panelGeometry(x, 59 - deep, w, deep, 0, deep / 2));
    hinge(parent, cx, -85, 'x', Q, `${name}Base`, panelGeometry(x, 229, w, deep, 0, -deep / 2));
  };
  // The front panel is the still one. Everything else hangs from it.
  add(root, panelGeometry(78.8, 59, 110, 170, 0, 0));
  const left = hinge(root, -55, 0, 'y', -Q, 'sides', panelGeometry(23.8, 59, 55, 170, -27.5, 0));
  const right = hinge(root, 55, 0, 'y', Q, 'sides', panelGeometry(188.8, 59, 55, 170, 27.5, 0));
  hinge(left, -55, 0, 'y', -Q * 0.99, 'tab', panelGeometry(6.2, 59, 17.6, 170, -8.8, 0));
  const back = hinge(right, 55, 0, 'y', Q, 'back', panelGeometry(243.8, 59, 110, 170, 55, 0));
  caps(left, 23.8, 55, 34.2, -27.5, 'dust');
  caps(right, 188.8, 55, 34.2, 27.5, 'dust');
  caps(root, 78.8, 110, 55, 0, 'front');
  caps(back, 243.8, 110, 55, 55, 'rear');
  // Each closed flap rests a hair above the one below it.
  const REST = { dustTop: 0.972, dustBase: 0.972, rearTop: 0.986, rearBase: 0.986 };
  root.fold = (state) => parts.forEach(({ joint, axis, way, name }) => { joint.rotation[axis] = way * (state[name] ?? 0) * (REST[name] ?? 1); });
  return root;
}

/* A closed carton as one light box, for the Stack experiment. */
export function closedGeometry() {
  const { w, h, d } = CARTON;
  const geometry = new THREE.BoxGeometry(w, h, d);
  const { uv } = geometry.attributes;
  //          right               left             top                base              front              back
  const nets = [[188.8, 59, 55, 170], [23.8, 59, 55, 170], [78.8, 4, 110, 55], [78.8, 229, 110, 55], [78.8, 59, 110, 170], [243.8, 59, 110, 170]];
  const inset = 1.4;                                 // the corners of the flaps are rounded, so the box samples just inside them
  nets.forEach(([x, y, a, b], face) => {
    for (let i = 0; i < 4; i++) {
      const k = face * 4 + i;
      uv.setXY(k, (x + inset + uv.getX(k) * (a - inset * 2)) / SHEET[0], 1 - (y + inset + (1 - uv.getY(k)) * (b - inset * 2)) / SHEET[1]);
    }
  });
  return geometry;
}
