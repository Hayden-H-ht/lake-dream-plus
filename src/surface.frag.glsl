uniform float mirror, lantern, jewel,closeLayer;
uniform vec3 accent;
void main(){
 vec3 p=vP, n=normalize(vN+1e-7);
 int k=int(vInfo.x+.5);
 vec2 st=vInfo.yz;
 if(shed(k,st) || (p.y<-.004&&closeLayer<.5)) discard;
 vec3 c=vCol, v=eye;
 float bl=0., gloss=.03, power=23., two=0., back=0., quality=0.;
 float amount=1., sunGain=1.;
 float shade=closeLayer>.5?1.:sunlit(p,n);
 float vein=.5;
 float stoneNoise=.5;
 vec2 uv=p.xz+vec2(.525,1.04)*p.y;
 bool foliage=(k==3||k==4||k==17||k==12||k==27);
 if(k==0||k==8||k==1){
   vec2 q=uv*vec2(2.3,3.7);
   float macro=fbm(q);
   float g=fbm(q*5.4+vec2(.25));
   float h=texture(noiseMap,q*.249).g;
   stoneNoise=macro*.6+g*.4;
   vec2 fissure=vec2(p.z*.78+p.x*.6,p.y*3.-p.x*.39+p.z*.32);
   float layer=sin((fissure.y+.232*macro+.06*g)*13.);
   float crack=smoothstep(.95,1.,layer)*smoothstep(.54,.68,g);
   float contrast=k==8?.55:1.;
   c*=1.+contrast*((macro-.5)*.32+(g-.5)*.56+(h-.5)*.18+layer*.027-crack*.31);
   n=normalize(n+contrast*vec3(g-.5,h-.5,stoneNoise-.5)*.43);
   float moss=smoothstep(.59,.71,.61*macro+.39*g+n.y*.067);
   if(k==8)moss*=.38;
   if(k==1){
     c*=mix(vec3(1.),seasons(vec3(1.),vec3(.69,1.06,.93),vec3(1.12,.829,.605),vec3(.87)),smoothstep(.0,.16,c.g-c.b));
     gloss=0.;
   }else {
     c=mix(c,c*seasons(vec3(.725,.79,.45),vec3(.49,.84,.44),vec3(.94,.666,.267),vec3(.674,.68,.58)),moss);
   }
   c*=.754+.246*smoothstep(.018,.267,p.y);
   gloss=.059;c*=vec3(.892,.869,.829);
 } else if(k==2||k==16){
   float b=st.x*28.+1.4*sin(7.44*st.y+st.x*15.)+.8*nz(st*vec2(14.,5.));
   float furrow=pow(abs(sin(b*3.14+2.*nz(st*19.))),7.);
   float grain=nz(vec2(b*3.,6.*st.y));
   c*=.856+.356*grain-.29*furrow;
   n=normalize(n+vec3(.0,.45,.62)*(grain-.5));
   gloss=.046;
 } else if(foliage) {
   float key=st.x;
   float f=fbm(p.xz*1.67+p.y*vec2(.3,2.1));
   vec3 hot=mix(vec3(.772,.239,.061),vec3(1.32,.917,.243),sat(key*.51+f*1.39-.461));
   if(k==4)hot=mix(vec3(.67,.442,.12),vec3(1.02,.818,.409),key);
   if(k==17)hot*=.839;
   c=seasons(c*vec3(1.031,1.008,.984),c*vec3(.694,1.052,1.22),
      hot*(.142+c.g*1.119),vec3(.54,.595,.638)*(.69+.53*c.g));
   if(k==27)c=vCol*mix(vec3(1.),vec3(.61,.8,.91),winter);
   float t=st.y;
   if(k==4)c*=.44+.66*t;
   else c*=.806+.249*t;
   gloss=k==3?.27:.141; power=14.;
   c*=mix(vec3(.918,.951,.919),vec3(1.149,1.179,1.114),smoothstep(1.4,4.,p.y)*(1.-closeLayer));
   two=.496; back=.521;
   sunGain=1.219;
 } else if(k==5||k==32){
   float h=texture(noiseMap,uv*.26).r;
   c*=.937+.13*h; gloss=.256;power=36.;
   if(k==32){
     float rough=nz(uv*38.);
     float lap=smoothstep(0.,.18,st.y);
     float sheen=.5+.5*cos(6.2831853*st.x);
     c*=(.88+.12*lap)*(.95+.093*rough);
     gloss=.128+.099*sheen+.195*rain;
     power=41.;
   }
 } else if(k==33){
   // Whitewashed lime has much finer grain than the rocks of the island.
   float wash=fbm(uv*4.3);
   float sand=nz(uv*158.);
   float damp=1.-smoothstep(.48,.935,p.y+.19*(wash-.5));
   c*=.991+.083*(wash-.5)+.072*(sand-.5)-damp*.124;
   c=mix(c,c*vec3(.76,.84,.69),damp*smoothstep(.43,.67,wash));
   gloss=.018;amount=.12;
 } else if(k==34){
   float f=nz(st*vec2(2.3,45.)+.77*nz(st*vec2(1.3,6.)));
   float g=nz(st*vec2(9.,154.)+.73*f);
   c*=.849+.151*f+.154*g;
   gloss=.132+.072*g;power=46.;amount=.57;
 } else if(k==35){
   // Woven strips in stable boat coordinates. Fade the checks before they
   // become sub-pixel so the awning stays calm while the boat is moving.
   vec2 q=st*vec2(48.,62.);
   float detail=1.-smoothstep(.32,1.16,max(fwidth(q.x),fwidth(q.y)));
   vec2 thread=sin(q*3.14159265);
   c*=1.+(.105*thread.x*thread.y+.089*abs(thread.x)-.056)*detail;
   gloss=.111;power=28.;
 } else if(k==6){
   c*=.952+.091*nz(p.xz*46.+vec2(.14,.6)*p.y);
   gloss=.129;power=31.;amount=0.;
 } else if(k==7){
   gloss=.67;power=19.;amount=.12;
 } else if(k==9 || k==15||k==31){
   c*=.805+.28*st.y;
   gloss=.21;two=.951;back=.44;amount=.0;
   if(k==15){gloss=.074;back=.243;two=.79;sunGain=.748;}
 } else if(k==29){
   gloss=.037;back=.173;amount=0.;
 } else if(k==10){
   c=seasons(c,c*vec3(.66,1.02,1.37),c*vec3(1.41,.82,.54),c*.685);
   c*=.734+.213*nz(p.xz*56.);
   gloss=.12;two=.54;amount=.16;
 } else if(k==11) {amount=0.;two=1.;gloss=.076;}
 else if(k==18){
   vec2 uvWood=abs(n.x)>.79?p.zy:p.xy;
   float woodgrain=nz(uvWood*vec2(9.,117.)+nz(uvWood*4.));
   c*=.885+.176*woodgrain;
   gloss=.17;power=42.;
 }else if(k==19||k==20||k==28){
   amount=0.;two=.94;gloss=.041;back=.25;
 }else if(k==26){
   c*=.884+.183*fbm(uv*29.);power=31.;gloss=.69;amount=.33;
 }else if(k==21||k==22){
   two=.985;back=.49;amount=.02;gloss=.18;
 }else if(k==23){
   gloss=.41;power=58.;amount=0.;back=.24;c*=.97+.06*nz(uv*128.);
 }else if(k==24){two=.86;amount=.0;gloss=.074;back=.152;}
 else if(k==25){amount=0.;c*=.878+.198*fbm(uv*45.);gloss=.175;}
 float snow=0.;
 if(winter>.001 && amount>.0){
   float j=fbm(uv*9.35)*.65+.35*stoneNoise;
   float flatness=n.y+(j-.5)*1.57;
   if(k==2||k==16)flatness-=.206;
   if(k==18||k==7||k==26)flatness-=.331;
   if(k==5||k==32)flatness-=.31;
   if(k==3)flatness+=.665;
   if(k==4||k==17)flatness+=.19;
   float f=smoothstep(.012,.326,flatness+.92*(winter-.96));
   snow=amount*sat((winter-.04)*1.51)*f;
   vec3 ice=vec3(.776,.807,.823)*(.89+.21*j);
   c=mix(c,ice,snow);gloss=mix(gloss,.168,snow);
   n=normalize(n+vec3(0.,1.,0.)*snow*.44);
 }
 float facing=dot(sun,n);
 float diff=max(facing,-facing*two);
 float key=max(0.,diff)*.91+.09;
 float sky=clamp(.61+.41*n.y,.27,1.);
 vec3 ambient=mix(vec3(.403,.427,.476),vec3(.631,.707,.826),sky);
 vec3 sunColor=seasons(vec3(1.,.944,.787),vec3(.946,1.,.876),vec3(1.112,.824,.524),vec3(.753,.821,.906));
 float occ=mix(.929,1.,smoothstep(-.12,.86,p.y));
 float shadowLift=(k==9||k==15||k==11)?.192:0.;
 vec3 bounced=c*(ambient+shadowLift)*occ;
 vec3 light=c*sunColor*(.874*key*sunGain);
 float spec=pow(max(dot(n,normalize(v+sun)),0.),power)*gloss;
 float rim=pow(1.-sat(abs(dot(v,n))),3.)*max(0.,sun.y)*.1;
 vec3 trans=c*sunColor*back*(.22+.78*abs(facing))*(1.-.51*max(0.,facing));
 if(foliage){
   bounced*=mix(vec3(.764,.806,.88),vec3(.971,1.,1.04),smoothstep(.57,2.391,p.y));
   bounced+=vec3(.038,.036,.033);
   if(k==3)back=.56;
 }
 vec3 lit=bounced+(light+trans+(spec+rim)*sunColor)*shade;
 if(foliage){
   float through=pow(1.-abs(dot(n,v)),2.);
   lit+=vec3(1.,.974,.689)*(.046+.113*through)*shade*(1.-.46*winter);
   lit+=winter*.045;
 }
 if(k==11)lit=mix(c*.745,lit,.554);
 if(k==15)lit=mix(lit,c*(.742+.213*shade),.381);
 if(k==24)lit=mix(c,lit,.71);
 if(k==22)lit=mix(lit,vec3(dot(lit,vec3(.28,.56,.16))),.119)*.943;
 if(k==5||k==32)lit+=.036*shade;
 if(k==6)lit*=vec3(.923,.894,.861);
 lit+=vec3(.011,.017,.027);
 lit=mix(lit,lit*vec3(.94,.923,.897),winter);
 lit=min(lit,vec3(.84))+.16*(1.-exp(-max(lit-.84,0.)*6.25));
 float tower=max(dusk,.622*towerLight), room=max(dusk,.405*teaLight);
 float lighting=p.x< -5. ? tower : p.x>5. ? room : max(dusk,lantern);
 lit*=mix(vec3(1.),vec3(.315,.42,.63),dusk);
 if(rain>.003)lit=mix(lit,lit*vec3(.701,.789,.86)+vec3(.036,.053,.064)+spec*.184*max(0.,n.y),rain);
 vec3 warm=vec3(1.,.53,.166);
 if(k==19)lit=mix(lit,vec3(1.,.708,.326)*(.86+.12*vCol.r+.025*sin(2.7*time+p.x)),lighting);
 if(k==20||k==28){
   float heat=k==28?1.:.15+.85*lighting;
   lit=mix(lit,vec3(1.12,.228,.056)+vec3(0.,.404,.104)*sat(n.y*.47+.53)*(.63+.37*max(0.,dot(n,v))),heat);
 }
 float local=tower*exp(-.786*dot(p.xz-vec2(-9.54,-.94),p.xz-vec2(-9.54,-.94)))*(.32+.32*abs(sin(2.761*p.y)));
 local+=room*exp(-.743*sq(p.z-.03)-.263*sq(p.x-9.47)-.826*sq(p.y-1.44));
 local+=.49*dusk*exp(-2.1*sq(length(p-boatLamp)));
 lit+=warm*local*(.128+.733*c);
 if(max(lantern,dusk)>0.){
   float r=length(p-vec3(.235,2.75,-1.13));
   lit+=vec3(1.,.54,.134)*(.086+.863*c)*max(lantern,dusk)*exp(-r*r*1.495);
 }
 if(jewel>0.)lit+=vec3(1.,.818,.44)*jewel*exp(-2.66*length(accent-p));
 lit+=vec3(.094,.094,.075)*touch.w*fade(1.1,0.,length(touch.xyz-p));
 if(mirror>.5)lit*=.715;
 gl_FragColor=vec4(lit,1.);
}
