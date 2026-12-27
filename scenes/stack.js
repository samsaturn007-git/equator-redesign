/* Stack: six Saltpan cartons with weight and friction on a real table. One unit is a decimetre. */
import * as CANNON from 'cannon-es';
import { THREE, EQ, color, clamp, phone } from './engine.js';
import { CARTON, paper, closedGeometry, makeSeal, sealMaterial } from './carton.js';

const MM = 0.01;
const HALF = [CARTON.w * MM / 2, CARTON.h * MM / 2, CARTON.d * MM / 2];
const STEP = 1 / 120;
const COLOURS = ['', 'pink', 'black', 'pink', '', 'black'];
/* Where the six cartons stand: across, depth and a slight turn. Shuffle goes through these in order. */
const SETS = [
  [[-2.95, -0.1, 0.16], [-1.62, 0.1, -0.12], [-0.3, -0.12, 0.06], [1.02, 0.12, -0.2], [2.3, -0.08, 0.14], [3.42, 0.14, -0.1]],
  [[-3.2, 0.2, -0.2], [-2.0, -0.5, 0.1], [-0.72, 0.1, 0.24], [0.6, -0.45, -0.08], [1.85, 0.25, 0.12], [3.15, -0.3, -0.22]],
  [[-3.35, -0.35, 0.08], [-2.1, 0.3, -0.18], [-0.9, -0.3, 0.2], [0.95, -0.3, -0.16], [2.15, 0.3, 0.1], [3.4, -0.35, -0.06]],
  [[-2.7, 0.35, 0.26], [-1.5, -0.4, -0.1], [-0.2, 0.3, 0.02], [1.15, -0.4, 0.16], [2.4, 0.3, -0.24], [3.5, -0.4, 0.04]],
];
const BOUND = { x: 4.15, z: 1.1, y: 7.2 };

export default async ({ canvas, wake }) => {
  const names = ['', 'pink', 'black'];
  const boards = Object.fromEntries(await Promise.all(names.map(async (name) => [name, await paper(name)])));
  const still = () => EQ.reduced.matches;

  /* ---------- What is seen ---------- */
  const scene = new THREE.Scene();
  const ink = color('canvas');
  scene.background = ink;
  scene.fog = new THREE.Fog(ink, 13, 24);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 60);
  const top = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.42, 4.3), new THREE.MeshStandardMaterial({ color: '#8a6143', roughness: 0.55 }));
  top.position.set(0, -0.21, -0.25);
  top.receiveShadow = true;
  // A wall in lamplight behind the table, so the black cartons stand out as well.
  const wall3 = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: '#5a4a3f', roughness: 0.9 }));
  wall3.position.set(0, 6, -4.6);
  const glow = new THREE.PointLight('#ffb67c', 26, 0, 2);
  glow.position.set(-1.2, 4.2, -2.4);
  scene.add(top, wall3, glow);
  const key = new THREE.DirectionalLight('#fff0dc', 4);
  key.position.set(-5, 9, 6.5);
  key.castShadow = true;
  const size = phone.matches ? 1024 : 2048;
  key.shadow.mapSize.set(size, size);
  Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 7.5, bottom: -4, near: 1, far: 24 });
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 5;
  scene.add(key, new THREE.HemisphereLight('#e9e4de', '#4a3020', 0.9));

  const geometry = closedGeometry().scale(MM, MM, MM);
  const sealing = sealMaterial(color('accent'));
  sealing.transparent = false;
  const seal = makeSeal(sealing);
  seal.geometry.scale(MM, MM, MM);
  const ring = new THREE.LineBasicMaterial({ color: color('accent') });
  const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(HALF[0] * 2 + 0.07, HALF[1] * 2 + 0.07, HALF[2] * 2 + 0.07));

  /* ---------- What has weight ---------- */
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -62, 0), allowSleep: true });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.solver.iterations = 24;
  world.defaultContactMaterial.friction = 0.55;
  world.defaultContactMaterial.restitution = 0.04;
  world.defaultContactMaterial.contactEquationStiffness = 4e7;
  world.defaultContactMaterial.contactEquationRelaxation = 4;
  const wall = (x, y, z, rx, ry) => { const body = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() }); body.position.set(x, y, z); body.quaternion.setFromEuler(rx, ry, 0); world.addBody(body); };
  wall(0, 0, 0, -Math.PI / 2, 0);
  wall(-BOUND.x - 0.55, 0, 0, 0, Math.PI / 2);
  wall(BOUND.x + 0.55, 0, 0, 0, -Math.PI / 2);
  wall(0, 0, -BOUND.z - 0.6, 0, 0);
  wall(0, 0, BOUND.z + 0.5, 0, Math.PI);
  const cartons = COLOURS.map((name, i) => {
    const mesh = new THREE.Mesh(geometry, boards[name].box);
    mesh.castShadow = mesh.receiveShadow = true;
    const dot = new THREE.Mesh(seal.geometry, sealing);
    dot.receiveShadow = true;
    const outline = new THREE.LineSegments(edges, ring);
    outline.visible = false;
    mesh.add(dot, outline);
    mesh.userData.i = i;
    scene.add(mesh);
    const body = new CANNON.Body({ mass: 1, shape: new CANNON.Box(new CANNON.Vec3(...HALF)), linearDamping: 0.06, angularDamping: 0.16, allowSleep: true, sleepSpeedLimit: 0.35, sleepTimeLimit: 0.16 });
    world.addBody(body);
    return { mesh, body, outline };
  });

  /* ---------- Arranging ---------- */
  let set = 0;
  let held = null;                  // the carton in the hand
  let chosen = 2;                   // the carton the arrow keys point at
  let byKey = false;
  let left = 0;                     // time not yet simulated
  const goal = new CANNON.Vec3();
  const lay = (drop) => {
    held = null;
    SETS[set].forEach(([x, z, turn], i) => {
      const { body } = cartons[i];
      body.wakeUp();
      body.velocity.setZero(); body.angularVelocity.setZero();
      body.position.set(x, HALF[1] + (drop && !still() ? 0.7 + i * 0.28 : 0.002), z);
      body.quaternion.setFromEuler(0, turn, 0);
    });
    if (still()) finish();
  };
  const upright = (body) => body.quaternion.vmult(CANNON.Vec3.UNIT_Y).y;
  const awake = () => held || cartons.some(({ body }) => body.sleepState !== CANNON.Body.SLEEPING);
  /* Without motion the whole fall is worked out at once and only the result is shown. */
  const finish = () => { for (let i = 0; i < 480 && awake(); i++) advance(); cartons.forEach(({ body }) => body.sleep()); };
  const count = () => cartons.filter((c) => c !== held && upright(c.body) > 0.985 && c.body.velocity.lengthSquared() < 0.5).length;

  /* The carton below the hand decides the depth, so a carton lands on it and not in front of it. */
  const depthFor = (x) => {
    let best = null;
    cartons.forEach((c) => { if (c !== held && Math.abs(c.body.position.x - x) < 0.8 && c.body.position.y < goal.y && (!best || c.body.position.y > best.body.position.y)) best = c; });
    return best ? best.body.position.z : held.body.position.z;
  };
  const q = new CANNON.Quaternion(); const turnAxis = new CANNON.Vec3();
  function steer() {
    const { body } = held;
    body.wakeUp();
    goal.z = depthFor(goal.x);
    // The hand pulls the carton along with a slight delay.
    const pull = (a, b, max) => clamp((a - b) * 13, -max, max);
    body.velocity.set(pull(goal.x, body.position.x, 26), pull(goal.y, body.position.y, 26), pull(goal.z, body.position.z, 9));
    // While it is held it rights itself and faces the visitor.
    q.copy(body.quaternion).conjugate(q);
    if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    turnAxis.set(q.x, q.y, q.z).scale(18, turnAxis);
    body.angularVelocity.copy(turnAxis);
    body.angularVelocity.z -= clamp(body.velocity.x * 0.05, -0.8, 0.8);
  }
  function advance() { if (held) steer(); world.step(STEP); }

  /* ---------- The hand ---------- */
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const point = new THREE.Vector3();
  const grip = { x: 0, y: 0 };
  let W = 1; let H = 1;
  const cast = (x, y) => ray.setFromCamera({ x: x / W * 2 - 1, y: 1 - y / H * 2 }, camera);
  const limit = () => { goal.x = clamp(goal.x, -BOUND.x, BOUND.x); goal.y = clamp(goal.y, HALF[1] + 0.03, BOUND.y); };
  const sync = () => cartons.forEach(({ mesh, body }) => { mesh.position.copy(body.position); mesh.quaternion.copy(body.quaternion); });
  const mark = () => {
    const stage = canvas.parentElement;
    const keys = stage.matches(':focus-visible');
    cartons.forEach((c, i) => { c.outline.visible = keys && (held ? c === held && byKey : i === chosen); });
    stage.classList.toggle('is-holding', Boolean(held));
  };
  const say = () => { mark(); EQ.say('stack'); wake(); };
  const lift = (c, keys) => {
    held = c;
    byKey = keys;
    chosen = cartons.indexOf(c);
    goal.copy(c.body.position);
    if (keys) goal.y += 0.45;
    limit();
    if (still()) place();
    say();
  };
  const release = () => {
    if (!held) return;
    const { body } = held;
    held = null;
    body.velocity.scale(0.35, body.velocity);
    body.angularVelocity.scale(0.3, body.angularVelocity);
    body.wakeUp();
    if (still()) { body.velocity.setZero(); body.angularVelocity.setZero(); finish(); }
    say();
  };
  /* With reduced motion a held carton is simply where the hand is. */
  const place = () => { goal.z = depthFor(goal.x); held.body.position.copy(goal); held.body.quaternion.set(0, 0, 0, 1); held.body.velocity.setZero(); held.body.angularVelocity.setZero(); };

  const hand = EQ.stack = {
    down(x, y) {
      cast(x, y);
      const [hit] = ray.intersectObjects(cartons.map((c) => c.mesh), false);
      if (!hit) return;
      if (held) release();
      const c = cartons[hit.object.userData.i];
      plane.constant = -hit.point.z;
      grip.x = c.body.position.x - hit.point.x;
      grip.y = c.body.position.y - hit.point.y;
      lift(c, false);
    },
    move(x, y) {
      if (!held || byKey) return;
      cast(x, y);
      if (!ray.ray.intersectPlane(plane, point)) return;
      goal.x = point.x + grip.x;
      goal.y = point.y + grip.y;
      limit();
      if (still()) place();
      wake();
    },
    up() { if (held && !byKey) release(); },
    drop() { release(); },
    key(event, isDown) {
      const move = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, 0.3], ArrowDown: [0, -0.3], PageUp: [0, 0.9], PageDown: [0, -0.9] }[event.key];
      if (event.key === ' ') {
        if (isDown && !event.repeat) { if (held) release(); else lift(cartons[chosen], true); }
        return true;
      }
      if (!move) return false;
      if (!isDown) return true;
      if (held) {
        goal.x += move[0];
        goal.y += move[1];
        limit();
        if (still()) place();
      } else if (move[0]) {
        const row = [...cartons].sort((a, b) => a.body.position.x - b.body.position.x);
        chosen = cartons.indexOf(row[clamp(row.indexOf(cartons[chosen]) + Math.sign(move[0]), 0, 5)]);
      }
      say();
      return true;
    },
    reset() { set = 0; lay(true); say(); },
    shuffle() { set = (set + 1) % SETS.length; lay(true); say(); },
    mark() { mark(); wake(); },
    live() { const n = count(); return `${n} carton${n === 1 ? '' : 's'} standing`; },
  };

  lay(false);
  finish();
  sync();
  EQ.say('stack');
  let told = '';
  return {
    resize(w, h) {
      W = w; H = h;
      camera.aspect = w / h;
      // The whole table edge to edge fits, whatever the shape of the stage.
      const wide = 9.1;
      const far = Math.max(wide / 2 / Math.tan(THREE.MathUtils.degToRad(15)) / camera.aspect, 10.8);
      camera.position.set(0, 2.3 + far * 0.13, far);
      camera.lookAt(0, camera.aspect > 1.1 ? 2.5 : 2.2, 0);
      scene.fog.near = far + 4; scene.fog.far = far + 16;
      camera.updateProjectionMatrix();
    },
    update(time, dt) {
      if (!still() && !EQ.lab?.paused) {
        left = Math.min(left + dt, 0.05);
        while (left >= STEP) { advance(); left -= STEP; }
      }
      sync();
      const now = hand.live();
      if (now !== told) { told = now; EQ.say('stack'); }
      return Boolean(!still() && !EQ.lab?.paused && awake());
    },
    draw(gl) {
      gl.shadowMap.enabled = true;
      gl.setRenderTarget(null);
      gl.render(scene, camera);
      gl.shadowMap.enabled = false;
    },
    dispose() {
      if (EQ.stack === hand) EQ.stack = null;
      canvas.parentElement.classList.remove('is-holding');
      Object.values(boards).forEach((b) => b.dispose());
      [geometry, edges, seal.geometry, sealing, ring, top.geometry, top.material, wall3.geometry, wall3.material].forEach((x) => x.dispose());
      key.shadow.map?.dispose();
    },
  };
};
