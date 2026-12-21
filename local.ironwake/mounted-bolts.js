import {charges,detonate,stoppedBolt} from './bolts.js'

const mountedRounds={
  twinBolts:'boltRifle',autoBolts:'boltRifle',stormPair:'stormBolter',twinHeavyBolter:'heavyBolter'
}
const installed=new WeakSet()
const living=t=>t?.alive&&!t.downed&&!t.isVehicle&&!t.isDrone&&!t.structure&&
  (t.wildlife&&t.sp||t.body?.legL)&&typeof t.damage==='function'

// Vehicle.fire does not emit the infantry shot event. Aircraft can resolve
// several rounds during one tick. Intercept only synchronous damage calls
// inside those firing methods, so a miss never reuses a previous hit.
// Restore inherited methods as well as the per-animal closures on exit.
function duringFire(targets,resolve,fire){
  const undo=[]
  try{
    for(const target of targets){
      if(!living(target))continue
      const original=target.damage,own=Object.hasOwn(target,'damage')
      if(!Object.isExtensible(target)||own&&!Object.getOwnPropertyDescriptor(target,'damage').writable)continue
      const handler=function(n,from,g,hit){
        if(n>0&&from&&from.side!==this.side&&!hit?.ironwakeBolt&&!hit?.stray&&hit?.zone!=='bleed'){
          const profile=resolve(from,g)
          if(profile)return profile(this,original,from,g,hit,n)
        }
        return original.apply(this,arguments)
      }
      target.damage=handler
      undo.push({target,original,own,handler})
    }
    return fire()
  }finally{
    for(let i=undo.length-1;i>=0;i--){
      const {target,original,own,handler}=undo[i]
      if(target.damage!==handler)continue
      if(own)target.damage=original
      else delete target.damage
    }
  }
}

export function installMountedBolts(api,boot){
  const vehicle=boot?.D7?.prototype,craft=boot?.$r
  if(!vehicle?.fire||!craft||!boot.eT){
    api.warn('Mounted bolts unavailable on this build. Using the original vehicle damage.')
    return
  }
  if(installed.has(vehicle))return
  installed.add(vehicle)
  const id=k=>api.id+':'+k
  const ammo=new Map()
  function profile(key,airRunDamage=0){
    const round=boot.eT[id(key)]
    if(!round||!charges[key])return
    return (target,original,from,g,hit,n)=>{
      // The combat system normally scales a small vehicle hit by oldK
      // and reads the PRIMARY gun's AP for wildlife, even on a secondary
      // hit. Supply the bullet's own impact and AP, keeping the rolled zone.
      // The sortie system sends a smaller fraction per loiter tick than on a
      // strafing run. Preserve that ratio and the pilot's strafe modifier.
      const scale=airRunDamage?n/airRunDamage:1
      const info={...hit,zone:hit?.zone||'torso',ap:round.ap}
      const before=target.hp
      const result=original.call(target,round.dmg*scale,from,g,info)
      if(!stoppedBolt(before-target.hp,info)){
        detonate(api,from,target,g,charges[key]*scale,info.zone,info.ap)
      }
      return result
    }
  }
  for(const [key,round] of Object.entries(mountedRounds))ammo.set(id(key),profile(round))
  const fire=vehicle.fire
  vehicle.fire=function(g,w,secondary){
    // Friendly vehicles clone both weapon rows to extend their ranges.
    // The ship's low-pass gunners use the same fire method with one gun.
    const key=secondary?this.def?.weapon2:this.def?.weapon||this.weaponKey
    const hit=ammo.get(key)
    if(!hit||w!==(secondary?this.w2:this.w)||!living(this.target))return fire.apply(this,arguments)
    return duringFire([this.target],(from,game)=>from===this&&game===g&&hit,
      ()=>fire.apply(this,arguments))
  }

  const door=craft.fireDoor,hurricane=profile('bolter')
  if(door&&hurricane)craft.fireDoor=function(g,ship,side,dt){
    const c=g.campaign
    if(this.dg?.[side]?.t>dt||ship.spec?.hullProp!==id('stormraven')||
       c?.ship?.craft?.fleet?.[boot.SB(c)]?.loadout?.weapons!==id('hurricane'))
      return door.apply(this,arguments)
    return duringFire(g.hostileTargets,(from,game)=>game===g&&
      (from===this.doorGunner||from===this.pjGunner)&&hurricane,()=>door.apply(this,arguments))
  }

  // The flight system combines gun mounts into a single sequence. Alternate
  // Stormtalon fire between the two banks. A lascannon refit has no bolter.
  // Both Fire Raptor banks fire heavy bolts. The stock run multiplier is .5.
  const update=craft.update,passes=new WeakMap()
  const armed=s=>(s.craft==='gunship'||s.craft==='bomber')&&s.AC?.gun?.dmg>0&&
    (s.kind==='strafe'||s.kind==='cas')&&!s.AC.heavy&&!s.st?.heavyGun&&!s.drill&&
    (s.phase==='run'||s.phase==='loiter'||s.phase==='ingress')
  if(update)craft.update=function(g){
    const flights=g.air?.strikes
    if(!flights?.some(armed)||!g.hostileTargets?.length)return update.apply(this,arguments)
    return duringFire(g.hostileTargets,(from,game)=>{
      if(game!==g||!from.isCraft)return
      const s=flights.find(f=>f.shooter===from&&armed(f))
      if(!s||s.craft==='gunship'&&s.rounds%2!==0)return
      if(!passes.has(s))passes.set(s,profile('heavyBolter',s.AC.gun.dmg*.5))
      return passes.get(s)
    },()=>update.apply(this,arguments))
  }
}
