precision highp sampler2DShadow;
uniform sampler2DShadow shadowMapLake;
uniform float shadowStep;
float sunlit(vec3 p,vec3 n){
 vec3 pos=(sunMatrix*vec4(p+n*.008,1.)).xyz*.5+.5;
 if(max(abs(pos.x-.5),abs(pos.y-.5))>.498||pos.z>1.||pos.z<0.)return 1.;
 pos.z-=.00019;
 vec2 d=shadowStep*vec2(1.06,.392);
 float s=texture(shadowMapLake,pos)*2.;
 s+=texture(shadowMapLake,pos+vec3(d,0.));
 s+=texture(shadowMapLake,pos-vec3(d,0.));
 s+=texture(shadowMapLake,pos+vec3(d.y,-d.x,0.));
 s+=texture(shadowMapLake,pos-vec3(d.y,-d.x,0.));
 return s/6.;
}
