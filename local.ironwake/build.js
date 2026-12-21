// Private renderer and equipment access. Never infer an unknown build from
// a minified key alone. Keep the older adapter for existing installations.
export function bridge(url,b){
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
