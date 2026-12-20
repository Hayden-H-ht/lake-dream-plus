attribute vec3 tint,detail;
varying vec3 vN,vP,vCol,vInfo;
uniform float shake;
attribute vec4 plant;
uniform vec4 pondWave[4], meadowWave[4];
uniform float flap, swimPhase, resting, finBeat, thrust;
void main(){
 vec3 p=position,n=normal;
 int k=int(detail.x+.5);
 vec2 st=detail.yz;
 if(k==3||k==4||k==12||k==17||k==21||k==27){
   float a=sin(1.6*time+p.x*2.+sin(p.z*3.-time*.84))+.37*sin(3.9*time+4.*p.z+p.x);
   float b=.01+((k==3)?.021:.015)*st.y;
   float d=length(touch.xyz-position);
   float pwr=touch.w*fade(1.32,0.,d);
   float wag=(wind+shake*1.62)*a*b;
   p.x+=wag + pwr*.13*st.y*sin(9.*time);
   p.y+=.37*wag + b*.27*sin(st.x*3.+time*3.)+pwr*.14*st.y;
   p.z+=.4*wag;
   n.x+=wag*2.4;
 }
 bool stem=k==9||k==22||k==29;
 if(stem||k==4||k==17){
   vec2 root=stem?plant.xz:p.xz;
   vec2 bend=vec2(0.);
   for(int i=0;i<4;i++){
     vec4 q=meadowWave[i];
     float age=time-q.z;
     if(age<0.||age>2.7)continue;
     vec2 r=root-q.xy;
     float d=length(r);
     float local=age-d*.396;
     if(local<0.||d>1.52)continue;
     float impulse=sin(11.1*local)*exp(-2.67*local)*fade(1.58,0.,d);
     vec2 dir=normalize(r+vec2(.093,.027));
     bend+=q.w*impulse*(.774*dir+vec2(.48,.034));
   }
   if(stem){
     float phase=plant.x*2.76+plant.z*4.01;
     float leaf=sat((p.y-plant.y)/max(.012,plant.w));
     vec2 breeze=vec2(.056,.022)*wind*(sin(time*1.73+phase)+.347*sin(3.77*time-phase));
     vec2 tilt=(breeze+.746*bend);
     float theta=min(.777,length(tilt));
     vec2 dir=tilt/max(length(tilt),.00001);
     // Bend at the root and turn the entire flower head with the stalk.
     vec3 q=p-plant.xyz;
     float c=cos(theta*leaf),s=sin(theta*leaf);
     float radial=dot(dir,q.xz);
     p.xz+=dir*((c-1.)*radial+s*q.y);
     p.y+=q.y*(c-1.)-s*radial;
     float rn=dot(dir,n.xz);
     n.xz+=dir*((c-1.)*rn+s*n.y);
     n.y=c*n.y-s*rn;
   }else{
     p.xz+=bend*st.y*.164;
     p.y-=dot(bend,bend)*.071*st.y;
   }
 }
 if(k==10||k==15){
   float sway=sin(time*1.26+p.x*2.1+p.z*3.7);
   p.y+=.006*sway;
   for(int i=0;i<4;i++){
      vec4 f=pondWave[i];
      float age=time-f.z;
      if(age<0.||age>3.8)continue;
      vec2 offset=p.xz-f.xy;
      float d=length(offset);
      float a=age-d*1.074;
      if(a<=0.||d>1.717)continue;
      float wave=f.w*fade(1.717,0.,d)*sin(9.13*a)*exp(-2.096*a);
      if(k==10){
        p.y=max(.003,p.y+.051*wave);
        p.xz+=normalize(offset+.0001)*.048*wave;
        n.xz-=offset*.47*wave;
      }else{
        p.y+=.019*wave;
      }
   }
 }
 if(k==24&&abs(st.x)>1.25){
   float w=sign(st.x),phase=flap;
   float a=abs(st.x)>4. ? .15+.47*sin(time*48.+phase) :
           abs(st.x)>2.8 ? .048+.31*sin(time*33.+phase) :
           .48+.814*sin(time*(13.94+1.67*sin(phase))+phase-.373*st.y);
   float rest=abs(st.x)>4. ? .19+.034*sin(3.2*time) :
              abs(st.x)>2.8 ? .056+.042*sin(2.61*time+phase) :
              1.193+.168*sin(3.28*time+phase);
   a=mix(a,rest,resting);
   mat2 hinge=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 z=hinge*vec2(p.z*w,p.y);
   p.y=z.y;p.z=z.x*w;
   vec2 sn=hinge*vec2(n.z*w,n.y);n.y=sn.y;n.z=sn.x*w;
 }
 if(k==14) {
   float t=.5-p.x;
   float a=sin(finBeat-5.1*t);
   p.z+=.133*t*t*a*thrust;
   p.y+=.012*sin(finBeat*.79-5.*t);
   n.x+=.33*t*t*thrust*cos(finBeat-5.1*t)*n.z;
 }
 vP=(modelMatrix*vec4(p,1.)).xyz;
 vN=mat3(modelMatrix)*n;vCol=tint;vInfo=detail;
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}
