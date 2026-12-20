varying vec3 vWorld;
uniform sampler2D reflection, fishMap;
uniform vec4 rings[10];
uniform float span, elevation, yaw;
uniform vec2 lakeSize;
uniform float localTime;
float shower(vec2 p){
  vec2 grid=floor(p);
  float seed=hash(grid),age=fract(time*(.77+.78*seed)+seed*46.);
  vec2 delta=fract(p)-.5-.574*(textureLod(noiseMap,(grid+.5)/512.,0.).xy-.5);
  float d=length(delta);
  float wave=fade(.028+span/resolution.y,.0,abs(d-.36*age));
  float impact=fade(.067,0.,d)*fade(.148,.015,age);
  return (.77*wave*pow(1.-age,1.43)+impact)*fade(.0,.14,age);
}
// INCLUDE ICE
vec3 ripple(vec2 p,vec4 ring){
  float t=time-ring.z;
  if(t<.0||t>3.55)return vec3(0.);
  vec2 d=p-ring.xy;
  float r=length(d),v=r-t*.712;
  float amp=fade(.04,-.18,v)*fade(-.61,-.29,v)*fade(3.46,.01,t)*ring.w;
  float a=v*45.;
  return amp*vec3(normalize(d+.00001)*sin(a),pow(sat(cos(a)),5.));
}
// Trails of reflected cirrus over the deep, unbroken expanse of the lake.
float clouds(vec2 p){
  vec2 q=p*vec2(.381,.193);
  mat2 m=mat2(1.75,1.176,-1.176,1.75);
  float f=0.,a=.494;
  for(int i=0;i<6;i++){
    f+=a*nz(q);q=m*q+4.302;a*=.516;
  }
  return fade(.402,.769,f);
}
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 vec2 p=vWorld.xz;
 float t=time;
 vec2 q=p;
 mat2 orient=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
 vec2 world=orient*q;
 vec2 small=world*vec2(.931,1.84);
 vec2 n=texture(noiseMap,(small*vec2(7.58,9.17)+t*vec2(.196,-.53))/512.).rg;
 vec2 b=texture(noiseMap,(small*vec2(16.37,20.152)+t*vec2(-.317,.773))/512.).gb;
 vec2 c=texture(noiseMap,(small*vec2(3.753,3.872)+t*vec2(.113,.486))/512.).ba;
 vec2 slopes=(n-.5)*.86+(b-.5)*.584+(c-.5)*.463;
 vec3 waves=vec3(0.);
 for(int i=0;i<10;i++)waves+=ripple(q,rings[i]);
 slopes+=waves.xy*.81;
 float farZ=fade(.51,-21.,world.y);
 float dist=length(q*vec2(.163,.273));
 float pool=fade(1.52,.854,dist);
 vec2 warp=slopes*vec2(.071,.529);
 vec2 clpos=mix(world,q,.842)+vec2(.61,-.18)+vec2(time*.046,-time*.022);
 clpos+=vec2(fbm(clpos*.162),fbm(clpos*.154-3.7))*2.84;
 float light=clouds(clpos+warp*.435);
 // Lift a diagonal ribbon of reflected light behind the pavilion.
 float path=exp(-sq((world.x-4.85-world.y*.237)*.36));
 float lightBand=fade(.383,.923,uv.y+.108);
 float grain=fbm(q*vec2(.786,1.27)+vec2(0.,t*.062));
 float directional=path*lightBand;
 float shoulder=exp(-sq((world.x+6.2+world.y*.324)*.492)-sq((world.y+12.)*.354));
 float bar=exp(-sq((world.x-3.664+world.y*.08)*.471)-sq((world.y+5.2)*.33));
 float silk=clouds(clpos*vec2(1.48,.89)+vec2(-6.37,3.1)+warp*.572);
 float plume=light*lightBand*(.367+.392*path)+.221*directional+
      (.26+.15*autumn)*silk*lightBand+
      (.184+.273*silk)*shoulder+(.21+.36*light)*bar;
 plume*=1.+.064*autumn+.19*summer;
 vec3 deep=seasons(vec3(.084,.201,.281),vec3(.01,.235,.212),vec3(.218,.209,.224),vec3(.181,.273,.339));
 vec3 pale=seasons(vec3(.342,.488,.639),vec3(.151,.491,.47),vec3(.477,.465,.523),vec3(.34,.49,.681));
 vec3 vapour=seasons(vec3(.568,.641,.778),vec3(.263,.58,.433),vec3(.824,.457,.337),vec3(.538,.627,.736));
 float horizon=fade(-.074,1.097,uv.y)*.874+.101;
 vec3 base=mix(deep,pale,horizon);
 float caustic=.169*(grain-.5)+.12*(fbm(world*.375)-.5);
 vec3 lake=base+caustic*vec3(.43,.75,.79)+vapour*plume*.534;
 lake+=summer*vec3(.032,.208,.115)*pool;
 lake=mix(lake,lake*vec3(.589,.773,.765)+vec3(.0,.073,.018),pool*.75);
 float shade=sunlit(vWorld,vec3(0.,1.,0.));
 lake*=.79+.21*shade;
 lake*=mix(vec3(1.),vec3(.147,.248,.421),dusk);
 float amp=1./span;
 vec2 offset=(slopes*vec2(.055,.137)+waves.xy*.18)*amp;
 float distFade=fade(.0,.57,abs(uv.y-.34));
 vec2 reflectUV=vec2(uv.x,1.-uv.y)+offset*vec2(lakeSize.y/lakeSize.x,1.)*(.635+distFade*.702);
 vec4 mir=texture(reflection,reflectUV);
 float strength=.885-.108*abs(slopes.y)-winter*.196-autumn*.086;
 lake=lake*(1.-strength*mir.a)+strength*mir.rgb;
 // Koi are rendered below the interface with their own refracted silhouette.
 vec2 refractUV=uv-(slopes*vec2(.026,.041)+waves.xy*.021)*amp*vec2(lakeSize.y/lakeSize.x,1.);
 vec4 fish=texture(fishMap,refractUV);
 lake=mix(lake,lake*(1.-fish.a*.704)+fish.rgb*.69*mix(vec3(1.),vec3(.31,.46,.62),dusk),1.-fade(.4,.874,winter));
 float depth=fade(.11,.81,uv.y);
 float glint=slopes.x*.39+slopes.y*.9;
 float shine=fade(.35,.73,glint);
 float sparkle=fade(.505,.773,glint+.105*(c.x-.5)+waves.z*.34);
 float band=.164+1.31*exp(-sq((world.x-6.2-world.y*.183)*.37))+.155*cos(uv.x*5.);
 float modulated=.24+.76*fade(.257,.649,grain);
 vec3 gleam=seasons(vec3(.746,.871,.99),vec3(.69,.971,.959),vec3(1.,.768,.495),vec3(.78,.864,1.));
 lake+=gleam*(1.-.79*dusk)*(shine*.164+sparkle*.794)*(.254+band*1.084+.72*autumn)*modulated*(1.-.696*farZ);
 lake+=gleam*(.514*waves.z+.034*length(waves.xy));
 lake+=.029*slopes.y+.009*(b.y-.5);
 if(dusk>.001){
   float star=pow(sat(nz(q*5.34)),33.)*pow(sat(nz(q*2.1)),4.);
   lake+=vec3(.676,.781,.982)*dusk*star;
 }
 if(rain>.006){
   float ringsRain=shower(p*1.347)+.82*shower(p*1.843+8.1);
   lake=mix(lake,lake*vec3(.74,.817,.874)+vec3(.067,.074,.092),rain*.865);
   lake+=vec3(.394,.547,.651)*rain*ringsRain*(1.-.51*dusk);
 }
 if(winter>.015)lake=hardLake(p,uv,shade,lake);
 gl_FragColor=vec4(lake,1.);
}
