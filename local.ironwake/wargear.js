// Frozen 0.25.0 preset names for legacy campaigns and orders.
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
// Slot IDs are saved independently. Only the migration path reads preset IDs.
const blades={
  powerFist:'Power Fist',powerSword:'Power Sword',chainfist:'Chainfist',
  lightningClaw:'Lightning Claw',thunderHammer:'Thunder Hammer',
  chainsword:'Chainsword',combatKnife:'Combat Knife'
}
export const slots={
  right:{stormBolter:'Storm Bolter',assaultCannon:'Assault Cannon',heavyFlamer:'Heavy Flamer',
    plasmaCannon:'Plasma Cannon',original:'Stored Mk X gun',
    bolter:'Bolter',boltPistol:'Bolt Pistol',boltRifle:'Bolt Rifle',boltCarbine:'Bolt Carbine',
    marksmanCarbine:'Marksman Bolt Carbine',heavyBolter:'Heavy Bolter',
    plasmaGun:'Plasma Gun',plasmaIncinerator:'Plasma Incinerator',pyreblaster:'Pyreblaster',
    meltaRifle:'Melta Rifle',lascannon:'Lascannon',...blades},
  left:{...blades,stormShield:'Storm Shield'},
  shoulder:{none:'None',frag:'Cyclone • Frag',krak:'Cyclone • Krak'}
}
export function unpack(value){
  if(typeof value==='string'&&Object.hasOwn(kits,value)){
    const [,right,left,shoulder='none']=kits[value]
    return {right:right==='swordShield'?'powerSword':right||'original',left,shoulder}
  }
  if(!value||Array.isArray(value)||typeof value!=='object')return null
  for(const slot of Object.keys(slots)){
    if(typeof value[slot]!=='string'||!Object.hasOwn(slots[slot],value[slot]))return null
  }
  return {right:value.right,left:value.left,shoulder:value.shoulder}
}
const standard=u=>unpack(u.role==='leader'?'sword':'fist')
export function allowed(c,value,u){
  const pick=unpack(value)
  if(!pick)return false
  const wing=c['mod:local.ironwake:chapter']?.name==='Dark Angels'
  if(pick.right!=='original')return wing||pick.right!=='plasmaCannon'
  const key=c['mod:local.ironwake:wargear']?.[u.id]?.original||u.weaponKey
  return !!key&&!/(?:combatKnife|chainsword|powerSword|swordShield|powerFist|thunderHammer|lightningClaw|chainfist)$/.test(key)&&
    (wing||key!=='local.ironwake:plasmaCannon')
}
function primaryKey(ns,pick,original){
  if(pick.right==='original')return original
  // Keep the existing shielded sword's weapon stats and saved ID.
  if(pick.right==='powerSword'&&pick.left==='stormShield')return ns+'swordShield'
  return ns+pick.right
}
export function cyclone(u,t,g,record){
  if(record.cool>g.time||!t?.alive||u.side===t.side||u.roe==='hold')return
  const krak=(record.slots?.shoulder??record.kit)==='krak'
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
  function selection(g,u){
    const rec=g.campaign[field]?.[u.id]
    return unpack(rec?.slots??rec?.kit)||standard(u)
  }
  function accepts(c,value,u){
    if(!allowed(c,value,u))return false
    const p=unpack(value)
    const primary=boot.eT[primaryKey(ns,p,c[field]?.[u.id]?.original||u.weaponKey)]
    return !!primary&&!(p.right==='original'&&primary.melee)&&
      (p.left==='stormShield'||!!boot.eT[ns+p.left]?.melee)
  }
  function store(g,changes){
    const locker=g.campaign[field]
    for(const [uid,value] of Object.entries(changes)){
      const u=g.squad.find(v=>String(v.id)===uid)
      if(!u||u.dead||joint&&!joint.marine(u)||!accepts(g.campaign,value,u))continue
      const saved=locker[uid],pick=unpack(value)
      const original=saved?.original||u.weaponKey
      if(saved?.slots&&Object.keys(slots).every(k=>pick[k]===saved.slots[k]))continue
      locker[uid]={original,mode:saved?.mode||u.fireMode,slots:pick,cool:0}
      equip(u,primaryKey(ns,pick,original))
    }
  }
  function apply(g,wearing){
    const locker=g.campaign?.[field]
    if(!locker)return
    for(const u of g.squad||[]){
      if(joint&&!joint.marine(u))continue
      const heavy=wearing(u)
      if(heavy&&!locker[u.id]&&!u.dead)store(g,{[u.id]:standard(u)})
      let rec=locker[u.id]
      if(!heavy&&rec){
        if(!u.dead){
          equip(u,rec.original,rec.mode)
          if(u.weaponKey===rec.original&&rec.mode)u.fireMode=rec.mode
        }
        delete locker[u.id]
        rec=null
      }
      if(rec&&(rec.kit!==undefined||!rec.slots||applied.get(u)!==rec)){
        const value=rec.slots??rec.kit
        let pick=unpack(value)||standard(u)
        if(!accepts(g.campaign,pick,u))pick.right='stormBolter'
        rec.slots=pick
        delete rec.kit
      }
      const p=rec?.slots
      const primary=p&&primaryKey(ns,p,rec.original)
      if(primary&&!u.dead&&u.weaponKey!==primary)equip(u,primary)
      if(rec&&applied.get(u)!==rec){
        Object.defineProperty(u,'ironwakeGear',{value:{
          rec,off:ns+p.left,missile:p.shoulder==='none'?null:p.shoulder,
          paired:p.right==='lightningClaw'&&p.left==='lightningClaw',
          melee:!!boot.eT[primary]?.melee
        },configurable:true})
        applied.set(u,rec)
      }else if(!rec&&u.ironwakeGear){
        delete u.ironwakeGear
        applied.delete(u)
      }
      const upper=u.body?.upper
      if(!upper)continue
      if(u.ironwakeGear?.missile&&u.body.indomitus){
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
  // A melee weapon's short reach must not set the Cyclone's sight range.
  // Check the normal target first. Never redirect the primary weapon.
  const stepTarget=proto.stepTarget,scans=new WeakMap()
  proto.stepTarget=function(dt,g,nav,blocked){
    const result=stepTarget.apply(this,arguments)
    const gear=this.ironwakeGear
    if(!gear?.missile||blocked||this.roe==='hold'||this.ducked||this.carrying||
        this.downed||this.extracted||this.mounted||this.inCraft||!this.alive||
        gear.rec.cool>g.time||(scans.get(this)??-1)>g.time)return result
    scans.set(this,g.time+.2)
    const explicit=this.order?.type==='attack'
    let t=explicit?this.order.target:this.target
    if(!explicit&&(!t?.alive||t.pos.distanceTo(this.pos)<6||t.pos.distanceTo(this.pos)>48))
      t=g.findTarget?.(this,48)
    if(t?.alive&&!t.civilian&&!this.hiddenFrom(t)&&this.roeOk(t,g)&&
        !this.fogHides(t,g)&&this.losTo(t,nav,g.time))cyclone(this,t,g,gear.rec)
    return result
  }
  proto.stepShoot=function(dt,g,nav,moving){
    const kit=this.ironwakeGear,t=this.target
    if(!kit||!t?.alive)return old.apply(this,arguments)
    const melee=boot.eT[kit.off]
    const d=t.pos.distanceTo(this.pos)
    const canStrike=!this.armGone?.L&&!kit.paired&&melee?.melee&&d<=melee.range
    // A second blade has its own recovery. Paired claws retain their
    // original bonus on the right-hand hit instead of a third attack.
    if(!canStrike||kit.melee&&((kit.rec.nextStrike||0)>g.time||
        d<=this.primary.range&&this.cool<=dt)){
      if(kit.melee&&d>this.primary.range){this.cool=Math.max(0,this.cool-dt);return}
      return old.apply(this,arguments)
    }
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
    if(kit.paired&&u.w?.melee&&!u.armGone?.L)t.damage(75,u,g,{zone:'torso',ap:6,melee:true})
    if(u.weaponKey===ns+'chainfist'&&t.isVehicle)t.damage(115,u,g,{zone:'torso',ap:18,melee:true})
  })
  return {store,apply,selection,accepts}
}
