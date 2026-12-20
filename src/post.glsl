varying vec2 tex;
uniform sampler2D frame, zbuf, nearMap;
uniform float nearAlpha,depthRange,depthBias;
vec4 foreground(vec2 uv) {
  vec4 colour=vec4(0.);
  vec2 dir=vec2(.65,.76);
  for(int i=0;i<28;i++){
    float t=(float(i)+.35)/28.;
    vec2 offset=dir*sqrt(t)*.0122*resolution.y/resolution;
    colour+=texture(nearMap,uv+offset)*(.99-.835*t);
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return colour/(28.*(.99-.835*.495));
}
uniform float span, soft, full, scalePx;
float luma(vec3 x){return dot(x,vec3(.299,.587,.114));}
float depthAt(vec2 uv){return texture(zbuf,uv).r*depthRange+depthBias;}
// Occlusion is measured in metres, independent of the zoom and pixel density.
float occlusion(vec2 uv,float z){
  vec2 duv=vec2(1./resolution.x,0.),dvv=vec2(0.,1./resolution.y);
  float xl=z-depthAt(uv-duv),xr=depthAt(uv+duv)-z;
  float yl=z-depthAt(uv-dvv),yr=depthAt(uv+dvv)-z;
  float px=span/resolution.y;
  vec2 grad=vec2(abs(xl)<abs(xr)?xl:xr,abs(yl)<abs(yr)?yl:yr)/px;
  vec3 n=normalize(vec3(clamp(grad,-5.,5.),1.));
  float sum=0.;
  float seed=hash(gl_FragCoord.xy)*6.283;
  vec2 dir=vec2(cos(seed),sin(seed));
  for(int i=0;i<16;i++){
    float r=(float(i)+.67)/16.;
    float d=.012+.37*r*r;
    vec2 xy=dir*d;
    float dz=z-depthAt(uv+xy/(px*resolution));
    vec3 v=vec3(xy,dz);
    float w=dot(v,v);
    sum+=max(.0,dot(n,v)*inversesqrt(w+.000001)-.146)*(.072/(.072+w));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return 1.-sat(sum*.073);
}
void main(){
  vec2 px=1./resolution,uv=tex;
  vec3 raw=texture(frame,uv).rgb;
  vec3 a=texture(frame,uv+px*vec2(.55,.55)).rgb;
  vec3 b=texture(frame,uv+px*vec2(-.55,.55)).rgb;
  vec3 c=texture(frame,uv+px*vec2(.55,-.55)).rgb;
  vec3 d=texture(frame,uv+px*vec2(-.55,-.55)).rgb;
  vec3 avg=(a+b+c+d)*.25;
  float edge=abs(luma(a-d))+abs(luma(c-b));
  vec3 col=mix(raw,avg,.037+.48*smoothstep(.12,.65,edge));
  float z=depthAt(uv);
  if(z<39.&&z>20.)col*=occlusion(uv,z);
  vec3 halo=vec3(0.);
  vec2 dir=vec2(.908,.419);
  for(int i=0;i<12;i++){
    float rad=(float(i)+.5)/12.;
    float size=(2.34+19.*rad*rad)*scalePx;
    vec3 g=texture(frame,uv+px*dir*size).rgb;
    halo+=g*fade(.662,1.,luma(g));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  col+=halo*.0127;
  if(uv.y<.365&&nearAlpha>.001){
    vec4 nearLeaves=foreground(uv)*nearAlpha;
    nearLeaves.rgb*=seasons(vec3(.816,.939,.955),vec3(.754,.815,.688),vec3(.647,.642,.613),vec3(.592,.584,.53));
    col=col*(1.-min(nearLeaves.a,1.))+nearLeaves.rgb;
  }
  float corner=dot((uv-.5)*vec2(1.,.9),(uv-.5)*vec2(1.,.9));
  col*=1.025-.341*corner;
  col=col*(1.042-.058*col)+vec3(.009,.011,.022);
  col+=.011*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(col,1.);
}
