attribute vec4 params;
uniform float span,flurry,burstKind,lantern,beam;
uniform vec4 burst;
varying vec4 shade;
varying vec3 shape;
void main(){
 vec3 p=position;
 float a=params.x,b=params.y;
 int kind=int(params.z+.5);
 float seconds=time;
 float phase=a*62.83;
 float opacity=1.,d=.04;
 float pulse=.5+.5*sin(phase+seconds*(b+1.43));
 float flutter=sin(phase+seconds*2.71);
 float type=0.;
 vec3 colour=vec3(1.);
 if(kind==0) {
   // A few coloured leaves, osmanthus and drifting willow down.
   float age=fract(p.y*.131+seconds*(.031+b*.04));
   p.y=(1.-age)*8.3;
   p.x+=1.417*sin(phase+age*3.142)+.136*flutter+age*1.57;
   p.z+=.56*sin(phase+seconds*.66);
   p.x+=gust*age*4.6;
   p.y+=gust*.227*sin(time*4.38+phase);
   opacity=(1.-.93*fair)*(1.+gust*.52)*fade(.0,.19,age)*fade(1.,.79,age)*(.19+.75*pulse)*(.674*spring+.54*summer+.97*autumn);
   colour=seasons(mix(vec3(1.,.52,.68),vec3(1.,.93,.86),a),vec3(.792,1.,.309),mix(vec3(.96,.25,.022),vec3(1.,.75,.147),a),vec3(1.));
   d=(1.+.488*gust*autumn)*(.036+.052*b)*(.57+.43*abs(flutter))*(1.+autumn*.39);
   type=1.;
 } else if(kind==1){
   p+=vec3(.451*sin(phase+seconds*.781),.321*cos(phase-seconds*.937),.431*sin(phase+seconds*.699));
   colour=vec3(1.,.965,.412);
   d=(.081+.159*b)*(1.+.484*dusk);
   opacity=(1.-.84*rain)*(.084*spring+(.29+1.12*dusk)*summer+.059*autumn)*pulse*pulse;
   type=2.;
 } else if(kind==2){
   float age=fract(p.y*.123+seconds*(.066+.076*b)*(1.+.517*gust));
   p.y=(1.-age)*8.177;
   p.x+=.435*sin(phase+seconds*.961)+age*(1.914+6.711*gust);
   p.z+=.21*sin(phase+seconds*1.67);
   opacity=(1.-fair)*(.815+.69*gust)*fade(.0,.10,age)*fade(1.,.926,age)*(.52+.44*pulse)*winter;
   colour=vec3(.926,.97,1.);
   d=(.019+.043*b*b)*(1.+.483*gust);
 } else if(kind==3){
   float life=seconds-burst.w-.7*b*b;
   if(life<0.||life>5.3){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
   float h=sat(life*(.202+.157*a));
   float radial=1.-exp(-life*1.662);
   p=burst.xyz+vec3(p.x*.624,p.y*.316,p.z*.6)*radial;
   p.x+=.246*sin(phase+life*3.121)*radial+life*.37;
   p.y-=life*life*.257;
   colour=seasons(vec3(1.,.771,.84),vec3(.964,1.,.435),vec3(1.,.624,.133),vec3(.907,.971,1.));
   if(burstKind>.5){
     p.y+=life*life*.233+life*.52;
     colour=(burstKind>1.5)?vec3(1.,.796,.314):vec3(.983,.919,.652);
   }
   d=.038+b*.077;
   type=burstKind>.5?2.:1.;
   opacity=fade(.0,.131,h)*fade(1.,.45,h)*fade(.0,.17,p.y)*.932;
   if(burstKind>.5&&burstKind<1.5){
     opacity*=step(a,.257)*.488*fade(2.67,1.297,life);
     d*=.782;
   }
 } else if(kind==4){
   d=params.w<.5?1.449:.527;
   if(params.w>.5){
      float t=mod(params.w-1.,5.)*1.257+.106;
      p+=vec3(cos(t)*.539,.17+.055*pulse,sin(t)*.539);
   }
   type=2.;
   colour=vec3(1.,.713,.269);
   opacity=max(lantern,dusk)*(.59+.244*pulse);
 }
 if(opacity<.016){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 shade=vec4(colour,opacity);
 shape=vec3(type,phase+seconds*(1.+b*3.),flutter);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 gl_PointSize=max(1.56,d*resolution.y/span);
}
