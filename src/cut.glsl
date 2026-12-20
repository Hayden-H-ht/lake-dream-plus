varying vec3 vP,vCol,vInfo,vN;
bool shed(int k,vec2 st){
  if(k==3 && st.x<winter*.908)return true;
  if((k==10 || k==15) && st.x<winter*1.69)return true;
  if(k==21 && st.x>=spring)return true;
  if(k==22 && st.x>=summer)return true;
  if((k==9||k==29) && st.x<winter*1.16)return true;
  if(k==17 && st.x<winter*.48)return true;
  return false;
}
