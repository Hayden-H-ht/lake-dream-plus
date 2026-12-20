uniform float time, wind, spring, summer, autumn, winter;
uniform vec3 sun, eye, glow, boatLamp;
uniform float gust, rain, fair;
uniform float dusk, towerLight, teaLight;
uniform vec4 touch;
uniform mat4 sunMatrix;
uniform vec2 resolution;
uniform sampler2D noiseMap;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float fade(float a, float b, float t){float f=sat((t-a)/(b-a));return f*f*(3.-2.*f);}
vec3 seasons(vec3 a,vec3 b,vec3 c,vec3 d){return a*spring+b*summer+c*autumn+d*winter;}
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float nz(vec2 p){
  vec2 t=fract(p);
  return textureLod(noiseMap,(floor(p)+t*t*(3.-2.*t)+.5)/512.,0.).r;
}
float fbm(vec2 p){
  mat2 rot=mat2(1.65,1.28,-1.28,1.65);
  float n=nz(p)*.526;p=rot*p+12.43;
  n+=nz(p)*.264;p=rot*p+65.7;
  n+=nz(p)*.132;p=rot*p+21.4;
  return n+nz(p)*.078;
}
vec3 bronze=vec3(1.,.74,.36);

