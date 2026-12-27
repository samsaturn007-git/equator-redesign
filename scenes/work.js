/* The work row: four solid pictures on a shallow arc, matched to the HTML frames beneath their buttons and labels. */
import { THREE, EQ, picture, color, clamp, lerp } from './engine.js';
import { slab, SLAB_VERTEX, cover, focal } from './slab.js';

export default async ({ canvas, wake }) => {
  const view = canvas.parentElement;
  const frames = [...view.querySelectorAll('.work__pic')];
  const images = frames.map((frame) => frame.querySelector('img'));
  images.forEach((img) => { img.loading = 'eager'; });
  await Promise.all(images.map((img) => img.decode()));
  const textures = await Promise.all(images.map((img) => picture(img.currentSrc)));

  const EYE = 1500;                                  // distance of the camera in CSS pixels, so sizes on screen match the frames
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 100, 4000);
  camera.position.z = EYE;
  const edge = color('text');
  const lamp = { value: new THREE.Vector3(0, 200, 520) };
  const boards = textures.map((map) => {
    const uniforms = { map: { value: map }, fit: { value: new THREE.Vector4(1, 1, 0, 0) }, bend: { value: 0 }, wave: { value: 0 }, wide: { value: 1 }, near: { value: 1 }, lamp, edge: { value: edge } };
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      uniforms,
      vertexShader: SLAB_VERTEX,
      fragmentShader: /* glsl */`
        uniform sampler2D map; uniform vec4 fit; uniform float near; uniform vec3 lamp, edge; varying vec2 u; varying vec3 W; varying float S; varying vec3 F;
        void main() {
          vec3 N = normalize(F);
          vec3 to = normalize(lamp - W);
          float side = clamp(N.z, 0.0, 1.0);
          if (S > 1.5) { gl_FragColor = vec4(edge * 0.42, 1.0); }
          else {
            vec3 c = texture2D(map, u * fit.xy + fit.zw).rgb;
            /* Facing the visitor the picture is exact. Turned away, it loses light. */
            float shade = mix(0.42, 1.0, smoothstep(0.86, 1.0, side)) * mix(0.62, 1.0, near);
            float sheen = pow(max(0.0, dot(normalize(to + vec3(0.0, 0.0, 1.0)), N)), 90.0) * smoothstep(1.0, 0.985, side) * 0.22;
            gl_FragColor = vec4(c * shade + sheen, 1.0);
          }
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, uniforms, w: 0, h: 0, x: 0, y: 0 };
  });

  let W = 1; let H = 1;
  let speed = 0; let before = EQ.work.x; let still = 0;
  const pointer = { x: 0, on: 0 };
  const move = (e) => { if (e.pointerType !== 'mouse') return; const box = canvas.getBoundingClientRect(); pointer.x = e.clientX - box.left - box.width / 2; pointer.on = 1; wake(); };
  view.addEventListener('pointermove', move);
  const unhear = EQ.hear('work', wake);
  const labels = frames.map((frame) => frame.querySelector('.work__label'));
  const v = new THREE.Vector3();

  return {
    resize(w, h) {
      W = w; H = h;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / EYE));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      frames.forEach((frame, i) => {
        const board = boards[i];
        const bw = frame.offsetWidth; const bh = frame.offsetHeight;
        if (board.w !== bw || board.h !== bh) {
          board.mesh.geometry.dispose();
          board.mesh.geometry = slab(bw, bh, 20, 16);
          board.uniforms.wide.value = bw;
          board.uniforms.fit.value = cover(textures[i], bw / bh, focal(images[i]));
        }
        Object.assign(board, { w: bw, h: bh, x: frame.parentElement.offsetLeft + bw / 2, y: bh / 2 });
      });
    },
    update(time, dt) {
      const target = (EQ.work.x - before) / Math.max(dt, 0.008);
      before = EQ.work.x;
      // The bend follows the speed of the row and is gone within 400ms of it stopping.
      speed += (clamp(target / 1600, -1, 1) - speed) * (1 - Math.exp(-dt * 11));
      if (Math.abs(speed) < 0.002) speed = 0;
      pointer.on *= 1;
      lamp.value.x += (pointer.x * pointer.on - lamp.value.x) * (1 - Math.exp(-dt * 9));
      let closest = 0;
      boards.forEach((board, i) => {
        const x = board.x + EQ.work.x - W / 2;
        const away = clamp(x / (W * 0.36), -1.25, 1.25);
        const focus = clamp(1 - Math.abs(EQ.work.focus - i));
        const lift = focus * focus * (3 - 2 * focus);
        const z = -70 * away * away + lift * 38;
        const { mesh, uniforms } = board;
        mesh.position.set(x * (EYE - z) / EYE, (H / 2 - board.y - (canvas.offsetTop * -1)) * (EYE - z) / EYE, z - 8);
        // The outer edge of a turned picture stays on the edge of its frame, so the row keeps the page margin.
        mesh.rotation.y = THREE.MathUtils.degToRad(-14) * clamp(away, -1, 1) + speed * 0.07;
        mesh.rotation.z = speed * -0.012;
        mesh.updateMatrixWorld();
        const outer = away < 0 ? -1 : 1;
        v.set(outer * board.w / 2, 0, 8).applyMatrix4(mesh.matrixWorld).project(camera);
        mesh.position.x += (x + outer * board.w / 2 - v.x * W / 2) * clamp(Math.abs(away) * 2.4);
        uniforms.bend.value = speed * speed * -46;
        uniforms.wave.value = speed * 17;
        uniforms.near.value = lerp(0.55, 1, lift);
        closest = Math.max(closest, lift);
        // The label stays on the corner of its turned picture.
        mesh.updateMatrixWorld();
        v.set(-board.w / 2, board.h / 2, 8).applyMatrix4(mesh.matrixWorld).project(camera);
        labels[i].style.setProperty('--lx', `${((v.x * W / 2 + W / 2) - (board.x - board.w / 2 + EQ.work.x)).toFixed(1)}px`);
        labels[i].style.setProperty('--ly', `${((H / 2 - v.y * H / 2) + canvas.offsetTop).toFixed(1)}px`);
      });
      still = speed === 0 && Math.abs(pointer.x - lamp.value.x) < 1 ? still + 1 : 0;
      return still < 3;
    },
    draw(gl) { gl.setRenderTarget(null); gl.render(scene, camera); },
    dispose() {
      unhear();
      view.removeEventListener('pointermove', move);
      labels.forEach((label) => { label.style.removeProperty('--lx'); label.style.removeProperty('--ly'); });
      boards.forEach(({ mesh }) => { mesh.geometry.dispose(); mesh.material.dispose(); });
      textures.forEach((x) => x.dispose());
    },
  };
};
