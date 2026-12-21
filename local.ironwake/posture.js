// Build-specific soldier pose hooks. Only units dressed by sizeMarines enter
// the WeakMap. Keep the game's own enumerable stance fields for saves.
const states=new WeakMap(),links=new WeakMap()
const half=Math.PI/2,hinge=.38
const tabards=new WeakMap()
export function hang(b,cloth,heavy){
  cloth.name='Ironwake • tabard'
  cloth.castShadow=cloth.receiveShadow=true
  cloth.userData.noInstance=true
  cloth.position.set(0,.82,heavy?.263:.225)
  tabards.set(b,cloth)
  b.g.add(cloth)
}
function drape(b){
  const cloth=tabards.get(b)
  if(!cloth)return
  cloth.position.y=b.legL.position.y
  const rise=Math.max(0,-b.legL.rotation.x,-b.legR.rotation.x)
  cloth.rotation.x=-Math.min(.46,rise*.55)
  cloth.rotation.z=-Math.min(.145,Math.max(0,rise-.42)*.25)
}
export function joint(T,m,thigh,shin){
  const lower=new T.v(shin,m.material)
  lower.name='Ironwake • greave'
  lower.castShadow=m.castShadow
  lower.receiveShadow=m.receiveShadow
  lower.userData.noInstance=true
  lower.visible=false
  m.add(lower)
  links.set(m,{whole:m.geometry,thigh,lower})
}

function reset(u,s){
  if(s.braced){
    for(const leg of [u.body.legL,u.body.legR]){
      const mesh=leg.children.find(m=>links.has(m))
      if(!mesh)continue
      const link=links.get(mesh)
      mesh.geometry=link.whole
      link.lower.visible=false
      leg.rotation.x=leg.rotation.z=0
      leg.position.y=.82
      leg.scale.y=1
    }
    u.body.upper.position.y=.82
    s.braced=false
    if(u.anim)u.anim.settled=false
  }
}
function flex(leg,hip,thigh,shin){
  const mesh=leg.children.find(m=>links.has(m))
  if(!mesh)return
  const link=links.get(mesh),lower=link.lower
  mesh.geometry=link.thigh
  leg.scale.y=1
  leg.position.y=hip
  leg.rotation.z=0
  leg.rotation.x=thigh
  // The two Blender meshes share a hip datum. Rotate the shin about the
  // knee instead, keeping the forward boot level and the rear toe tucked.
  const a=shin-thigh
  lower.visible=true
  lower.rotation.x=a
  lower.position.set(0,hinge*(Math.cos(a)-1),hinge*Math.sin(a))
}
function upright(u,s){
  reset(u,s)
  u.mesh.rotation.x=u.mesh.rotation.z=0
  for(const leg of [u.body.legL,u.body.legR])leg.rotation.x=leg.rotation.z=0
  u._pShift=0
  u._ppAt=-1
  if(u.anim){u.anim.settled=false;u.anim.pIdle=0}
  s.fall=null
}
function field(u,key,limit){
  let value=limit(u[key])
  Object.defineProperty(u,key,{configurable:true,enumerable:true,get(){return value},set(v){
    if(this===u)value=limit(v)
    else Object.defineProperty(this,key,{value:v,writable:true,configurable:true,enumerable:true})
  }})
}

export function postures(boot){
  const proto=boot?.hM?.prototype
  if(!proto?.poseOut||!proto.stepPose||!proto.stepBody)return
  const {poseOut,stepPose,stepBody}=proto
  proto.stepPose=function(){
    const s=states.get(this)
    if(s&&!this.dead&&!this.downed&&(s.fall||Math.abs(this.mesh.rotation.x)>.001))upright(this,s)
    return stepPose.apply(this,arguments)
  }
  proto.poseOut=function(dt,frame,g,moving){
    const out=poseOut.apply(this,arguments),s=states.get(this)
    if(!s||this.dead||this.downed)return out
    this.mesh.rotation.x=0
    const b=this.body
    const shield=this.weaponKey==='local.ironwake:swordShield'||this.ironwakeGear?.off==='local.ironwake:stormShield'
    const guard=shield&&!moving&&!this.mounted&&!this.carriedBy&&
      !this.target&&!this.ducked&&!(this.crouch>.01)&&!this.carrying
    if(guard){
      reset(this,s)
      if(!s.guard)s.guard=[b.legL.position.x,b.legR.position.x]
      for(const [leg,side] of [[b.legL,-1],[b.legR,1]]){
        leg.rotation.set(0,side*.13,0)
        leg.position.x=s.guard[side<0?0:1]+side*(s.heavy?.063:.043)
        leg.position.y=.82
        leg.scale.y=1
      }
      b.upper.position.y=.82
    }else if(s.guard){
      b.legL.position.x=s.guard[0]
      b.legR.position.x=s.guard[1]
      for(const leg of [b.legL,b.legR])leg.rotation.z=leg.rotation.y=0
      s.guard=null
    }
    if(s.heavy){
      // Stop work and suppression animations from lowering a heavy suit.
      b.legL.scale.y=b.legR.scale.y=1
      b.legL.position.y=b.legR.position.y=.82
      b.upper.position.y=Math.max(.82,b.upper.position.y)
      drape(b)
      return out
    }
    const k=Math.max(0,Math.min(1,this.crouch||0))
    if(k<.01||moving||this.mounted||this.carriedBy||!b.legL.children.some(m=>links.has(m))){
      reset(this,s)
      drape(b)
      return out
    }
    const t=k*k*(3-2*k),hip=.82-.199*t
    // Fold the rear boot back as the hips descend. Allow for the sole
    // becoming nearly vertical, so the toe stays on the surface.
    const ankle=1.555*Math.pow(t,.36)
    const reach=.44*Math.cos(ankle)+.249*Math.sin(ankle)
    const back=Math.acos(Math.min(1,(hip-reach)/hinge))
    b.upper.position.y=hip
    flex(b.legL,hip,Math.min(ankle,back),ankle)
    flex(b.legR,hip,-Math.acos(1-(.82-hip)/hinge),0)
    s.braced=true
    drape(b)
    return out
  }
  proto.stepBody=function(dt,g){
    const s=states.get(this)
    if(!s||!(this.dead||this.downed))return stepBody.apply(this,arguments)
    const m=this.mesh
    reset(this,s)
    drape(this.body)
    // Let the native fall timer, casualty handling, carrying and terrain
    // query run. Mirror only the pitch and support the power pack on land.
    if(s.fall)m.rotation.x=s.fall.pitch
    const result=stepBody.apply(this,arguments)
    const pitch=Math.max(0,Math.min(half,m.rotation.x))
    if(!s.fall)s.fall={twist:this.body.upper.rotation.y}
    s.fall.pitch=pitch
    m.rotation.order='YXZ'
    m.rotation.x=-pitch
    if(!this.carriedBy){
      const t=Math.sin(pitch)
      m.position.y+=t*t*(s.depth*m.scale.z-.12)
      // Release the firing twist so the pack rests flat, even after a
      // shot across the body.
      this.body.upper.rotation.y=s.fall.twist*(1-t*t)
      if(pitch>1.22){
        const f=(pitch-1.22)/(half-1.22)
        const angle=Math.asin(Math.min(.8,Math.max(0,s.depth-.126)/.82))
        this.body.legL.rotation.x=this.body.legR.rotation.x=angle*f
      }
    }
    return result
  }
  return (u,heavy)=>{
    if(!u.mesh||!u.body?.legL||u.civilian||u.isVehicle)return
    let s=states.get(u)
    if(!s){
      s={heavy,body:null}
      states.set(u,s)
      field(u,'stance',v=>s.heavy?'stand':v==='prone'?'crouch':v||'stand')
      field(u,'prone',()=>0)
      field(u,'crouch',v=>s.heavy?0:v||0)
      field(u,'ducked',v=>s.heavy?false:v)
    }
    if(s.body===u.body&&s.heavy===heavy)return
    s.heavy=heavy;s.body=u.body;s.braced=false;s.guard=null
    if(heavy){u.stance='stand';u.crouch=0;u.ducked=false}
    if(!u.dead&&!u.downed)upright(u,s)
    const geo=u.body.upper.children.find(m=>m.name?.startsWith('Ironwake • '))?.geometry
    if(geo&&!geo.boundingBox)geo.computeBoundingBox()
    s.depth=geo?.boundingBox?-geo.boundingBox.min.z:.45
  }
}
