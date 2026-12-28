import * as T from 'three'
export function horizon(scene,lagoon,atlas){
 const uniforms={biome:{value:new T.Vector4()},coast:{value:lagoon},views:{value:atlas},pan:{value:0}}
 const sky=new T.Mesh(new T.PlaneGeometry(1.4,2),new T.ShaderMaterial({
  uniforms,
  vertexShader:`varying vec2 v;void main(){v=(uv-.5)*vec2(1.4,2.)+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform vec4 biome;uniform sampler2D coast,views;uniform float pan;
   void main(){
    float y=v.y-.5;float x=v.x+pan;
    vec3 color=texture2D(views,vec2(x,.66667+clamp(.245+y,.01,.99)/3.)).rgb*biome.x
      +texture2D(views,vec2(x,.33333+clamp(.21+y,.01,.99)/3.)).rgb*biome.y
      +texture2D(views,vec2(x,clamp(.33+y,.01,.99)/3.)).rgb*biome.z
      +texture2D(coast,vec2(.5+(x-.5)*1.28,.305+y*.79)).rgb*biome.w;
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 }))
 sky.position.z=-109;scene.add(sky)
 return (cam,d,zone)=>{
  uniforms.biome.value.fromArray(zone.weights)
  uniforms.pan.value=.047*Math.sin(d*.031)
  sky.scale.y=Math.max(115,cam.aspect*52)
  sky.scale.x=sky.scale.y*2.75
  sky.rotation.y=cam.rotation.y
  sky.position.set(cam.position.x-114*Math.sin(cam.rotation.y),cam.position.y-5,cam.position.z-114*Math.cos(cam.rotation.y))
 }
}
