// Right-hand melee poses and independently timed left-hand sidearms.
const actions={
  combatKnife:'thrust',chainsword:'cut',powerSword:'cut',thunderHammer:'smash',powerFist:'punch',
  chainfist:'punch',lightningClaw:'punch',swordShield:'guard'
}
const ease=v=>{const t=Math.min(1,Math.max(0,v));return t*t*(3-2*t)}
export function motion(kind,a){
  const t=a.ms||0,hit=a.mH||.12,end=a.mT||.54
  const active=a.mk==='slash'||a.mk==='claw'
  const wind=active?ease(t/hit)*(1-ease((t-hit)/.095)):0
  const strike=active?ease((t-hit+.025)/.103)*(1-ease((t-hit-.078)/Math.max(.05,end-hit-.078))):0
  const aim=Math.min(1,a.aim||0)
  const side=a.mk==='claw'?a.mSd||1:1
  if(kind==='maul')return [-.569+.259*strike,.177+.062*aim+.24*wind-.077*strike,.361-.1*wind+.152*strike,
    -1.392-.64*wind+1.72*strike,-1.36-.16*wind+1.48*strike]
  if(kind==='guard')return [-.552+.23*strike,.087+.075*aim+.20*wind-.035*strike,.345-.045*wind+.146*strike,
    -1.442-.33*wind+1.67*strike,-1.315-.23*wind+1.76*strike]
  // Right-hand target in local upper-body space, then pitch and yaw.
  if(kind==='punch')return [.34-.09*strike,.065+aim*.19+.105*strike,.28-.1*wind+.265*strike,
    .68-.65*aim-.24*wind-.09*strike,.1-.15*strike]
  if(kind==='thrust')return [.365-.17*strike,.095+.13*aim+.122*strike,.24-.097*wind+.30*strike,
    -.19-.37*wind+.26*strike,.23+.33*wind-.33*strike]
  if(kind==='smash')return [.36-.16*strike,.16+.1*aim+.32*wind-.08*strike,.28-.12*wind+.21*strike,
    -.62-1.18*wind+.93*strike,.08-.1*strike]
  return [.365+.053*wind*side-.23*strike*side,.13+.098*aim+.19*wind-.063*strike,.27-.06*wind+.143*strike,
    -.75-.27*wind+.98*strike,.19+side*(.86*wind-.98*strike)]
}

// Remove the parent's scale from the rendered instance, around its grip.
// This preserves a 1 m shaft as 1 m on every height roll and on the ground.
export function sizeHand(matrix,start,grip,scale=1){
  for(let col=0;col<3;col++){
    const i=start+col*4
    const len=Math.hypot(matrix[i],matrix[i+1],matrix[i+2])
    if(len<.0001)continue
    for(let j=0;j<3;j++){
      const v=matrix[i+j]
      matrix[i+j]=v*scale/len
      matrix[start+12+j]+=(v-matrix[i+j])*grip[col]
    }
  }
}

// Keep the primary equipped. The native shooting step checks orders, line
// of sight, movement, suppression and attack cadence for whichever hand acts.
function installCombat(api,boot,types,pistol,joint){
  const unit=boot?.hM?.prototype
  if(!unit?.stepShoot||!unit.stepTarget||!unit.spend||!unit.fire||!boot.eT){
    api.warn('This build lacks the infantry hooks for Bolt Pistols.')
    return
  }
  const field=api.registerCampaignField('sidearms',()=>({}))
  const unsaved=new WeakMap()
  function magazine(u,g){
    if(g.campaign&&u.id!=null&&g.squad?.includes(u)){
      const table=g.campaign[field]??={}
      return table[u.id]??={spent:0,cool:0}
    }
    if(!unsaved.has(u))unsaved.set(u,{spent:0,cool:0})
    return unsaved.get(u)
  }
  const {stepTarget,stepShoot,spend,fire}=unit
  const offhand=new WeakSet()
  const nextScan=new WeakMap()
  const marine=(u,g)=>u.side==='friendly'&&!u.civilian&&
    (joint?joint.marine(u):types.has(u.weaponKey)||g.squad?.includes(u))
  unit.stepTarget=function(dt,g,nav,blocked){
    if(this.ironwakeGear||types.get(this.weaponKey)==='guard')return stepTarget.apply(this,arguments)
    const gun=boot.eT[pistol]
    if(gun&&marine(this,g)){
      if(this.sidearm)this.w=gun
      else if(types.has(this.weaponKey)&&!this.armGone?.L){
        const w=this.w
        this.w=gun
        try{stepTarget.call(this,dt,g,nav,blocked)}
        finally{this.w=w}
        // A distant target can remain valid while enemies surround the
        // Marine. On free fire, ask the native picker for a threat in reach.
        if(!blocked&&this.roe==='free'&&this.order?.type!=='attack'&&
            (!this.target||this.target.pos.distanceTo(this.pos)>w.range)&&
            (nextScan.get(this)??0)<=g.time){
          nextScan.set(this,g.time+.12)
          const near=g.findTarget(this,w.range)
          if(near?.alive&&near.pos.distanceTo(this.pos)<=w.range&&!this.hiddenFrom(near)&&
              !this.fogHides(near,g)&&this.roeOk(near,g)&&this.losTo(near,nav,g.time)){
            this.target=near
            this._vTgt=near
            this._losGone=undefined
          }
        }
        return
      }
    }
    return stepTarget.call(this,dt,g,nav,blocked)
  }
  unit.spend=function(g){
    const gun=boot.eT[pistol]
    if(gun&&this.w===gun){
      const mag=magazine(this,g)
      if(++mag.spent>=gun.mag){
        mag.spent=0
        this.cool=Math.max(this.cool,gun.reload)
      }
      return
    }
    const result=spend.call(this,g)
    if(this.sidearm&&gun&&marine(this,g))this.w=gun
    return result
  }
  // Native close combat turns a ranged attack into a rifle butt strike.
  // Leave the melee primary visible to that check. Resolve the offhand
  // round only once the engine has authorised a shot at this target.
  unit.fire=function(g){
    if(!offhand.has(this))return fire.call(this,g)
    const blade=this.w,a=this.anim,muzzle=a?.mz
    if(a?.ironwakeMuzzle)a.mz=a.ironwakeMuzzle
    this.w=boot.eT[pistol]
    try{return fire.call(this,g)}
    finally{
      if(a)a.mz=muzzle
      this.w=blade
    }
  }
  unit.stepShoot=function(dt,g,nav,moving){
    if(types.get(this.weaponKey)==='guard'||this.ironwakeGear?.melee){
      // Orders and handoffs can retain a target outside sword reach.
      // The native firing step assumes selection already checked range.
      if(!this.target?.alive||this.target.pos.distanceTo(this.pos)>this.primary.range){
        if(this.stepShootIdle)return this.stepShootIdle(dt)
        this.cool-=dt
        return
      }
      return stepShoot.apply(this,arguments)
    }
    if(this.ironwakeGear)return stepShoot.apply(this,arguments)
    const gun=boot.eT[pistol],blade=this.primary
    if(!gun||!types.has(this.weaponKey)||!marine(this,g)||this.armGone?.L)
      return stepShoot.call(this,dt,g,nav,moving)
    const mag=magazine(this,g),target=this.target
    const distance=target?.alive?target.pos.distanceTo(this.pos):Infinity
    // A ready strike has priority. The other hand can shoot on the next
    // simulation tick, even during a swing or between chainsword hits.
    if((distance<=blade.range&&this.cool<=dt)||!Number.isFinite(distance)){
      mag.cool=Math.max(0,mag.cool-dt)
      return stepShoot.call(this,dt,g,nav,moving)
    }
    const cool=this.cool,burst=this.burstLeft,cad=this._cad,mode=this.fireMode
    offhand.add(this)
    this.fireMode=gun.mode
    this.cool=distance>gun.range?Math.max(mag.cool,dt+.001):mag.cool
    this.burstLeft=0
    this._cad=null
    try{return stepShoot.call(this,dt,g,nav,moving)}
    finally{
      mag.cool=Math.max(0,this.cool)
      offhand.delete(this)
      this.cool=Math.max(0,cool-dt)
      this.burstLeft=burst
      this._cad=cad
      this.fireMode=mode
    }
  }
}

export function installMelee(api,boot,joint){
  const types=new Map(Object.entries(actions).map(([key,k])=>[api.id+':'+key,k]))
  api.on('shot',(u,target,hit)=>{
    if(!hit||!types.has(u?.weaponKey)||!u.w?.melee||!target?.pos)return
    const {x,z}=target.pos
    const sound=u.weaponKey.endsWith(':chainfist')?'chainsword':/:(lightningClaw|swordShield)$/.test(u.weaponKey)?'powerSword':null
    api.playSound((sound?api.id+':'+sound:u.weaponKey)+'Hit',{x,z})
  })
  const pistol=api.id+':boltPistol'
  installCombat(api,boot,types,pistol,joint)
  const anim=boot?.a0y,proto=anim?.HandWeapons?.prototype
  if(!proto?.poseOne||!anim.POSES?.pistol||!anim.RECIPES){
    api.warn('Melee weapons will use the default hand pose on this build.')
    return
  }
  const base=proto.poseOne,poses=anim.POSES
  // Upper body faces +Z. The wearer's right is -X, the rig's b target.
  // Keep the rotary cannon beside the hip and lift it under the forearm
  // when aiming. Its socket is the centre of the receiver's upper rail.
  const cannon=api.id+':assaultCannon'
  // The powered shell envelops the clenched glove. Scale at the wrist
  // socket so the larger knuckles cannot pull the arm off its target.
  const fist=api.id+':powerFist'
  const fistScale=u=>u.ironwakeGear?1.76:1.46
  const cradle={...poses.pistol,low:[-.556,.127,.391],aim:[-.53,.205,.449],ly:0,lp:.155}
  const local=new Float32Array(16)
  let body,hand
  function offhand(u,upper,a,leftFist=false){
    const other=types.get(u.weaponKey)==='guard'?api.id+':stormShield':u.ironwakeGear?.off
    const guard=other===api.id+':stormShield',tower=guard&&!!u.ironwakeGear
    const id=(other||pistol)+'Model',recipe=anim.RECIPES[id]
    if(!recipe||!a.ik||!a.wm||u.armGone?.L||u.carrying||!anim.POSE_MATH?.weaponLocal)return
    const batch=this.kind(id),out=batch.im.instanceMatrix
    if(batch.n>=out.count)return
    const aim=Math.min(1,a.aim||0),kick=a.recoil||0
    const x=tower?.55:guard?.47:leftFist?.498:other?-.45:-.41+.13*aim
    const y=leftFist?-.011+.087*aim:guard?(tower?.078:.09)+.065*aim:other?.16:.082+.276*aim
    const z=leftFist?.25+.092*aim:tower?.34:guard?.385:other?.45:.255+.275*aim-.046*kick
    const long=other&&['cut','smash','thrust'].includes(types.get(other))
    const pitch=guard?.06:other?(long?-1.12:.45-aim*.36):.54*(1-aim)-.13*kick
    anim.POSE_MATH.weaponLocal(pitch,guard?.115:other?-.12:-.61+.65*aim,guard?.05:0,x,y,z,recipe.grip,local)
    body??=a.wm.clone()
    hand??=a.wm.clone()
    const offset=batch.n*16
    hand.fromArray(local).premultiply(body.fromArray(upper)).toArray(out.array,offset)
    sizeHand(out.array,offset,recipe.grip,tower?1.28:other===fist?fistScale(u):
      types.get(other)==='smash'?1.16:guard?1.15:1)
    batch.n++
    batch.nu++
    const ik=a.ik
    if(guard||leftFist||u.ironwakeGear){
      // Mirror the portrait stance. Reconstruct from the cached weapon
      // matrix even when the game reuses the previous animation frame.
      const grip=anim.RECIPES[a.hlId].grip
      for(let j=0;j<3;j++)ik.b[j]=a.hl[12+j]+a.hl[j]*grip[0]+a.hl[j+4]*grip[1]+a.hl[j+8]*grip[2]
      ik.g[0]=x;ik.g[1]=y;ik.g[2]=z
    }else{ik.b[0]=x;ik.b[1]=y;ik.b[2]=z}
    ik.t=0
    ik.wS=ik.wD
    // The support target is now a separate grip. Lock both hands as
    // soon as the pair is drawn, even on the first pose after a refit.
    ik.rm=ik.rc=0
    a.ikD=a.ikS=ik.wD
    const muzzle=a.ironwakeMuzzle??=a.mz.clone()
    muzzle.set(...recipe.muzzle).applyMatrix4(hand.fromArray(out.array,offset))
  }
  proto.poseOne=function(u,upper,time){
    const kind=types.get(u.weaponKey),a=u.anim
    if(u.ironwakeGear&&!kind&&a&&!u.sidearm&&u.drawn!=='knife'){
      const type=u.primary?.cls,prev=poses[type]
      const underslung=u.weaponKey===cannon&&!!prev&&!!anim.RECIPES[cannon+'Model']
      const leftFist=u.ironwakeGear.off!==api.id+':stormShield'
      if(prev)poses[type]=underslung?cradle:
        {...poses.pistol,low:[-.48,.104,.36],aim:[-.42,.32,.48],ly:.09,lp:.36}
      try{base.call(this,u,upper,time)}finally{if(prev)poses[type]=prev}
      if(a.hlId!==u.primary.prop||!a.hl||!anim.RECIPES[a.hlId])return
      offhand.call(this,u,upper,a,leftFist)
      return
    }
    const backup=u.sidearm&&u.w===boot.eT[pistol]
    if(!(backup||kind)||!a||u.drawn==='knife'||u.drawn==='pistol'&&!backup)
      return base.call(this,u,upper,time)
    const id=backup?pistol+'Model':u.primary.prop,recipe=anim.RECIPES[id]
    if(!recipe)return base.call(this,u,upper,time)
    const count=this.kind(id).n
    if(backup){
      const primary=u.weaponKey,drawn=u.drawn
      u.weaponKey=pistol;u.sidearm=false;u.drawn=null
      try{base.call(this,u,upper,time)}
      finally{u.weaponKey=primary;u.sidearm=true;u.drawn=drawn}
    }else poseBlade.call(this,u,upper,time,kind,a)
    const batch=this.kinds.get(id)
    if(!batch||batch.n!==count+1||a.hlId!==id)return
    const matrix=batch.im.instanceMatrix.array,offset=count*16
    // Keep the Mk X hammer at its original size. On Indomitus the
    // handle and head grow with the suit, centred on the same grip.
    const maul=!backup&&kind==='smash'&&!!u.ironwakeGear
    sizeHand(matrix,offset,recipe.grip,maul?1.16:!backup&&u.weaponKey===fist?fistScale(u):1)
    a.wm?.fromArray(matrix,offset)
    if(a.mz&&a.wm)a.mz.set(...recipe.muzzle).applyMatrix4(a.wm)
    if(!backup&&u.side==='friendly'&&!u.civilian&&(!joint||joint.marine(u)))
      offhand.call(this,u,upper,a,!!u.ironwakeGear&&u.ironwakeGear.off!==api.id+':stormShield')
  }
  function poseBlade(u,upper,time,kind,a){
    if(kind==='smash'&&u.ironwakeGear)kind='maul'
    const [lateral,y,z,lp,ly]=motion(kind==='guard'&&u.armGone?.L?'cut':kind,a)
    const x=u.ironwakeGear?-Math.abs(lateral):lateral
    const grip=[x,y,z],aim=a.aim,blade=a.blade,prior=poses.melee
    // The game calculates the instance and both hand targets synchronously.
    // Use the one-handed solver so the left hand never reaches for the blade.
    poses.melee={...poses.pistol,aim:grip,low:grip,lp,ly}
    if(kind==='guard'||kind==='maul')poses.melee.ps=[-.45,-1,-.54]
    const recoil=a.recoil
    a.recoil=0
    a.aim=0
    a.blade=0
    try{base.call(this,u,upper,time)}finally{
      a.recoil=recoil
      a.aim=aim
      a.blade=blade
      if(prior===undefined)delete poses.melee
      else poses.melee=prior
    }
  }
}
