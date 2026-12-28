/* Scrolling through the process folds one flat printed sheet into a closed Saltpan carton. */
import { THREE, EQ, clamp, smooth, lerp, color, phone } from './engine.js';
import { CARTON, paper, makeFolding, makeSeal, sealMaterial } from './carton.js';

const EYE = 1500;
export default async ({ wake }) => {
  const board = await paper();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 200, 4000);
  camera.position.z = EYE;
  const carton = makeFolding(board);
  const sealing = sealMaterial(color('accent'));
  const seal = makeSeal(sealing);
  seal.castShadow = true;
  // On the folding carton the front panel is the still one, half a carton in front of the middle.
  const face = new THREE.Group();
  face.position.z = -CARTON.d / 2;
  face.add(seal);
  carton.add(face);
  // The net reaches further to the right than to the left of the front panel, so it turns around its own middle.
  const body = new THREE.Group();
  body.add(carton);
  scene.add(body);

  const key = new THREE.DirectionalLight('#fff6ea', 3.1);
  key.castShadow = true;
  key.shadow.mapSize.set(phone.matches ? 1024 : 2048, phone.matches ? 1024 : 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0022;
  key.shadow.normalBias = 2.6;
  scene.add(key, key.target, new THREE.HemisphereLight('#f2ece4', '#3a2c20', 1.05));
  const rim = new THREE.DirectionalLight('#ffe2c4', 0);
  scene.add(rim);

  let flat = { x: 0, y: 0, s: 1 };
  let shut = { x: 0, y: 0, s: 1 };
  const unhear = EQ.hear('p:process', wake);
  const stage=document.querySelector('[data-carton]');

  return {
    resize(w, h) {
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / EYE));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      flat = { x: 0, y: 0, s: Math.min(w * 0.84 / 372, h * 0.86 / 300) };
      shut = { x: 0, y: -h * 0.03, s: Math.min(h * 0.8 / (CARTON.h * 1.12), w * 0.57 / 130) };
    },
    update() {
      const p = EQ.p.process;
      stage.style.setProperty('--folded', smooth(.34,.8,p).toFixed(3));
      const front = smooth(0, 0.3, p);                  // the sheet turns to the visitor
      const sides = smooth(0.35, 0.5, p);
      const back = smooth(0.42, 0.56, p);
      const s = (a, b) => smooth(a, b, p);
      carton.fold({
        sides, back, tab: s(0.36, 0.46),
        dustBase: s(0.52, 0.58), rearBase: s(0.55, 0.62), frontBase: s(0.58, 0.655),
        dustTop: s(0.67, 0.735), rearTop: s(0.705, 0.775), frontTop: s(0.745, 0.82),
      });
      const near = s(0.8, 0.87);                       // the seal arrives, then folds over the edge
      seal.visible = near > 0.01;
      seal.fold(s(0.865, 0.93), 0.6 + (1 - near) * 70);
      sealing.opacity = clamp(near * 1.6);
      const folded = smooth(0.34, 0.6, p);
      const last = s(0.84, 1);
      // While flat, the middle of the net is 24.7mm right of the front panel. Folded, it is half a carton behind it.
      carton.position.set(lerp(-32, 0, folded), 0, lerp(0, -CARTON.d / 2, folded));
      body.rotation.set(
        lerp(-.42, .025, front) + .38 * s(.31,.52) - .14*last,
        lerp(0.42, 0.06, front) - .74 * s(.30,.52) + .27*last,
        lerp(-0.2, 0, front)-.09*last,
      );
      const at = smooth(0.38, 0.64, p);
      body.position.set(lerp(flat.x, shut.x, at), lerp(flat.y, shut.y, at), 0);
      // It comes closer only once the lid is down, so the open flaps stay inside the panel.
      const size = lerp(lerp(flat.s, shut.s, 0.12 * at), shut.s, smooth(0.62, 0.84, p));
      body.scale.setScalar(size);
      key.position.set(body.position.x - 420 + 190 * last, body.position.y + 620, 760);
      key.target.position.copy(body.position);
      key.intensity = 3 + 0.75 * last;
      rim.position.set(700, 200, -300);
      rim.intensity = 0.7 * folded;
      const view = key.shadow.camera;
      const reach = 260 * size;
      if (view.right !== reach) { view.left = view.bottom = -reach; view.right = view.top = reach; view.near = 200; view.far = 2200; view.updateProjectionMatrix(); }
      return false;
    },
    draw(gl) {
      gl.shadowMap.enabled = true;
      gl.setRenderTarget(null);
      gl.render(scene, camera);
      gl.shadowMap.enabled = false;
    },
    dispose() {
      unhear();
      board.dispose();
      sealing.dispose();
      key.shadow.map?.dispose();
      scene.traverse((o) => o.geometry?.dispose());
    },
  };
};
