import * as T from 'three'
import {fledgling} from './bird.js'
import {landscape,climate} from './river.js'
import {horizon} from './sky.js'
import {impactEffects} from './impact.js'
import {river} from './water.js'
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
const lagoon=texture('lagoon.jpg'), atlas=texture('horizons.webp')
scene.fog=new T.FogExp2(0xc6e1ce,.025)
const fill=new T.HemisphereLight(0xfffbea,0xffcd96,1.42)
scene.add(fill)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
const sun=new T.DirectionalLight(0xfff2ca,2.25)
sun.castShadow=true
sun.shadow.mapSize.set(1536,1536)
Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.5,far:65})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.035;sun.shadow.bias=-.00032;sun.shadow.radius=2
sun.target.position.set(0,2,-8)
scene.add(sun,sun.target)
const drawSky=horizon(scene,lagoon,atlas)
const primary=texture('primary.webp')
const {bird,pose}=fledgling(scene,primary,texture('down.webp'))
const impact=impactEffects(scene,primary)
let fall=null,run=0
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
  const shell=mesh(pipe,tube,enamel);shell.castShadow=shell.receiveShadow=true;mesh(pipe,hole,inside)
 }
 return gate
})
// Reflect the course from below the water line.
renderer.localClippingEnabled=true
enamel.clippingPlanes=inside.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),0)]
const mirror=cam.clone(),target=new T.WebGLRenderTarget(640,360)
const water=river(scene,target)
// Irregular mossy stones at the edge of the rapids.
const stone=new T.IcosahedronGeometry(1,3)
const coords=stone.attributes.position
for(let i=0;i<coords.count;i++){
 let x=coords.getX(i),y=coords.getY(i),z=coords.getZ(i)
 let n=1+.085*sin(x*7+y)*cos(z*6)+.034*sin(24*y+x*5)*cos(21*z)
 coords.setXYZ(i,x*n,y*n,z*n)
}
stone.computeVertexNormals()
const granite=new T.MeshStandardMaterial()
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
 diffuseColor.rgb=mix(vec3(.16,.15,.12),vec3(.16,.23,.026),moss)*pow(max(.05,grain-.29),3.)*smoothstep(-.43,.55,objectPos.y);
 `)
}
granite.clippingPlanes=enamel.clippingPlanes
const drawBanks=landscape(scene,texture('branch.webp'),texture('palm.webp'),granite,stone,{
 willow:texture('willow.webp'),canopy:texture('canopy.webp'),banana:texture('banana.webp'),flowers:texture('flowers.webp')
})
// Cascades at intervals along the banks.
const cascades=[-1,1,-1,1].map((side,i)=>{
 const fall=mesh(scene,new T.PlaneGeometry(3.4,7,24,24),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{t:{value:0}},
  vertexShader:`varying vec2 v;void main(){v=uv;vec3 p=position;
   p.z+=1.-pow(uv.y,6.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec2 v;uniform float t;
  float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
   float x=v.x+.028*noise(vec2(v.x*16.,v.y*8.+t*2.));
   vec2 stream=vec2(x*36.,v.y*8.+t*4.);
   float spray=noise(stream)*.51+noise(stream*vec2(4.,2.))*.33+noise(stream*9.)*.16;
   float sheet=noise(vec2(x*16.,t*.22+v.y))*.8+.4;
   float mist=exp(-v.y*7.)*sin(v.x*3.14)*(.6+noise(v*11.+t));
   float alpha=smoothstep(.14,.74,spray*sheet)*smoothstep(.02,.26,min(x,1.-x))*(1.-smoothstep(.73,1.,v.y));
   alpha=min(.95,alpha+mist)*(1.-smoothstep(32.,56.,1./gl_FragCoord.w));
   gl_FragColor=vec4(vec3(.68,.84,.97)*(.55+spray*.78+mist*.28),alpha);
   #include <colorspace_fragment>
  }`
 }),side*7,3.44,-16-i*23)
 fall.userData.side=side;fall.rotation.y=-side*1.16
 return fall
})
const dustGeo=new T.BufferGeometry(),dust=new Float32Array(900)
for(let i=0;i<dust.length;i+=3){
 dust[i]=(rand()-.5)*24;dust[i+1]=rand()*13;dust[i+2]=rand()*-38
}
dustGeo.setAttribute('position',new T.BufferAttribute(dust,3))
const pollen=new T.Points(dustGeo,new T.PointsMaterial({color:0xfff4af,size:.038,transparent:true,opacity:.83}))
scene.add(pollen)
let mode='menu',y=4,v=0,score=0,best=0,elapsed=0,distance=0,lastFlap=0,muted=false,audio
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
let previousGap=0
function setGate(g,z,h){
 g.position.set(0,h,z)
 const low=1.66-Math.min(.24,score*.011)
 let half=previousGap===0?2.04:low+rand()*.56
 if(Math.abs(previousGap-half)<.13)half=low+((half-low+.28)%.56)
 previousGap=half
 g.children[0].position.y=-half;g.children[1].position.y=half
 g.userData={half,passed:false}
}
function nextHeight(h){
 // Always change elevation. Keep climbs within reach at maximum speed.
 const up=h<4.1||h<5.8&&rand()<.5
 const room=up?7.1-h:h-2.68
 const step=1.04+rand()*(Math.min(room,up?2.58:3.14)-1.04)
 return h+(up?step:-step)
}
function flap(){
 if(mode==='fall')return
 audio??=new AudioContext();if(audio.state==='suspended')audio.resume()
 if(mode==='paused'){state('fly');return}
 if(mode!=='fly'){
  if(mode==='over')run++
  fall=null;score=0;distance=0;y=4;$('#score').textContent=0
  let h=4.2;previousGap=0
  gates.forEach((g,i)=>{setGate(g,-15-i*13,h);h=nextHeight(h)})
  state('fly')
 }
 v=5.6;lastFlap=elapsed;sound(320,116,.13,.035)
}
function crash(gate){
 const pipe=!!gate
 fall={age:0,wet:-1,x:0,z:0,height:y,pipe,side:rand()<.5?-1:1,
  rim:pipe&&y<gate.position.y?gate.position.y-gate.userData.half+.25:0,
  contact:gate?.position.z??-2}
 mode='fall';$('#pause').hidden=true
 v=pipe&&y<gate.position.y?2.25:-1.3
 if(pipe)sound(164,31,.36,.2)
}
function tumble(dt){
 fall.age+=dt
 const {age,side,pipe,contact}=fall
 if(fall.wet<0){
  // Brief impact compression followed by rebound away from the pipe.
  const t=Math.max(0,age-(pipe?.065:0))
  if(pipe){
   const glance=contact>-.94?1.31:.34
   fall.x=side*glance*(1-Math.exp(-6*t))
   fall.z=(contact>0?-.42:.82)*(1-Math.exp(-5*t))
   if(!t)return
  }
  v-=16*dt;y+=v*dt
  if(fall.rim&&contact>-.94&&Math.hypot(fall.x,fall.z-contact)<1.12){
   y=Math.max(y,fall.rim)
  }
  if(y<.18){
   fall.wet=0;y=.18;v=0;sound(430,48,.32,.1)
  }
 }else{
  fall.wet+=dt
  y=.12-.21*Math.sin(fall.wet*10)*Math.exp(-3*fall.wet)
  if(fall.wet>.47&&mode==='fall'){state('over')}
 }
}
function update(dt){
 if(fall){if(fall.wet<2)tumble(dt);return}
 const move=dt*(mode==='fly'?Math.min(13,9+score*.12):mode==='menu'? .42:0)
 distance+=move
 for(let i=2;i<dust.length;i+=3){dust[i]+=move;if(dust[i]>5)dust[i]-=38}
 dustGeo.attributes.position.needsUpdate=true
 if(mode!=='fly')return
 v=Math.max(-10,v-19*dt);y+=v*dt
 if(y<.32||y>9.7)return crash()
 for(let g of gates){
  g.position.z+=move
  let z=g.position.z
  if(Math.abs(z)<1.15&&Math.abs(y-g.position.y)>g.userData.half-.26)return crash(g)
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
let quality=1,frames=0,windowStart=0
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 renderer.setPixelRatio(quality*Math.min(devicePixelRatio,1.7,Math.sqrt(2400000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
 target.setSize(Math.round(innerWidth*.54*quality),Math.round(innerHeight*.54*quality))
}
onresize=resize;resize()
let last=performance.now()
function render(now){
 // Drop resolution on slower devices before compromising input timing.
 if(++frames===90){
  if(windowStart&&now-windowStart>2600&&quality>.7){quality*=.82;resize()}
  frames=0;windowStart=now
 }
 let dt=Math.min(.08,(now-last)/1000);last=now
 
 const frameTime=mode==='paused'?0:dt
 elapsed+=frameTime
 while(dt>0){let step=Math.min(dt,.01);update(step);dt-=step}
 const menu=mode==='menu',t=elapsed,aspect=cam.aspect
 cam.position.set(0,menu?4.4:2.82+y*.61,menu?4.45:5.55)
 cam.rotation.set(menu?-.13:-.103,0,0)
 if(fall){
  const blend=T.MathUtils.smoothstep(fall.age,0,.54)
  const shake=fall.pipe?.08*Math.exp(-11*fall.age)*sin(fall.age*71):0
  cam.position.x=fall.side*blend*2.08+shake
  cam.position.y+=shake
  cam.position.z+=blend*.53
  const aim=new T.Vector3(fall.x,y+.28,fall.z).sub(cam.position)
  cam.rotation.order='YXZ'
  cam.rotation.y=Math.atan2(-aim.x,-aim.z)*blend
  cam.rotation.x=T.MathUtils.lerp(-.103,Math.atan2(aim.y,Math.hypot(aim.x,aim.z)),blend)
 }
 impact(fall)
 water.splash.set(fall?.x||0,fall?.z||0,fall?.wet??-1)
 const zone=climate(distance)
 for(let i=0;i<cascades.length;i++){
  const fall=cascades[i]
  const z=8-((i*23+168-distance%92)%92)
  const bank=climate(distance-z)
  fall.visible=bank.falls>.15
  fall.position.z=z
  fall.position.x=fall.userData.side*(bank.width-.26)
  fall.scale.set(1.55,bank.falls*1.93,1)
  fall.position.y=3.4*fall.scale.y
  fall.material.uniforms.t.value=t
 }
 drawBanks(distance,t,run)
 const filtered=.5+.29*sin(distance*.39+t*.3)+.21*cos(distance*.83)
 const brightness=.94+.22*filtered-.13*zone.forest
 sun.position.set(-16+4*sin(distance*.033),24-11*zone.lake,-19+6*cos(distance*.049))
 sun.intensity=2.42+filtered*.77+zone.lake*.55
 fill.intensity=1.36+filtered*.33-.26*zone.forest
 fill.color.set(0xfffbe5).lerp(new T.Color(0xffdabc),zone.lake)
 drawSky(cam,distance,zone)
 sun.color.set(0xfff4dc).lerp(new T.Color(0xffad65),zone.lake)
 scene.fog.color.set(0xc2ddcc).lerp(new T.Color(0xffcfaa),zone.lake)
 scene.fog.density=.017+.009*zone.forest-.006*zone.lake
 bird.position.set(fall?.x||0,menu?3.54+.055*sin(t*2.4):y,fall?.z||0)
 bird.scale.setScalar(menu?Math.min(1,aspect*1.32):Math.min(.78,aspect*1.02))
 if(fall?.pipe)bird.scale.z*=1-.25*Math.exp(-14*fall.age)
 pose(t,t-lastFlap,v,menu,frameTime,brightness,fall)
 for(let gate of gates){
  gate.position.x=sin(distance*.055)*Math.min(5,Math.max(0,-gate.position.z-2)**2*.004)
  gate.visible=!menu&&gate.position.z<3.8
  const shrink=1-T.MathUtils.smoothstep(gate.position.z,1.1,3.8)
  gate.scale.set(shrink,1,shrink)
 }
 water.update(t,distance,zone,gates)
 mirror.copy(cam);mirror.position.y*=-1;mirror.rotation.x*=-1
 renderer.shadowMap.needsUpdate=true
 water.surface.visible=false;renderer.setRenderTarget(target);renderer.render(scene,mirror)
 water.surface.visible=true;renderer.setRenderTarget(null);renderer.render(scene,cam)
}
renderer.setAnimationLoop(render)
