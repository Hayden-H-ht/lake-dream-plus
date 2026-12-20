varying vec3 vN,vP,vCol,vInfo;
uniform float swimPhase,gold,depthTone;
void main(){
 vec2 p=vInfo.yz;
 vec3 col=vCol;
 float a=sin((13.7+sin(swimPhase)*3.94)*p.x+swimPhase*.74+.642*sin(p.y*6.283)+.4*nz(p*vec2(11.,6.)));
 if(col.b>.826 && col.g>.64){
   vec3 orange=mix(vec3(.992,.171,.025),vec3(.973,.745,.192),gold);
   float mark=1.-smoothstep(.04,.34,a);
   col=mix(col,orange,max(mark*(1.-smoothstep(.77,1.,p.x)),gold*.83));
   float scale=sin(p.x*156.+sin(p.y*68.))*.044;
   col+=scale;
 }else if(col.g>.58) col=mix(col,vec3(.971,.269,.071),.413);
 col*=.67+.33*max(0.,normalize(vN).y);
 col=mix(vec3(.046,.178,.273),col,depthTone);
 gl_FragColor=vec4(col,1.);
}
