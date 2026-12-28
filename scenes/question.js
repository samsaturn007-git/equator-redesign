/* A second use of the opening's vermilion plate. Each plate sits normal to
   the centreline of the question mark. Opening an answer turns the stack. */
import { THREE } from './engine.js';
import { finGeometry } from './orbit.js';

const vertexShader=`
  varying vec3 normalV, pos;
  varying float cavity;
  void main(){
    vec4 q=instanceMatrix * vec4(position,1.);
    pos=(modelViewMatrix*q).xyz;
    normalV=normalMatrix*mat3(instanceMatrix)*normal;
    cavity=abs(normal.z);
    gl_Position=projectionMatrix*vec4(pos,1.);
  }`;
const fragmentShader=`
  varying vec3 normalV, pos;
  varying float cavity;
  void main(){
    vec3 n=normalize(normalV);
    vec3 l=normalize(vec3(-.32,.9,.54));
    float soft=clamp(.54+.56*dot(n,l),0.,1.);
    float shine=pow(max(0.,dot(reflect(-l,n),normalize(-pos))),14.);
    vec3 color=mix(vec3(.66,.05,.002),vec3(1.32,.34,.052),soft);
    color+=vec3(.56,.52,.35)*shine;
    color*=1.-.44*cavity*cavity;
    gl_FragColor=vec4(color,1.);
  }`;

export default function question({canvas,wake}){
  const camera=new THREE.PerspectiveCamera(25,1,.1,26);
  const scene=new THREE.Scene();
  const path = new THREE.CatmullRomCurve3([
    [-.92,.91,0],[-.8,1.38,.05],[-.28,1.69,.19],[.42,1.61,.33],[.87,1.18,.24],
    [.86,.64,.03],[.5,.23,-.1],[.06,-.16,0],[0,-.68,.22]
  ].map(p=>new THREE.Vector3(...p)));
  const count=78, dot=12;
  const fin=new THREE.InstancedMesh(finGeometry(),new THREE.ShaderMaterial({vertexShader,fragmentShader}),count+dot);
  const item=new THREE.Object3D(), cross=new THREE.Vector3(), normal=new THREE.Vector3();
  const axis=new THREE.Vector3(0,0,1);
  for(let i=0;i<count+dot;i++) {
    const t=i/(count-1), disk=i>=count;
    const p=disk?new THREE.Vector3(0,-1.34-(i-count)*.066,.24):path.getPointAt(t);
    const tangent=disk?new THREE.Vector3(0,-1,0):path.getTangentAt(t);
    normal.crossVectors(axis,tangent).normalize();
    cross.crossVectors(tangent,normal);
    item.matrix.makeBasis(normal,cross,tangent);
    item.quaternion.setFromRotationMatrix(item.matrix);
    item.rotateZ(disk?-.19:.36*Math.sin(t*Math.PI*2));
    item.position.copy(p);
    item.scale.set(.56,1.04,1.19);
    item.updateMatrix();
    fin.setMatrixAt(i,item.matrix);
  }
  fin.frustumCulled=false;
  scene.add(fin);
  let x=0,y=0,tx=0,ty=0;
  const panel=canvas.closest('.faq');
  const controller=new AbortController();
  const options={signal:controller.signal};
  panel.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;
    const r=panel.getBoundingClientRect();
    ty=(e.clientX-r.left)/r.width-.5;
    tx=((e.clientY-r.top)/r.height-.5)*.42;
    wake();
  },options);
  panel.addEventListener('pointerleave',()=>{tx=ty=0;wake();},options);
  panel.addEventListener('toggle',e=>{if(e.target.open){y-=.54;wake();}},{...options,capture:true});
  return {
    resize(w,h){camera.aspect=w/h;camera.position.z=10.35;camera.updateProjectionMatrix();},
    update(time,dt){
      x+=(tx-x)*(1-Math.exp(-dt*7));y+=(ty-y)*(1-Math.exp(-dt*7));
      fin.rotation.set(.21+x,-.5+y*.62,-.15,'YXZ');
      return Math.abs(x-tx)+Math.abs(y-ty)>.001;
    },
    draw(gl){gl.render(scene,camera);},
    dispose(){controller.abort();fin.geometry.dispose();fin.material.dispose();fin.dispose();}
  };
}
