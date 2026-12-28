import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function fledgling(scene,primary,down){
 const bird=new T.Group(),wings=[]
 scene.add(bird)
 const {sin,cos,random:r,PI}=Math
 const velvet=new T.MeshBasicMaterial({map:down,side:T.DoubleSide,alphaTest:.32,alphaToCoverage:true})
 const flight=new T.MeshBasicMaterial({map:primary,vertexColors:true,side:T.DoubleSide,alphaTest:.35,alphaToCoverage:true})
 // Curved overlapping contour feathers combed from crown toward the tail.
 function coat(parent,x,y,z,a,b,c){
  const core=new T.Mesh(new T.SphereGeometry(1,48,32),new T.MeshStandardMaterial({color:0xffc531}))
  core.scale.set(a,b,c);core.position.set(x,y,z);parent.add(core)
  const patch=new T.PlaneGeometry(1,1,4,4),p=patch.attributes.position
  for(let i=0;i<p.count;i++){
   let u=p.getX(i),v=p.getY(i)
   p.setZ(i,.11*v-.28*u*u-.22*v*v)
  }
  const coat=new T.InstancedMesh(patch,velvet,1700),obj=new T.Object3D()
  const matrix=new T.Matrix4()
  for(let i=0;i<coat.count;i++){
   let h=1-2*(i+.5)/coat.count,phi=2.399963*i,s=Math.sqrt(1-h*h),X=s*cos(phi),Z=s*sin(phi)
   const n=new T.Vector3(X/a,h/b,Z/c).normalize()
   let tangent=new T.Vector3(.22*(r()-.5),-1,.76)
   let across=tangent.clone().cross(n).normalize()
   tangent.crossVectors(n,across)
   obj.quaternion.setFromRotationMatrix(matrix.makeBasis(across,tangent,n))
   obj.position.set(X*a,h*b,Z*c).addScaledVector(n,.01+r()*.012)
   let size=.074+r()*.049
   obj.scale.set(size*.7,size,size)
   obj.updateMatrix();coat.setMatrixAt(i,obj.matrix)
   let edge=Math.pow(1-Math.abs(Z),3)
   let light=.79+.39*h-.32*X+.45*edge+r()*.1
   coat.setColorAt(i,new T.Color(1.42,.85+.31*h+.19*edge,.087+.32*edge).multiplyScalar(light))
  }
  coat.position.set(x,y,z);parent.add(coat)
 }
 const head=new T.Group()
 bird.add(head);head.position.set(0,.267,-.294)
 coat(bird,0,0,0,.415,.383,.45)
 coat(head,0,0,0,.335,.337,.338)
 const eyeMat=new T.MeshStandardMaterial({color:0x1d1107,roughness:.13})
 for(const side of [-1,1]){
  const eye=new T.Mesh(new T.SphereGeometry(.056,14,10),eyeMat)
  eye.position.set(.303*side,.014,-.166);head.add(eye)
 }
 const bill=new T.Mesh(new T.ConeGeometry(.122,.245,18),new T.MeshStandardMaterial({color:0xff8715}))
 bill.rotation.x=-PI/2;bill.scale.z=.55;bill.position.set(0,-.072,-.403);head.add(bill)
 function vane(length,width,tint){
  const g=new T.PlaneGeometry(1,1,6,12),p=g.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
   const v=p.getY(i)+.5,u=p.getX(i)*width
   p.setXYZ(i,length*v,.093*sin(v*PI)+.055*v*v-u*u*1.8,u+.12*v*v)
   colors.push(...new T.Color(1.36,1.14,.38).multiplyScalar((.49+.69*v)*tint).toArray())
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
 }
 for(const side of [-1,1]){
  const root=new T.Group(),arm=new T.Group()
  bird.add(root);root.scale.x=side;root.position.set(side*.21,.065,-.105);root.add(arm)
  wings.push(arm)
  const parts=[]
  for(let layer=0;layer<3;layer++){
   for(let i=0;i<16;i++){
    const f=i/15,span=(1.41-.84*f+.06*sin(f*7))*(1-.225*layer)
    parts.push(vane(span,.30-.028*layer,1.08-.15*f+.1*r())
     .rotateX(.41).rotateY(.265-1.72*f)
     .translate(.14*sin(PI*f),layer*.046-i*.005,0))
   }
  }
  const shape=mergeGeometries(parts)
  const mat=flight.clone(),joints={value:new T.Vector4()}
  // A delayed wrist rotation at the end of the forearm, plus twist and sweep.
  const deform=s=>{
   s.uniforms.joints=joints
   s.vertexShader='uniform vec4 joints;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float reach=smoothstep(.25,1.36,position.x);
    float angle=joints.x*smoothstep(.32,.91,position.x);
    vec2 wrist=transformed.xy-vec2(.5,.08);
    transformed.xy=vec2(.5,.08)+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*wrist;
    transformed.z+=reach*joints.y;
    transformed.x-=reach*joints.y*.38;
    transformed.y+=reach*((position.z-.1)*joints.z+.027*sin(joints.w+position.z*15.+position.x*5.));
   `)
  }
  mat.onBeforeCompile=deform
  const wing=new T.Mesh(shape,mat)
  wing.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:primary,alphaTest:.4,side:T.DoubleSide})
  wing.customDepthMaterial.onBeforeCompile=deform
  wing.castShadow=true
  arm.userData={joints,side,mat}
  arm.add(wing)
 }
 const tail=[]
 for(let i=-6;i<=6;i++)tail.push(vane(.65-.0038*i*i,.158,1.03).rotateX(.2).rotateY(-PI/2+i*.092).rotateX(.31).translate(.008*i,0,0))
 const fan=new T.Mesh(mergeGeometries(tail),flight)
 fan.position.set(0,-.098,.21);bird.add(fan)
 bird.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh)m.castShadow=true})
 let pitch=0
 function pose(t,stroke,velocity,menu,dt,light,fall){
  const {age=0,side=1,wet=-1}=fall||{}
  const settle=1-T.MathUtils.smoothstep(wet,0,.6)
  const loose=fall?T.MathUtils.smoothstep(age,0,.36):0
  const beat=menu?.5+.5*sin(t*2.3):Math.exp(-3.4*stroke)
  const glide=.34+.09*sin(t*4.5)+.04*cos(t*7)
  pitch+=((menu?.07:.042*velocity)-pitch)*(1-Math.exp(-10*dt))
  const roll=.073*sin(2.2*t)+.034*sin(5.25*t)+loose*side*(1.02+settle*(.22+.39*sin(age*8)))
  bird.rotation.set(pitch-loose*.62,menu?.23*sin(t*1.5):loose*side*1.32,roll)
  head.rotation.set(-pitch*.72+.055*sin(t*4),.19*sin(t*1.74)+.06*cos(t*4.2),-roll*.62)
  fan.rotation.set(.07*sin(t*6)+pitch*.75+.21*beat,-roll*.5,.08*sin(3*t))
  fan.scale.x=1+.13*sin(5*t)+beat*.21+loose*.32
  velvet.color.setScalar(light)
  flight.color.setScalar(light)
  for(const w of wings){
   const {joints,side:s,mat}=w.userData
   const phase=menu?t*5.1+.38*sin(t*2.2):stroke*15.8
   const amplitude=menu?.29+.19*beat:.94*Math.exp(-2.65*stroke)
   const cycle=phase+.044*s*sin(t*4)
   const power=sin(cycle)
   const recover=Math.max(0,-cos(cycle))
   const target=glide-amplitude*power+s*roll*.24
   const fold=loose*(.57+s*side*.22)
   // Continuously approach each pose even when another input interrupts a beat.
   const ease=1-Math.exp(-32*dt)
   w.rotation.z+=(T.MathUtils.lerp(target,settle*(.48*s*side+.36*sin(age*15)),loose)-w.rotation.z)*ease
   w.rotation.y=.08*power*amplitude+.34*fold
   w.rotation.x=.29*amplitude*cos(cycle)+.06*sin(t*5+s)
   const j=joints.value
   j.x+=(amplitude*(.86*cos(cycle)-.33*recover)-fold*1.14-j.x)*ease
   j.y+=(amplitude*(.48*recover+.09)+fold*.52-j.y)*ease
   j.z=amplitude*.84*sin(cycle-.8)
   j.w=t*12+s
   mat.color.setScalar(light*(1+.14*power*amplitude))
  }
 }
 return {bird,pose}
}
