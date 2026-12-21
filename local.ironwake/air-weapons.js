import {gunNames} from './mounted.js'

// WEAPONS represents splash as [damage fraction, radius]. The native plasma
// projectile and its ally-safety check both take a scalar radius instead.
export function plasmaRound(w){
  return w?.special==='plasma'&&Array.isArray(w.splash)?{...w,splash:w.splash[1]}:w
}

export function installPlasma(api,boot){
  const hooks=boot?.DF
  if(!hooks)return
  const prefix=api.id+':',wrapped=new WeakSet()
  function bind(){
    for(const key of ['refuse','fire']){
      const original=hooks[key]
      if(typeof original!=='function'||wrapped.has(original))continue
      const adapter=function(u,g,w,...args){
        if(w?.special==='plasma'&&u.weaponKey?.startsWith(prefix))w=plasmaRound(w)
        return original.call(this,u,g,w,...args)
      }
      wrapped.add(adapter)
      hooks[key]=adapter
    }
  }
  // The native special-weapons system installs its callbacks on game init.
  api.registerSystem({name:'plasma',init:bind,siteLoaded:bind})
}

// Native flight plans resolve a single gun battery for a pass. Group paired
// mounts in that profile, and keep rockets and bombing runs on native orders.
export const airGuns={
  fighter:{main:'Twin assault cannons + Icarus stormcannon',gun:{dmg:31,rof:.074,rps:28,spread:2.1,rad:2.35,heavy:'hmg'},
    fits:[['skyhammer','Skyhammer missiles',{rockets:true}],['talon','Las-talon',{heavyGun:{dmg:66,rps:12,rof:.17,spread:1.3,rad:2.7,heavy:'cannon',loiter:270}}]]},
  gunship:{main:'Twin assault cannon + twin heavy bolter',gun:{dmg:18,rof:.065,rps:34,spread:2.4},
    fits:[['skyhammer','Skyhammer missiles',{rockets:true}],['wingLas','Twin lascannon',{heavyGun:{dmg:58,rof:.2,rps:11,spread:1.5,rad:2.1,heavy:'cannon',loiter:260}}]]},
  bomber:{main:'Avenger bolt cannon + quad heavy bolters',gun:{dmg:30,rof:.088,rps:26,spread:2.1},
    fits:[['hellstrike','Hellstrike missile rack',{bombs:1.34}]]},
  kestrel:{main:'Twin assault cannon + twin heavy bolter',fits:[
    ['plasma','Twin plasma cannon',{primary:'twinPlasma'}],['las','Twin lascannon',{primary:'twinLascannon'}],
    ['melta','Twin multi-melta',{secondary:'multiMelta'}],['hurricane','Hurricane bolters',{doorGun:true}],
    ['stormstrike','Stormstrike missiles',{rockets:true}]]},
  heavyLander:{main:'Turbo-laser + lascannons + heavy bolters',fits:[
    ['battle','Thunderhawk cannon',{primary:'hawkCannon'}],['hellstrikeWing','Hellstrike missiles',{rockets:true}]]}
}

export function installAircraft(api,boot,special){
  if(!boot)return
  const catalog=boot.a0t,parts=catalog.CRAFT_PARTS.weapons,id=k=>api.id+':'+k
  const patch={}
  for(const [kind,layout] of Object.entries(airGuns)){
    const builtin=id(kind+'Battery'),choices=['none']
    catalog.BUILTIN[builtin]={name:layout.main,arm:true,
      info:kind==='bomber'?'Hellstrike missiles on the bombing run.':'Standard battery for '+boot.xi[kind].name}
    for(const [key,name,stats] of layout.fits){
      if(stats.primary==='twinPlasma'&&!special?.launch)continue
      const slot=id(key)
      parts[slot]={name,...stats,info:stats.rockets?'Unlocks missile strikes.':stats.bombs?'Two additional missiles per run.':
        stats.doorGun?'Cover both flanks on the approach.':stats.heavyGun?'Slower, heavier shots on attack runs.':
        'Replaces the '+(stats.secondary?'secondary':'primary')+' battery.',
        cost:{supply:40,credits:85},time:25}
      choices.push(slot)
    }
    patch[kind]={builtin:[builtin],parts:{weapons:choices}}
    if(layout.gun)Object.assign(catalog.ATTACK_CRAFT[kind].gun,layout.gun)
    if(kind==='bomber'){
      const orders=catalog.ATTACK_CRAFT[kind].strikes
      if(!orders.includes('strafe'))orders.push('strafe')
    }
  }
  // Leave legacy part IDs registered so old purchases continue to resolve.
  api.patchTable({table:'CRAFT',patch})
  const craft=boot.$r,original=craft.doorGuns
  let lastShip,gunners
  craft.doorGuns=function(game,dt){
    const ship=game.ship,c=game.campaign
    const frame=ship?.spec?.hullProp
    const transport=frame===id('thunderhawkTransporter')
    const raven=frame===id('stormraven'),hawk=frame===id('thunderhawk')
    if(!transport)original.call(this,game,dt)
    if(!(transport||raven||hawk)||!ship.g.visible||ship.wrecked||!game.hostileTargets||ship.pos.y>31||
      !['inbound','descend','landed','ascend','path','goaround'].includes(ship.state))return
    if(ship!==lastShip){
      lastShip=ship
      gunners=[0,.3,.6].map(clock=>({side:'friendly',isCraft:true,kills:0,clock,gunK:1,suppressed:0,turretYaw:0,speedCur:0}))
    }
    const tail=boot.SB(c),fit=parts[c.ship.craft?.fleet?.[tail]?.loadout?.weapons]
    const mounts=transport?[['twinHeavyBolter',6.45,2.8,4.2]]:
      raven?[[fit?.primary||'assaultCannons',0,3.2,3.5],[fit?.secondary||'twinHeavyBolter',0,.95,5.3]]:
      [[fit?.primary||'turboLaser',0,6,6.7],['twinHeavyBolter',3.78,3.6,9.8],['twinLascannon',5.8,3,3.4]]
    const yaw=ship.g.rotation.y,dx=Math.sin(yaw),dz=Math.cos(yaw)
    for(const [j,[key,side,h,fwd]] of mounts.entries()){
      const gunner=gunners[j]
      if((gunner.clock-=dt)>0)continue
      gunner.clock=.25
      const w=boot.eT[id(key)]
      let target,distance=w.range
      for(const u of game.hostileTargets){
        if(!u.alive||u.downed||u.neutral||u.calm||u.side==='friendly'||!u.pos||!game.fog?.seen(u.pos.x,u.pos.z))continue
        const x=u.pos.x-ship.pos.x,z=u.pos.z-ship.pos.z,d=Math.hypot(x,z)
        if(d<2||d>=distance||(!side&&x*dx+z*dz<.35*d))continue
        if((w.shell||w.special)&&game.units.some(a=>a.side==='friendly'&&a.alive&&a.pos&&Math.hypot(a.pos.x-u.pos.x,a.pos.z-u.pos.z)<5))continue
        distance=d
        target=u
      }
      if(!target)continue
      const p=target.pos,s=(p.x-ship.pos.x)*dz-(p.z-ship.pos.z)*dx>0?side:-side
      const muzzle=ship.pos.clone().set(ship.pos.x+dx*fwd+dz*s,ship.pos.y+h,ship.pos.z+dz*fwd-dx*s)
      Object.assign(gunner,{w,weaponKey:id(key),target,pos:ship.pos,muzzle,name:gunNames[key],yaw,burstLeft:1,cool:0})
      if(w.special==='plasma'&&special){
        special.launch(gunner,game,plasmaRound(w),target,p.x,p.y+1,p.z)
        game.sound?.shot('plasma',muzzle)
      }else boot.D7.prototype.fire.call(gunner,game,w,false)
      // The weapon occupies one battery on a low pass. Resolve the native
      // burst cadence without granting a second attack tick to paired mounts.
      gunner.remaining=(gunner.remaining||w.burst)-1
      gunner.clock=gunner.remaining>0?w.cd:w.burstGap
    }
  }
}
