import {installMountedBolts} from './mounted-bolts.js'

// Mounted weapons retain vehicle cadence and material damage. Confirmed
// bolt hits on living targets use the matching infantry ammunition.
// Entries in a battery share the native targeting and crew for that chassis.
export const batteries={
  bike:[['twinBolts']],
  buggy:[['onslaught','autoBolts'],['multiMelta','autoBolts',35,30,'meltaMount']],
  apc:[['heavyOnslaught','twinHeavyBolter'],['lasTalon','twinHeavyBolter',45,50,'talonMount'],
    ['heavyOnslaught','twinLascannon',35,40,'cannonMount'],['lasTalon','twinLascannon',70,80,'twinLasMount']],
  tank:[['laserDestroyer','stormPair'],['laserDestroyer','fragPair',25,20,'fragMount']]
}
export function vehicleGuns(w){
  const bolt=(name,range,dmg,burst,cd,ap,acc=.54)=>({...w.vMg,name,range,dmg,burst,cd,
    burstGap:1.25,ap,acc,tracer:0xffa343,sound:'hmg'})
  const las=(name,range,dmg,ap,burst,burstGap)=>({name,range,dmg,ap,burst,burstGap,
    cd:.29,acc:.84,tracer:0xff6453,sound:'railgun'})
  return {
    twinBolts:bolt('Twin bolt rifle',31,14,6,.12,3,.6),
    autoBolts:bolt('Twin auto bolt rifle',25,11,7,.095,2),
    stormPair:bolt('Two storm bolters',24,12,8,.085,3),
    twinHeavyBolter:bolt('Twin heavy bolter',34,18,7,.135,5,.58),
    onslaught:{...w.vRotary,name:'Onslaught gatling cannon',dmg:7,ap:4,burst:26,tracer:0xffba62},
    heavyOnslaught:{...w.vRotary,name:'Heavy onslaught gatling cannon',range:34,dmg:10,ap:5,burst:32,tracer:0xffaa50},
    laserDestroyer:las('Lancer laser destroyer',50,153,32,1,3.85),
    twinLascannon:las('Twin lascannon',42,67,19,2,3.7),
    lasTalon:las('Las-talon',32,81,21,2,2.55),
    multiMelta:{...las('Multi-melta',19,106,26,2,2.9),tracer:0xff7726,acc:.89},
    fragPair:{...w.vRockets,name:'Two Fragstorm grenade launchers',rocket:false,range:22,
      cd:.32,burst:2,burstGap:3.3,dmg:24,ap:2,shell:[.45,2.45],speed:35,sound:'autocannon'},
    assaultCannons:{...w.vRotary,name:'Twin assault cannon',dmg:10,ap:5,range:37,burst:16,cd:.07,acc:.55},
    turboLaser:las('Turbo-laser destructor',57,175,36,1,5.5),
    hawkCannon:{...w.vCannon,name:'Thunderhawk cannon',dmg:125,ap:24,range:49,shell:[1,4.4],speed:99},
    twinPlasma:{...las('Twin plasma cannon',35,66,10,2,2.3),splash:[32/66,2.6],splashDmg:32,
      speed:48,special:'plasma',sound:'plasma',tracer:0x55dfff}
  }
}
// Labels belong to the deck and refit UI, not the WEAPONS combat table.
export const gunNames=Object.fromEntries(Object.entries(vehicleGuns({})).map(([k,w])=>[k,w.name]))
const kitId=(id,[main,aux])=>id+':'+main+'_'+aux
export const battery=(id,kind,kit)=>batteries[kind]?.find(b=>kitId(id,b)===kit)
export const kitOf=(c,kind)=>c?.ship?.craft?.vehKits?.[kind]?.weapon||'stock'
export const labels=b=>b?.slice(0,2).filter(Boolean).map(k=>gunNames[k]).join(' + ')

// VEHICLE_SLOTS is internal. Register unique options before a save is decoded,
// leaving the stock options available to unrelated chassis and old saves.
export function installBatteries(api,boot){
  if(!boot)return
  installMountedBolts(api,boot)
  const id=api.id,slots=boot.a0t.VEHICLE_SLOTS.weapon,craft=boot.$r
  const fields=craft.vehKitFields
  for(const [kind,items] of Object.entries(batteries)){
    for(const b of items.slice(1)){
      const [primary,secondary,supply,credits]=b
      const title=labels(b)
      slots[kitId(id,b)]={weapon:id+':'+primary,name:title,cost:{supply,credits},
        info:'Rearms this chassis on deployment. '+gunNames[secondary]+' fires with the main weapon.'}
    }
  }
  craft.vehKitFields=function(c,kind,def,keys){
    const items=batteries[kind],current=kitOf(c,kind),available={}
    for(const [key,value] of Object.entries(slots)){
      if(key.startsWith(id+':')?!battery(id,kind,key):items&&key!=='stock'&&key!==current)continue
      available[key]=value
    }
    if(items)available.stock={name:labels(items[0]),info:'Standard armament. Restores the original mounts.'}
    // The game renders all weapon choices synchronously from one shared list.
    const catalog=boot.a0t.VEHICLE_SLOTS
    const old=catalog.weapon
    catalog.weapon=available
    try{return fields.call(this,c,kind,def,keys)}finally{catalog.weapon=old}
  }
  const apply=craft.applyKit
  craft.applyKit=function(game,v){
    const result=apply.call(this,game,v)
    const b=battery(id,v.kind,v.kit?.weapon)
    if(!b||v.side!=='friendly'||!v.prop?.startsWith(id+':')||v.def.archParts)return result
    v.def.weapon2=id+':'+b[1]
    v.reach()
    v.burst2=v.w2.burst
    // Keep the stock pivot on the saved garage record. Swap only the model
    // used by buildBody, so returning to the standard fit also restores it.
    boot.a0u.repaintHull(v)
    return result
  }
}
