/* A single rounded fin, repeated around a twisting circular spine.
   Faces taper towards the inner radius so their spacing stays even through the turn. */
import { THREE, clamp } from './engine.js';

const TAU = Math.PI * 2;
const count = 144;
let introduced = false;

export function finGeometry() {
  const positions = [], normals = [], indices = [];
  const slices = 8;
  const ring = 4 * (slices + 1);
  for (let layer = 0; layer <= 6; layer++) {
    const theta = (layer / 6 - .5) * Math.PI;
    const bevel = .014 * Math.cos(theta);
    for (let side = 0; side < 4; side++) {
      const cx = (side === 0 || side === 3 ? 1 : -1) * .54;
      const cy = (side === 0 || side === 1 ? 1 : -1) * .30;
      for (let step = 0; step <= slices; step++) {
        const angle = (side + step / slices) * TAU / 4;
        const x = Math.cos(angle), y = Math.sin(angle);
        positions.push(cx + (.125+bevel)*x, cy + (.125+bevel)*y, .0221*Math.sin(theta));
        normals.push(x*Math.cos(theta), y*Math.cos(theta), Math.sin(theta));
      }
    }
    for (let j=0;j<ring;j++) {
      const a=layer*ring+j, b=layer*ring+(j+1)%ring;
      if(layer) indices.push(a-ring,b-ring,b,b,a,a-ring);
      if((layer===0 || layer===6) && j>0 && j<ring-1) {
        if(layer) indices.push(layer*ring,a,b);
        else indices.push(0,b,a);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setIndex(indices);
  return geometry;
}

// Softbox reflections and a narrow occlusion falloff where each plate shelters its neighbour.
const vertexShader = `
  varying vec3 vNormal, vLocal, vWorld;
  varying float vRadius;
  void main() {
    vec3 local = position;
    vec3 pos = (instanceMatrix * vec4(local.xy,0.,1.)).xyz;
    vRadius = length(pos.xy);
    local.z *= vRadius;
    vec4 world = modelMatrix * instanceMatrix * vec4(local,1.);
    vNormal = normalMatrix * mat3(instanceMatrix) * normal;
    vLocal = position;
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
const fragmentShader = `
  varying vec3 vNormal,vLocal,vWorld;
  varying float vRadius;
  uniform vec2 lightShift;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition-vWorld);
    vec3 L = normalize(vec3(-.65+lightShift.x,.86+lightShift.y,.55));
    vec3 R = reflect(-V,N);
    vec2 q = abs(vLocal.xy)-vec2(.54,.32);
    float edge = .139 - (length(max(q,0.)) + min(max(q.x,q.y),0.));
    float open = exp(-max(0.,edge)*27./vRadius);
    float ambient = smoothstep(.56,1.55,vRadius);
    float key = max(dot(N,L),0.);
    float top = smoothstep(-.65,.95,N.y);
    float sheen = pow(max(0., dot(R,L)),12.);
    float rim = pow(1.-max(0.,dot(N,V)),3.);
    float bounce = smoothstep(-.9,1.6,vWorld.y);
    float value = (.28+.36*top+.50*key+.13*bounce+.06*rim)*(.48+.52*ambient);
    value *= .17+.83*open;
    vec3 red = mix(vec3(.10,.002,.001),vec3(1.,.145,.018),smoothstep(.035,.72,value));
    red += vec3(.21,.23,.095)*smoothstep(.58,1.25,value);
    red *= .92 + .15*open;
    red += vec3(.63,.48,.31) * open * (sheen*.54 + rim*.33) * (.27+.73*ambient);
    red += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453)-.5)*.022;
    gl_FragColor = vec4(red,1.);
  }
`;

export default function orbit({canvas, wake}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(23, 8/7, .1, 30);
  camera.position.z = 10.1;
  const shift = new THREE.Vector2();
  const material = new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{lightShift:{value:shift}}});
  const fins = new THREE.InstancedMesh(finGeometry(),material,count);
  fins.frustumCulled = false;
  const plate = new THREE.Object3D();
  // The core is visible in the narrow spaces between plates, where virtually no light reaches.
  const core = new THREE.Mesh(new THREE.TorusGeometry(1.31,.275,24,144),
    new THREE.MeshBasicMaterial({color:0x591302}));
  fins.add(core);
  scene.add(fins);
  const hero = canvas.closest('.hero');
  const controller = new AbortController();
  const opts = {signal:controller.signal,passive:true};
  let x=0, y=0, scroll=0;
  const readScroll = () => {
    scroll = clamp(-hero.getBoundingClientRect().top / hero.offsetHeight);
    wake();
  };
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    x = event.clientX / innerWidth - .5;
    y = event.clientY / hero.offsetHeight - .5;
    wake();
  },opts);
  hero.addEventListener('pointerleave',()=>{x=y=0; wake();},opts);
  window.addEventListener('scroll',readScroll,opts);
  readScroll();
  let progress = scroll;
  // One turn of light over the ribs, starting and ending at the photographed pose.
  const introduce = !introduced && scroll < .05;
  introduced = true;
  let firstFrame;
  return {
    resize(w,h) {
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    },
    update(time, dt) {
      const ease = 1 - Math.exp(-dt*6);
      shift.x += (x-shift.x)*ease;
      shift.y += (y-shift.y)*ease;
      progress += (scroll-progress)*ease;
      firstFrame ??= time;
      const phase = introduce ? clamp((time-firstFrame)/3.6) : 1;
      const wave = Math.sin(phase*Math.PI) ** 2;
      const turn = .26*shift.x + progress*1.25 + wave*.22;
      for(let i=0; i<count; i++) {
        const a = i/count * TAU;
        const radius = 1.31;
        plate.position.set(Math.cos(a)*radius,Math.sin(a)*radius,.135*Math.sin(2*a+turn));
        plate.rotation.set(-Math.PI/2, 0, a, 'ZXY');
        plate.rotateZ(a*.5+.30+turn);
        plate.updateMatrix();
        fins.setMatrixAt(i,plate.matrix);
      }
      fins.instanceMatrix.needsUpdate = true;
      fins.rotation.set(.73+shift.y*.3+progress*.34, -.15+shift.x*.25-wave*.11, .65+turn*.35,'ZXY');
      fins.scale.setScalar(1-.18*progress);
      return phase<1 || Math.abs(shift.x-x)+Math.abs(shift.y-y)+Math.abs(scroll-progress)>.0005;
    },
    draw(renderer) { renderer.render(scene,camera); },
    dispose() { controller.abort(); core.geometry.dispose(); core.material.dispose(); fins.geometry.dispose(); material.dispose(); fins.dispose(); }
  };
}
