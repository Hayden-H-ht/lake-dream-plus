import {T,V,clamp} from './math.js'

export function pointerRay(lake,x,y){
  const r=new T.Raycaster()
  r.setFromCamera(new T.Vector2(x*2-1,1-y*2),lake.camera)
  return r
}
export function waterAt(lake,x,y){
  return pointerRay(lake,x,y).ray.intersectPlane(new T.Plane(V(0,1,0),0),V())
}

export function pickObject(lake,x,y){
  const ray=pointerRay(lake,x,y)
  const water=ray.ray.intersectPlane(new T.Plane(V(0,1,0),0),V())
  if(!water)return
  let best=water.distanceTo(ray.ray.origin)+.016
  let cold=lake.world.iceAt(water.x,water.z),u=lake.u,w=u.winter.value
  let hit={kind:cold?'冰':'水',p:water}
  // The geometric test follows the same seasonal visibility as the shader.
  // First reject meshes outside the ray. No triangle scans during orbit.
  let candidates=[]
  for(const obj of lake.main.children){
    if(!obj.visible||!obj.isMesh||obj.userData.noPick)continue
    const bounds=obj.geometry.boundingSphere.clone().applyMatrix4(obj.matrixWorld)
    const pad=obj.userData.moving||obj.userData.fruit?.mesh?.visible||['丹顶鹤','蝶','蜂','蜻蜓'].includes(obj.name)
    if(pad&&obj.name!=='雪人'){
       const bird=obj.userData.crane
       let dist=ray.ray.distanceToPoint(obj.position)
       if(bird?.eye){
          dist=Math.min(dist,ray.ray.distanceToPoint(bird.eye)+.058,
            ray.ray.distanceToPoint(bird.bill)+.137,
            ray.ray.distanceToPoint(bird.eye.clone().lerp(obj.position,.52))+.06)
          if(dist>.294&&bird.spread>.2){
             ray.far=best
             const wing=ray.intersectObject(obj,true)[0]
             if(wing&&wing.point.y>=0&&wing.distance<best){
                best=wing.distance;hit={kind:obj.name,p:wing.point.clone(),object:obj}
             }
          }
       }
       const radius=Math.max(.108,Math.min(.274,lake.u.span.value*.012),bird?.293:obj.userData.moving?.r||0)
       if(dist<radius&&obj.position.y>=-.08){
         let depth=ray.ray.origin.distanceTo(obj.position)-Math.min(.168,radius)
         if(depth<best){
           best=depth
           hit={kind:obj.name,p:obj.position.clone(),object:obj}
         }
       }
       continue
    }
    if(!ray.ray.intersectsSphere(bounds))continue
    candidates.push([obj,bounds.center.distanceTo(ray.ray.origin)-bounds.radius])
  }
  candidates.sort((a,b)=>a[1]-b[1])
  for(const [object,near] of candidates){
    if(near>best)continue
    ray.far=best
    const hits=ray.intersectObject(object,false)
    for(const h of hits){
      if(h.point.y<-.003)continue
      const info=object.geometry.attributes.detail
      const k=info.getX(h.face.a),st=info.getY(h.face.a)
      if(k===21&&st>=u.spring.value||k===22&&st>=u.summer.value)continue
      if(w>0){
        const factor=({3:.908,9:1.16,29:1.16,10:1.69,15:1.69,17:.48})[k]||0
        if(st<factor*w)continue
      }
      if(h.distance<best){
        best=h.distance
        hit={kind:object.name,p:h.point.clone(),object}
      }
      break
    }
  }
  // Small flower silhouettes move in the wind. Include the negative space
  // between blossoms but never reach through a foreground boulder or animal.
  if(['花径','夏花','芳草','石隙','薜荔','苔岸','山木','疏林','层岩','石径','春花'].includes(hit.kind)&&w<.844){
     let min=Infinity,choice
     const drift=Math.max(.061,Math.min(.16,u.span.value*.013))
     for(let summer of [true,false]){
       if(summer&&u.summer.value<.005)continue
       for(const f of summer?lake.summerStems:lake.meadow){
         if(summer?f.key>=u.summer.value:f.key<w*1.16)continue
         const depth=ray.ray.origin.distanceTo(f.tip),behind=depth-best
         if(behind>(['层岩','石径'].includes(hit.kind)?.068:.291))continue
         const lateral=ray.ray.distanceToPoint(f.tip)
         if(lateral>drift+f.size*1.059)continue
         const rank=lateral+Math.max(0,behind)*.42-.19*f.size
         if(rank<min){
            min=rank;choice={kind:summer?'夏花':'花径',p:f.tip.clone(),flower:f}
         }
       }
     }
     if(choice)hit=choice
  }
  if(['水','浮萍','睡莲'].includes(hit.kind)&&!cold){
    let radius=Math.max(.135,Math.min(.284,u.span.value*.014))
    for(let b of lake.blooms){
      if(b.key<w*1.69)continue
      const d=ray.ray.distanceToPoint(b.p.clone().add(V(0,b.size*.654,0)))
      if(d<radius){hit={kind:'睡莲',p:b.p.clone(),bloom:b};radius=d}
    }
    if(hit.kind==='水')for(const s of lake.swimmers){
      let p=s.fish.position
      if(!s.fish.visible||lake.world.iceAt(p.x,p.z))continue
      const dir=V(Math.cos(s.heading),0,Math.sin(s.heading)).multiplyScalar(.302*s.size)
      if(ray.ray.distanceSqToSegment(p.clone().sub(dir),p.clone().add(dir))<Math.max(.127,u.span.value*.009)**2){
        hit={kind:'锦鲤',p:p.clone().setY(0),object:s.fish};break
      }
    }
  }
  return hit
}

export function mouseHint(lake,hit){
 const k=hit?.kind||''
 const simple={
   月灯:'切换昼夜',月洞门:'开合月门',月扉:'开合月门',花墙:'开合月门',水车:'转水车',竹引泉:'开关竹泉',丹顶鹤:'唤鹤',玲珑石:lake.world.cold?'落雪':'唤鹤',乌篷船:lake.world.cold?'冰封停航':lake.world.rowing?'停桨':'泛舟',
   山钟:'撞钟',栖霞塔:'撞钟',茶席:'近观茶席',临水茶舍:lake.actions.open?'掩扉':'推门',
   黛瓦:lake.actions.open?'掩扉':'推门',槅扇:lake.actions.open?'掩扉':'推门',
   虬枝:'换季',松枝:'换季',松冠:'换季',夏花:'引蝶',春花:'拂花',睡莲:'绽放',
   蜂:'惊起蜜蜂',蝶:'惊起蝴蝶',蜻蜓:'蜻蜓点水',锦鲤:'逗鱼潜水',丹柿:'摘柿 · 可拖动',落柿:'拾起再抛',雪球:'拾起再抛',雪人:'扶正 · 也可以拖动',河灯:'轻推河灯',
   茶灯:'切换昼夜',渡灯:'切换昼夜',塔灯:'切换昼夜',听雨亭:'入亭',石径:'登阶',拾月桥:'登桥',桥栏:'登桥',
   船桨:'泛舟',九曲栈:'登船',飞檐:'撞钟',柿枝:'摇柿树'
 }
 if(k==='丹顶鹤'&&hit.object?.userData.crane?.mode==='wade')return '惊鹤起飞'
 if(k==='花径'||k==='夏花')return '拂花引蝶'
 if(k==='芳草'||k==='石隙'||k==='薜荔')return '轻拂草叶'
 if(k==='睡莲'){
    const f=hit.bloom||lake.blooms.reduce((a,b)=>a.p.distanceToSquared(hit.p)<b.p.distanceToSquared(hit.p)?a:b)
    return f.anim?.open&&lake.u.time.value-f.anim.start<=8.9?'合拢花瓣':'看莲花绽开'
 }
 if(k==='冰')return '投雪球 · 双击堆雪人'
 if(k==='水'&&lake.u.winter.value>.03)return '点水凝霜'
 if(k==='水'&&lake.actions.night)return '放河灯'
 if(k==='水')return '轻点喂鱼 · 长按瞄准'
 if(['疏林','山木'].includes(k)&&lake.u.autumn.value>.48&&hit.p.x>2.91)return '摇柿树'
 return simple[k]||''
}

export function dragObject(lake,p,x,y){
 const ray=pointerRay(lake,x,y)
 let aim=ray.ray.intersectPlane(p.plane,V())
 if(!aim)return
 let target=aim.add(p.offset)
 target.y=clamp(target.y,.166,6.753)
 target.x=clamp(target.x,-16,16)
 target.z=clamp(target.z,-13,14)
 return target
}
