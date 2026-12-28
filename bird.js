import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function fledgling(scene,primary,down){
 const bird=new T.Group(),wings=[]
 scene.add(bird)
 const {sin,cos,random:r,PI}=Math
 const velvet=new T.MeshBasicMaterial({map:down,side:T.DoubleSide,alphaTest:.32,alphaToCoverage:true})
 const flight=new T.MeshBasicMaterial({map:primary,vertexColors:true,side:T.DoubleSide,alphaTest:.35,alphaToCoverage:true})
 // Curved overlapping contour feathers combed from crown toward the tail.
 function coat(x,y,z,a,b,c){
  const core=new T.Mesh(new T.SphereGeometry(1,48,32),new T.MeshStandardMaterial({color:0xffc531}))
  core.scale.set(a,b,c);core.position.set(x,y,z);bird.add(core)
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
  coat.position.set(x,y,z);bird.add(coat)
 }
 coat(0,0,0,.415,.383,.45)
 coat(0,.267,-.294,.335,.337,.338)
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
  const mat=flight.clone(),bend={value:0}
  mat.onBeforeCompile=s=>{
   s.uniforms.bend=bend
   s.vertexShader='uniform float bend;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.y+=bend*pow(max(position.x-.41,0.),2.);
   `)
  }
  arm.userData.bend=bend
  arm.add(new T.Mesh(shape,mat))
 }
 const tail=[]
 for(let i=-6;i<=6;i++)tail.push(vane(.65-.0038*i*i,.158,1.03).rotateX(.2).rotateY(-PI/2+i*.092).rotateX(.31).translate(.008*i,-.098-.004*Math.abs(i),.21))
 bird.add(new T.Mesh(mergeGeometries(tail),flight))
 return {bird,wings}
}
