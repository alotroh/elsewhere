// Deterministic fields: the same scroll value always produces the same folds.
export const vertexShader = /* glsl */ `
uniform float uProgress;
uniform float uAspect;
varying vec2 vUv;
varying vec3 vPosition;
varying float vCrease;
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
// Ashima Arts / Stefan Gustavson simplex noise, MIT license.
float snoise(vec2 v){
 const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
 vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
 vec2 i1=x0.x>x0.y?vec2(1.,0.):vec2(0.,1.);
 vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i);
 vec3 p=permute(permute(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
 vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.);
 m=m*m; m=m*m; vec3 x=2.*fract(p*C.www)-1.; vec3 h=abs(x)-.5;
 vec3 ox=floor(x+.5); vec3 a0=x-ox;
 m*=1.79284291400159-.85373472095314*(a0*a0+h*h);
 vec3 g; g.x=a0.x*x0.x+h.x*x0.y;g.yz=a0.yz*x12.xz+h.yz*x12.yw;
 return 130.*dot(m,g);
}
vec2 hash2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float voronoi(vec2 p){
 vec2 i=floor(p),f=fract(p); float first=10.,second=10.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 g=vec2(float(x),float(y));vec2 r=g+hash2(i+g)-f;float d=dot(r,r);
  if(d<first){second=first;first=d;}else{second=min(second,d);}
 }
 return sqrt(second)-sqrt(first);
}
void main(){
 vUv=uv; vec2 q=uv*2.-1.; float p=uProgress;
 float tension=smoothstep(.15,.30,p)*(1.-smoothstep(.30,.55,p));
 float fold=smoothstep(.30,.70,p);float ball=smoothstep(.70,.90,p);
 float gripDistance=min(length(q-vec2(-1.,0.)),length(q-vec2(1.,0.)));
 float freePaper=smoothstep(0.,.30,gripDistance);
 float ridge=1.-abs(snoise(q*4.2+vec2(2.4,8.1)));
 float cell=voronoi(q*5.5+3.1);
 float crease=pow(max(0.,1.-cell*2.7),5.);
 vCrease=crease*fold;
 float sx=mix(1.,.24,fold);sx=mix(sx,.115/uAspect,ball);
 float sy=mix(1.,.48,fold);sy=mix(sy,.18,ball);
 vec3 pos=vec3(q.x*uAspect*sx,q.y*sy,0.);
 pos.x+=fold*freePaper*.10*sin(q.y*13.+q.x*5.);
 pos.y+=fold*freePaper*.075*sin(q.x*15.-q.y*9.);
 pos.z=tension*.055*freePaper*sin((abs(q.x)-q.y)*9.);
 pos.z+=fold*freePaper*((ridge-.5)*.37+(cell-.25)*.21);
 // Fold the outer sheet back into the center to form a volumetric wad.
 pos.z+=ball*freePaper*.18*cos(q.y*3.14159)*cos(q.x*3.14159);
 pos.xy+=ball*freePaper*.045*vec2(sin(q.y*22.),cos(q.x*19.));
 vec4 world=modelMatrix*vec4(pos,1.);vPosition=world.xyz;
 gl_Position=projectionMatrix*viewMatrix*world;
}`;

export const fragmentShader = /* glsl */ `
uniform sampler2D uPrint;
uniform float uProgress;
varying vec2 vUv;
varying vec3 vPosition;
varying float vCrease;
void main(){
 vec3 normal=normalize(cross(dFdx(vPosition),dFdy(vPosition)));
 if(!gl_FrontFacing)normal=-normal;
 vec3 key=normalize(vec3(.65,.85,1.5));
 float diffuse=max(dot(normal,key),0.);
 float activity=smoothstep(.15,.48,uProgress);
 float light=mix(1.,.48+.65*diffuse,activity);
 float ao=1.-vCrease*.29;
 vec3 photo=texture2D(uPrint,vUv).rgb;
 // The reverse is unprinted archival stock, visible in the folded areas.
 vec3 color=gl_FrontFacing?photo:vec3(.91,.89,.85);
 gl_FragColor=vec4(color*light*ao,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
