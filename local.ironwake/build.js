// Private renderer and equipment access. Never infer an unknown build from
// a minified key alone. Keep the older adapter for existing installations.
const bundles={
  'boot-BXxf1g9f.js':'weapons-special-DTznl0dK.js',
  'boot-CV1g4MUk.js':'weapons-special-BdFFVJwA.js',
  'boot-CrqmEBoS.js':'weapons-special-DgAEzHIH.js',
  'boot-edMHXMsK.js':'weapons-special-DVTetVWt.js',
  'boot-Bz8EROwG.js':'weapons-special-BPsmW5kO.js',
  'boot-C3iwc6_q.js':'weapons-special-CnjYrckH.js'
}

export async function engine(base,boot){
  // A URL reported by the page always wins. Only try known builds on
  // cached pages that provide neither a module link nor resource timing.
  let failed
  for(const url of boot?[boot]:Object.keys(bundles).map(f=>base+f)){
    let game
    try{game=await import(url)}catch(err){failed=err;continue}
    const file=new URL(url).pathname.split('/').pop()
    return {game,native:bridge(base+file,game),special:bundles[file]}
  }
  throw failed
}

export function bridge(url,b){
  // Steam 27749666. Compare native constructors and live table identities
  // before touching a prototype or registering an aircraft refit.
  if(url.endsWith('/boot-BXxf1g9f.js')){
    if(!b.aba?.HandWeapons||!b.aba.ArmRig||!b.hE?.prototype?.stepShoot||
       !b.Bo?.kestrel||b.ab5?.CRAFT!==b.Bo||!b.hf?.buggy||b.ab6?.VEHICLES!==b.hf||
       !b.H_?.prototype?.putProp||b.ab6.Vehicle!==b.H_||!b.fo?.unarmed||
       b.ab2?.WEAPONS!==b.fo||b.ab2.Unit!==b.hE||b.ab2.buildBody!==b.g||
       !b._Y?.some?.(room=>room.id==="hangar")||!b.sI||!b.a3q||!b.abz?.podSpots||!b.abB?.slungDown||
       ![b.g,b.o,b.u,b.ek,b.a9$?.applyKit,b.j5,b.a8N?.prototype?.roomLine,
         b.Y8,b.A2,b.wn,b.IY,b.GM,b.wD,b.ab4?.variantProp].every(f=>typeof f==='function'))return
    return {
      e:b.g,qC:b.sI,YP:b.a3q,a0y:b.aba,hM:b.hE,D7:b.H_,eT:b.fo,
      a0t:b.ab5,$r:b.a9$,a0u:b.ab6,a0Y:b.abB,xi:b.Bo,SB:b.Y8,DF:b.hC,
      UO:b._Y,_i:b.a8N,gp:b.hf,k:b.o,o:b.u,dK:b.ek,hG:b.j5,
      s_:b.wn,Ek:b.IY,wv:b.A2,BX:b.GM,a0W:b.abz,
      vehicleJobs:b.wD,variantProp:b.ab4.variantProp,audio:b.IC
    }
  }
  // Steam 27744807. Compare native constructors and live table identities
  // before touching a prototype or registering an aircraft refit.
  if(url.endsWith('/boot-CV1g4MUk.js')){
    if(!b.ab6?.HandWeapons||!b.ab6.ArmRig||!b.hE?.prototype?.stepShoot||
       !b.Bo?.kestrel||b.ab1?.CRAFT!==b.Bo||!b.hf?.buggy||b.ab2?.VEHICLES!==b.hf||
       !b.HW?.prototype?.putProp||b.ab2.Vehicle!==b.HW||!b.fo?.unarmed||
       b.aa_?.WEAPONS!==b.fo||b.aa_.Unit!==b.hE||b.aa_.buildBody!==b.g||
       !b.sI||!b.a3m||!b.abv?.podSpots||!b.abx?.slungDown||
       ![b.g,b.o,b.u,b.ek,b.a9X?.applyKit,b.j5,b.a8J?.prototype?.roomLine,
         b.Y4,b.A2,b.wn,b.IU,b.GI,b.wD,b.ab0?.variantProp].every(f=>typeof f==='function'))return
    return {
      e:b.g,qC:b.sI,YP:b.a3m,a0y:b.ab6,hM:b.hE,D7:b.HW,eT:b.fo,
      a0t:b.ab1,$r:b.a9X,a0u:b.ab2,a0Y:b.abx,xi:b.Bo,SB:b.Y4,DF:b.hC,
      UO:b._U,_i:b.a8J,gp:b.hf,k:b.o,o:b.u,dK:b.ek,hG:b.j5,
      s_:b.wn,Ek:b.IU,wv:b.A2,BX:b.GI,a0W:b.abv,
      vehicleJobs:b.wD,variantProp:b.ab0.variantProp,audio:b.Iy
    }
  }
  // Steam 27638004. Compare native constructors and live table identities
  // before touching a prototype or registering an aircraft refit.
  if(url.endsWith('/boot-CrqmEBoS.js')){
    if(!b.a2K?.HandWeapons||!b.a2K.ArmRig||!b.i5?.prototype?.stepShoot||
       !b.yK?.kestrel||b.a2F?.CRAFT!==b.yK||!b.gF?.buggy||b.a2G?.VEHICLES!==b.gF||
       !b.EF?.prototype?.putProp||b.a2G.Vehicle!==b.EF||!b.eX?.unarmed||
       b.a2C?.WEAPONS!==b.eX||b.a2C.Unit!==b.i5||b.a2C.buildBody!==b.g||
       !b.r8||!b._M||!b.a36?.podSpots||!b.a38?.slungDown||
       ![b.g,b.o,b.u,b.dN,b.a1z?.applyKit,b.h$,b.a0o?.prototype?.roomLine,
         b.Uo,b.xX,b.um,b.FR,b.Dt,b.uC,b.a2E?.variantProp].every(f=>typeof f==='function'))return
    return {
      e:b.g,qC:b.r8,YP:b._M,a0y:b.a2K,hM:b.i5,D7:b.EF,eT:b.eX,
      a0t:b.a2F,$r:b.a1z,a0u:b.a2G,a0Y:b.a38,xi:b.yK,SB:b.Uo,DF:b.Fa,
      UO:b.WL,_i:b.a0o,gp:b.gF,k:b.o,o:b.u,dK:b.dN,hG:b.h$,
      s_:b.um,Ek:b.FR,wv:b.xX,BX:b.Dt,a0W:b.a36,
      vehicleJobs:b.uC,variantProp:b.a2E.variantProp,audio:b.Fz
    }
  }
  // Steam 27560714. Validate the module as a whole before exposing hooks.
  if(url.endsWith('/boot-edMHXMsK.js')){
    if(!b.a0U?.HandWeapons||!b.a0U.ArmRig||!b.a0P?.CRAFT||!b.a0Q?.Vehicle||
       !b.hS?.prototype?.stepShoot||!b.eT?.unarmed||typeof b.e!=='function')return
    return {
      e:b.e,qC:b.qJ,YP:b.Z9,a0y:b.a0U,hM:b.hS,D7:b.Dn,eT:b.eT,
      a0t:b.a0P,$r:b.$N,a0u:b.a0Q,a0Y:b.a1i,xi:b.xy,SB:b.SW,DF:b.DV,
      UO:b.V7,_i:b._E,gp:b.gt,k:b.k,o:b.o,dK:b.dK,hG:b.hM,
      s_:b.tb,Ek:b.EA,wv:b.wL,BX:b.Cb,a0W:b.a1g,
      vehicleJobs:b.tk,variantProp:b.a0O?.variantProp,audio:b.Ei
    }
  }
  if(url.endsWith('/boot-C3iwc6_q.js')&&typeof b.e==='function')return b
  if(!url.endsWith('/boot-Bz8EROwG.js')||!b.a0T?.HandWeapons||!b.a0T.ArmRig||
     !b.a0O?.CRAFT||!b.a0P?.Vehicle||!b.hP?.prototype?.stepShoot||typeof b.e!=='function')return
  return {
    e:b.e, qC:b.qI, YP:b.Z8, a0y:b.a0T, hM:b.hP, D7:b.Dm, eT:b.eT,
    a0t:b.a0O, $r:b.$M, a0u:b.a0P, a0Y:b.a1h, xi:b.xx, SB:b.SV, DF:b.DU,
    UO:b.V6, _i:b._D, gp:b.gs, k:b.k, o:b.o, dK:b.dK, hG:b.hJ,
    s_:b.ta, Ek:b.Ez, wv:b.wK, BX:b.Ca, a0W:b.a1f,
    vehicleJobs:b.tj, variantProp:b.a0N?.variantProp, audio:b.Eh
  }
}
