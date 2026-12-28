import * as T from 'three'

const {sin,cos,PI}=Math
const smooth=T.MathUtils.smoothstep
export function climate(d){
 const phase=(d/105+40)%4
 const weights=[0,0,0,0],a=Math.floor(phase),b=(a+1)%4
 const mix=smooth(phase-a,.48,1)
 weights[a]=1-mix; weights[b]=mix
 const [forest,falls,lake,coast]=weights
 return {weights,forest,falls,lake,coast,width:4.7+lake*8+coast*3+sin(d*.1)*.65}
}

export function landscape(scene,branch,palm,granite,stone){
 const segment=10,count=11
 const up=new T.Vector3(0,1,0),temp=new T.Object3D()
 const bark=new T.MeshStandardMaterial({roughness:1})
 bark.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float stripe=sin(159.*vUv.x+sin(vUv.y*11.+vUv.x*70.)*1.7);
   float fleck=sin(913.*vUv.x+sin(85.*vUv.y+stripe)*4.);
   float lichen=smoothstep(.3,1.5,sin(vUv.y*15.+vUv.x*14.)+stripe*.56+fleck*.34);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.086,.154,.017),lichen)*(.7+.24*stripe+.16*fleck+.19*sin(vUv.x*497.+vUv.y*5.));
  `)
 }
 bark.defines={USE_UV:''}
 const leafMat=map=>new T.MeshBasicMaterial({map,alphaTest:.41,side:T.DoubleSide})
 const leaf=leafMat(branch),frond=leafMat(palm)
 const flowers=new T.MeshLambertMaterial({side:T.DoubleSide})
 const trunk=new T.CylinderGeometry(.52,1,1,9),petal=new T.IcosahedronGeometry(1,0)
 const blade=new T.PlaneGeometry(1,1,2,5)
 blade.translate(0,.5,0)
 const p=blade.attributes.position
 for(let i=0;i<p.count;i++)p.setZ(i,.48*p.getY(i)**2-.2*p.getX(i)**2)
 const card=new T.PlaneGeometry(1,1)
 const sets=[[stone,granite,40],[trunk,bark,110],[card,leaf,710],[blade,frond,200],[petal,flowers,220]]
 const pieces=Array.from({length:count},()=>{
  const root=new T.Group();scene.add(root)
  const batches=sets.map(([geo,mat,n])=>{
   const batch=new T.InstancedMesh(geo,mat,n)
   batch.frustumCulled=false
   root.add(batch);return batch
  })
  return {root,batches}
 })
 function plant(piece,index){
  piece.index=index
  let seed=index*7413+2579
  function r(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const {batches}=piece
  batches.forEach(m=>m.count=0)
  function put(which,color){
   const b=batches[which]
   if(b.count>=b.instanceMatrix.count)return
   temp.updateMatrix()
   b.setMatrixAt(b.count,temp.matrix)
   if(color)b.setColorAt(b.count,new T.Color(color))
   b.count++
  }
  function place(i,x,y,z,w,h,l,rx,ry,rz,color){
   temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz);temp.scale.set(w,h,l);put(i,color)
  }
  function limb(x,y,z,X,Y,Z,radius){
   const axis=new T.Vector3(X-x,Y-y,Z-z)
   temp.position.set((x+X)/2,(y+Y)/2,(z+Z)/2)
   temp.scale.set(radius,axis.length(),radius)
   temp.quaternion.setFromUnitVectors(up,axis.normalize());put(1,0x72543b)
  }
  const {width,forest,falls,lake,coast}=climate(index*segment)
  function crown(x,y,z,size,n){
   for(let j=0;j<n;j++){
    const h=r()*2-1,a=r()*PI*2,b=Math.sqrt(1-h*h)*size
    const light=.18+.49*(h+1)+r()*.37
    const w=size*(.81+r()*.43)
    const X=Math.sign(x)*Math.max(2.64+w*.72,Math.abs(x+cos(a)*b))
    place(2,X,y+h*size*.78,z+sin(a)*b,w,w,1,r()-.5,a,r()*3,new T.Color(.31+r()*.65,.64+r()*.46,.6+r()*.7).multiplyScalar(light))
   }
  }
  for(const side of [-1,1]){
   const x=side*width
   // Overlapping slopes, rock spires and narrow shore shelves
   for(let i=0;i<5;i++){
    const h=2+r()*3+falls*(10+r()*10)+coast*6
    place(0,x+side*(5+r()*2),-.3,i*2.5-5,4+r()*1.8,h,4,r()*.23,r(),r()*.2)
   }
   for(let i=0;i<8;i++){
    let z=r()*10-5,X=x+side*(r()*1.7+.45),h=.4+r()*1.1
    place(0,X,-.18,z,1.35,h,1.48,.1,r()*4,.04)
    crown(X,h*.76,z,.74,7)
    for(let j=0;j<8;j++){
     const size=.7+r()*1.65
     place(3,X,h*.55,z,size*.62,size,1,r()*.95,j*.79,.08,new T.Color(0xebffac).multiplyScalar(.75+r()))
    }
    if(r()<.58+lake*.4){
     const hue=[0xff4267,0xffda66,0xd879ff,0xff5529][Math.floor(r()*4)]
     for(let j=0;j<12;j++)place(4,X-side*(.55+r()*.65),h*.82+r()*.65,z+r()-.5,.065,.075,.095,r(),r(),r(),hue)
    }
   }
   for(let j=0;j<(falls>.4||lake>.5?1:3);j++){
    let X=x+side*(1.6+r()*2.4+falls*4.2),z=j*3.3-4+r(),h=4+r()*5+forest*4-lake*2
    let top=X-side*(r()*2+forest),radius=.25+r()*.45
    limb(X,-.5,z,top,h,z,radius)
    for(let k=0;k<4;k++){
     const a=k*1.57+r(),Y=h*(.64+r()*.48),B=side*Math.max(3.75,Math.abs(top+cos(a)*2.4)),Z=z+sin(a)*2.5
     limb(X*.48+top*.52,h*.53,z,B,Y,Z,radius*.41)
     crown(B,Y,Z,1.31+r()*.99,18)
     if(k===1&&forest>.3){
      for(let v=0;v<4;v++){
       const V=B+side*r(),L=(1+r()*4)*forest
       limb(V,Y,Z,V-.14,Y-L,Z,.036)
       for(let q=0;q<6;q++)place(2,V-.14,Y-L*q/6,Z,.48,.87,1,0,r(),3,0xe9fc88)
      }
     }
    }
   }
  }
  for(const batch of batches){
   batch.instanceMatrix.needsUpdate=true
   if(batch.instanceColor)batch.instanceColor.needsUpdate=true
  }
 }
 return distance=>{
  const first=Math.floor(distance/segment)-1
  for(let i=first;i<first+count;i++){
   const piece=pieces[(i+count)%count]
   if(piece.index!==i)plant(piece,i)
   piece.root.position.z=distance-i*segment
  }
 }
}
