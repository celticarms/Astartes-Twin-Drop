import {hardpoint} from './hardpoints.js'
// All dimensions in metres. +X is forward. These are original hulls for the
// three player attack slots, with the engine's native bounds and strike roles.
export const wingFrames={
  fighter:{name:'Stormhawk',call:'Kite',hull:'stormhawk',role:'Interceptor',bbox:[14,4,11],
    info:'Stormhawk Interceptor. Fast interception, reconnaissance, strafing and close air support.',
    fx:{cruise:[[-4.4,2.08,-1.98],[-4.4,2.08,1.98]]}},
  bomber:{name:'Fire Raptor',call:'Lance',hull:'fireRaptor',role:'Heavy strike gunship',bbox:[20,5,16],
    info:'Fire Raptor Gunship. Heavy strike conversion for line bombing, reconnaissance and anti-ship runs.',
    fx:{cruise:[[-6.19,3.32,-3.12],[-6.19,3.32,3.12]]}},
  gunship:{name:'Stormtalon',call:'Shrike',hull:'stormtalon',role:'VTOL gunship',bbox:[11,3.2,10],
    info:'Stormtalon Gunship. Compact VTOL escort for close air support, strafing and interception.',
    fx:{lift:[[0,.92,-3.37],[0,.92,3.37]],cruise:[[-2.05,2,-3.37],[-2.05,2,3.37]]}}
}

const both=[-1,1]
function fittings(parts){
  const {box,cyl}=parts
  function cannon(x,y,z,k=1){
    hardpoint(parts.json.parts,'rotary',x,y,z,k)
  }
  function rockets(x,y,z,k){
    hardpoint(parts.json.parts,'rockets',x,y,z,k*1.25)
    box('shade',x,y,z,1.84*k,.78*k,1.11*k)
    box('pad',x,y+.09*k,z,1.72*k,.76*k,1.15*k)
    box('trim',x+.66*k,y+.05*k,z,.11*k,.87*k,1.18*k)
    box('black',x+.93*k,y,z,.06*k,.67*k,1*k)
    for(const a of both)for(const b of [-1,0,1]){
      cyl('steel',x+.97*k,y+a*.155*k,z+b*.302*k,.132*k,.12*k,true,8)
      cyl('light',x+1.04*k,y+a*.155*k,z+b*.302*k,.082*k,.09*k,true,8)
    }
  }
  function crest(x,y,z,k){
    // Raised flight bars and a centre diamond, legible at deck resolution.
    box('mark',x,y,z,k*.4,.051,k*.4,0,.785)
    for(const side of both)for(let j=0;j<3;j++)
      box('mark',x+k*(.16-.16*j),y,z+side*k*(.6-.08*j),.105*k,.05,k*(.75-.16*j),0,side*.19)
  }
  return {cannon,rockets,crest}
}

function talon(recipe,colors){
  const hull=recipe('Stormtalon Gunship',wingFrames.gunship.bbox,colors)
  const {box,cyl,engine,canopy,gear,lift,json}=hull
  const {cannon,rockets,crest}=fittings(hull)
  // Deep cockpit and chin cradle. The narrow boom clears both turbines.
  box('shade',.96,1.33,0,4.92,1.49,2.27)
  box('panel',.63,1.96,0,5.27,1.48,2.55)
  box('hull',2.81,1.8,0,1.82,1.38,2.37,-.36)
  box('pad',3.66,1.44,0,.68,.77,1.89,-.16)
  box('trim',3.95,1.65,0,.17,.12,1.81,-.16)
  canopy(2.12,2.5,1.12)
  for(const s of both)box('trim',3.25,2.71,s*.94,1.23,.53,.063,-.48)
  box('pad',.04,2.71,0,1.99,.44,1.81,.04)
  crest(.16,2.961,0,.83)
  cyl('iron',3.15,1.02,0,.87,.32)
  box('panel',3.17,.64,0,1.48,.64,1.47)
  box('trim',3.6,.65,0,.16,.69,1.5)
  for(const s of both)cannon(3.83,.63,s*.39,.96)
  cyl('light',3.95,.77,0,.114,.17,true)
  box('shade',-3,1.95,0,4.35,.75,.93,.01)
  box('hull',-3.21,2.21,0,4.04,.62,.88)
  box('pad',-4.69,2.58,0,1.25,1.04,.37,.12)
  box('trim',-4.69,3.111,0,1.29,.067,.4,.08)
  for(const s of both){
    box('panel',-4.58,2.34,s*1.01,1.13,.19,2.09,0,-s*.19)
    box('trim',-4.8,2.35,s*1.93,1.09,.21,.17)
    box('iron',-.08,1.94,s*2.35,2.18,.98,2.72)
    box('panel',-.19,2.37,s*2.41,2.32,.49,2.57)
    box('trim',.69,2.44,s*1.94,.23,.44,1.48)
    for(let i=0;i<4;i++)box('black',-.89+i*.3,2.627,s*1.88,.16,.045,.73)
    // Paired swivel hubs, broad nacelles, outer shield and lower vector jets.
    engine(0,2,s*3.37,3.79,1.145)
    lift(0,1.02,s*3.37,.7)
    box('pad',-.16,1.96,s*4.49,2.34,.78,.44)
    box('trim',-.44,2.38,s*4.46,.33,.084,.47)
    box('light',1.02,2.08,s*4.48,.12,.21,.27)
    box('panel',-.72,2.23,s*4.68,1.57,.17,.63)
    rockets(1.65,1.54,s*1.81,1.06)
    box('hull',-1.2,1.41,s*1.07,1.95,.86,.64,.23)
    gear(-1.36,s*1.08,1.12,.85)
    gear(2.05,s*1.02,.85,.64)
  }
  return json
}

function interceptor(recipe,colors){
  const hull=recipe('Stormhawk Interceptor',wingFrames.fighter.bbox,colors)
  const {box,cyl,engine,gear,json}=hull
  const {cannon,rockets,crest}=fittings(hull)
  box('shade',.21,1.32,0,8.42,1.31,2.02)
  box('panel',-.23,2.07,0,8.39,1.68,2.63)
  box('hull',3.36,2.11,0,3.24,1.51,2.41,-.26)
  box('pad',4.53,1.77,0,1.41,1.08,2.23,-.28)
  box('shade',-1.44,2.84,0,5.59,.64,1.76,.07)
  box('panel',-.87,3.08,0,4.34,.48,1.51,.062)
  // Sealed armoured canopy, forward sensor block and three red/green optics.
  box('pad',2.06,3.09,0,2.77,.94,2.18,-.19)
  box('hull',2.05,3.59,0,2.6,.19,2.21,-.19)
  box('trim',3.41,3.34,0,.32,.19,2.18,-.19)
  box('black',3.51,3.01,0,.29,.52,1.66,-.19)
  for(const i of [-1,0,1]){
    cyl('steel',3.73,3.03,i*.45,i ? .17 : .224,.22,true)
    cyl('light',3.86,3.03,i*.45,i ? .13 : .174,.095,true)
  }
  crest(.28,3.41,0,.73)
  // Centreline stormcannon and two recessed rotary cannon stations.
  cyl('black',4.82,1.12,0,.48,1.37,true)
  cyl('iron',5.47,1.12,0,.27,1.04,true)
  hardpoint(json.parts,'interceptor',0,1.12,0)
  for(const s of both){
    box('pad',2.79,1.74,s*1.32,2.71,.98,.71)
    box('trim',3.83,1.83,s*1.32,.21,.88,.74)
    cannon(4.21,1.66,s*1.39,1.01)
    box('panel',-1.04,1.92,s*3.09,3.35,.42,4.19,0,-s*.5)
    box('hull',-1.96,1.93,s*3.95,2.84,.37,2.37,0,-s*.39)
    box('trim',.56,1.945,s*3.66,.19,.48,3.38,0,-s*.5)
    box('pad',-2.31,2.01,s*5.15,2.56,.51,.66)
    box('mark',-1.82,2.29,s*5.14,.43,.047,.66)
    box('light',-1.01,2.06,s*5.15,.12,.19,.35)
    box('mark',-1.22,2.156,s*4.09,.23,.064,1.27,0,-s*.5)
    box('mark',-1.63,2.156,s*4.09,.112,.064,1.27,0,-s*.5)
    rockets(-.13,1.45,s*3.71,1.17)
    engine(-1.54,2.08,s*1.98,5.16,.905)
    box('panel',-4.36,2.12,s*1.04,3.77,.59,.78)
    box('shade',-5.13,2.41,s*1.76,1.41,.23,3.26,0,-s*.31)
    box('pad',-4.91,3.05,s*1.32,2.19,1.53,.26,.12,0,-s*.45)
    box('trim',-4.97,3.807,s*1.67,2.11,.102,.28,.12)
    box('mark',-5.05,3.17,s*1.51,.31,1.23,.066,.35,0,-s*.45)
    gear(-2.17,s*1.93,1.37,.96)
    gear(3.3,s*.79,.93,.77)
  }
  return json
}

function raptor(recipe,colors){
  const hull=recipe('Fire Raptor Gunship',wingFrames.bomber.bbox,colors)
  const {box,cyl,engine,canopy,gear,lift,json}=hull
  const {cannon,crest}=fittings(hull)
  box('shade',.45,1.89,0,15.85,1.89,4.04)
  box('panel',-.03,2.78,0,15.46,2.32,4.29)
  box('pad',7.34,2.38,0,2.11,1.86,3.77,-.2)
  box('hull',7.69,2.87,0,2.11,.75,3.64,-.42)
  box('black',8.43,2.38,0,.26,.32,2.81)
  box('trim',8.54,2.62,0,.21,.137,2.89)
  for(let j=-6;j<=6;j++)box('steel',8.59,2.38,j*.19,.062,.29,.093)
  canopy(5.43,3.89,1.43)
  box('hull',2.44,4.03,0,2.58,.37,3.85)
  crest(2.49,4.24,0,1.59)
  // Recessed dorsal intake with two rows of heat exchangers.
  box('shade',-2.81,3.99,0,7.41,.53,3.3)
  box('panel',-.68,4.28,0,2.72,.68,2.4,.081)
  box('black',.713,4.41,0,.108,.51,1.96)
  for(let j=-4;j<=4;j++)box('steel',.79,4.41,j*.21,.076,.44,.075)
  box('pad',-7.82,3.24,0,2.66,1.54,2.89)
  box('iron',-8.97,3.14,0,.48,1.29,2.68)
  for(const s of both){
    // Heavy twin Avenger housings and cheek lights.
    box('iron',7.17,1.54,s*.83,2.56,1.01,1.29)
    cannon(8.09,1.55,s*.83,1.16)
    box('pad',6.45,2.47,s*2.06,2.56,1.93,.62)
    box('trim',6.11,2.55,s*2.11,.23,1.86,.62)
    box('light',7.77,2.65,s*2.08,.14,.31,.38)
    box('trim',.05,1.79,s*2.11,14.76,.21,.17)
    for(let i=0;i<5;i++){
      box('hull',-6.6+i*1.62,2.6,s*2.18,1.52,1.62,.22)
      box('iron',-6.57+i*.905,4.28,s*.96,.72,.21,.82)
      box('steel',-6.57+i*.905,4.4,s*.96,.12,.06,.82)
    }
    // Faceted ball turrets with vertical trunnions and paired barrels.
    const z=s*2.49
    box('shade',3.48,2.56,s*2.1,3.36,2.48,.39)
    json.parts.push({op:'sphere',tile:'iron',x:3.47,y:2.62,z,r:1.23,seg:12,rings:8,center:true})
    cyl('trim',3.47,2.61,z,1.242,.18,false,12)
    for(const q of both){
      cyl('pad',3.47,2.62+q*.79,z,1.047,.38,false,12)
      cyl('steel',3.47,2.62+q*1.03,z,.67,.13)
      box('black',4.26,2.62+q*.27,s*3.1,.99,.4,.48)
      hardpoint(json.parts,'turret',0,2.62+q*.27,s*3.1)
    }
    // Broad swept outer panels, armoured tips, hardpoints and missiles.
    box('panel',-1.84,3.15,s*4.84,4.57,.54,5.03,0,-s*.23)
    box('trim',.235,3.24,s*5.66,.3,.59,3.8,0,-s*.23)
    box('hull',-2.81,3.24,s*6.76,3.66,.41,2.03,0,-s*.16)
    box('pad',-2.62,3.25,s*7.55,3.91,.76,.854)
    box('light',-.63,3.27,s*7.54,.09,.29,.48)
    box('mark',-2.35,3.653,s*7.55,.48,.065,.83)
    for(const x of [-1.85,-2.47])box('mark',x,3.494,s*5.72,.29,.091,2.83,0,-s*.23)
    for(let j=0;j<3;j++){
      const span=s*(4.81+j*.81),x=-1.33-j*.26
      box('iron',x,2.74,span,2.37,.53,.34)
      cyl('steel',x,2.33,span,.267,3.52,true,8)
      hardpoint(json.parts,'missile',x,2.33,span)
      cyl('trim',x+1.27,2.33,span,.29,.21,true,8)
      cyl('mark',x+1.69,2.33,span,.28,.38,true,8)
      cyl('light',x+1.9,2.33,span,.155,.19,true,8)
      box('iron',x-1.49,2.33,span,.74,.93,.106)
    }
    engine(-2.41,3.32,s*3.12,6.95,1.123)
    lift(-2.99,2.3,s*3.12,.68)
    box('shade',-7.57,3.21,s*1.74,4.59,.85,.68)
    box('panel',-8.54,3.4,s*2.5,2.14,.33,4.86,0,-s*.114)
    box('pad',-8.18,4.03,s*1.91,2.86,1.69,.44,.052,0,-s*.17)
    box('trim',-8.21,4.874,s*2.06,2.93,.11,.48,.048)
    box('mark',-8.01,4.16,s*2.178,.43,1.28,.09,.32,0,-s*.17)
    gear(5.54,s*1.74,1.24,1.13)
    gear(-4.96,s*1.97,1.44,1.38)
  }
  return json
}

export function strikeRecipes(recipe,colors){
  return {stormtalon:talon(recipe,colors),stormhawk:interceptor(recipe,colors),fireRaptor:raptor(recipe,colors)}
}
