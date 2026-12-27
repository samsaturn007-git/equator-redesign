/* The hero table and the Night Ferry lake. Each is a lit and a dim picture rebuilt in depth, so a lamp can move through it,
   throw soft shadows and be followed by a real camera. */
import { THREE, EQ, picture, color, clamp, smooth, lerp, phone, quality } from './engine.js';
import { finish } from './finish.js';

/* Cameras of the original pictures. near: nearness range held in the red channel of the depth picture. lantern: its place on the picture.
   whole: the left and right end of what has to stay inside the panel during the move. */
const SETS = {
  hero: {
    wide: { depth: 'hero-studio-depth-wide', size: [1320, 800], near: [0.40619, 0.78954], pos: [0, 0.4, 1.95], target: [0, 0.125, 0], fov: 20.2, shift: 0, lantern: [0.5095, 0.5575] },
    tall: { depth: 'hero-studio-depth-tall', size: [600, 1250], near: [0.34957, 1.41771], pos: [0.06, 0.42, 2.35], target: [0.06, 0.1, 0], fov: 33.5, shift: -0.545, lantern: [0.158, 0.244], whole: [[0.094, 0.25, 2.36], [0.888, 0.2, 2.33]] },
  },
  film: {
    wide: { depth: 'night-ferry-depth-wide', size: [1264, 800], near: [0, 0.13334], pos: [0, 2.95, 6], target: [0, 2.62, -5], fov: 40, shift: 0, lantern: [0.668, 0.655], whole: [[0.6185, 0.68, 12.8], [0.976, 0.72, 10.5]] },
    tall: { depth: 'night-ferry-depth-tall', size: [750, 1000], near: [0, 0.13868], pos: [0, 3.25, 6.2], target: [0, 2.95, -5], fov: 46, shift: 0, lantern: [0.81, 0.67], whole: [[0.4, 0.75, 9.7], [0.883, 0.72, 12.4]] },
  },
};

// The table camera stays fixed. Sample its registered depth per visible pixel
// instead of transforming a dense grid of vertices outside the portrait crop.
const VERTEX = /* glsl */`
  uniform vec2 shift; uniform vec3 k;
  varying vec2 u; varying vec2 depthCoefficients;
  void main() {
    u = uv;
    depthCoefficients = vec2(projectionMatrix[2][2], projectionMatrix[3][2]);
    vec2 s = uv * 2.0 - 1.0 + shift;
    gl_Position = projectionMatrix * vec4(s * k.xy, -1.0, 1.0);
  }`;

const LAKE_VERTEX = /* glsl */`
  uniform mat4 B; varying vec2 u; varying float even;
  void main() { u = uv; even = -position.z; gl_Position = projectionMatrix * viewMatrix * B * vec4(position, 1.0); }`;

const COMMON = /* glsl */`
  uniform sampler2D lit, dim, dep; uniform mat4 B; uniform vec2 near, shift; uniform vec3 k;
  uniform vec3 lamp; uniform float rad, warm, time; uniform vec2 lantern; uniform vec2 grid;
  varying vec2 u;
  float deep(vec2 p) { float r = texture2D(dep, p).r; return 1.0 / max(mix(near.x, near.y, r * r), 1e-3); }
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float value(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float cloud(vec2 p) { float a = 0.0, w = 0.5; for (int i = 0; i < 4; i++) { a += w * value(p); p = p * 2.03 + 17.1; w *= 0.5; } return a; }
  /* Walks from the surface towards the lamp and looks for anything standing in between. */
  float shadow(vec3 from, vec3 to, float bias, float thick) {
    float dark = 0.0;
    float start = hash(gl_FragCoord.xy * 0.731 + 0.37);
    for (int i = 0; i < STEPS; i++) {
      vec3 q = mix(from, to, (float(i) + start) / float(STEPS) * 0.86 + 0.015);
      vec2 p = ((q.xy / -q.z) / k.xy - shift + 1.0) * 0.5;
      if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) break;
      float gap = -q.z - deep(p);
      dark = max(dark, smoothstep(bias, bias * 5.0, gap) * (1.0 - smoothstep(thick * 0.55, thick, gap)));
    }
    return dark;
  }`;

const TABLE = /* glsl */`
  varying vec2 depthCoefficients; uniform float low;
  void main() {
    float z = deep(u);
    vec3 V = vec3((u * 2.0 - 1.0 + shift) * k.xy * z, -z);
    gl_FragDepth = 0.5 * (1.0 - depthCoefficients.x + depthCoefficients.y / z);
    vec3 a = texture2D(lit, u).rgb, d = texture2D(dim, u).rgb;
    vec2 q = texture2D(dep, u).gb * 2.0 - 1.0;
    vec3 N = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
    vec3 to = lamp - V;
    float far = length(to);
    float fall = smoothstep(rad, rad * 0.12, far);
    float face = 0.42 + 0.58 * max(0.0, dot(N, to / far));
    float open = 1.0 - 0.72 * shadow(V, lamp, 0.006, 0.16);
    float w = clamp(fall * face * open * 1.55, 0.0, 1.0) * warm;
    /* As the lamp comes down to the boat, the top of the poster goes dark with its title before the edge of the picture reaches it. */
    d *= 1.0 - low * smoothstep(0.56, 0.7, u.y);
    vec3 c = mix(d, a, w);
    c *= 1.0 + 0.32 * w * smoothstep(rad * 0.5, 0.0, far);
    vec2 off = (u - lantern) * vec2(grid.x / grid.y, 1.0);
    c += a * smoothstep(0.016, 0.002, length(off)) * 5.0 * max(w, 0.12);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

const LAKE = /* glsl */`
  uniform float mist, rise; varying float even;
  void main() {
    vec2 q = texture2D(dep, u).gb * 2.0 - 1.0;
    float z = deep(u);
    vec3 V = vec3((u * 2.0 - 1.0 + shift) * k.xy * z, -z);
    vec3 P = (B * vec4(V, 1.0)).xyz;
    /* The water is flat and faces up. Everything else keeps still. */
    float water = smoothstep(0.93, 0.985, q.y) * smoothstep(0.16, 0.05, abs(P.y)) * smoothstep(95.0, 40.0, z);
    vec2 w = P.xz;
    float a1 = value(w * vec2(1.5, 3.4) + vec2(time * 0.22, time * 0.5)) - 0.5;
    float a2 = value(w * vec2(3.7, 8.2) - vec2(time * 0.3, -time * 0.42)) - 0.5;
    float a3 = value(w * vec2(0.45, 0.9) + time * 0.12) - 0.5;
    vec2 bend = vec2(a1 * 0.62 + a2 * 0.3, a1 * 0.5 + a3 * 0.9) * water * 0.021 * clamp(11.0 / z, 0.15, 1.5);
    /* Beside the boat the shared surface lies well in front of the water. There the ripples rest, so the thin hook and post keep their outline. */
    bend *= max(smoothstep(0.62, 0.8, even / z), smoothstep(34.0, 44.0, z));
    vec2 p = u + bend;
    /* A ripple may not pull the hull into the water. */
    vec2 qq = texture2D(dep, p).gb * 2.0 - 1.0;
    p = mix(u, p, smoothstep(0.9, 0.97, qq.y));
    vec3 a = texture2D(lit, p).rgb, d = texture2D(dim, p).rgb;
    vec3 N = normalize(vec3(q, sqrt(max(0.0, 1.0 - dot(q, q)))) + vec3(a1, 0.0, a2) * water * 0.5);
    vec3 to = lamp - V;
    float far = length(to);
    float fall = smoothstep(rad, rad * 0.06, far);
    /* On the water the lamp also shows as a long reflection towards the visitor. */
    float line = exp(-pow(abs(V.x / -V.z - lamp.x / -lamp.z) * 15.0, 2.0)) * water * smoothstep(-lamp.z + 1.5, -lamp.z - 3.0, z);
    float face = mix(0.5 + 0.5 * max(0.0, dot(N, to / far)), 0.85, water);
    float light = clamp(max(fall * face, line * (0.55 + a2 * 1.4)) * 1.25, 0.0, 1.0) * warm;
    light = max(light, warm * 0.42 * smoothstep(60.0, 300.0, z));
    vec3 c = mix(d, a, light);
    c += vec3(1.0, 0.52, 0.2) * line * warm * (0.05 + 0.16 * smoothstep(0.12, 0.42, a2 + a1 * 0.5));
    vec2 off = (u - lantern) * vec2(grid.x / grid.y, 1.0);
    /* Only the flame and its glass are brighter than white. The dark frame around them stays readable. */
    c += a * smoothstep(0.02, 0.004, length(off)) * smoothstep(0.45, 0.95, dot(a, vec3(0.3, 0.59, 0.11))) * 1.2 * warm;
    /* Mist in separate layers across the lake. Each one stands behind or in front of the boat, and warms near the lamp. */
    vec3 ray = normalize(V);
    for (int i = 0; i < LAYERS; i++) {
      float at = i == 0 ? 7.4 : i == 1 ? 14.5 : i == 2 ? 27.0 : 48.0;
      vec3 S = (B * vec4(ray * at / -ray.z, 1.0)).xyz;
      /* The layer right behind the boat sets in slowly. The thin hook is only half there in the depth picture, and a hard limit would cut it. */
      float seen = smoothstep(at - at * 0.12, at + at * (i == 1 ? 0.55 : 0.08), z);
      float low = smoothstep(2.7 + at * 0.06, 0.1, S.y) * smoothstep(-0.9 - at * 0.04, 0.15, S.y);
      float drift = cloud(vec2(S.x * 3.2 / at + time * (0.028 + 0.012 * float(i)) + float(i) * 7.3, S.y * 0.9 - time * 0.015));
      float part = mix(1.0, smoothstep(0.0, 0.5, abs(S.x / at - lamp.x / -lamp.z) + 0.1), rise);
      float thick = seen * low * smoothstep(0.3, 0.78, drift) * mist * part * (i == 0 ? 0.5 : 0.62);
      float glow = warm * exp(-dot((S.xy - (B * vec4(lamp, 1.0)).xy), (S.xy - (B * vec4(lamp, 1.0)).xy)) * 0.32);
      c = mix(c, mix(vec3(0.075, 0.105, 0.15), vec3(0.62, 0.33, 0.14), glow * 0.75), clamp(thick, 0.0, 0.85));
    }
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

/* Where the picture sits on the canvas, following the same crop as the still. */
function crop(img, w, h, ratio) {
  const at = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
  const bw = img.offsetWidth || w;
  const bh = img.offsetHeight || h;
  const width = Math.max(bw, bh * ratio);
  const height = width / ratio;
  return { x: img.offsetLeft + (bw - width) * at[0], y: img.offsetTop + (bh - height) * at[1], width, height };
}

/* The surface of the lake. The boat, its post and its lantern share one smooth depth that reaches well past their outline,
   so a camera move carries them as one piece and only stretches plain water. The picture runs on a little past its right
   edge as a mirror image, which gives the view room to follow the boat. */
const BEYOND = 0.1;
function surface(map, set, tan, ratio) {
  const cell = 4;
  const [w, h] = set.size.map((v) => Math.round(v / 2));
  const cols = Math.ceil(w / cell); const rows = Math.ceil(h / cell);
  const sheet = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const context = sheet.getContext('2d', { willReadFrequently: true });
  context.drawImage(map.image, 0, 0, w, h);
  const { data } = context.getImageData(0, 0, w, h);
  let near = new Float32Array(cols * rows).fill(0.008);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = Math.floor(y / cell) * cols + Math.floor(x / cell);
      near[i] = Math.max(near[i], lerp(set.near[0], set.near[1], (data[(y * w + x) * 4] / 255) ** 2));
    }
  }
  const at = (x, y) => near[clamp(y, 0, rows - 1) * cols + clamp(x, 0, cols - 1)];
  // The nearest thing spreads outwards first. The same distance is then smoothed, so the object itself stays rigid.
  const sweep = (reach, join) => {
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const next = new Float32Array(near.length);
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          let v = 0;
          for (let i = -reach; i <= reach; i += 1) v = join(v, at(x + i * dx, y + i * dy), reach * 2 + 1);
          next[y * cols + x] = v;
        }
      }
      near = next;
    }
  };
  const average = (sum, v, n) => sum + v / n;
  sweep(4, (a, b) => Math.max(a, b));
  sweep(2, average);
  sweep(2, average);

  const geometry = new THREE.PlaneGeometry(1, 1, Math.round(cols * (1 + BEYOND)), rows);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i += 1) {
    const u = uv.getX(i) * (1 + BEYOND);
    const v = uv.getY(i);
    const x = (u > 1 ? 2 - u : u) * w / cell - 0.5; const y = (1 - v) * h / cell - 0.5;
    const x0 = Math.floor(x); const y0 = Math.floor(y);
    const z = 1 / lerp(lerp(at(x0, y0), at(x0 + 1, y0), x - x0), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), x - x0), y - y0);
    uv.setX(i, u);
    position.setXYZ(i, (u * 2 - 1) * tan * ratio * z, (v * 2 - 1 + set.shift) * tan * z, -z);
  }
  return geometry;
}

/* Real salt on the table: small chamfered blocks that catch the lamp, with a soft contact shadow under each. */
function salt(set, uniforms) {
  const tall = set === SETS.hero.tall;
  const count = phone.matches ? 16 : 46;
  const shape = new THREE.Shape([[-0.38, -0.5], [0.38, -0.5], [0.5, -0.38], [0.5, 0.38], [0.38, 0.5], [-0.38, 0.5], [-0.5, 0.38], [-0.5, -0.38]].map(([x, y]) => new THREE.Vector2(x, y)));
  const block = new THREE.ExtrudeGeometry(shape, { depth: 0.8, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 1 }).center();
  const material = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, ink: { value: color('text') } },
    vertexShader: 'varying vec3 V; varying vec3 L; uniform mat4 A; void main(){ vec4 p = instanceMatrix * vec4(position, 1.0); L = position; V = (A * p).xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: /* glsl */`
      uniform vec3 lamp, ink; uniform float rad, warm; varying vec3 V; varying vec3 L;
      void main() {
        vec3 N = normalize(cross(dFdx(V), dFdy(V)));
        vec3 to = lamp - V; float far = length(to); to /= far;
        vec3 eye = normalize(-V);
        float fall = smoothstep(rad * 1.15, rad * 0.1, far) * warm;
        float face = max(0.0, dot(N, to));
        float through = pow(max(0.0, dot(-N, to)), 1.5) * 0.45;
        float spark = pow(max(0.0, dot(N, normalize(to + eye))), 60.0) * 2.2;
        float rim = pow(1.0 - max(0.0, dot(N, eye)), 3.0) * 0.35;
        float vein = 0.86 + 0.14 * sin(L.x * 9.0 + L.y * 13.0 + L.z * 7.0);
        vec3 c = ink * vein * (0.018 + fall * (0.1 + 0.62 * face + through + rim)) * mix(vec3(1.0), vec3(1.0, 0.86, 0.68), fall);
        gl_FragColor = vec4(c + vec3(1.0, 0.9, 0.76) * spark * fall, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const blob = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 u; void main(){ u = uv * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 u; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, 0.62 * smoothstep(1.0, 0.1, length(u))); }',
  });
  const blocks = new THREE.InstancedMesh(block, material, count);
  const shades = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blob, count);
  blocks.frustumCulled = shades.frustumCulled = false;
  let seed = 11;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const grains = Array.from({ length: count }, (_, i) => {
    // A loose spill in front of the cartons, with a few larger crystals nearer to the visitor.
    // They keep to open table, away from the supporting line and the buttons.
    const close = i % 4 === 0;
    const size = close ? 0.0045 + random() * 0.005 : 0.0022 + random() ** 2 * 0.0055;
    const x = tall ? -0.06 + random() * 0.3 : close ? 0.0 + random() * 0.1 : 0.03 + (random() + random()) * 0.21;
    const z = tall ? 0.13 + random() * 0.13 : close ? 0.2 + random() * 0.17 : 0.105 + random() * 0.07;
    return { x, z, size, turn: random() * 6.3, lean: (random() - 0.5) * 0.5, slide: 0.4 + random() * 0.9 };
  });
  const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const E = new THREE.Euler(); const S = new THREE.Vector3(); const T = new THREE.Vector3();
  // The print is stationary. Only the lighting changes from frame to frame.
  grains.forEach((g, i) => {
    const {x, z, size} = g;
    E.set(g.lean + Math.PI / 2, g.turn, g.lean);
    M.compose(T.set(x, size * 0.42, z), Q.setFromEuler(E), S.set(size, size, size));
    blocks.setMatrixAt(i, M);
    M.compose(T.set(x, 0.0012, z), Q.identity(), S.set(size * 2.6, 1, size * 2.2));
    shades.setMatrixAt(i, M);
  });
  blocks.instanceMatrix.needsUpdate = shades.instanceMatrix.needsUpdate = true;
  return { group: [shades, blocks], dispose() { [block, material, blob, shades.geometry].forEach((x) => x.dispose()); blocks.dispose(); shades.dispose(); } };
}

const relief = (name) => async ({ canvas, wake, renderer }) => {
  const lake = name === 'film';
  const box = canvas.parentElement;
  const [dimImage, litImage] = box.querySelectorAll('img');
  litImage.loading = dimImage.loading = 'eager';
  await Promise.all([litImage.decode(), dimImage.decode()]);
  const tall = litImage.currentSrc.includes('tall');
  const set = SETS[name][tall ? 'tall' : 'wide'];
  const ratio = set.size[0] / set.size[1];
  const [lit, dim, dep] = await Promise.all([picture(litImage.currentSrc, { mirror: lake }), picture(dimImage.currentSrc, { mirror: lake }), picture(`assets/images/${set.depth}.webp`, { data: true, mirror: lake })]);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(set.fov, ratio, 0.05, 2000);
  camera.position.fromArray(set.pos);
  camera.lookAt(...set.target);
  camera.updateMatrixWorld();
  const home = camera.matrixWorld.clone();
  const base = camera.projectionMatrix.clone();
  base.elements[9] += set.shift;
  const tan = Math.tan(THREE.MathUtils.degToRad(set.fov / 2));

  const small = phone.matches || quality.level > 1;
  const uniforms = {
    lit: { value: lit }, dim: { value: dim }, dep: { value: dep }, B: { value: home }, A: { value: home.clone().invert() },
    near: { value: new THREE.Vector2(...set.near) }, shift: { value: new THREE.Vector2(0, set.shift) }, k: { value: new THREE.Vector3(tan * ratio, tan, 0) },
    lamp: { value: new THREE.Vector3() }, rad: { value: 1 }, warm: { value: 1 }, time: { value: 0 },
    lantern: { value: new THREE.Vector2(set.lantern[0], 1 - set.lantern[1]) }, grid: { value: new THREE.Vector2(...set.size) },
    mist: { value: 1 }, rise: { value: 0 }, low: { value: 0 },
  };
  const mesh = new THREE.Mesh(lake ? surface(dep, set, tan, ratio) : new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms, vertexShader: lake ? LAKE_VERTEX : VERTEX, fragmentShader: COMMON + (lake ? LAKE : TABLE), defines: { STEPS: small ? 7 : 16, LAYERS: small ? 1 : 4 },
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  const crystals = lake ? null : salt(set, uniforms);
  if (crystals) scene.add(...crystals.group);

  const grade = finish(renderer, scene, camera, lake ? { bloom: 0.85, grain: 0.07 } : { bloom: 1.1, grain: 0.085 });
  let polished = quality.level === 0;

  let area = { x: 0, y: 0, width: 1, height: 1 };
  let W = 1; let H = 1;
  let glow = lake ? 0 : 1;
  const fit = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const unhear = [EQ.hear(`lamp:${name}`, wake), EQ.hear(`p:${name}`, wake)];

  /* The nearest point of the ground in the picture. The view never slides far enough to show what lies below it. */
  const ground = (x, y) => {
    const at = new THREE.Vector3((x * 2 - 1) * tan * ratio, (1 - 2 * y + set.shift) * tan, -1).transformDirection(home);
    return at.multiplyScalar(-camera.position.y / at.y).add(camera.position);
  };
  const foot = ground(0.5, 1);
  /* A point on the picture, at a given distance, in the space of the original camera. */
  const inside = (x, y, distance, out) => out.set((x * 2 - 1) * tan * ratio * distance, ((1 - 2 * y) + set.shift) * tan * distance, -distance);
  const inWorld = (mark) => inside(...mark, new THREE.Vector3()).applyMatrix4(home);
  const whole = set.whole?.map(inWorld);


  /* Moves the camera, then lays the picture over the canvas exactly like the still, enlarged by `zoom` and moved by x and y.
     Both are in units of half a canvas, with y up. */
  const project = () => camera.projectionMatrix.multiplyMatrices(fit, base);
  const pose = (side, forward, up, zoom, x, y) => {
    home.decompose(camera.position, camera.quaternion, camera.scale);
    camera.translateX(side);
    camera.translateZ(-forward);
    camera.position.y += up;
    camera.updateMatrixWorld();
    const tx = (area.x + area.width / 2) / W * 2 - 1; const ty = 1 - (area.y + area.height / 2) / H * 2;
    fit.set(area.width / W * zoom, 0, 0, tx * zoom + x, 0, area.height / H * zoom, 0, ty * zoom + y, 0, 0, 1, 0, 0, 0, 0, 1);
    project();
  };
  /* Where a point of the scene lands on the canvas, in the same units. */
  const seen = (at) => point.copy(at).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);

  /* Slides the view so that both ends stay inside the panel, with a margin in pixels. If they cannot, they are centred. */
  const keep = (margin, much = 1) => {
    const [from, to] = whole.map((at) => seen(at).x);
    const rim = 1 - margin / W * 2;
    fit.elements[12] += (-rim - from > rim - to ? -(from + to) / 2 : Math.min(Math.max(0, -rim - from), rim - to)) * much;
    project();
  };


  return {
    resize(w, h, pw, ph) {
      W = w; H = h;
      area = crop(litImage, w, h, ratio);
      grade.composer.setSize(pw, ph, false);
    },
    quality(level) { polished = level === 0; },
    /* The table lies exactly over its still only while the camera is at its start. */
    matches: () => lake || EQ.p[name] < 0.02,
    update(time) {
      const p = EQ.p[name];
      const light = EQ.lamp[name];
      const px = (light.x - area.x) / area.width;
      const py = (light.y - area.y) / area.height;
      uniforms.time.value = time;

      if (lake) {
        // Low over dark water at first, then up and towards the boat while the mist parts and the lantern takes hold.
        const climb = smooth(0, 0.72, p);
        const arrive = smooth(0.15, 1, p);
        glow = smooth(0.05, 0.62, p);
        uniforms.warm.value = lerp(0.08, 1, glow) * (1 + 0.035 * Math.sin(time * 7.1) * Math.sin(time * 3.3) + 0.02 * Math.sin(time * 17));
        uniforms.rise.value = smooth(0.12, 0.85, p);
        uniforms.mist.value = lerp(1, 0.55, uniforms.rise.value);
        inside(px, py, tall ? 11.6 : 12.1, uniforms.lamp.value);
        uniforms.rad.value = lerp(3.4, tall ? 6.4 : 7.2, glow);

        // The picture grows from its lower edge, so the extra height is above, where the low camera needs it.
        const zoom = lerp(1.09, 1, climb);
        pose(0, lerp(0, tall ? 0.9 : 1.5, arrive), lerp(-0.36, 0.08, climb), zoom, 0, (zoom - 1) * (area.y + area.height) / H * 2 - (zoom - 1));
        const below = seen(foot).y + 1;
        if (below > 0) { fit.elements[13] -= below * 1.02; project(); }
        keep(Math.max(22, W * 0.02));     // the whole hull, with a little water beside both ends
      } else {
        pose(0,0,0,1,0,0);
        // Keep the lamp and depth texture registered to the print, including in the enlarged view.
        inside(px, py, tall ? 2.06 : 1.68, uniforms.lamp.value);
        uniforms.rad.value = tall ? 0.92 : 0.86;
        uniforms.low.value = tall ? 0 : smooth(0, 0.42, p);
      }

      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      return false;
    },
    draw(gl, dt) {
      if (polished) grade.composer.render(dt); else { gl.setRenderTarget(null); gl.render(scene, camera); }
    },
    dispose() {
      unhear.forEach((fn) => fn());
      crystals?.dispose();
      [lit, dim, dep, mesh.geometry, mesh.material].forEach((x) => x.dispose());
      grade.composer.dispose();
    },
  };
};
export const hero = relief('hero');
export const film = relief('film');
