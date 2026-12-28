import * as T from 'three'
export function river(scene,target){
 const uniforms={...T.UniformsUtils.clone(T.UniformsLib.lights),splash:{value:new T.Vector3(0,0,-1)},ref:{value:target.texture},time:{value:0},travel:{value:0},width:{value:5},sunset:{value:0},pipes:{value:Array.from({length:7},()=>new T.Vector2())}}
 const surface=new T.Mesh(new T.PlaneGeometry(260,108,128,160),new T.ShaderMaterial({
 uniforms,lights:true,
 vertexShader:`
 #include <common>
 #include <shadowmap_pars_vertex>
 varying vec4 clip; varying vec3 wp;uniform float travel,time;
 void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  wp.y=.032*sin(wp.x*3.+(wp.z-travel)*2.+time)+.021*sin((wp.z-travel)*5.-time*1.7+wp.x);
  clip=projectionMatrix*viewMatrix*vec4(wp,1.);gl_Position=clip;
  vec3 transformedNormal=normalMatrix*normal;
  vec4 worldPosition=vec4(wp,1.);
  #include <shadowmap_vertex>

 }`,
 fragmentShader:`
 #include <common>
 #include <bsdfs>
 #include <lights_pars_begin>
 #include <shadowmap_pars_fragment>
 #include <shadowmask_pars_fragment>
 uniform vec3 splash;
 uniform sampler2D ref; uniform float time,travel,width,sunset;
 uniform vec2 pipes[7]; varying vec4 clip; varying vec3 wp;
 float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float waves(vec2 p){
  mat2 rot=mat2(.8,.6,-.6,.8);
  float t=time*.53;
  float n=.55*noise(p+t);
  p=rot*p*2.26;
  n+=.27*noise(p-t);
  p=rot*p*2.44;
  return n+.12*noise(p+t*1.38)+.06*noise(rot*p*2.6-t);
 }
 void main(){
  vec2 world=wp.xz-vec2(0,travel);
  vec2 p=world*vec2(1.55,2.65);
  float n=waves(p),nx=waves(p+vec2(.055,0))-n,nz=waves(p+vec2(0,.065))-n;
  float d=99.;
  for(int i=0;i<7;i++)d=min(d,length(wp.xz-pipes[i]));
  float radius=length(wp.xz-splash.xy);
  float ring=exp(-6.*abs(radius-splash.z*2.8)) * step(0.,splash.z)*exp(-splash.z*1.5);
  float ripple=ring*2.+sin(d*23.-time*6.+3.*n)*exp(-1.9*abs(d-.9));
  vec3 N=normalize(vec3(1.35*nx,1.,1.7*nz+.12*ripple));
  vec3 V=normalize(cameraPosition-wp);
  float facing=clamp(dot(N,V),0.,1.);
  float fresnel=.23+.75*pow(1.-facing,2.4);
  vec2 uv=.5+.5*clip.xy/clip.w;uv.y=1.-uv.y;
  vec2 shift=N.xz*vec2(.117,.18)*smoothstep(.01,.3,V.y);
  vec3 reflected=texture2D(ref,clamp(uv+shift,.002,.998)).rgb;
  float bank=smoothstep(width*.45,width+.8,abs(wp.x)+n);
  float shaft=smoothstep(.26,.76,noise(world*.19+n*.083));
  vec3 base=mix(vec3(.001,.077,.12),vec3(.01,.59,.59),shaft*.74+.17*n);
  base=mix(base,vec3(.12,.18,.24),sunset*.64);
  vec2 q=world*4.+n*.89;
  float lines=abs(noise(q+time*.37)-noise(q.yx-time*.28));
  float caustic=pow(1.-lines,15.)*shaft;
  base+=vec3(.09,.27,.21)*caustic;
  base*=mix(.93,.21,bank)*smoothstep(.48,1.6,d)*(.75+.25*smoothstep(.2,1.7,length(wp.xz)));
  vec3 light=normalize(vec3(-.46,.47,-.97));
  float spec=pow(max(0.,dot(reflect(-V,N),light)),425.);
  vec3 color=mix(base,reflected,fresnel)+vec3(1.,.89,.64)*spec*1.3;
  float foam=smoothstep(.52,.75,n+ripple*.22)*(1.-smoothstep(.8,1.36,d));
  color*=.52+.48*getShadowMask();
  color+=foam*.73+ring*(.28+.47*n);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
 }`
 }))
 surface.receiveShadow=true;surface.position.z=-49;surface.rotation.x=-Math.PI/2;scene.add(surface)
 return {surface,splash:uniforms.splash.value,update(t,d,zone,gates){
  uniforms.time.value=t;uniforms.travel.value=d;uniforms.width.value=zone.width;uniforms.sunset.value=zone.lake
  gates.forEach((g,i)=>uniforms.pipes.value[i].set(g.visible?g.position.x:200,g.position.z))
 }}
}
