/* A solid board with rounded corners: a face, a back and an edge between them. Used by the work row and the services board. */
import { THREE } from './engine.js';

/* A grid pulled into a rounded rectangle, so the face can bend smoothly and still keep its corners. */
export function slab(width, height, radius, deep, across = 36) {
  const rows = [];
  const corner = 9;
  for (let i = 0; i <= corner; i++) rows.push(-height / 2 + radius * (1 - Math.cos(i / corner * Math.PI / 2)));
  for (let i = 1; i < 10; i++) rows.push(-height / 2 + radius + (height - 2 * radius) * i / 10);
  for (let i = corner; i >= 0; i--) rows.push(height / 2 - radius * (1 - Math.cos(i / corner * Math.PI / 2)));
  const half = (y) => { const over = Math.max(0, Math.abs(y) - (height / 2 - radius)); return width / 2 - radius + Math.sqrt(Math.max(0, radius * radius - over * over)); };
  const position = []; const uv = []; const side = []; const index = [];
  const cols = across + 1;
  const face = (z, kind) => {
    const start = position.length / 3;
    for (const y of rows) for (let i = 0; i <= across; i++) {
      const x = half(y) * (i / across * 2 - 1);
      position.push(x, y, z);
      uv.push(x / width + 0.5, y / height + 0.5);
      side.push(kind);
    }
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < across; i++) {
      const a = start + r * cols + i;
      if (kind === 0) index.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
      else index.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
  };
  face(deep / 2, 0);
  face(-deep / 2, 1);
  const ring = [];
  for (let i = 0; i <= across; i++) ring.push([half(rows[0]) * (i / across * 2 - 1), rows[0]]);
  for (let r = 1; r < rows.length; r++) ring.push([half(rows[r]), rows[r]]);
  for (let i = 1; i <= across; i++) ring.push([half(rows.at(-1)) * (1 - i / across * 2), rows.at(-1)]);
  for (let r = rows.length - 2; r >= 0; r--) ring.push([-half(rows[r]), rows[r]]);
  const start = position.length / 3;
  ring.forEach(([x, y]) => { for (const z of [deep / 2, -deep / 2]) { position.push(x, y, z); uv.push(x / width + 0.5, y / height + 0.5); side.push(2); } });
  for (let i = 0; i < ring.length - 1; i++) { const a = start + i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('side', new THREE.Float32BufferAttribute(side, 1));
  geometry.setIndex(index);
  return geometry;
}

export const SLAB_VERTEX = /* glsl */`
  attribute float side; uniform float bend, wave, wide; varying vec2 u; varying vec3 W; varying float S; varying vec3 F;
  void main() {
    u = uv; S = side;
    vec3 p = position;
    float t = p.x / wide * 2.0;
    p.z += bend * (1.0 - t * t) + wave * sin(t * 2.4 + uv.y * 1.6);
    p.y *= 1.0 + wave * 0.0006 * t;
    vec4 w = modelMatrix * vec4(p, 1.0);
    F = normalize(mat3(modelMatrix) * vec3(bend * 4.0 * t / wide - wave * 4.8 / wide * cos(t * 2.4 + uv.y * 1.6), 0.0, side < 0.5 ? 1.0 : side < 1.5 ? -1.0 : 0.0));
    W = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

/* object-fit: cover as a texture transform: scale and offset for a picture inside a frame. */
export function cover(texture, frame, at) {
  const own = texture.image.naturalWidth / texture.image.naturalHeight || texture.image.width / texture.image.height;
  const sx = Math.min(1, frame / own);
  const sy = Math.min(1, own / frame);
  return new THREE.Vector4(sx, sy, (1 - sx) * at[0], (1 - sy) * (1 - at[1]));
}
export const focal = (img) => getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
