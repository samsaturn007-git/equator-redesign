/* The same boat twice. The change from paper to film runs along the hull, from bow to stern, while the camera drifts past it. */
import { THREE, EQ, picture, color, smooth } from './engine.js';

export default async ({ canvas, wake }) => {
  const [paperImage, filmImage] = canvas.parentElement.querySelectorAll('img');
  paperImage.loading = filmImage.loading = 'eager';
  await Promise.all([paperImage.decode(), filmImage.decode()]);
  const [paper, film, depth] = await Promise.all([picture(paperImage.currentSrc), picture(filmImage.currentSrc), picture('assets/images/ferry-pair-depth.webp', { data: true })]);
  const uniforms = { a: { value: paper }, b: { value: film }, d: { value: depth }, p: { value: 0 }, v: { value: 0.5333 }, sway: { value: new THREE.Vector2() }, edge: { value: color('accent') } };
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`
      uniform sampler2D a, b, d; uniform float p, v; uniform vec2 sway; uniform vec3 edge; varying vec2 u;
      vec4 at(sampler2D t, vec2 q) { return texture2D(t, vec2(q.x, 1.0 - q.y)); }
      vec2 paperOf(vec2 f) { return f * 0.9147 + vec2(0.0199, 0.1242); }
      void main() {
        vec2 f = vec2(0.03 + u.x * 0.94, 0.03 + (1.0 - u.y) * 0.94);
        /* Near parts travel further than far parts, so the flat picture gains a little parallax. */
        float hull = at(d, f).b;
        vec2 f1 = f; vec2 f2 = f;
        for (int i = 0; i < 6; i++) {
          float r = at(d, paperOf(f1)).r; f1 = f + sway * (r * r - 0.42);
          float g = at(d, f2).g; f2 = f + sway * (g * g - 0.42);
        }
        hull = at(d, mix(f1, f2, 0.5)).b;
        float w = smoothstep(-0.07, 0.07, p * 1.14 - 0.07 - hull);
        float seam = 1.0 - abs(w * 2.0 - 1.0);
        vec2 fold = vec2(0.0, seam * seam * 0.012);
        vec3 c = mix(at(a, paperOf(f1) + fold).rgb, at(b, f2 - fold).rgb, w);
        gl_FragColor = vec4(c + edge * seam * seam * 0.09, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  const unhear = EQ.hear('p:statement', wake);
  return {
    resize(w, h) { uniforms.v.value = h / w * 0.8; },
    update() {
      const p = EQ.p.statement;
      uniforms.p.value = smooth(0.02, 0.98, p) * 0.6 + p * 0.4;
      uniforms.sway.value.set((p - 0.5) * 0.07, (0.5 - p) * 0.016);
      return false;
    },
    draw(gl) { gl.setRenderTarget(null); gl.render(scene, camera); },
    dispose() { unhear(); [paper, film, depth, mesh.geometry, mesh.material].forEach((x) => x.dispose()); },
  };
};
