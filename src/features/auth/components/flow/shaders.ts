// Procedural NETBI scene. Each pass generates its vertices from gl_VertexID and gl_InstanceID.
const common = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 pixelSize;  // drawing buffer, in pixels
uniform vec2 cssSize;
uniform vec2 gaze;
uniform float angle;     // one revolution every 24 s
uniform float night;
#define PI 3.14159265359
#define TAU 6.28318530718
#define W (cssSize.x/cssSize.y)
#define M (1.-smoothstep(855.,1040.,cssSize.x))
#define N max(M,1.-smoothstep(.88,1.13,W))
#define T angle
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float hash(float n){return fract(sin(n*134.9+71.3)*43758.5453);}
float bell(float x){return exp(-x*x);}
float flash(float t){return exp(-7.*(1.-cos(t)));}
mat2 turn(float a){float s=sin(a),c=cos(a); return mat2(c,s,-s,c);}
vec3 spinX(vec3 p,float a){p.yz=turn(a)*p.yz;return p;}
vec3 spinY(vec3 p,float a){p.xz=turn(a)*p.xz;return p;}
vec3 spinZ(vec3 p,float a){p.xy=turn(a)*p.xy;return p;}
// Positions are expressed in viewport heights. Positive z points at the viewer.
vec4 clipPoint(vec3 p){return vec4(p.x*2./W-1.,1.-2.*p.y,-p.z,1.);}
vec3 lens(vec3 p,vec2 origin,float focus){
  float w=1.-p.z/focus;
  return vec3(origin+(p.xy+gaze*.036*p.z)/w,p.z);
}
float rr(){
  float radius=min(min(.143*W,.242),max(.083,.32*W-225./cssSize.y));
  return mix(radius,min(.167*W,.11),N);
}
vec2 hub(){
  float x=mix(min(.174*W,.5*W-225./cssSize.y-rr()),min(.231*W,.183),N);
  float y=mix(.435,.123,N);
  return vec2(x,y)+rr()*(vec2(.032*sin(T),.041*sin(T*2.+.24))+gaze*.049);
}
vec3 tilt(vec3 v){
  return spinZ(spinX(v,.795+.115*sin(T)+.072*gaze.y),-.53+.119*cos(T)+.073*gaze.x);
}
vec3 ringPoint(vec3 p){return lens(p*rr(),hub(),rr()*7.8);}
float span(){
  float wide=max(.083*W,min(min(W*.286,.63),.45*W-246./cssSize.y));
  return mix(wide,min(.73*W,.79),smoothstep(.59,1.,N));
}
float spacing(){return span()/5.;}
float baseX(){return W-mix(.055*W,min(.109*W,.115),smoothstep(.62,1.,N))-span();}
float pillarBase(float i){return mix(.755-.012*i,.947-.004*i,N)+.008*sin(T*2.)+.01*gaze.y;}
float wavefront(float i){return flash(3.*T-.49*i-2.36);}
float prominence(){return mix(min(1.,W/1.26),min(.39,W*.75),N);}
float heightAt(float i){
  const float h[6]=float[6](.106,.198,.155,.305,.267,.417);
  return prominence()*(h[int(i)]+.014*sin(T*2.+i*1.52)+.014*cos(T*3.-.66*i)+.032*wavefront(i));
}
vec2 foot(float i){return vec2(baseX()+i*spacing()+.011*gaze.x,pillarBase(i));}
vec3 yaw(vec3 p){return spinX(spinY(p,.53+.07*sin(T)+.08*gaze.x),-.47+.044*sin(T)+.042*gaze.y);}
vec3 topPoint(float i){
  return vec3(foot(i)-vec2(.0,heightAt(i)+.079*prominence()+.005),.052);
}
vec3 tone(float id){
  vec3 b=vec3(.078,.191,.835);
  vec3 c=vec3(.035,.55,.92);
  vec3 a=vec3(.002,.708,.65);
  if(id<.5)return mix(b,vec3(.275,.44,1.),night);
  if(id<1.5)return mix(c,vec3(.0,.68,.99),night);
  if(id<2.5)return mix(a,vec3(.0,.83,.75),night);
  if(id<3.5)return mix(vec3(.29,.874,.824),vec3(.20,.94,.88),night);
  return mix(vec3(.49,.69,.981),vec3(.425,.67,1.),night);
}
vec2 corner(int n){
  return vec2((n==1||n==2||n==4)?1.:0.,(n==2||n==4||n==5)?1.:0.);
}
`;
const screenVS =
  common +
  `
void main(){
  gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,.945,1.);
}`;
const skyFS =
  common +
  `
out vec4 color;
float noise(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float lattice(vec2 uv) {
  vec2 aa=clamp(fwidth(uv),vec2(.0001),vec2(.5));
  vec2 line=abs(fract(uv-.5)-.5)/aa;
  return (1.-smoothstep(.0,.85,min(line.x,line.y)))*(1.-smoothstep(.12,.42,max(aa.x,aa.y)));
}
void main() {
  vec2 uv=gl_FragCoord.xy/pixelSize;
  uv.y=1.-uv.y;
  vec2 p=uv*vec2(W,1.);
  vec2 h=(p-hub())/rr();
  float edge=smoothstep(.15,.55,abs(uv.x-.5));
  float shore=bell((uv.y-.82)*3.15);
  float left=exp(-dot(h,h)*.237);
  float right=bell((uv.x-.955)*4.81)*bell((uv.y-.59)*2.6);
  float breeze=.5+.5*cos(T+uv.x*6.);
  vec3 col=mix(vec3(.977,.987,1.),vec3(.018,.047,.099),night);
  col+=mix(vec3(-.052,-.014,.0),vec3(.016,.043,.088),night)*(shore+.44*edge+.09*breeze);
  col+=mix(vec3(-.115,-.024,-.004),vec3(.01,.085,.20),night)*left;
  col+=mix(vec3(-.18,-.034,-.01),vec3(0.,.132,.17),night)*right;
  col+=mix(vec3(-.05,-.012,-.003),vec3(.005,.04,.063),night)*edge*shore;
  float horizon=uv.y-.45;
  vec2 gridPos=vec2((p.x-.5*W)/max(.08,horizon)*2.05,1./max(.08,horizon)*2.2);
  gridPos=turn(.39)*gridPos+vec2(.0,.19*sin(T))-.16*gaze;
  float grid=lattice(gridPos);
  float ground=smoothstep(.52,.77,uv.y)*(.24+.76*edge);
  col+=grid*ground*mix(vec3(-.069,-.041,-.021),vec3(.023,.078,.099),night);
  vec2 dotCoord=fract((p-.006*gaze)*35.)-.5;
  float stipple=1.-smoothstep(.012,.055,length(dotCoord));
  col+=stipple*edge*mix(vec3(-.12,-.085,-.055),vec3(.075,.141,.182),night)*(1.-ground);
  vec2 q=(p-hub()-vec2(.0,1.36)*rr())/rr();
  float shadow=bell(q.x*1.14)*bell(q.y*6.);
  col+=mix(vec3(-.143,-.078,-.027),vec3(.016,.068,.108),night)*shadow;
  col+=(noise(gl_FragCoord.xy)-.5)*.011;
  color=vec4(col,1.);
}`;
const baseVS =
  common +
  `
out vec2 uv;
flat out float idx;
void main(){
  idx=float(gl_InstanceID);
  uv=corner(gl_VertexID)*2.-1.;
  vec2 size=vec2(spacing()*1.28,.197*prominence()+.023);
  vec2 pos=foot(idx)+uv*size;
  gl_Position=clipPoint(vec3(pos,-.84));
}`;
const baseFS =
  common +
  `
in vec2 uv;
flat in float idx;
out vec4 color;
void main(){
  float s=uv.y+.045*uv.x;
  vec3 tint=mix(vec3(.05,.29,.63),vec3(.01,.55,.54),idx/5.);
  float a=.44*bell((s-.031)*8.)*bell(uv.x*2.35);
  a+=.169*bell((s-.085)*3.8)*bell(uv.x*1.65);
  a+=.31*(1.-smoothstep(.2,.315,abs(uv.x-.03*s)))*bell((s-.04)*2.6)*smoothstep(-.01,.04,s);
  a+=.09*bell((s-.04)*2.7)*bell((uv.x-.123)*19.)*smoothstep(.01,.09,s);
  color=vec4(mix(tint,tint*1.32,night),a*.82);
}`;

const varyings = `
out vec3 normal;
out vec3 material;
out vec3 localPos;
out float excitation;
out float edgeLight;
out float shape;
out vec3 facet;
`;
const ringVS =
  common +
  varyings +
  `
void main(){
  int seg=gl_InstanceID;
  const float cuts[5]=float[5](0.,.345,.544,.66,1.);
  const float hues[4]=float[4](0.,1.,3.,2.);
  float start=cuts[seg]*TAU+.027;
  float end=cuts[seg+1]*TAU-.027;
  float mid=(start+end)*.5;
  float sweep=-T*1.+.21*sin(T*2.)+.5;
  float lit=flash(mid+sweep-.4-T*2.);
  float activePop=.025+.057*lit;
  float thick=.155+.029*sin(float(seg)*2.6+1.)+.013*lit;
  float radial=.204;
  float bevel=.026;
  float radiusMid=1.-radial;
  int i=gl_VertexID;
  bool cap=i>=6144;
  int face=i/6;
  vec2 vert=corner(i%6);
  int rimIndex=(face%16+int(vert.y))%16;
  float u=(float(face/16)+vert.x)/64.;
  if(cap){
    int j=i-6144;
    rimIndex=((j%48)/3+int(j%3==2))%16;
    u=j<48?0.:1.;
  }
  int quadrant=rimIndex/4;
  float phi=(float(quadrant)+float(rimIndex%4)/3.)*PI*.5;
  vec2 n=vec2(cos(phi),sin(phi));
  vec2 sgn=vec2((quadrant==1||quadrant==2)?-1.:1.,quadrant>=2?-1.:1.);
  vec2 section=sgn*(vec2(radial,thick)-bevel)+bevel*n;
  if(cap && ((i-6144)%3)==0) section=vec2(0.);
  float theta=mix(start,end,u);
  vec2 dir=vec2(cos(theta),sin(theta));
  vec2 origin=vec2(cos(mid),sin(mid))*activePop;
  vec3 p=vec3(dir*(radiusMid+section.x)+origin,section.y+.072*lit);
  vec3 nl=cap?vec3(dir.y,-dir.x,0.)*(1.-2.*u):vec3(dir*n.x,n.y);
  p=tilt(spinZ(p,sweep));
  normal=tilt(spinZ(nl,sweep));
  material=tone(hues[seg]);
  localPos=p;
  excitation=lit;
  shape=0.;
  facet=vec3(section.x/radial,section.y/thick,u);
  edgeLight=cap?0.:min(1.,abs(n.x*n.y)*2.2);
  gl_Position=clipPoint(ringPoint(p));
}`;
const columnVS =
  common +
  varyings +
  `
float axis(float u, float halfSize,float r){
  float t=min(u,7.-u);
  return sign(u-3.5)*(halfSize-r*min(t/3.,1.));
}
void main(){
  float i=float(gl_InstanceID);
  float ht=heightAt(i);
  float halfSide=spacing()*.289;
  float halfH=ht*.5;
  vec3 extent=vec3(halfSide,halfH,halfSide);
  int id=gl_VertexID;
  int side=id/(6*49);
  int quad=(id/6)%49;
  vec2 uv=vec2(quad%7,quad/7)+corner(id%6);
  float r=min(.13*halfSide,.005);
  vec3 p=vec3(0.);
  int j=side/2,k=(j+1)%3,l=(j+2)%3;
  p[j]=extent[j]*(side%2==0?1.:-1.);
  p[k]=axis(uv.x,extent[k],r);
  p[l]=axis(uv.y,extent[l],r);
  vec3 core=clamp(p,r-extent,extent-r);
  vec3 nl=normalize(p-core);
  p=core+r*nl;
  normal=yaw(nl);
  vec3 q=yaw(vec3(p.x,0.,p.z));
  q.y+=p.y;
  vec3 v=lens(q,foot(i)-vec2(0.,halfH),2.6);
  v.z+=i*.002;
  gl_Position=clipPoint(v);
  float a=clamp(.17+.85*i/5.,0.,1.);
  material=mix(tone(0.),tone(1.),smoothstep(.0,.68,a));
  material=mix(material,tone(2.),smoothstep(.48,1.,a));
  excitation=wavefront(i);
  edgeLight=min(1.,3.1*min(min(length(nl.xy),length(nl.yz)),length(nl.xz)));
  shape=1.;
  facet=vec3(0.);
  localPos=p/extent;
}`;
const glassFS =
  common +
  `
in vec3 normal;
in vec3 material;
in vec3 localPos;
in float excitation;
in float edgeLight;
in float shape;
in vec3 facet;
out vec4 color;
void main(){
  vec3 n=normalize(normal);
  vec3 v=normalize(vec3(-.085*localPos.xy,1.));
  vec3 refl=reflect(-v,n);
  float f=pow(1.-sat(dot(v,n)),2.);
  float diffuse=.5+.5*dot(n,normalize(vec3(-.52,-.65,.53)));
  float band=refl.x*.76-refl.y*.46+localPos.y*.22+.09*sin(T*2.+localPos.x*2.)-.08*gaze.x;
  float spec=.76*bell((band-.48)*13.)+.46*bell((band+.53)*6.)+.175*bell((band-.13)*5.);
  float light=dot(n,vec3(-.16,-.87,.35));
  vec3 sky=mix(vec3(.94,1.,1.),vec3(.60,.965,1.),night);
  vec3 inner=material*(.23+.72*diffuse)+material*material*.22;
  vec3 face=mix(inner,sky,.044+.205*diffuse-.033*night);
  float rim=edgeLight*.61+f*.42;
  if(shape<.5){
    float r=length(localPos.xy);
    float h=.45-.49*localPos.y-.19*localPos.x;
    float front=pow(sat(dot(n,tilt(vec3(0.,0.,1.)))),3.);
    float radius=facet.x;
    float cut=min(facet.z,1.-facet.z);
    float j=localPos.x*.76+localPos.y*.31-.24*sin(2.*T);
    vec3 inlay=mix(material*.46,material*1.14+.025,sat(h+.116*radius));
    inlay=mix(inlay,sky,.08+.17*h+.12*excitation);
    float gleam=bell((.52*localPos.x+localPos.y*.42-.36*cos(T*2.)) * 4.);
    face=mix(face*.78,inlay,front);
    face+=front*gleam*vec3(.092,.116,.122);
    face+=.045*bell((r-.7)*7.);
    face+=spec*mix(.135,.28,1.-front);
    float rimStrip=bell((abs(radius)-.829)*14.);
    float edgeTrace=bell((abs(radius)-.765)*54.);
    float film=bell((j+.64)*8.5)*.24+bell((j-.028)*11.)*.102+bell((j-.55)*26.)*.14;
    film+=(.05+.19*sat(localPos.y+.45))*smoothstep(-.094,-.08,j);
    film*=.40+.60*bell(radius*.98);
    float depth=1.-.24*bell((radius+.47)*3.5)-.065*bell((radius-.612)*6.);
    face*=mix(1.,depth,front);
    face=mix(face,sky,sat(front*(film+.33*rimStrip+.45*edgeTrace+.27*bell(cut*84.))));
    float lip=abs(facet.y);
    float stripe=.067*bell((lip-.46)*4.)+.39*bell((lip-.714)*32.);
    face+=stripe*(1.-front)*vec3(.69,.88,1.);
    face*=1.-.27*(1.-front)*bell((facet.y+.34)*3.8);
    face+=.21*front*bell((j-.171)*41.)*bell((radius-.3)*2.1);
    float core=dot(face,vec3(.2126,.7152,.0722));
    face=mix(vec3(core),face,1.21+.06*night);
    face+=.075*material;
    face+=.46*bell((radius+.81)*8.)*bell((localPos.y+.49)*5.7);
  } else {
    vec3 pos=localPos;
    float height=.5-.5*pos.y;
    float cornerShade=min(1.-abs(pos.x),1.-abs(pos.z));
    float seam=max(1.-abs(pos.x),1.-abs(pos.z));
    float front=smoothstep(.22,.91,n.z);
    float top=smoothstep(.52,.92,-n.y);
    vec3 tint=mix(material*.49,material*1.14+.09,pow(sat(height),.88));
    float caustic=.41*bell((height-.06)*15.)+.27*bell((height-.014)*82.);
    vec3 body=mix(tint,sky,.04+.21*front);
    body*=.65+.35*front;
    body+=vec3(.68,1.,1.)*(caustic+.27*bell(seam*10.)+.105*bell((seam-.25)*6.));
    float x=pos.x*.56+pos.z*.44;
    float p=.40-.18*sin(T*2.)+.13*x;
    body+=.115*bell((height-p)*4.4)*(.5+.5*front);
    body+=.09*smoothstep(.45,.47,height+.12*x+.12*sin(T+pos.z));
    body+=.32*excitation*bell((height-.93+.18*sin(T*3.))*8.);
    body=mix(body,sky,.32*bell((1.-height)*19.));
    body=mix(body,material*.48,.18*bell((height-.27)*3.));
    body+=.21*bell((seam-.131)*42.)+.095*bell((seam-.227)*11.);
    body+=.064*bell((height-.91)*50.);
    vec3 lid=mix(material,sky,.46+.24*x+.08*excitation);
    lid+=.13*bell((max(abs(pos.x),abs(pos.z))-.704)*10.);
    face=mix(body,lid,top);
    face+=spec*.124;
    rim+=.32*bell(seam*27.);
  }
  face=mix(face,sky,sat(rim));
  face+=edgeLight*.15;
  face+=excitation*.035;
  face*=1.-night*.15;
  face=mix(face,pow(max(vec3(.0),face),vec3(1.13)),.75);
  color=vec4(face,1.);
}`;

// A twisted sheet of strands carries samples through the ring and into the chart.
const current = `
vec3 stream(float x, float u, float lane) {
  float beat=sin(2.*T-x*9.);
  float phase=9.7*x-.9+.54*sin(T)+.19*beat;
  float mid=.816-.409*bell((x-.125)*5.35)-.42*bell((x-1.08)*4.7);
  mid+=.026*sin(x*17.-T*2.+.72)+.023*sin(T-x*8.);
  float a=phase+u*.85+lane*1.76;
  float v=(.126+.056*cos(4.*PI*x-T))*mix(1.,.55,bell((x-.126)*12.));
  float y=mid+v*(u*cos(a)+.21*sin(2.2*a))+.046*sin(phase*1.65+lane*1.8);
  y+=-.055*lane*lane*cos(phase+2.6)+.012*gaze.y;
  float lower=.923+.039*cos(x*7.-T)+.052*u*sin(a)+.024*lane*cos(a);
  float upper=.094+.065*sin(x*5.2+.49*sin(T))+.044*u*cos(a)+.03*beat;
  float mobile=lane>.5?upper:lower;
  y=mix(y,mobile,N);
  float z=-.21+.068*u*sin(a)+.104*lane;
  z+=(1.-N)*.36*smoothstep(.204,.397,x)*(1.-smoothstep(.55,.642,x));
  x+=.021*u*sin(a)+.006*gaze.x-.008*lane*beat;
  return vec3(x*W,y,z);
}
vec3 silk(float x,float u,float lane){
  float t=.5+.48*sin(10.*x+u*1.4-lane+sin(T));
  vec3 c=mix(vec3(.048,.22,.756),vec3(.014,.68,.933),smoothstep(.04,.71,t));
  c=mix(c,vec3(.006,.76,.627),smoothstep(.48,.97,t));
  c+=mix(vec3(.018,.04,.034),vec3(.068,.155,.145),night)*(.72+.28*u);
  return min(c,vec3(1.));
}
float quietZone(vec2 p){
  float s=length(vec2((p.x/W-.5)*3.9,(p.y-.50)*2.65));
  float mobile=smoothstep(.235,.335,abs(p.y-.50));
  float underForm=max(smoothstep(173.,282.,abs(p.x-.5*W)*cssSize.y),
                       smoothstep(143.,240.,abs(p.y-.5)*cssSize.y));
  return mix((.44+.56*smoothstep(.62,1.3,s))*(.11+.89*underForm),mobile,N);
}
`;
const silkVS =
  common +
  current +
  `
out vec4 colour;
out float side;
void main(){
  float i=float(gl_InstanceID);
  bool mainBand=i<70.;
  float u=mainBand?i/69.*2.-1.:(mod(i-70.,22.)/21.*2.-1.);
  float lane=mainBand?0.:(i<92.?1.:-1.);
  float x=(float(gl_VertexID/2)/184.)*1.14-.07;
  vec3 p=stream(x,u,lane);
  vec2 slope=stream(x+.0025,u,lane).xy-p.xy;
  side=gl_VertexID%2==0?1.:-1.;
  float fine=hash(i+3.);
  float major=(mod(i,12.)<.5)?1.:0.;
  float pulse=flash((x*TAU-3.*T+.22*u-.07*i));
  float thickness=.61+.31*fine+.42*major+.28*pulse;
  p.xy+=side*normalize(vec2(-slope.y,slope.x))*(max(.89/pixelSize.y,thickness/cssSize.y));
  vec3 c=silk(x,u,lane);
  c=mix(c,mix(vec3(.05,.4,.89),vec3(.86,1.,1.),night),major*.23);
  float alpha=mix(.205,.40,fine)*mix(.67,1.,float(mainBand))+.18*major+.05*pulse;
  colour=vec4(c,alpha*quietZone(p.xy)*mix(.89,.8,night));
  gl_Position=clipPoint(p);
}`;
const lineFS =
  common +
  `
in vec4 colour;
in float side;
out vec4 color;
void main(){
  color=vec4(colour.rgb,colour.a*(1.-smoothstep(.04,1.,abs(side))));
}`;
const beadVS =
  common +
  current +
  `
out vec4 colour;
out float glow;
out vec2 particle;
void main(){
  float i=float(gl_InstanceID);
  float a=hash(i+3.1),b=hash(i+349.3),c=hash(i+7.);
  float u=(a-.5)*2.;
  float speed=1.+floor(c*3.);
  float x=fract(b+speed*T/TAU)*1.18-.09;
  float lane=i<242.?0.:(i<320.?1.:-1.);
  vec3 p=stream(x,u,lane);
  float loose=step(362.,i);
  p.y+=loose*sign(u)*a*a*.154+.009*sin(2.*T+b*TAU);
  float strength=.52+.48*sin(3.*T+c*TAU);
  float size=mix(1.16,2.99,c*c)+strength*.37;
  glow=step(.93,a)*step(.42,b);
  vec3 tint=silk(x,u,lane);
  colour=vec4(mix(tint,vec3(.68,1.,.993),.52*night+.04),(.39+.61*strength)*quietZone(p.xy));
  float radius=mix(size,size*3.,glow);
  particle=corner(gl_VertexID)*2.-1.;
  gl_Position=clipPoint(p+vec3((corner(gl_VertexID)*2.-1.)*radius/cssSize.y,0.));
}`;
const beadFS =
  common +
  `
in vec4 colour;
in float glow;
in vec2 particle;
out vec4 color;
void main(){
  float r=length(particle);
  float mask=mix(1.-smoothstep(.34,1.,r),.8*(1.-smoothstep(.11,.36,r))+.33*bell(r*2.7),glow);
  color=vec4(colour.rgb,colour.a*mask);
}`;

// The trend and the prisms share the same six animated sample positions.
const path = `
vec3 trend(float t) {
  t=clamp(t,0.,5.);
  int j=min(int(t),4);
  float i=float(j);
  float a=t-i;
  vec3 b=topPoint(i), c=topPoint(i+1.);
  vec3 m0=.5*(c-topPoint(max(0.,i-1.)));
  vec3 m1=.5*(topPoint(min(5.,i+2.))-b);
  float up=mix(b.y,c.y,smoothstep(0.,1.,a))+a*(1.-a)*((1.-a)*m0.y-a*m1.y);
  return vec3(mix(b.x,c.x,a),up,.106);
}
vec3 pathColor(float t) {
  return mix(mix(vec3(.045,.215,.625),vec3(.002,.507,.439),t*.2),
             mix(vec3(.356,.692,1.),vec3(.26,1.,.817),t*.2),night);
}
vec3 trackPos(float s,float size,float z) {
  return ringPoint(tilt(vec3(vec2(cos(s),sin(s))*size,z)));
}
`;
const trackVS =
  common +
  path +
  `
out vec4 colour;
out float side;
void main(){
  float i=float(gl_InstanceID);
  float t=float(gl_VertexID/2)/160.;
  side=gl_VertexID%2==0?1.:-1.;
  vec3 p;
  vec2 slope;
  float width;
  if(i<3.){
    float size=1.169+i*.087;
    float z=(i-1.)*.046;
    float phi=TAU*t;
    p=trackPos(phi,size,z);
    slope=trackPos(phi+.006,size,z).xy-p.xy;
    width=.94;
    float alpha=i<.5?.39:(i<1.5?.25:.12);
    float sheen=flash(phi+T*2.-.42*i);
    vec3 tint=mix(vec3(.002,.39,.69),vec3(.25,.91,1.),night);
    colour=vec4(tint,alpha*(.60+.38*cos(phi+T))+.37*sheen);
  } else {
    float x=5.*t;
    p=trend(x);
    slope=trend(x+.008).xy-trend(x-.008).xy;
    if(i<3.5){
      width=7.5;
      colour=vec4(pathColor(x),(.075+.18*night)*(.72+wavefront(x)));
    } else if (i<4.5){
      width=2.96;
      colour=vec4(mix(vec3(1.),vec3(.081,.35,.76),night),.92-.22*night);
    } else {
      width=1.68;
      colour=vec4(mix(pathColor(x),vec3(.84,1.,1.),wavefront(x)*.28*night),1.);
    }
    width*=mix(1.,.8,N);
  }
  p.xy+=side*normalize(vec2(-slope.y,slope.x))*(max(1./pixelSize.y,width/cssSize.y));
  gl_Position=clipPoint(p);
}`;
const ticksVS =
  common +
  path +
  `
out vec4 colour;
out float side;
void main(){
  float i=float(gl_InstanceID);
  vec2 uv=corner(gl_VertexID);
  side=2.*uv.x-1.;
  vec3 a,b;
  float w;
  if(i<120.) {
    float phi=TAU*i/120.-.25*sin(T)-T;
    float major=mod(i,5.)<.1?1.:0.;
    a=trackPos(phi,1.19,.0);
    b=trackPos(phi,1.222+major*.055,.0);
    w=.91+major*.23;
    colour=vec4(mix(vec3(.006,.33,.655),vec3(.26,.86,1.),night),.35+.32*major);
  } else {
    float j=floor((i-120.)/5.);
    float amount=mod(i-120.,5.);
    a=trend(j); b=trend(j);
    a.y+=(.014+amount*.011)*prominence();
    b.y=a.y+.0047*prominence();
    w=1.2;
    colour=vec4(pathColor(j),.55);
  }
  vec2 s=b.xy-a.xy;
  vec3 p=mix(a,b,uv.y);
  p.xy+=side*normalize(vec2(-s.y,s.x))*(max(1./pixelSize.y,w/cssSize.y));
  gl_Position=clipPoint(p);
}`;
const markerVS =
  common +
  path +
  `
out vec2 uv;
flat out vec4 colour;
flat out float lit;
flat out float group;
void main(){
  float id=float(gl_InstanceID);
  uv=corner(gl_VertexID)*2.-1.;
  vec3 p;
  float r;
  if(id<6.){
    p=trend(id);
    colour=vec4(pathColor(id),1.);
    lit=wavefront(id);
    r=mix(13.5,10.5,N)+1.2*lit;
    group=0.;
  }else if(id<7.){
    float f=mod(T*3.-2.36+1.,TAU)-1.;
    float t=clamp(f/.49,0.,5.);
    p=trend(t);
    colour=vec4(pathColor(t),smoothstep(.0,.11,f)*(1.-smoothstep(2.37,2.50,f)));
    r=21.-6.*N;
    lit=1.;
    group=2.;
  }else{
    float j=id-7.;
    float index=mod(j,3.);
    float phi=TAU*j/7.-T*(1.+mod(j,2.));
    p=trackPos(phi,1.169+.087*index,(index-1.)*.046);
    r=mix(8.7,5.5,N)*(1.-.15*index);
    colour=vec4(mix(tone(mod(j,3.)),vec3(.56,1.,1.),night*.43),1.);
    lit=flash(phi+1.3);
    group=1.;
  }
  p.xy+=uv*r/cssSize.y;
  gl_Position=clipPoint(p);
}`;
const markerFS =
  common +
  `
in vec2 uv;
flat in vec4 colour;
flat in float lit;
flat in float group;
out vec4 color;
void main(){
  float r=length(uv);
  vec3 tint=colour.rgb;
  if(group<.5){
    float glow=bell(r*2.);
    vec3 edge=mix(vec3(1.),vec3(.039,.126,.22),night);
    vec3 c=mix(tint,edge,1.-smoothstep(.255,.34,r));
    c=mix(c,tint,1.-smoothstep(.14,.226,r));
    c=mix(c,vec3(.955,1.,1.),lit*bell(r*3.1));
    float opacity=1.-smoothstep(.402,.48,r);
    color=vec4(c,max(opacity,(.22+.61*lit)*glow));
  } else if (group<1.5) {
    vec3 c=tint*(.87+.28*(1.-uv.y))+.42*bell(length(uv+.136)*6.);
    color=vec4(c,max(.34*bell(r*2.),1.-smoothstep(.32,.44,r)));
  } else {
    float spark=bell(uv.y*23.)*bell(uv.x*2.7)+bell(uv.x*24.)*bell(uv.y*4.);
    vec3 c=mix(tint,vec3(1.),sat(spark+.96*bell(r*4.4)));
    float fade=sat(bell(r*2.9)*.58+bell(r*6.4)+spark*.7);
    color=vec4(c,fade*colour.a);
  }
}`;

// Draw order also defines which transparent features sit in front of the solids.
export function getFlowPasses() {
  return [
    [screenVS, skyFS, 'TRIANGLES', 3, 1, false],
    [baseVS, baseFS, 'TRIANGLES', 6, 6, false],
    [ringVS, glassFS, 'TRIANGLES', 6240, 4, true],
    [columnVS, glassFS, 'TRIANGLES', 1764, 6, true],
    [silkVS, lineFS, 'TRIANGLE_STRIP', 370, 114, false],
    [beadVS, beadFS, 'TRIANGLES', 6, 472, false],
    [trackVS, lineFS, 'TRIANGLE_STRIP', 322, 6, false],
    [ticksVS, lineFS, 'TRIANGLES', 6, 150, false],
    [markerVS, markerFS, 'TRIANGLES', 6, 14, false],
  ] as const;
}
