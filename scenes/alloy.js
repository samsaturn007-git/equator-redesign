/* A single polished length of metal bent around a three-lobed path. The surface
   has a slightly fluted cross-section. Only its orientation changes on drag. */
import { THREE, clamp } from './engine.js';

const tau = Math.PI * 2;
class Trefoil extends THREE.Curve {
  getPoint(t, point = new THREE.Vector3()) {
    const a = tau*t;
    return point.set(Math.sin(a)+2*Math.sin(2*a), Math.cos(a)-2*Math.cos(2*a), -1.08*Math.sin(3*a));
  }
}

function casting() {
  const curve = new Trefoil();
  const length = 324, sides = 72;
  const geo = new THREE.TubeGeometry(curve, length, .69, sides, true);
  const {position, normal} = geo.attributes;
  const v = new THREE.Vector3(), p = v.clone(), n = v.clone(), delta = v.clone();
  const path = curve.getSpacedPoints(length);
  const exposure = new Float32Array(position.count);
  for (let i=0; i<=length; i++) {
    const a = i/length*tau;
    for(let j=0;j<=sides;j++){
      const k = i*(sides+1)+j;
      const b = j/sides*tau;
      n.fromBufferAttribute(normal,k);
      const radius = .69 + .11*Math.cos(3*a) + .067*Math.sin(3*b + 4*a) + .025*Math.sin(5*b + 7*a);
      p.copy(path[i]).addScaledVector(n,radius);
      position.setXYZ(k,p.x,p.y,p.z);
      // Precompute how much of each vertex's hemisphere sees another bend.
      let occlusion = 0;
      for(let s=0;s<length;s+=6) {
        delta.subVectors(path[s],p);
        const d = Math.max(.01,delta.length());
        occlusion += Math.max(0,n.dot(delta)/d) / (d*d);
      }
      exposure[k]=Math.exp(-.25*occlusion);
    }
  }
  geo.setAttribute('exposure',new THREE.BufferAttribute(exposure,1));
  geo.computeVertexNormals();
  // Average both seams left by the tube's UV layout.
  const blend = (a,b) => {
    n.fromBufferAttribute(normal,a).add(v.fromBufferAttribute(normal,b)).normalize();
    normal.setXYZ(a,n.x,n.y,n.z); normal.setXYZ(b,n.x,n.y,n.z);
  };
  for(let i=0;i<=length;i++) blend(i*(sides+1),i*(sides+1)+sides);
  for(let j=0;j<=sides;j++) blend(j,length*(sides+1)+j);
  return geo;
}

// An analytic reflection studio. The two white panels are interrupted by black
// flags, and the lowest panel picks up the colour of the project's orange paper.
const vertexShader = `
  attribute float exposure;
  varying vec3 N,P;
  varying float ao;
  void main(){
    N = normalMatrix*normal;
    vec4 pos = modelViewMatrix*vec4(position,1.);
    P = pos.xyz;
    ao = exposure;
    gl_Position = projectionMatrix*pos;
  }
`;
const fragmentShader = `
  varying vec3 N,P;
  varying float ao;
  float panel(float x,float a,float b,float softness) {
    return smoothstep(a-softness,a+softness,x)*(1.-smoothstep(b-softness,b+softness,x));
  }
  void main(){
    vec3 n=normalize(N), eye=normalize(-P), r=reflect(-eye,n);
    float fres=pow(1.-max(0.,dot(eye,n)),3.);
    float y=r.y+.24*r.x-.1*r.z;
    float ceiling=panel(y,.21,.93,.025)*(.4+.56*smoothstep(.17,.89,y));
    float floorLight=panel(y,-.85,-.22,.10)*(.16+.57*smoothstep(-.8,-.2,y));
    float side=panel(r.x-.17*r.y,-.97,-.54,.02)*smoothstep(-.4,.8,r.z);
    float flag=panel(r.z+.35*r.y,-.48,.1,.026)*smoothstep(.02,.34,r.x);
    float stripe=panel(y,.055,.105,.012)+panel(y,-.147,-.125,.008);
    float v=.058+.12*(.5+.5*r.x)+ceiling+floorLight+side+.75*stripe;
    v *= 1.-flag*.92;
    vec3 col=vec3(.90,.94,1.)*v;
    col+=vec3(.8,.86,.96)*smoothstep(.943,.999,dot(r,normalize(vec3(.43,.76,.8))));
    col=mix(col,vec3(1.,.25,.055)*(.65+.35*r.x),panel(y,-.965,-.76,.022)*smoothstep(-.7,.1,r.z));
    col=col*(.12+.94*ao)+fres*vec3(.28,.30,.33);
    col+=(fract(sin(dot(gl_FragCoord.xy,vec2(37.73,13.41)))*43758.545)-.5)*.018;
    gl_FragColor=vec4(col,1.);
  }
`;

export default function alloy({canvas,wake}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(33,1,.1,40);
  const metal = new THREE.Mesh(casting(),new THREE.ShaderMaterial({vertexShader,fragmentShader}));
  scene.add(metal);
  const host=canvas.parentElement;
  const reset=host.parentElement.querySelector('[data-alloy-reset]');
  const controller=new AbortController();
  const on=(el,key,fn)=>el.addEventListener(key,fn,{signal:controller.signal});
  let tx=.19, ty=-.36, x=tx, y=ty, held=null, ready=false;
  const home=()=>{tx=.19;ty=-.36;wake();};
  on(reset,'click',home);
  on(host,'pointerdown',e=>{
    if(e.button!==0) return;
    held={id:e.pointerId, x:e.clientX, y:e.clientY, tx, ty};
    host.setPointerCapture(e.pointerId);
  });
  on(host,'pointermove',e=>{
    if(held?.id!==e.pointerId)return;
    const gain=5/host.clientWidth;
    tx=held.tx+(e.clientY-held.y)*gain;
    ty=held.ty+(e.clientX-held.x)*gain;
    wake();
  });
  on(host,'lostpointercapture',()=>held=null);
  on(host,'keydown',e=>{
    const steps={ArrowLeft:[0,-.22],ArrowRight:[0,.22],ArrowUp:[-.22,0],ArrowDown:[.22,0]};
    if(e.key==='Home'){home(); e.preventDefault();return;}
    if(!steps[e.key])return;
    e.preventDefault();
    tx+=steps[e.key][0];ty+=steps[e.key][1];wake();
  });
  const seen = new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)) { ready=true; seen.disconnect();wake(); }
  },{threshold:.18});
  seen.observe(host);
  let start=null;
  return {
    resize(w,h) {
      camera.aspect=w/h;
      camera.position.z=13.9/Math.min(1,w/h);
      camera.updateProjectionMatrix();
    },
    update(time,dt) {
      if(ready) start ??= time;
      const phase=start===null?1:clamp((time-start)/3);
      const swing=Math.sin(phase*Math.PI)**2;
      x+=(tx-x)*(1-Math.exp(-dt*9));
      y+=(ty-y)*(1-Math.exp(-dt*9));
      metal.rotation.set(x+.2*swing,y+.6*swing,.36-.18*swing,'YXZ');
      return phase<1 || Math.abs(tx-x)+Math.abs(ty-y)>.0008;
    },
    draw(gl){gl.render(scene,camera);},
    dispose(){controller.abort();seen.disconnect();metal.geometry.dispose();metal.material.dispose();}
  };
}
