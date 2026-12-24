// Presets are voluntary per Marine. The earlier primaries stay in the
// campaign field while Indomitus weapons are out on loan.
export const kits={
  keep:['Current gun + Power Fist',null,'powerFist'],
  regularSword:['Current gun + Power Sword',null,'powerSword'],
  fist:['Storm Bolter + Power Fist','stormBolter','powerFist'],
  sword:['Storm Bolter + Power Sword','stormBolter','powerSword'],
  chain:['Storm Bolter + Chainfist','stormBolter','chainfist'],
  claw:['Storm Bolter + Lightning Claw','stormBolter','lightningClaw'],
  cannon:['Assault Cannon + Power Fist','assaultCannon','powerFist'],
  flame:['Heavy Flamer + Power Fist','heavyFlamer','powerFist'],
  frag:['Cyclone Frag + Storm Bolter','stormBolter','powerFist','frag'],
  krak:['Cyclone Krak + Storm Bolter','stormBolter','powerFist','krak'],
  pair:['Paired Lightning Claws','lightningClaw','lightningClaw'],
  shield:['Thunder Hammer + Storm Shield','thunderHammer','stormShield'],
  swordShield:['Power Sword + Storm Shield','swordShield','stormShield'],
  plasma:['Plasma Cannon + Power Fist','plasmaCannon','powerFist']
}
export function allowed(c,key,u){
  if(!Object.hasOwn(kits,key))return false
  const deathwing=c['mod:local.ironwake:chapter']?.name==='Dark Angels'
  const original=c['mod:local.ironwake:wargear']?.[u.id]?.original||u.weaponKey
  if(!kits[key][1])return !!original&&!/(?:combatKnife|chainsword|powerSword|swordShield|powerFist|thunderHammer|lightningClaw|chainfist)$/.test(original)&&
    (deathwing||original!=='local.ironwake:plasmaCannon')
  return key!=='plasma'||deathwing
}
export function cyclone(u,t,g,record){
  if(record.cool>g.time||!t?.alive||u.side===t.side||u.armGone?.R||u.roe==='hold')return
  const krak=record.kit==='krak'
  const {x,z}=t.pos,dist=Math.hypot(u.pos.x-x,u.pos.z-z)
  if(dist<6||dist>48)return
  record.cool=g.time+7
  for(const side of [-1,1]){
    const dx=.58*side*Math.cos(u.yaw),dz=-.58*side*Math.sin(u.yaw)
    g.fx?.tracer?.(u.pos.x+dx,3.22,u.pos.z+dz,x,.72,z,0xffb349)
  }
  g.fx?.explosion?.(x,z,krak?.72:1.22)
  g.sound?.boom?.(t.pos)
  const victims=new Set([t])
  if(!krak){
    for(const unit of g.hostileTargets||g.enemies||[])victims.add(unit)
    for(const unit of globalThis.__sys?.get?.('wildlife')?.W?.list||[])
      if(unit.sp?.startsWith('local.voraxis:'))victims.add(unit)
  }
  for(const v of victims){
    if(!v?.alive||!v.pos||v.side===u.side||v.civilian||!v.damage)continue
    const r=Math.hypot(v.pos.x-x,v.pos.z-z)
    if(r>4.8)continue
    const damage=krak?(v.isVehicle?131:81):Math.round(51*(1-.8*r/4.8))
    for(let i=0;i<2&&v.alive;i++)v.damage(damage,u,g,{zone:'torso',ap:krak?15:2,blast:true})
  }
}
export function wargear(api,boot,joint){
  const ns=api.id+':',proto=boot.hM.prototype,old=proto.stepShoot
  const applied=new WeakMap(),racks=new WeakMap()
  const field=api.registerCampaignField('wargear',()=>({}))
  function equip(u,key,mode){
    const w=boot.eT[key]
    if(!w||u.weaponKey===key)return
    Object.assign(u,{weaponKey:key,w,fireMode:mode||w.mode,burstLeft:0,_cad:null,
      sidearm:false,reloading:0,ammo:null})
  }
  function store(g,changes){
    const locker=g.campaign[field]
    for(const [uid,kit] of Object.entries(changes)){
      const u=g.squad.find(v=>String(v.id)===uid)
      if(!u||u.dead||joint&&!joint.marine(u))continue
      const saved=locker[uid]
      locker[uid]={original:saved?.original||u.weaponKey,mode:saved?.mode||u.fireMode,kit,cool:0}
      equip(u,kits[kit][1]?ns+kits[kit][1]:locker[uid].original)
      applied.delete(u)
    }
  }
  function apply(g,wearing){
    const locker=g.campaign?.[field]
    if(!locker)return
    for(const u of g.squad||[]){
      if(joint&&!joint.marine(u))continue
      const heavy=wearing(u)
      if(heavy&&!locker[u.id]&&!u.dead)store(g,{[u.id]:u.role==='leader'?'sword':'fist'})
      const rec=locker[u.id]
      if(!heavy&&rec){
        if(!u.dead)equip(u,rec.original,rec.mode)
        delete locker[u.id]
      }
      if(heavy&&rec&&!allowed(g.campaign,rec.kit,u))rec.kit='fist'
      const key=heavy&&rec?.kit,def=key&&kits[key]
      const primary=def&&(def[1]?ns+def[1]:rec.original)
      if(primary&&!u.dead&&u.weaponKey!==primary)equip(u,primary)
      if(applied.get(u)!==rec||!heavy&&u.ironwakeGear){
        if(def){
          Object.defineProperty(u,'ironwakeGear',{value:{rec,off:ns+def[2],missile:def[3],
            melee:key==='pair'||def[2]==='stormShield'},configurable:true})
          applied.set(u,rec)
        }else{
          delete u.ironwakeGear
          applied.delete(u)
        }
      }
      const upper=u.body?.upper
      if(!upper)continue
      if(def?.[3]&&u.body.indomitus){
        if(!racks.has(upper)){
          const rack=boot.o(ns+'cycloneModel',[.52,.36,1.36])
          rack.rotation.y=-Math.PI/2
          rack.position.set(0,.91,-.22)
          upper.add(rack)
          racks.set(upper,rack)
        }
      }else if(racks.has(upper)){
        racks.get(upper).removeFromParent()
        racks.delete(upper)
      }
    }
  }
  const contact=new WeakMap(),fire=proto.fire
  proto.fire=function(g){
    if(!contact.has(this))return fire.apply(this,arguments)
    // Restore the bolt weapon after the native rifle-butt check.
    this.w=contact.get(this)
    return fire.apply(this,arguments)
  }
  proto.stepShoot=function(dt,g,nav,moving){
    const kit=this.ironwakeGear,t=this.target
    if(!kit||!t?.alive||this.armGone?.L)return old.apply(this,arguments)
    const melee=boot.eT[kit.off]
    const d=t.pos.distanceTo(this.pos)
    if(kit.missile&&d>=6&&this.roe!=='hold'&&!this.ducked&&!this.carrying&&
      !this._losGone&&this.roeOk(t,g)&&this.losTo(t,nav,g.time)&&!this.fogHides(t,g))cyclone(this,t,g,kit.rec)
    if(kit.melee||!melee?.melee||d>melee.range)return old.apply(this,arguments)
    if((kit.rec.nextStrike||0)>g.time){
      // Keep the independent magazine, cadence and reload for the gun.
      // Don't discharge a heavy flamer or a plasma blast into the wielder.
      if(this.w?.w2||this.sidearm){this.cool-=dt;return}
      const gun=this.w
      contact.set(this,gun)
      this.w=melee
      try{return old.apply(this,arguments)}
      finally{if(this.w===melee)this.w=gun;contact.delete(this)}
    }
    // Authorise the native melee attack using the offhand profile, then
    // restore the actual ranged magazine and firing mode even on failure.
    const saved={}
    for(const k of ['weaponKey','w','sidearm','fireMode','ammo','burstLeft','_cad','reloading','cool'])saved[k]=this[k]
    saved.cool=Math.max(0,saved.cool-dt)
    Object.assign(this,{weaponKey:kit.off,w:melee,sidearm:false,fireMode:melee.mode,burstLeft:0,_cad:null,reloading:0,cool:0})
    try{return old.apply(this,arguments)}
    finally{
      if(this.cool>0)kit.rec.nextStrike=g.time+Math.max(this.cool,melee.cdSingle||.32)
      Object.assign(this,saved)
    }
  }
  api.on('shot',(u,t,hit,g)=>{
    const kit=u?.ironwakeGear
    if(!kit||!hit||!t?.alive||!t.damage)return
    if(kit.rec.kit==='pair'&&u.w?.melee&&!u.armGone?.L)t.damage(75,u,g,{zone:'torso',ap:6,melee:true})
    if(u.weaponKey===ns+'chainfist'&&t.isVehicle)t.damage(115,u,g,{zone:'torso',ap:18,melee:true})
  })
  return {store,apply,key:(g,id)=>g.campaign[field]?.[id]?.kit||
    (g.squad.find(u=>u.id===id)?.role==='leader'?'sword':'fist')}
}
