import {strikeRecipes,wingFrames} from './strike-wing.js'
import {hardpoint} from './hardpoints.js'

// Forge coordinates are metres, nose +X and right wing +Z. The original
// ramp hinges, gear, hardpoints and mission ids stay in their native frames.
const sides=[-1,1],half=Math.PI/2
const shade=(hex,k)=>'#'+hex.slice(1).match(/../g).map(c=>
  Math.min(255,Math.round(parseInt(c,16)*k)).toString(16).padStart(2,'0')).join('')

export function recipe(name,bbox,colors){
  const [hull,secondary,trim,lights,mark]=colors
  const paint=color=>({color,mat:'painted',fx:[['mottle',.055],['edges']]})
  const metal=color=>({color,mat:'metal',fx:[['mottle',.1],['edges']]})
  const tiles={
    hull:paint(hull),panel:{...paint(hull),fx:[['mottle',.07],['panels',3,2],['rivets',24],['edges']]},
    shade:paint(shade(hull,.62)),pad:paint(secondary),trim:metal(trim),mark:paint(mark),
    steel:metal('#78848e'),iron:metal('#37434e'),black:metal('#131a22'),
    glass:{color:'#22516b',mat:'glass'},glint:{color:'#7dc8dc',mat:'glass'},
    light:{color:lights,mat:'glass'},jet:{color:'#ff933c',mat:'glass'},soot:metal('#302925')
  }
  const parts=[]
  const box=(tile,x,y,z,w,h,d,rz=0,ry=0,rx=0)=>parts.push({op:'box',tile,x,y,z,w,h,d,rz,ry,rx,center:true})
  const cyl=(tile,x,y,z,r,h,axial=false,seg=10)=>parts.push({op:'cyl',tile,x,y,z,r,h,seg,center:true,rz:axial?half:0})
  // Inset intake with stator, armoured nacelle rings and recessed hot nozzle.
  function engine(x,y,z,len,r) {
    const front=x+len/2,rear=x-len/2
    cyl('iron',x,y,z,r*.89,len,true)
    cyl('panel',x+len*.08,y,z,r,len*.66,true)
    for(const f of [-.3,.32])cyl('trim',x+len*f,y,z,r*1.025,len*.035,true)
    cyl('pad',front-.07*len,y,z,r*.98,.16*len,true)
    cyl('steel',front,y,z,r*.96,.04*len,true)
    cyl('black',front+.023*len,y,z,r*.81,.014*len,true)
    for(let i=0;i<5;i++)box('iron',front+.031*len,y,z,.02*len,r*1.5,r*.085,0,0,i*Math.PI/5)
    cyl('trim',front+.05*len,y,z,r*.22,.08*len,true)
    cyl('steel',rear+.05*len,y,z,r*.91,.13*len,true)
    cyl('black',rear-.015*len,y,z,r*.77,.024*len,true)
    cyl('jet',rear-.03*len,y,z,r*.57,.016*len,true)
    cyl('iron',rear-.043*len,y,z,r*.29,.022*len,true)
  }
  function turret(x,y,z,k) {
    cyl('iron',x,y,z,.62*k,.2*k)
    box('pad',x,y+.25*k,z,1.15*k,.46*k,1.06*k)
    box('trim',x+.47*k,y+.27*k,z,.19*k,.4*k,1.08*k)
    hardpoint(parts,'twins',x,y,z,k)
  }
  function canopy(x,y,k){
    box('shade',x,y,0,2.36*k,.83*k,2.04*k)
    box('hull',x+.94*k,y-.08*k,0,1.16*k,.87*k,2.08*k,-.48)
    box('glass',x+.94*k,y+.14*k,0,1.18*k,.5*k,1.87*k,-.48)
    box('trim',x+.95*k,y+.184*k,0,1.19*k,.5*k,.077*k,-.48)
    box('hull',x-.35*k,y+.43*k,0,1.69*k,.2*k,2.14*k)
    for(const side of sides){
      for(const dx of [-.65,.06])box('glass',x+dx*k,y+.06*k,side*1.025*k,.63*k,.51*k,.062*k)
      box('glint',x+.07*k,y+.24*k,side*1.059*k,.56*k,.05*k,.012*k)
    }
  }
  function gear(x,z,h,k) {
    box('iron',x,h*.64,z,.42*k,h*.83,.31*k)
    box('steel',x,h*.47,z,.28*k,h*.69,.39*k)
    box('black',x,.095*k,z,1.24*k,.19*k,.62*k)
    box('trim',x,.21*k,z,1.05*k,.08*k,.57*k)
  }
  function hatch(x,y,z,k) {
    const s=Math.sign(z)
    box('black',x,y,z,1.32*k,1.49*k,.13*k)
    box('pad',x,y,z+s*.07*k,1.17*k,1.35*k,.12*k)
    box('trim',x,y+.56*k,z+s*.15*k,1.18*k,.11*k,.07*k)
    box('mark',x,y,z+s*.14*k,.092*k,.72*k,.04*k)
    for(const d of sides)box('mark',x+d*.21*k,y+.12*k,z+s*.14*k,.49*k,.13*k,.04*k,d*.38)
  }
  function lift(x,y,z,r){
    cyl('iron',x,y,z,r,.4*r)
    cyl('steel',x,y-.2*r,z,r*1.04,.18*r)
    cyl('black',x,y-.3*r,z,.8*r,.09*r)
    cyl('jet',x,y-.35*r,z,.63*r,.06*r)
  }
  return {box,cyl,engine,turret,canopy,gear,hatch,lift,
    json:{name,bbox,flat:true,origin:[0,0],parts,tiles,worlds:['units-friendly']}}
}

function raven(colors,wreck=false){
  const {box,cyl,engine,turret,canopy,gear,hatch,lift,json}=recipe(
    wreck?'Stormraven wreck':'Stormraven Gunship',[14,3.6,9],colors)
  box('shade',-.13,1.45,0,10.04,1.53,3.03)
  box('panel',-.42,1.91,0,9.45,1.59,3.22)
  box('pad',4.29,1.51,0,1.77,1.54,2.93,-.15)
  box('hull',5.08,1.34,0,.64,1.03,2.71,-.28)
  box('trim',5.39,1.39,0,.1,.16,2.55)
  box('black',5.39,1.73,0,.12,.31,1.91)
  for(let j=-4;j<=4;j++)box('steel',5.46,1.73,j*.2,.06,.24,.053)
  box('hull',.05,2.72,0,6.35,.32,2.85)
  box('pad',-2.2,3.02,0,2.6,.55,1.35,.06)
  box('black',-.9,3.13,0,.08,.37,1.06)
  for(let i=-2;i<=2;i++)box('steel',-.85,3.14,i*.19,.05,.34,.055)
  if(!wreck){canopy(3.04,2.66,1.02);turret(.01,2.93,0,1.05)}
  else {
    box('soot',3,2.65,0,2.65,.39,2.38,.16)
    box('black',.22,2.86,0,4.52,.2,1.89)
    box('iron',2.72,2.91,-.91,2.31,.58,.17,-.25,.21)
  }
  for(const s of sides){
    box('trim',-.3,1.1,s*1.61,9.56,.12,.1)
    for(let j=0;j<4;j++)box('hull',-4.83+1.13*j,1.89,s*1.62,.94,1.34,.12)
    hatch(1.44,1.77,s*1.65,.94)
    box('pad',3.53,1.83,s*1.55,1.92,1.34,.34)
    box('light',4.53,1.91,s*1.36,.14,.16,.4)
    box('trim',3.34,2.45,s*1.36,.28,.16,.72)
    for(let j=0;j<5;j++)box('iron',2.98+j*.23,1.73,s*1.74,.087,.62,.05,.26)
    if(wreck&&s===1){
      box('soot',-1.5,1.59,2.31,3,1.35,1.31,.14)
      for(let j=0;j<3;j++)box('iron',-2.42+j*.77,1.88,3.07,.27,.17,1+j*.31,.13,.27,.23)
      continue
    }
    // Short swept wing, vectored engine, underslung ordnance and tail booms.
    box('panel',-1.62,2.2,s*2.78,3.17,.36,2.84,0,-s*.21)
    box('trim',-.16,2.21,s*2.99,.21,.39,2.93,0,-s*.21)
    box('pad',-1.97,2.27,s*4.16,2.94,.48,.45)
    box('mark',-1.98,2.53,s*4.14,.35,.035,.41)
    box('light',-.48,2.28,s*4.17,.09,.16,.22)
    engine(-1.59,2.61,s*2.35,4.66,.75)
    lift(-1.1,1.82,s*2.42,.52)
    lift(3.52,.91,s*1.67,.43)
    for(const j of [0,1]){
      const z=s*(3.33+.39*j)
      cyl('iron',-1.71,1.74,z,.16,1.95,true,8)
      hardpoint(json.parts,'missile',-1.71,1.74,z,.58)
      cyl('mark',-.7,1.74,z,.162,.23,true,8)
      cyl('light',-.56,1.74,z,.084,.08,true,8)
    }
    box('shade',-4.96,2.29,s*1.12,3.67,.45,.46)
    box('pad',-5.94,2.85,s*1.14,1.63,1.01,.21,.0,0,-s*.13)
    box('trim',-5.94,3.38,s*1.21,1.68,.095,.23)
    box('hull',-6.17,2.52,s*1.3,1.2,.18,2.55,0,-s*.12)
    box('mark',-5.92,2.96,s*1.29,.31,.58,.042,.28)
    if(!wreck)for(const x of [2.6,-3.4])gear(x,s*1.45,.91,.92)
  }
  return json
}

function hawk(colors){
  const {box,cyl,engine,turret,canopy,gear,hatch,lift,json}=recipe('Thunderhawk Gunship',[24,7,14],colors)
  box('shade',.6,2.8,0,18.95,1.87,5.36)
  box('panel',.46,3.83,0,18.85,2.81,5.7)
  box('hull',8.83,3.48,0,3.93,2.71,5.93,-.08)
  box('pad',10.71,3.18,0,1.21,2.32,5.11,-.24)
  box('iron',11.29,3.01,0,.17,1.96,3.59)
  for(let i=-3;i<=3;i++)box('steel',11.4,3.09,i*.478,.11,1.71,.38)
  box('trim',11.4,3.79,0,.16,.17,3.66)
  canopy(7.84,5.15,1.76)
  // Raised gun deck and the long dorsal cannon.
  box('shade',-1.56,5.25,0,12.54,.62,4.62)
  box('panel',-1.49,5.63,0,9.59,.65,3.72)
  cyl('iron',1.56,6,0,1.3,.31)
  box('pad',1.16,6.35,0,3.98,.93,1.9)
  box('trim',1.1,6.36,0,.39,.99,1.99)
  hardpoint(json.parts,'dorsal',0,6.52,0)
  // Third turbine clear of the rear ramp, between the stabilisers.
  engine(-6.78,5.53,0,8.47,1.17)
  for(const s of sides){
    box('iron',-1.59,2.5,s*2.88,13.98,.26,.21)
    for(let i=0;i<6;i++){
      const x=-8.38+i*2.21
      box('hull',x,3.93,s*2.9,1.98,2.36,.26)
      box('trim',x,4.91,s*3.05,2.02,.12,.11)
      box('shade',x,3.16,s*3.07,1.41,.47,.09)
      for(let j=-1;j<=1;j++)box('steel',x+j*.38,3.16,s*3.13,.12,.32,.05,.21)
    }
    hatch(5.32,3.93,s*2.95,1.68)
    box('pad',7.94,3.48,s*3.1,3.12,2.21,.7)
    turret(8.07,3.22,s*3.78,1.48)
    box('light',10.86,3.9,s*2.37,.38,.27,.58)
    // Multi-layer wing roots, outboard lift turbines and angled tip fins.
    box('panel',-1.79,4.06,s*4.48,6.38,.62,4.06,0,-s*.16)
    box('hull',-.69,4.4,s*4.59,3.19,.23,4.21,0,-s*.16)
    box('trim',1.28,4.11,s*4.74,.25,.67,4.48,0,-s*.16)
    box('mark',-2.69,4.39,s*6.38,5.09,.09,.38)
    box('pad',-2.56,4.86,s*6.51,4.36,1.54,.3,.12,0,-s*.27)
    box('trim',-2.61,5.63,s*6.73,4.54,.13,.35,.12)
    engine(-1.97,3.61,s*4.49,9.32,1.22)
    lift(-3.7,2.36,s*4.56,.87)
    lift(6.78,2.24,s*2.54,.83)
    for(let j=0;j<2;j++){
      const z=s*(5.85+j*.45)
      cyl('iron',-1.6,3.31,z,.2,3.06,true,8)
      hardpoint(json.parts,'missile',-1.6,3.31,z,.74)
      cyl('mark',.05,3.31,z,.21,.36,true,8)
      cyl('light',.26,3.31,z,.13,.11,true,8)
    }
    box('hull',-9.36,4.57,s*2.3,4.65,.44,.79)
    box('shade',-10.35,4.76,s*3.1,2.42,.32,5.32,0,-s*.08)
    box('panel',-9.81,5.56,s*2.35,3.19,2.09,.42,.11,0,-s*.19)
    box('trim',-9.87,6.59,s*2.55,3.22,.2,.49,.11)
    box('mark',-9.8,5.69,s*2.63,.47,1.54,.08,.3)
    gear(-6.32,s*2.67,2.57,1.85)
    gear(7.37,s*2.13,2.39,1.68)
    for(let i=0;i<5;i++)box('black',-5.7+i*.57,5.64,s*1.98,.28,.23,.55)
  }
  return json
}

function ramp(colors,heavy) {
  const [w,h,d]=heavy?[6,.4,5]:[3,.2,2.8]
  const {box,json}=recipe((heavy?'Thunderhawk':'Stormraven')+' ramp',[w,h,d],colors)
  box('iron',-w/2,h*.27,0,w,h*.54,d)
  for(let i=1;i<14;i++)box('steel',-i*w/14,h*.59,0,w/29,h*.28,d*.83)
  for(const s of sides){
    box('hull',-w/2,h*.52,s*d*.46,w,h*.93,d*.08)
    box('trim',-w/2,h*.84,s*d*.393,w,h*.22,d*.037)
  }
  for(let j=-3;j<=3;j++) box('trim',-w*.961,h*.75,d*.119*j,w*.057,h*.26,d*.057)
  return json
}

export function recipes(colors) {
  return {stormraven:raven(colors),stormravenRamp:ramp(colors,false),stormravenWreck:raven(colors,true),
    thunderhawk:hawk(colors),thunderhawkRamp:ramp(colors,true),...strikeRecipes(recipe,colors)}
}

const frames={
  ...wingFrames,
  kestrel:{name:'Stormraven',seats:5,hull:'stormraven',
    info:'Compact assault gunship. Five Marines per lift. Two lifts move a full squad.',
    fx:{lift:[[3.52,.77,1.67],[3.52,.77,-1.67],[-1.1,1.6,2.42],[-1.1,1.6,-2.42]],
      cruise:[[-4.12,2.61,2.35],[-4.12,2.61,-2.35]],smoke:[[-1.6,3.34,2.35],[-1.6,3.34,-2.35]]}},
  heavyLander:{name:'Thunderhawk',seats:10,hull:'thunderhawk',
    info:'Heavy assault gunship. Carries a full ten-Marine squad. Uses a heavy landing pad.',
    fx:{lift:[[6.78,1.94,2.54],[6.78,1.94,-2.54],[-3.7,2.04,4.56],[-3.7,2.04,-4.56]],
      cruise:[[-7.05,3.61,4.49],[-7.05,3.61,-4.49],[-11.45,5.53,0]],
      smoke:[[-2,4.82,4.49],[-2,4.82,-4.49],[-7.5,6.68,0]]}}
}

export function fitGunships(api,colors,fleet){
  const id=k=>api.id+':'+k
  for(const [k,recipe] of Object.entries(recipes(colors))) api.registerRecipe(id(k),fleet?.recipe(k,recipe)||recipe)
  const aircraft=api.getTable('CRAFT')
  const patch=rows=>api.patchTable({table:'CRAFT',patch:rows})
  const rows={},slots={},original={}
  for(const [k,craft] of Object.entries(aircraft)){
    const kind=craft.of||k,frame=frames[kind]
    if(!frame)continue
    const {name,hull,seats,info,fx}=frame
    rows[k]={name:name+(craft.of?' '+k.slice(kind.length):'')}
    if(craft.of)continue
    Object.assign(rows[k],{prop:id(hull),fx,info})
    if(seats!==undefined)Object.assign(rows[k],{ramp:id(hull+'Ramp'),base:{seats}})
    if(kind==='kestrel')rows[k].wreck=id('stormravenWreck')
    original[k]={parts:craft.parts}
    // The simulator adds every fitted slot to the base stats. Ignore the
    // Mule's +6 cabin even on old saves, without editing the saved refit.
    // Paint comes from the campaign. Preserve every other supported slot.
    const {paint,cabin,...parts}=craft.parts
    slots[k]={parts}
  }
  patch(rows)
  // Plain objects merge. Replace the slot dictionaries between synchronous
  // patches so retired keys don't survive the merge. Restore on failure.
  patch(Object.fromEntries(Object.keys(slots).map(k=>[k,{parts:null}])))
  try {patch(slots)} catch(err) {patch(original);throw err}
}

export function gunshipLabels(api,legacyLift) {
  api.define({
    ...(legacyLift ? {'p.vehicles-system.kestrel_lift':'{icon}Vehicle lift'} : {}),
    'p.vehicles-system.the_kestrel_hooks_this_vehicle_whe':'Request a dropship to lift this vehicle from its current position to the garage ({slingSortieFuel} supply).',
    'p.vehicles-system.vehicle_drop_fuel_kestrel_sling':'Vehicle Drop<small>{slingSortieFuel} SUPPLY · Dropship sling</small>',
    'p.motorpool.no_vehicles_aboard_vehicles_near_t':'No vehicles aboard. A dropship can recover a vehicle near the landing zone during extraction.',
    'p.vpick.sub':'Choose a vehicle for delivery · {cost} supply',
    'p.vpick.why_tasked':'Vehicle already inbound',
    'p.vpick.drop_tip':'Choose a vehicle from the garage for delivery to the landing pad by dropship.',
    'n.motorpool.inbound_with':'DROPSHIP INBOUND WITH THE {name} ON THE SLING',
    'n.motorpool.inbound_to_lift':'DROPSHIP INBOUND TO LIFT THE {name} · KEEP THE AREA CLEAR',
    'n.game.why_sling_recovery':'SLING RECOVERY IN PROGRESS · WAIT FOR THE DROPSHIP',
    'pb.save.sling':'Sling recovery in progress. Save once the dropship has the load.',
    'p.craft-damage.flight_mule_sling':'THUNDERHAWK (SLING)',
    'p.craft-damage.mule_sling_ready':'Thunderhawk sling ready (build bar)',
    'p.craft-damage.sling_recovery_tip':'A Thunderhawk lifts the wreck back to the megaship.',
    'n.craft-damage.mule_inbound_sling_recovery_of_the':'THUNDERHAWK INBOUND FOR WRECK RECOVERY',
    'n.craft-damage.mule_cannot_sling_itself':'THE THUNDERHAWK CANNOT LIFT ITSELF',
    'p.views-ship.line_kestrel_loss':'STORMRAVEN {loss|upper}',
    'p.views-ship.line_berthed_out':'STORMRAVEN BERTHED OUT · BAY FREE',
    'p.views-ship.line_kestrel_docked':'STORMRAVEN DOCKED',
    'p.views-ship.line_kestrel_docking':'STORMRAVEN DOCKING',
    'p.views-ship.line_kestrel_undocking':'STORMRAVEN UNDOCKING',
    'p.mrun.fleet':'Stormraven fleet · {n} / {cap}',
    'p.mrun.mfleet':'Thunderhawk fleet · {n} / {cap}',
    'p.mrun.buy_k':'Buy a Stormraven',
    'p.mrun.buy_m':'Buy a Thunderhawk',
    'p.mrun.buy_k_tip':'A five-seat Stormraven for insertions, transfers and supply runs. Delivered in {s} s.',
    'p.mrun.buy_m_tip':'A ten-seat Thunderhawk for full squads and heavy cargo. Delivered in {s} s.',
    'p.mrun.mcap_note':'One Thunderhawk plus one per Hangar Bay or Flight Deck, up to four. Requires a Mule Pad at settled sites.',
    'p.reinf.lz_mule':'The Thunderhawk needs a Mule Pad.',
    'p.craft.sell.no_kestrel':'The first Stormraven cannot be sold.',
    'p.craft-damage.sling_it_out_with_the_mule':'Recover with the Thunderhawk',
    'p.craft-damage.ux_sling_other':'Recover with another Thunderhawk',
    'p.craft-damage.ux_sling':'Recover with the Thunderhawk',
    'p.views-planet.kestrel':'Stormraven',
    'p.director.kestrel_inbound_with_the_dropnauts':'Gunship inbound with Marines to <b>{name}</b>…',
    'p.director.kestrel_inbound_with_the_dropnauts_s':'Gunship inbound to <b>{name}</b>…',
    'p.director.kestrel_returning':'Gunship returning to the megaship…',
    'p.multisite.riding_the_kestrel':'Aboard the gunship',
    'p.pkc.loading_crew':'Gunship crew loading',
    'p.mrun.no_runs':'No Stormraven is out trading',
    'p.mrun.e07_eta_tip':'Gunship lands {t}',
    'p.xfer.sub':'Gunship tasking · cargo {cap} a sortie',
    'p.views-parties-view.out_of_kestrel_range':'Out of gunship range',
    'p.views-planet.td_waits_kestrel':'Waiting for gunship',
    'p.views-planet.td_landing_queued':'Landing cleared · awaiting gunship',
    'p.views-planet.td_landing_queued_tip':'Descent begins when the gunship docks.'
  })
}


