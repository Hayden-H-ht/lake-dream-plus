varying vec4 shade;
varying vec3 shape;
void main(){
 vec2 d=(gl_PointCoord.xy-.5)*2.;
 float r=length(d);
 float alpha=0.;
 vec3 colour=shade.rgb;
 if(shape.x<.5) {
   alpha=.9*fade(.96,.08,r)+.1*fade(.673,.02,r);
 }else if(shape.x<1.5) {
   float a=shape.y;
   vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*d;
   p.y*=1.59+.751*shape.z;
   alpha=fade(1.,.62,length(p));
 }else {
   alpha=exp(-r*r*6.6)*.514+fade(.433,.0,r)*.43+fade(.199,.0,r);
   colour=mix(colour,vec3(1.),fade(.27,.06,r)*.87);
 }
 gl_FragColor=vec4(colour,clamp(alpha*shade.a,0.,1.));
}
