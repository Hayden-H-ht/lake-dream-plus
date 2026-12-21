// The arrival map encodes the shoreline and the same load-bearing boundary
// used by the fixed-step simulation. Smaller scale crystals live in metres.
uniform vec4 iceHits[12],iceSeeds[6],iceHoles[8];
uniform sampler2D shoreMap;
uniform vec2 shoreScale;
uniform vec4 contact[20];
uniform float snowCover;

float seam(vec2 p){
 vec2 cell=floor(p),f=fract(p),nearest=vec2(12.);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 o=vec2(float(i),float(j));
    vec2 n=textureLod(noiseMap,(cell+o+.5)/512.,0.).xy;
    vec2 d=o-f+.074+.852*n;
    float l=dot(d,d);
    nearest.y=min(nearest.y,max(l,nearest.x));nearest.x=min(nearest.x,l);
 }
 return sqrt(nearest.y)-sqrt(nearest.x);
}

// Rounded air lenses at three depths with a dark lower lip. The grid cell
// is only a container. Offset, diameter and visibility vary per bubble.
float airLens(vec2 p,float width){
 vec2 cell=floor(p);
 vec4 n=textureLod(noiseMap,(cell+.5)/512.,0.);
 vec2 d=fract(p)-.5-.578*(n.rg-.5);
 d.y*=1.27;
 float r=.043+.097*n.b*n.b;
 float edge=length(d)-r;
 float rim=fade(width+.035,.0,abs(edge));
 float light=fade(-r,r,d.y);
 return fade(.472,.883,n.a)*(.324*fade(width,-width,edge)+rim*(.98*light-.274));
}
// Six-way hoarfrost. Side branches follow the parent vein's orientation.
float crystal(vec2 p,float px){
 vec2 id=floor(p),q=fract(p)-.5;
 vec4 n=textureLod(noiseMap,(id+.5)/512.,0.);
 q+=(n.xy-.5)*.187;
 float a=atan(q.y,q.x+.00001)+n.z*6.283;
 float h=mod(a+.523599,1.047198)-.523599;
 float r=length(q);
 vec2 uv=vec2(cos(h),abs(sin(h)))*r;
 float main=fade(.011+px,.0,uv.y);
 float b=uv.x-.618*uv.y;
 float twig=abs(fract(b*14.)-.5)/14.;
 float branch=fade(.009+px,.0,twig)*fade(.126,.016,uv.y)*fade(.066,.171,b);
 return max(branch,main)*fade(.422,.128,r)*(.458+.53*n.w);
}
// Fractures propagate from an impact in uneven, branching rays. The darker
// seam and its offset white lip give the effect of depth without glowing.
vec2 strike(vec2 p,vec4 hit,float px){
 float age=time-hit.z;
 if(age<0.||age>21.)return vec2(0.);
 vec2 q=p-hit.xy;
 float l=length(q),radius=hit.w*(.27+.73*fade(.0,.392,age));
 if(l>radius+.1)return vec2(0.);
 float a=atan(q.y,q.x+.00001)+hit.x+hit.y;
 float wedge=1.27323954*a;
 float k=floor(wedge+.5);
 vec2 n=textureLod(noiseMap,(vec2(k,hit.y*7.)+.5)/512.,0.).xy;
 float jag=.148*(nz(q*21.)-.5)+.213*(nz(q*6.7)-.5);
 float s=wedge-k+jag+.295*(n.x-.5);
 float len=radius*(.548+.452*n.x);
 float rad=s*l*.785;
 float fork=abs(s-(.447+.322*n.y)*(l/(radius+.01)-.269)*sign(n.x-.5))*l*.73;
 float mask=fade(len,len*.694,l);
 float twig=fade(.005+.49*px,.0,fork)*fade(.714*len,.491*len,l)*fade(.128,.336,l/(radius+.01));
 float seam=fade(.007+.61*px,.0,abs(rad))*mask+.56*twig;
 float lip=fade(.006+.54*px,0.,abs(rad+.009))*mask+.462*twig;
 float grit=fade(.185,.019,l)*(.441+.81*nz(q*87.));
 return vec2(seam,lip+grit*1.12)*fade(21.,10.,age);
}
vec3 hardLake(vec2 p,vec2 uv,float lighting,vec3 water){
 vec2 tuv=.5+p*shoreScale;
 vec3 map=texture2D(shoreMap,clamp(tuv,0.,1.)).rgb;
 float shore=fade(1.36,.016,map.g*6.);
 float phase=winter-map.r;
 float hole=0.;
 float holeRim=0.;
 for(int i=0;i<8;i++){
   vec4 h=iceHoles[i];
   if(h.w<=0.)continue;
   float age=time-h.z;
   if(age<0.||age>20.)continue;
   float radius=h.w*(.68+.32*fade(0.,.84,age));
   float distance=length(p-h.xy);
   hole=max(hole,1.-smoothstep(radius,radius+.12,distance));
   // A thin, irregular pale rim catches the light where intact ice meets
   // the exposed dark water. It fades with the same lifetime as the hole.
   float ring=fade(.13,.015,abs(distance-radius))*fade(20.,8.,age);
   holeRim=max(holeRim,ring);
 }
 for(int i=0;i<6;i++){
   vec4 s=iceSeeds[i];
   if(s.w>.5)phase=max(phase,.177*fade(0.,.84,time-s.z)-.099*length(p-s.xy)-.038);
 }
 if(phase<-.079)return water;
 float px=clamp(span/resolution.y,.001,.069);
 float detail=fbm(p*13.7);
 float edgePhase=phase+.041*(detail-.5)+.018*(nz(p*21.92)-.5);
 float ice=fade(-.036,.019,edgePhase)*(1.-hole);
 float thick=fade(.0,.263,phase);
 float rim=fade(.071,.003,abs(edgePhase));
 float front=crystal(p*2.09,min(px*1.42,.034));
 if(ice<.001)return water+vec3(.224,.307,.342)*rim*(.54+front);
 vec2 dir=eye.xz/max(eye.y,.238);
 vec2 below=p-dir*.062;
 vec2 q=p*vec2(.483,.82);
 float fog=fbm(p*vec2(.316,.443));
 float cloud=fbm(q*1.427+vec2(fog*2.713,1.842));
 float stria=fbm(mat2(2.4,2.7,-2.7,2.4)*p*vec2(.221,1.342)+vec2(fog*3.15,cloud*2.28));
 float dust=nz(p*116.2);
 vec2 haze=vec2(nz(p*1.69),nz(p*3.11))-.5;
 float banks=sat(shore*.777+fade(.491,.823,cloud+.136*map.b)*.215);
 float packing=.41*cloud+.29*fog+.21*stria+.09*detail+.235*shore;
 float snowy=fade(.614,.823,packing+.199*snowCover)*(.484+.515*snowCover);
 float powder=sat(banks*.571+snowy+.229*fade(.646,.872,fog));
 float speck=pow(sat(nz(p*28.31)),22.)*fade(.325,.824,dust);
 vec2 iw=below+vec2(fbm(below*.71),fbm(-below*.643))*.228+.033*haze;
 float large=seam(iw*vec2(.309,.234)+.161);
 float tiny=seam(iw*.847);
 float seamVis=fade(.346,.741,cloud+.186*(stria-.5));
 // The broad view should read as layered blue ice first. Keep the frozen
 // polygon seams quiet and let impact strikes carry the high-contrast detail.
 float thread=fade(.005+.35*px,.0,large)*(.018+.228*seamVis);
 float small=fade(.006+px,.0,tiny)*fade(.561,.857,fog)*.38;
 float spread=fade(.028,.003,large)*(.018+.168*seamVis);
 float bubbles=airLens(below*3.53,.021+px*1.38);
 if(px<.021){
    bubbles+=.781*airLens((p-dir*.022)*7.471+vec2(14.35),.03+px*2.36);
    bubbles+=.519*airLens((p-dir*.083)*11.17,.049+px*4.71);
 }
 bubbles*=fade(.439,.739,cloud+.104*map.b)*fade(.032,.006,px);
 float light=fade(-.12,1.13,uv.y);
 vec3 sheet=mix(vec3(.184,.354,.467),vec3(.519,.694,.822),light);
 sheet+=vec3(.062,.118,.123)*(fog+cloud-.893)+.058*(stria-.411);
 sheet+=vec3(.19,.253,.269)*bubbles;
 sheet+=vec3(.16,.25,.31)*(thread+.17*small+.14*spread);
 sheet-=vec3(.4,.372,.24)*fade(.018,.006,abs(large-.015))*(.002+.051*seamVis);
 // Long, translucent pressure bands and small hoarfrost stars break up the
 // flat sheet without covering the lake in a repeated polygon grid.
 float bands=.5+.5*sin(dot(p,vec2(.271,.193))*.72+cloud*5.7+stria*2.1);
 float frost=crystal(p*.73,min(px*1.18,.029));
 sheet+=vec3(.054,.137,.204)*bands*(.12+.14*(1.-powder));
 sheet+=vec3(.105,.21,.286)*frost*(.11+.22*(1.-powder));
 vec4 mirrored=texture2D(reflection,vec2(uv.x,1.-uv.y)+(.017*haze+.012*vec2(stria-.5,dust-.5))/span);
 float reflectionPower=(.324+.245*(1.-fog)+.11*(1.-thick))*(1.-.824*powder);
 sheet=sheet*(1.-mirrored.a*reflectionPower)+mirrored.rgb*reflectionPower;
 vec3 snow=vec3(.869,.926,.964)*(.927+.141*stria);
 sheet=mix(sheet,snow,powder);
 sheet+=.036*(dust-.5)+.155*speck+.087*front*powder;
 sheet*=.754+.246*lighting;
 vec3 soft=vec3(0.);
 for(int i=0;i<20;i++){
   vec4 c=contact[i];
   if(c.w>0.) {
      vec2 d=(p-c.xy)/c.w;
      float e=dot(d,d);
      if(e<14.)soft+=vec3(.31,.26,.22)*exp(-.534*e)*fade(2.3,.05,c.z);
   }
 }
 sheet*=vec3(1.)-min(vec3(.47),soft);
 vec2 hit=vec2(0.);
 for(int i=0;i<12;i++)hit+=strike(p,iceHits[i],px);
 sheet*=1.-.429*min(1.,hit.x);
 sheet=mix(sheet,vec3(.879,.944,.997),sat(hit.y*.905));
 float hair=fog*.427+front*.592+detail*.343;
 sheet+=rim*vec3(.238,.306,.324)*(.58+hair)+.116*front*fade(.115,.018,abs(phase));
 sheet*=mix(vec3(1.),vec3(.231,.343,.501),dusk);
 if(dusk>.001)sheet+=.37*mirrored.rgb*reflectionPower*dusk;
 vec3 edge=water+vec3(.189,.227,.244)*rim*(.421+hair)*(1.-.546*dusk);
 edge+=vec3(.34,.56,.72)*holeRim*(.58+.22*light);
 return mix(edge,sheet,ice*(.781+.219*thick));
}
