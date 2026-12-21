// Use the resolved shot, including the actual offhand weapon. A bolt bursts
// inside its victim. It cannot detonate on a miss or splash nearby Marines.
// Damage on top of the WDEF impact. Keep the bonus separate so a stopped
// bolt cannot get its internal damage, even on a high-damage weapon.
export const charges=Object.freeze({bolter:55,boltRifle:55,boltCarbine:45,marksmanCarbine:55,
  heavyBolter:85,stormBolter:55,boltPistol:45})

export const stoppedBolt=(damage,hit)=>!(damage>0)||!!hit?.deflect||!!hit?.shield||hit?.soak>=1

export function detonate(api,shooter,target,game,charge,zone,ap,correction=0){
  const {x,z}=target.pos
  game.fx?.flash?.(x,target.wildlife ? .58 : 1.15,z,charge/65,0xff9940)
  if(target.alive&&!target.downed&&target.hp>0&&typeof target.damage==='function'){
    target.damage(charge+correction,shooter,game,{zone,ap,ironwakeBolt:true})
  }
  api.emit(api.id+':boltDetonated',shooter,target,charge)
}

export function installBolts(api){
  const rounds=new Map(Object.entries(charges).map(([id,n])=>[api.id+':'+id+'Model',n]))
  const impacts=new WeakMap()
  // Dropnauts emits unitHit during its damage pass, before the shot event.
  api.on('unitHit',(victim,damage,shooter,game,hit)=>{
    if(!rounds.has(shooter?.w?.prop)||hit?.ironwakeBolt||hit?.stray||hit?.zone==='bleed')return
    impacts.set(shooter,{victim,time:game?.time,zone:hit?.zone,ap:hit?.ap,
      stopped:stoppedBolt(damage,hit)})
  })
  api.on('shot',(shooter,target,hit,game)=>{
    const w=shooter?.w,charge=rounds.get(w?.prop)
    const impact=impacts.get(shooter)
    impacts.delete(shooter)
    if(!charge||!game||!hit||!target?.pos||target.isVehicle||target.isDrone||
        target.structure||target.side===shooter.side)return
    const resolved=impact?.victim===target&&impact.time===game.time
    // Steam 27560714 resolves wildlife with matDmg instead of dmg. It records
    // the attacker but emits no unitHit. Restore the missing base damage once,
    // using the same native armour calculation as the original hit. Army units
    // that emitted unitHit already had the infantry impact.
    const animal=target.wildlife&&target.sp&&target.lastAttacker===shooter&&target.lastHit===game.time
    if(resolved?impact.stopped:!animal)return
    const correction=!resolved&&w.matDmg<w.dmg?w.dmg-w.matDmg:0
    detonate(api,shooter,target,game,charge,resolved&&impact.zone||'torso',
      resolved?(impact.ap??w.ap):w.ap,correction)
  })
}
