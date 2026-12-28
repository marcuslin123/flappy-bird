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

export function landscape(scene,branch,palm,granite,stone,plants){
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
 const wind={value:0}
 const leafMat=map=>{
  const mat=new T.MeshLambertMaterial({map,alphaTest:.4,side:T.DoubleSide,emissive:0x465536,emissiveMap:map})
  mat.onBeforeCompile=s=>{
   s.uniforms.wind=wind
   s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float phase=wind*1.8+instanceMatrix[3].x+instanceMatrix[3].z*.81;
    transformed.x+=uv.y*(.048*sin(phase)+.012*sin(phase*2.4+uv.y));
    transformed.z+=uv.y*.064*cos(phase*.77);
   `)
  }
  return mat
 }
 const leaf=leafMat(branch),frond=leafMat(palm)
 const flowers=new T.MeshLambertMaterial({side:T.DoubleSide})
 const trunk=new T.CylinderGeometry(.52,1,1,9),petal=new T.IcosahedronGeometry(1,0)
 const blade=new T.PlaneGeometry(1,1,2,5)
 blade.translate(0,.5,0)
 const p=blade.attributes.position
 for(let i=0;i<p.count;i++)p.setZ(i,.48*p.getY(i)**2-.2*p.getX(i)**2)
 const card=new T.PlaneGeometry(1,1,1,3)
 const sets=[[stone,granite,62],[trunk,bark,110],[card,leaf,710],[blade,frond,200],[petal,flowers,300],
  [card,leafMat(plants.willow),70],[card,leafMat(plants.canopy),510],
  [blade,leafMat(plants.banana),200],[card,leafMat(plants.flowers),56]]
 const pieces=Array.from({length:count},()=>{
  const root=new T.Group();scene.add(root)
  const batches=sets.map(([geo,mat,n])=>{
   const batch=new T.InstancedMesh(geo,mat,n)
   batch.frustumCulled=false;batch.receiveShadow=true
   root.add(batch);return batch
  })
  return {root,batches}
 })
 function plant(piece,index,run){
  piece.run=run
  piece.index=index
  let seed=index*7413+2579+run*83177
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
  function crown(x,y,z,size,n,type=2){
   for(let j=0;j<n;j++){
    const h=r()*2-1,a=r()*PI*2,b=Math.sqrt(1-h*h)*size
    const light=.18+.49*(h+1)+r()*.37
    const w=size*(.81+r()*.43)
    const X=Math.sign(x)*Math.max(2.64+w*.72,Math.abs(x+cos(a)*b))
    place(type,X,y+h*size*.78,z+sin(a)*b,w,w,1,r()-.5,a,r()*3,new T.Color(.31+r()*.65,.64+r()*.46,.6+r()*.7).multiplyScalar(light))
   }
  }
  for(const side of [-1,1]){
   const shelf=sin(index*.74+side*2.1)*.5+.5
   const x=side*(width+2.6*shelf*shelf+lake*r()*3)
   const lush=r(),steep=r()>.62
   const grove=coast>.35||r()<.36
   const weeping=!grove&&forest>.2&&r()<.64
   const variety=steep||r()>.47?6:2
   // Overlapping slopes, rock spires and narrow shore shelves
   for(let i=0;i<5;i++){
    const h=.9+r()*2.5+falls*(8+r()*11)+coast*(3+8*shelf)+steep*(3+5*r())
    place(0,x+side*(5+r()*2),-.3,i*2.5-5,4+r()*1.8,h,4,r()*.23,r(),r()*.2)
   }
   if(steep){
    for(let k=0;k<5;k++){
     const pos=x+side*(2+r()*1.4),height=1.4+k*1.15
     place(0,pos,height,0,2.35,1.24,3+r(),r()*.18,r()*.4,r()*.22)
     if(k%2===0)place(5,x+side*.13,height-.3,0,3,4,1,0,-side*1.18,0,0xe2ffcb)
    }
   }
   if(shelf>.45&&r()<.56){
    const X=x-side*2.65
    place(0,X,-.4,2,1.5,1.27,2.28,0,r(),.3)
    for(let k=0;k<9;k++)place(7,X,.4,2,1,1+r()*1.35,1,r()*.83,k*.7,0,0xf8ffbb)
   }
   const bushes=3+Math.floor(lush*8)
   for(let i=0;i<bushes;i++){
    let z=r()*10-5,X=x+side*(r()*1.7+.45),h=.4+r()*1.1
    place(0,X,-.18,z,1.35,h,1.48,.1,r()*4,.04)
    crown(X,h*.76,z,.54+r()*.51,7,variety)
    if(lush>.54&&r()<.7)for(let j=0;j<3;j++)place(8,X-side*.83,h+.18,z,1.13,1.35,1,0,j*1.05,0,0xffffff)
    for(let j=0;j<8;j++){
     const size=.7+r()*1.65
     place(grove?7:3,X,h*.55,z,size*.62,size,1,r()*.95,j*.79,.08,new T.Color(0xebffac).multiplyScalar(.75+r()))
    }
    if(r()<.58+lake*.4){
     const hue=[0xff4267,0xffda66,0xd879ff,0xff5529][Math.floor(r()*4)]
     for(let j=0;j<12;j++)place(4,X-side*(.55+r()*.65),h*.82+r()*.65,z+r()-.5,.065,.075,.095,r(),r(),r(),hue)
    }
   }
   const trees=falls>.4||lake>.5?Math.floor(2*r()):1+Math.floor(3*r())
   for(let j=0;j<trees;j++){
    let X=x+side*(1.6+r()*2.4+falls*4.2),z=j*3.3-4+r(),h=4+r()*5+forest*4-lake*2
    let top=X-side*(r()*2+forest),radius=.25+r()*.45
    if(grove){
     const H=h*.82
     limb(X,-.5,z,X+side*.6,H*.46,z,.36)
     limb(X+side*.6,H*.46,z,top,H,z,.26)
     for(let k=0;k<14;k++)place(3,top,H,z,1.6,2.25+r()*2.1,1,.43+r()*.97,k*.45,0,0xffffff)
     continue
    }
    limb(X,-.5,z,top,h,z,radius)
    for(let k=0;k<4;k++)limb(X,2,z,X+1.41*cos(k*1.57),0,z+sin(k*1.57)*2,radius*.66)
    for(let k=0;k<4;k++){
     const a=k*1.57+r(),Y=h*(.64+r()*.48),B=side*Math.max(3.75,Math.abs(top+cos(a)*2.4)),Z=z+sin(a)*2.5
     limb(X*.48+top*.52,h*.53,z,B,Y,Z,radius*.41)
     crown(B,Y,Z,1.31+r()*.99,18,variety)
     if(weeping)for(let j=0;j<4;j++){
      const length=2.4+r()*4.6
      place(5,B+side*.55,Y-length*.48,Z,2.3,length,1,.08,j*.77,.06,0xedffca)
     }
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
  // Spanning rock formations sit above even the highest playable gap.
  if((falls>.38&&(index+run)%5===1)||index%31===5){
   for(let k=-5;k<=5;k++){
    const h=12.3-.122*k*k
    place(0,k*1.73,h,0,2.54,1.64,2.32,.15,r()*.3,-k*.12)
    crown(k*1.73,h+1,0,1.32,7,6)
    if(Math.abs(k)>2)place(5,k*1.73,h-1.1,1.65,2.3,4.6,1,0,0,0,0xe5ffbb)
   }
  }
  for(const batch of batches){
   batch.instanceMatrix.needsUpdate=true
   if(batch.instanceColor)batch.instanceColor.needsUpdate=true
  }
 }
 return (distance,t,run)=>{
  wind.value=t
  const first=Math.floor(distance/segment)-1
  for(let i=first;i<first+count;i++){
   const piece=pieces[(i+count)%count]
   if(piece.index!==i||piece.run!==run)plant(piece,i,run)
   piece.root.position.z=distance-i*segment
   for(const b of piece.batches){
    b.visible=b.count>0
    b.castShadow=i<first+5&&b.material!==flowers
   }
  }
 }
}
