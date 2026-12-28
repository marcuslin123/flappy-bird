import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=s=>document.querySelector(s), pi=Math.PI, rand=Math.random, sin=Math.sin, cos=Math.cos
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.prepend(renderer.domElement)
const scene=new T.Scene(), cam=new T.PerspectiveCamera(58,1,.07,180)
const group=parent=>{let g=new T.Group();parent.add(g);return g}
function mesh(parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m
}
function texture(path){
 let t=new T.TextureLoader().load(path);t.colorSpace=T.SRGBColorSpace;return t
}
const lagoon=texture('lagoon.jpg'), grove=texture('grove.webp')
scene.fog=new T.FogExp2(0x99cdd4,.011)
scene.add(new T.HemisphereLight(0xfffbea,0xffcd96,1.52))
const sun=new T.DirectionalLight(0xfff2ca,2.25)
sun.position.set(-6,9,-4);scene.add(sun)
const sky=mesh(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:lagoon,fog:false}),0,0,-106)
const bird=group(scene), wings=[]
const plumage=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.85})
function paint(geo,fn){
 let p=geo.attributes.position,c=[]
 for(let i=0;i<p.count;i++)c.push(...fn(p.getX(i),p.getY(i),p.getZ(i)).toArray())
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3));return geo
}
function fluff(x,y,z,a,b,c){
 const gold=new T.Color(0xff9800)
 const body=paint(new T.SphereGeometry(1,64,40),(x,y)=>gold.clone().lerp(new T.Color(0xffeb53),.5+.5*y))
 mesh(bird,body,plumage,x,y,z).scale.set(a,b,c)
 let pos=[],cols=[]
 for(let i=0;i<18000;i++){
  let u=rand()*pi*2,v=rand()*2-1,r=Math.sqrt(1-v*v),X=r*cos(u),Z=r*sin(u)
  let base=new T.Vector3(X*a,v*b,Z*c),tip=base.clone().multiplyScalar(1.02+rand()*.023)
  tip.z+=.034;tip.y-=.012
  let color=gold.clone().lerp(new T.Color(0xffef64),.48+v*.42).multiplyScalar(.78+rand()*.29+v*.23-X*.16)
  pos.push(base.x-.006,base.y-.003,base.z,base.x+.006,base.y+.003,base.z,...tip.toArray())
  cols.push(...color.toArray(),...color.toArray(),...color.multiplyScalar(1.16).toArray())
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 mesh(bird,g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),x,y,z)
}
fluff(0,0,0,.406,.376,.47)
fluff(0,.254,-.29,.347,.34,.336)
// Each vane curves around a raised shaft, with a warm shadow at its root.
function feather(length,width,hue){
 const g=new T.PlaneGeometry(1,1,10,20),p=g.attributes.position,colors=[]
 for(let i=0;i<p.count;i++){
  let v=p.getX(i)+.5,u=p.getY(i)*2
  let w=width*Math.pow(Math.max(0,sin(v*pi)),.46)*(1.2-.45*v)
  p.setXYZ(i,v*length,.065*sin(v*pi)-w*.36*Math.abs(u)+.03*v*v,u*w+.09*v*v)
  colors.push(...new T.Color(0xde6900).lerp(new T.Color(hue),Math.min(1,v*1.5+.16)).multiplyScalar(1.08-.25*Math.abs(u)+rand()*.08).toArray())
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g
}
for(let side of [-1,1]){
 let pivot=group(bird);pivot.position.set(side*.23,.05,-.095);pivot.scale.x=side;wings.push(pivot)
 let parts=[]
 for(let layer=0;layer<3;layer++)for(let i=0;i<=15;i++){
  let f=i/15,L=(1.23-.62*f+.07*sin(f*6))*(1-.24*layer)
  parts.push(feather(L,.106-layer*.012,layer===0?0xffce36:0xffdf43)
   .rotateX(.38).rotateY(.27-1.65*f).translate(.15*sin(pi*f),layer*.048-i*.005,0))
 }
 mesh(pivot,mergeGeometries(parts),plumage)
}
let tail=[]
for(let i=-6;i<=6;i++)tail.push(feather(.56-.003*i*i,.083,0xffc231).rotateX(.22).rotateY(-pi/2+i*.09).rotateX(.23).translate(0,-.093-.003*Math.abs(i),.215))
mesh(bird,mergeGeometries(tail),plumage)
// Glossy enamel and recessed, dark pipe interiors
lagoon.mapping=T.EquirectangularReflectionMapping
const enamel=new T.MeshStandardMaterial({color:0x19bb46,roughness:.23,metalness:.27,envMap:lagoon,envMapIntensity:1.35})
enamel.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
 float stripe=dot(normal,normalize(vec3(-.65,.05,.76)));
 float rim=pow(1.-abs(normal.z),2.);
 outgoingLight=outgoingLight*(.46+.44*smoothstep(-.54,1.,stripe))+
 vec3(.84,1.,.74)*(.65*pow(max(0.,stripe),120.)+.24*pow(max(0.,dot(normal,normalize(vec3(.81,0.,.58)))),75.)+.46*rim);
 #include <opaque_fragment>`)
}
const inside=new T.MeshBasicMaterial({color:0x063323})
const lathe=points=>new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),64)
const tube=lathe([[.78,-16],[.78,-.67],[.8,-.63],[.91,-.63],[.96,-.58],[.96,-.06],[.91,0],[.76,0],[.71,-.04]])
const hole=lathe([[.71,-.04],[.71,-2],[0,-2]])
const gates=Array.from({length:7},()=>{
 let gate=group(scene)
 for(let sign of [-1,1]){
  let pipe=group(gate);if(sign===1)pipe.rotation.z=pi
  mesh(pipe,tube,enamel);mesh(pipe,hole,inside)
 }
 return gate
})
const banks=[]
for(let i=0;i<22;i++){
 const side=i%2?1:-1,w=8+rand()*11
 let island=mesh(scene,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:grove,alphaTest:.44,color:new T.Color().setScalar(.54+rand()*.52)}))
 island.scale.set(side*w,w*(.45+rand()*.4),1)
 island.rotation.y=-side*(.35+rand()*.65)
 island.position.set(side*(5+rand()*4+w*.38),island.scale.y*.46,3-i*4.7)
 island.userData.x=island.position.x; banks.push(island)
}
// Reflect the course from below the water line.
renderer.localClippingEnabled=true
enamel.clippingPlanes=inside.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),0)]
const mirror=cam.clone(),target=new T.WebGLRenderTarget(640,360)
const water=mesh(scene,new T.PlaneGeometry(260,108),new T.ShaderMaterial({
 uniforms:{ref:{value:target.texture},time:{value:0},travel:{value:0}},
 vertexShader:`varying vec4 clip; varying vec3 wp;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(wp,1.);gl_Position=clip;}`,
 fragmentShader:`uniform sampler2D ref; uniform float time,travel;varying vec4 clip; varying vec3 wp;
 float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 p=(wp.xz-vec2(0,travel))*vec2(2.,5.);
 float n=noise(p+time*.7)*.55+noise(p*2.8-time)*.3+noise(p*7.+time*2.)*.15;
 vec2 uv=.5+.5*clip.xy/clip.w;uv.y=1.-uv.y;
 vec3 reflection=texture2D(ref,uv+vec2(n-.5,noise(p*.9)-.5)*.075).rgb;
 float deep=noise(p*.034)*.6+.4*n;
 vec3 lake=mix(vec3(.001,.086,.122),vec3(.018,.79,.65),deep*deep);
 lake*=.61+.39*smoothstep(0.,1.75,length(wp.xz));float glint=smoothstep(.74,.88,n)*max(.08,1.-abs(uv.x-.24)*3.);
 gl_FragColor=vec4(mix(lake,reflection,.36+.47*smoothstep(6.,48.,clip.w))+glint,1.);
 #include <colorspace_fragment>
 }`
}),0,0,-49)
water.rotation.x=-pi/2
// Irregular mossy stones at the edge of the rapids.
const stone=paint(new T.IcosahedronGeometry(1,5),(x,y,z)=>{
 let moss=y+sin(11*x)*.12+sin(19*z)*.11+rand()*.25
 return new T.Color(moss>.69?0x79952d:0x515344).multiplyScalar((.47+rand()*.64)*(.76+y*.4))
})
const coords=stone.attributes.position
for(let i=0;i<coords.count;i++){
 let x=coords.getX(i),y=coords.getY(i),z=coords.getZ(i)
 let n=1+.085*sin(x*7+y)*cos(z*6)+.034*sin(24*y+x*5)*cos(21*z)
 coords.setXYZ(i,x*n,y*n,z*n)
}
stone.computeVertexNormals()
const granite=new T.MeshStandardMaterial({vertexColors:true})
granite.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 objectPos;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nobjectPos=position;')
 s.fragmentShader=`varying vec3 objectPos;
 float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float grit(vec3 p){
 vec3 f=fract(p);vec3 i=floor(p);f=f*f*(3.-2.*f);vec3 a=vec3(1,0,0),b=a.yxz,c=a.yzx;
 return mix(mix(mix(hash3(i),hash3(i+a),f.x),mix(hash3(i+b),hash3(i+a+b),f.x),f.y),
 mix(mix(hash3(i+c),hash3(i+a+c),f.x),mix(hash3(i+b+c),hash3(i+a+b+c),f.x),f.y),f.z);}
 `+s.fragmentShader.replace('#include <color_fragment>',`
 vec3 q=objectPos*vec3(6.,11.,6.);
 float grain=grit(q)+.65*grit(q*3.1)+.43*grit(q*11.)+.29*grit(q*24.);
 float moss=smoothstep(1.62,1.92,grain+objectPos.y*.87);
 diffuseColor.rgb=mix(vec3(.16,.15,.12),vec3(.16,.23,.026),moss)*pow(max(.05,grain-.29),3.)*smoothstep(-.15,.65,objectPos.y);
 `)
}
const rocks=new T.InstancedMesh(stone,granite,86)
scene.add(rocks)
const stones=Array.from({length:rocks.count},(_,i)=>{
 const obj=new T.Object3D(),r=.25+rand()**2*1.45
 obj.scale.set(r*1.3,r*(.5+rand()*.45),r)
 obj.rotation.y=rand()*pi
 obj.position.set((i%2?1:-1)*(5.5+rand()*5),-r*.19,7-rand()*90)
 return obj
})
// Cascades at intervals along the banks.
const cascades=[-1,1].map((side,i)=>{
 const fall=mesh(scene,new T.PlaneGeometry(3.4,7,24,24),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{t:{value:0}},
  vertexShader:`varying vec2 v;void main(){v=uv;vec3 p=position;
   p.z+=1.-pow(uv.y,6.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec2 v;uniform float t;
  float h(float n){return fract(sin(n)*4312.73);}
  void main(){float x=v.x+.007*sin(v.y*22.+t*6.);
   float f=h(floor(x*92.));float a=sin(v.y*30.+t*21.+f*18.);
   float alpha=(.37+.48*f+.14*a)*smoothstep(0.,.26,min(x,1.-x))*(1.-smoothstep(.75,1.,v.y));
   alpha*=smoothstep(.0,.12,v.y)*(1.-smoothstep(28.,48.,1./gl_FragCoord.w));gl_FragColor=vec4(.83,.97,1.,alpha);
   #include <colorspace_fragment>
  }`
 }),side*7,3.44,-16-i*43)
 fall.rotation.y=-side*1.16
 return fall
})
const dustGeo=new T.BufferGeometry(),dust=new Float32Array(900)
for(let i=0;i<dust.length;i+=3){
 dust[i]=(rand()-.5)*24;dust[i+1]=rand()*13;dust[i+2]=rand()*-38
}
dustGeo.setAttribute('position',new T.BufferAttribute(dust,3))
const pollen=new T.Points(dustGeo,new T.PointsMaterial({color:0xfff4af,size:.038,transparent:true,opacity:.83}))
scene.add(pollen)
let mode='menu',y=4,v=0,score=0,best=0,elapsed=0,distance=0,lastFlap=0,muted=false,audio,ended=0
try{best=Number(localStorage.wildwing||0)}catch{}
$('#best').textContent=best
function sound(freq,end,duration,volume=.06){
 if(!audio||muted)return
 let osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration)
 g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 osc.connect(g).connect(audio.destination);osc.start();osc.stop(t+duration)
}
function state(next){
 mode=next
 let playing=mode==='fly'
 $('#pause').hidden=!playing
 $('#score').hidden=!playing
 $('h1').hidden=$('.action').hidden=playing
 if(!playing){
  $('h1').innerHTML=mode==='paused'?'PAUSED':'SCORE <em>'+score+'</em>'
  $('span').textContent=mode==='paused'?'RESUME':'RETRY'
 }
}
function setGate(g,z,h){
 g.position.set(0,h,z)
 const half=Math.max(1.39,1.96-score*.018)
 g.children[0].position.y=-half;g.children[1].position.y=half
 g.userData={half,passed:false}
}
function nextHeight(h){return Math.max(2.85,Math.min(6.8,h+(rand()-.5)*3.4))}
function flap(){
 if(mode==='over'&&performance.now()-ended<380)return
 audio??=new AudioContext();if(audio.state==='suspended')audio.resume()
 if(mode==='paused'){state('fly');return}
 if(mode!=='fly'){
  score=0;y=4;$('#score').textContent=0
  let h=4.2
  gates.forEach((g,i)=>{setGate(g,-15-i*13,h);h=nextHeight(h)})
  state('fly')
 }
 v=5.6;lastFlap=elapsed;sound(320,116,.13,.035)
}
function crash(){
 ended=performance.now();state('over');sound(146,27,.48,.17)
}
function update(dt){
 const move=dt*(mode==='fly'?Math.min(13,9+score*.12):mode==='menu'?1.25:0)
 distance+=move
 stones.forEach((obj,i)=>{
  obj.position.z+=move
  if(obj.position.z>7)obj.position.z-=90
  obj.updateMatrix();rocks.setMatrixAt(i,obj.matrix)
 })
 rocks.instanceMatrix.needsUpdate=true
 for(const fall of cascades){
  fall.position.z+=move
  if(fall.position.z>7)fall.position.z-=86
  fall.material.uniforms.t.value=elapsed
  fall.material.uniforms.t.needsUpdate=true
 }
 for(let b of banks){b.position.z+=move;if(b.position.z>7)b.position.z-=103.4
 b.position.x=b.userData.x*(1+Math.pow(Math.max(0,-b.position.z)/54,2))
 }
 for(let i=2;i<dust.length;i+=3){dust[i]+=move;if(dust[i]>5)dust[i]-=38}
 dustGeo.attributes.position.needsUpdate=true
 if(mode!=='fly')return
 v=Math.max(-10,v-19*dt);y+=v*dt
 if(y<.32||y>9.7)return crash()
 for(let g of gates){
  g.position.z+=move
  let z=g.position.z
  if(Math.abs(z)<1.15&&Math.abs(y-g.position.y)>g.userData.half-.26)return crash()
  if(z>=1.15&&!g.userData.passed){
   g.userData.passed=true;$('#score').textContent=++score;sound(740,1450,.21)
   if(score>best){$('#best').textContent=best=score;try{localStorage.wildwing=best}catch{}}
  }
  if(z>8){
   let far=gates.reduce((a,b)=>a.position.z<b.position.z?a:b)
   setGate(g,far.position.z-13,nextHeight(far.position.y))
  }
 }
}
$('#play').onclick=flap
$('#pause').onclick=()=>state('paused')
$('#sound').onclick=()=>{
 muted=!muted;$('#sound').ariaLabel=muted?'Unmute':'Mute'
 $('#wave').setAttribute('d',muted?'M15 9l6 6m0-6-6 6':'M15 8q4 4 0 8M18 5q7 7 0 14')
}
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
renderer.domElement.onpointerdown=e=>{if(e.button===0)flap()}
onkeydown=e=>{
 if(e.repeat)return
 if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();flap()}
 if(['Escape','KeyP'].includes(e.code)&&['fly','paused'].includes(mode))state(mode==='fly'?'paused':'fly')
}
document.onvisibilitychange=()=>{if(document.hidden&&mode==='fly')state('paused')}
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.sqrt(2400000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
 target.setSize(Math.round(innerWidth*.54),Math.round(innerHeight*.54))
}
onresize=resize;resize()
let last=performance.now()
function render(now){
 let dt=Math.min(.08,(now-last)/1000);last=now
 
 if(mode!=='paused')elapsed+=dt
 while(dt>0){let step=Math.min(dt,.01);update(step);dt-=step}
 const menu=mode==='menu',t=elapsed,aspect=cam.aspect
 cam.position.set(0,menu?4.4:2.95+y*.56,menu?4.45:5.55)
 cam.rotation.x=menu?-.13:-.103
 sky.scale.y=Math.max(158,cam.aspect*128/1.78);sky.scale.x=sky.scale.y*1.78
 sky.position.y=cam.position.y+sky.scale.y*.191-9
 bird.position.y=menu?3.54+.055*sin(t*2.4):y
 bird.scale.setScalar(menu?Math.min(1,aspect*1.32):Math.min(.68,aspect*1.12))
 bird.rotation.set(menu?.07:.055*v,menu?.14*sin(t*1.5):0,.04*sin(t*2))
 wings.forEach(w=>w.rotation.z=w.scale.x*(menu?.4+.21*sin(t*3):.22+.18*sin(t*9)+.85*Math.exp(-5*(t-lastFlap))*cos(19*(t-lastFlap))))
 for(let gate of gates){
  gate.position.x=sin(distance*.055)*Math.min(5,Math.max(0,-gate.position.z-2)**2*.004)
  gate.visible=!menu&&gate.position.z<3.8
  const shrink=1-T.MathUtils.smoothstep(gate.position.z,1.1,3.8)
  gate.scale.set(shrink,1,shrink)
 }
 water.material.uniforms.time.value=t;water.material.uniforms.travel.value=distance
 mirror.copy(cam);mirror.position.y*=-1;mirror.rotation.x*=-1
 water.visible=false;renderer.setRenderTarget(target);renderer.render(scene,mirror)
 water.visible=true;renderer.setRenderTarget(null);renderer.render(scene,cam)
}
renderer.setAnimationLoop(render)
