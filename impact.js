import * as T from 'three'

// Feather fragments drift in air. Water drops follow short ballistic arcs.
export function impactEffects(scene,feather){
 const rand=Math.random
 const loose=new T.InstancedMesh(new T.PlaneGeometry(.099,.26),new T.MeshBasicMaterial({
  map:feather,alphaTest:.29,side:T.DoubleSide
 }),14)
 const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({
  color:0xe6ffff,transparent:true,opacity:.83
 }),110)
 scene.add(loose,drops)
 loose.frustumCulled=drops.frustumCulled=false
 const obj=new T.Object3D()
 const paths=Array.from({length:drops.count},()=>({
  direction:rand()*Math.PI*2,speed:.8+rand()*2.4,lift:1.5+rand()*4.1,size:.013+rand()*.037
 }))
 return f=>{
  loose.visible=!!f?.pipe&&f.age<1.46
  drops.visible=f?.wet>=0&&f.wet<.8
  if(loose.visible){
   const t=f.age
   for(let i=0;i<loose.count;i++){
    const {speed,direction:a,lift}=paths[i]
    obj.position.set(Math.cos(a)*speed*t,f.height+lift*t*.73-4*t*t,Math.sin(a)*t+.24*t)
    obj.rotation.set(a+5*t,3*t+a,8*t+a)
    obj.scale.setScalar(Math.min(1,(1.46-t)*3))
    obj.updateMatrix();loose.setMatrixAt(i,obj.matrix)
   }
   loose.instanceMatrix.needsUpdate=true
  }
  if(drops.visible){
   const t=f.wet
   paths.forEach(({speed,direction:a,lift,size},i)=>{
    obj.position.set(f.x+Math.cos(a)*speed*t,t*(lift-8*t),f.z+Math.sin(a)*speed*t)
    obj.scale.set(size,size*1.8,size);obj.rotation.set(0,a,.42)
    obj.updateMatrix();drops.setMatrixAt(i,obj.matrix)
   })
   drops.instanceMatrix.needsUpdate=true
  }
 }
}
