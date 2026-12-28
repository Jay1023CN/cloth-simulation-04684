'use strict';

const lens = `
uniform vec3 rightAxis, upAxis, eye;
uniform vec2 size, origin;
uniform float zoom;
vec4 project(vec3 p) {
  vec2 xy = vec2(dot(p,rightAxis), dot(p,upAxis))*zoom;
  return vec4((xy+origin)*2.0/size-1.0,-dot(p,eye)/3.0,1.0);
}
`;

const clothVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 weave;
layout(location=3) in float localStrain;
out vec3 P,N;
out vec2 thread;
out float amount;
${lens}
void main() {
  P=point;
  N=normal;
  thread=weave;
  amount=localStrain;
  gl_Position=project(P);
}`;

const clothFragment = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec3 P,N;
in vec2 thread;
in float amount;
uniform vec3 eye;
uniform bool mapMode;
uniform bool loose, meshMode;
uniform int clothType;
uniform float clipWidth;
uniform highp sampler2DShadow shadows;
uniform vec3 lightAxis,lightRight,lightUp;
float shadeSurface(vec3 p, vec3 n) {
  float nd=dot(n,lightAxis);
  vec3 b=p+n*sign(nd)*.0015;
  vec2 center=vec2(dot(b,lightRight),dot(b+vec3(0.,.38,0.),lightUp))/2.22+.5;
  float depth=.5-dot(b,lightAxis)/6.-.00019;
  float sum=.0;
  vec2 q=vec2(.00149,.00041);
  mat2 stepAngle=mat2(-.737369,.67549,-.67549,-.737369);
  for(int i=0;i<10;i++){
    sum+=texture(shadows,vec3(center+q*(.56+float(i)*.154),depth));
    q=stepAngle*q;
  }
  return .12+sum*.088;
}

uniform sampler2D edgeField;
out vec4 color;

float band(float d, float width, float aa) {
  return 1.0-smoothstep(width-aa*.52,width+aa*.52,d);
}
vec3 dye(float v) {
  vec3 cool=vec3(.015,.39,.70), neutral=vec3(.99,.962,.85), hot=vec3(.84,.134,.038);
  return mix(neutral,v<0.?cool:hot,sqrt(clamp(abs(v)/2.,0.,1.)));
}
float hash2(vec2 p) {
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float fibreNoise(vec2 p) {
  vec2 cell=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash2(cell),hash2(cell+vec2(1,0)),f.x),
             mix(hash2(cell+vec2(0,1)),hash2(cell+vec2(1)),f.x),f.y);
}
float plaid(float d,float size) {
  float stripe=band(d,.128,size);
  float line=band(abs(d-.178),.013,size);
  return .91*stripe+.78*line;
}
vec3 textile(vec2 uv,vec2 aa,vec2 margin) {
  float end=min(margin.x,margin.y);
  bool vertical=margin.x<margin.y;
  float filt=vertical?aa.x:aa.y;
  float along=vertical?uv.y:uv.x;
  vec2 turn=uv+.006*vec2(fibreNoise(uv*vec2(2.,8.)),fibreNoise(uv*vec2(7.,2.)));
  vec2 edge=abs(turn-floor(turn+.5));
  vec2 bands=vec2(plaid(edge.x,aa.x),plaid(edge.y,aa.y));
  vec3 ink=vec3(.108,.216,.341),linen=vec3(.95,.92,.848);
  float stripe=.47*(bands.x+bands.y)+.12*bands.x*bands.y;
  if(clothType==1){
    ink=vec3(.118,.37,.52);linen=vec3(.82,.915,.941);
    stripe=.22*(bands.x+bands.y)+.41*max(band(edge.x,.025,aa.x),band(edge.y,.025,aa.y));
  }else if(clothType==2){
    ink=vec3(.894,.847,.704);linen=vec3(.132,.274,.435);
    stripe=.068*(bands.x+bands.y)+.63*max(band(edge.x,.02,aa.x),band(edge.y,.02,aa.y));
  }
  float threadA=fibreNoise(turn*vec2(59.,3.));
  float threadB=fibreNoise(turn*vec2(3.,69.));
  float mottling=fibreNoise(uv*vec2(1.7,2.3));
  float grain=fibreNoise(turn*42.);
  float aging=.12*(threadA+threadB-1.)+.08*(mottling-.5);
  vec3 base=mix(linen,ink,clamp(stripe,0.,1.));
  float trim=band(end,.365,filt);
  float inset=band(abs(end-.232),.083,filt);
  float rail=band(abs(end-.415),.0135,filt);
  base=mix(base,linen,trim*.88);
  base=mix(base,ink,inset+rail*.95);
  float red=band(abs(margin.x-.51),.026,aa.x)*smoothstep(6.,7.,uv.x);
  base=mix(base,vec3(.765,.272,.132),red);
  if(!gl_FrontFacing) {
    base=mix(base,linen,.13);
    float overlock=.045+.096*abs(fract(along*10.)-.5);
    base=mix(base,ink,.80*band(abs(end-overlock),.0075,filt));
  }
  float stitch=band(abs(end-.074),.007,filt)*smoothstep(-.52,.08,sin(along*109.));
  base*=1.+aging+.17*(grain-.5)-.13*band(abs(end-.091),.009,filt);
  base=mix(base,vec3(.88,.789,.63),.86*stitch);
  return base;
}
void main() {
  vec2 uv=thread, extent=vec2(12.,8.);
  vec2 aa=max(fwidth(uv),vec2(.00001));
  vec2 margin=min(uv,extent-uv);
  vec2 dg=abs(uv-floor(uv+.5));
  vec3 normal=normalize(N);
  if (!gl_FrontFacing) normal=-normal;
  vec3 light=lightAxis;
  float key=dot(normal,light);
  float front=clamp(dot(normal,eye),.0,1.);
  vec3 base;
  if (mapMode) {
    ivec2 cell=ivec2(clamp(floor(uv),vec2(0),extent-1.));
    ivec2 startA=ivec2(cell.x,int(floor(uv.y+.5)));
    ivec2 startB=ivec2(int(floor(uv.x+.5)),cell.y);
    float ax=texelFetch(edgeField,startA,0).r;
    float ay=texelFetch(edgeField,startB,0).g;
    float d=min(dg.x,dg.y), a=dg.x<dg.y?aa.x:aa.y;
    float link=dg.x<dg.y?ay:ax;
    base=mix(dye(amount),vec3(1.),.33);
    base=mix(base,vec3(.20,.18,.16),band(d,.075,a)*.68);
    base=mix(base,dye(link),band(d,.044,a));
    base=mix(base,vec3(.11,.15,.21),band(length(dg),.051,a));
    base*=.90+.1*key;
  } else {
    base=textile(uv,aa,margin);
    vec2 yarn=uv*112.;
    yarn+=.067*sin(yarn.yx*.93)+.026*cos(yarn*.52+yarn.yx*1.37);
    vec2 transverse=fract(yarn)*2.-1.;
    float above=smoothstep(-.12,.12,sin(yarn.x*3.14159265)*sin(yarn.y*3.14159265));
    vec2 crown=sqrt(max(vec2(.0),1.-transverse*transverse));
    vec2 fibre=.36*(crown-.77)-.105*transverse-.27*smoothstep(.73,1.,abs(transverse));
    float resolved=1.-smoothstep(.35,.98,max(aa.x,aa.y)*112.);
    float twill=mix(fibre.x,fibre.y,above)*resolved;
    float end=min(margin.x,margin.y);
    float fold=(end-.08)*52.;
    float seam=.095*exp(-fold*fold)-.064*exp(-pow(abs(end-.105)*56.,2.));
    float ambient=.50+.097*normal.y+.028*normal.z;
    float keyLight=max(0.,key+.11);
    float lit=shadeSurface(P,normal);
    float indirect=.125*max(-key,0.);
    float rim=pow(1.-front,3.);
    float fill=dot(normal,normalize(vec3(.55,.1,-.8)));
    float gain=ambient+lit*keyLight*.535+indirect+max(fill,0.)*.11;
    base*=gain*(1.+twill+seam);
    base+=rim*vec3(.117,.127,.149)+.014*lit;
    vec3 brights=max(vec3(0.),base-.815);
    base=min(base,vec3(.815))+brights/(1.+brights*4.8);
    float gap=abs(P.x+clipWidth);
    gap=min(gap,abs(P.x));
    if (!loose)gap=min(gap,abs(P.x-clipWidth));
    float clampGap=length(vec3(max(gap-.021,0.),P.y,P.z));
    base*=1.-.46*exp(-clampGap*42.);
    if(meshMode){
      vec2 dist=abs(fract(uv*10.+.5)-.5);
      vec2 width=aa*10.;
      float wire=max(band(dist.x,.072,width.x),band(dist.y,.072,width.y));
      float node=band(length(dist),.146,.63*max(width.x,width.y));
      base=mix(mix(base,vec3(.87,.9,.93),.42),vec3(.09,.19,.32),clamp(wire*.85+node,0.,1.));
      base=mix(base,vec3(.986,.578,.103),node*.77);
    }
  }
  color=vec4(base,1.);
}`;

const fixtureVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float material;
uniform vec3 pivot;
uniform float side;
uniform float angle;
out vec3 N,P;
flat out int finish;
${lens}
vec3 hinge(vec3 v) {
  float c=cos(angle),s=sin(angle);
  return vec3(side*v.x,c*v.y-s*v.z,side*(s*v.y+c*v.z));
}
void main() {
  P=hinge(point*.00001)+pivot;
  N=hinge(normal*.001);
  finish=int(material);
  gl_Position=project(P);
}`;

const fixtureFragment = `#version 300 es
precision highp float;
flat in int finish;
in vec3 P,N;
uniform vec3 eye;
out vec4 color;
void main(){
  vec3 n=normalize(N), r=reflect(-eye,n);
  vec3 brass=vec3(.704,.506,.26);
  vec3 albedo=finish==0?brass:finish==1?vec3(.31,.335,.35):finish==2?vec3(.076,.094,.115):vec3(.72,.75,.77);
  float key=max(0.,dot(normalize(vec3(-.34,.57,.86)),n));
  float sky=smoothstep(-.13,.40,r.y);
  float window=exp(-pow(abs(r.y-.54+r.x*.11)*9.,2.));
  float edge=exp(-pow(abs(r.y+.48)*14.,2.));
  float soft=pow(1.-abs(dot(eye,n)),3.);
  float shine=(finish==2)?.09:1.;
  vec3 lit=albedo*(.49+.32*key+.38*sky+.08*r.x);
  lit+=shine*(window*vec3(.42,.44,.48)+edge*.27+vec3(.33,.305,.25)*soft);
  lit+=shine*.16*exp(-pow(abs(r.x+.21)*4.,2.));
  if(finish==0) {
    float brushed=.016*sin(P.y*1679.+sin(P.x*85.))*(1.-smoothstep(.0007,.0025,fwidth(P.y)));
    lit*=.9+.09*clamp((P.y-.012)*23.,0.,1.)+brushed;
    lit+=vec3(.15,.107,.05)*(.5+.5*sin(43.*P.x+51.*P.y));
    lit+=vec3(.12,.095,.062)*exp(-pow(abs(P.x*1.35+P.y-.02)*59.,2.));
  }
  color=vec4(lit,1.);
}`;
