import {recipe} from './gunships.js'
import {glow} from './forge.js'
import {hardpoint} from './hardpoints.js'
import {batteries,vehicleGuns,battery} from './mounted.js'

// Metres, +X forward. Pivots and barrel ends share the simulation's gun data.
const sides=[-1,1]
const lift=.22
export const groundFrames={
  buggy:{name:'Invader ATV',hull:'invader',bbox:[4.6,1.95,2.82],base:'vehBuggy',
    role:'3 seats · Onslaught gatling cannon',weapon:'onslaught',
    mount:['onslaughtMount',-.81,1.83,3.2,.56,2.15]},
  bike:{name:'Outrider',hull:'outrider',bbox:[3.8,1.92,1.36],base:'vehBike',
    role:'2 seats · Twin bolt rifle',weapon:'twinBolts'},
  apc:{name:'Repulsor',hull:'repulsor',bbox:[9.4,3.38,4.84],base:'vehApcHull',
    role:'12 seats · 2 crew + 10 Marines',weapon:'heavyOnslaught',
    mount:['repulsorMount',.58,3.27,2.5,.77,2.95]},
  tank:{name:'Gladiator Lancer',hull:'gladiator',bbox:[8.3,2.78,4.42],base:'vehTankHull',
    role:'3 crew · Lancer laser destroyer',weapon:'laserDestroyer',
    mount:['lancerMount',-.39,2.67,1.2,.76,6.34]}
}

function markings(r,mark,x,y,z,size){
  // Use the actual shoulder stencil whenever the scheme has one.
  const {box,json}=r
  const glyph=mark?.[0]||[[0,0,.023,.126,0],[-.035,.023,.074,.023,-.35],[.035,.023,.074,.023,.35],
    [-.026,-.003,.048,.014,-.35],[.026,-.003,.048,.014,.35]]
  if(mark)json.tiles.mark={...json.tiles.mark,color:mark[1]}
  for(const s of sides)for(const [dx,dy,w,h,a] of glyph)
    box('mark',x+dx*size,y+dy*size,s*z,w*size,h*size,.025,a)
}

function wheels(r,x,z,radius,depth){
  const {box,json}=r
  const axle=(tile,offset,rad,width)=>json.parts.push({op:'cyl',tile,x,y:radius,z:offset,
    r:rad,h:width,rx:Math.PI/2,seg:16,center:true})
  axle('black',z,radius-.045,depth)
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    box('iron',x+Math.cos(a)*(radius-.045),radius+Math.sin(a)*(radius-.045),z,
      .09,radius*.29,depth*1.03,a)
  }
  for(const s of z?[Math.sign(z)]:sides){
    const face=z+s*depth/2
    axle('steel',face,radius*.65,.044)
    axle('black',face+s*.028,radius*.53,.05)
    axle('pad',face+s*.06,radius*.39,.052)
    axle('trim',face+s*.09,radius*.19,.06)
  }
}

function lightVehicle(frame,colors,mark){
  const r=recipe(frame.name,frame.bbox,colors),{box,cyl,json}=r
  const bike=frame===groundFrames.bike
  if(bike){
    for(const x of [-1.23,1.23])wheels(r,x,0,.67,.64)
    box('iron',0,.78,0,1.38,.71,.88)
    box('panel',-.13,1.1,0,1.29,.73,1)
    box('black',-.59,1.43,0,1.31,.23,.73)
    box('panel',-1.36,1.4,0,1.04,.38,1,-.14)
    box('trim',-1.64,1.48,0,.09,.46,1.04,-.14)
    box('hull',1.23,1.38,0,1.11,.34,.95,-.1)
    box('panel',.7,1.57,0,.92,.56,1.01,-.26)
    box('trim',1.18,1.68,0,.09,.33,.9,-.26)
    box('glint',1.23,1.68,0,.09,.19,.65,-.26)
    for(const s of sides){
      box('steel',.92,1.1,s*.39,.14,1.34,.14,.56)
      box('iron',-.78,.66,s*.41,1.06,.19,.18)
      box('pad',-.08,1,s*.51,.86,.65,.14,.06)
      box('iron',.13,1.7,s*.34,.17,.12,.56)
      box('black',.07,1.7,s*.55,.3,.11,.13)
      hardpoint(json.parts,'bike',0,1.4,s*.56)
      cyl('steel',-1.01,1.06,s*.52,.13,1.38,true)
      cyl('black',-1.69,1.06,s*.52,.15,.24,true)
      box('iron',-.07,.55,s*.52,.8,.09,.3)
    }
    markings(r,mark,-.065,1,.591,3.65)
  }else{
    for(const s of sides)for(const x of [-1.53,1.53])wheels(r,x,s*.945,.72,.69)
    box('iron',0,.79,0,4.22,.52,1.63)
    box('shade',-.1,1.14,0,3.89,.34,1.89)
    box('panel',-1.1,1.51,0,2.03,.64,1.82)
    box('hull',1.53,1.39,0,1.28,.49,1.85,-.24)
    box('black',2.12,1.11,0,.17,.47,.89,-.24)
    for(let i=-2;i<=2;i++)box('steel',2.22,1.1,i*.16,.06,.41,.05,-.24)
    box('iron',2.19,.84,0,.22,.19,2.14)
    for(const s of sides){
      box('black',1.76,1.44,s*.56,.53,.18,.2)
      cyl('steel',2.08,1.44,s*.56,.069,.29,true)
      cyl('black',2.2,1.44,s*.56,.083,.11,true)
    }
    box('black',.4,1.36,0,.85,.23,.86)
    box('iron',.03,1.57,0,.2,.65,.84,.09)
    box('glass',.92,1.67,0,.11,.51,1.33,.38)
    box('iron',.83,1.91,0,.17,.08,1.57)
    for(const s of sides){
      for(const x of [-1.53,1.53]){
        box('hull',x,1.54,s*1.032,1.34,.21,.73)
        box('trim',x,1.54,s*1.37,1.35,.22,.057)
      }
      box('panel',0,1.06,s*.986,1.54,.91,.26)
      box('pad',0,1.1,s*1.13,.87,.73,.08)
      box('iron',0,.61,s*1.06,1.61,.12,.42)
      box('black',.92,1.67,s*.72,.13,.54,.12,.38)
      box('glint',2.15,1.29,s*.68,.15,.17,.3,-.25)
      box('light',-2.13,1.36,s*.69,.09,.15,.31)
      for(let i=0;i<4;i++)box('black',-1.61+i*.21,1.742,s*.933,.1,.13,.05,.22)
    }
    markings(r,mark,0,1.1,1.182,4.45)
  }
  return json
}

function gravHull(frame,colors,mark){
  const r=recipe(frame.name,frame.bbox,colors),{box,cyl,json}=r
  const carrier=frame===groundFrames.apc
  const [length,,width]=frame.bbox,L=length/2,W=width/2,H=frame.mount[2]
  // Broad troop compartment on the Repulsor, stepped engine deck on the Lancer.
  box('black',0,.67,0,length-1.01,.82,width-1.31)
  box('shade',-.15,1.23,0,length-.76,1.24,width-.93)
  box('panel',-.59,(1.35+H)/2,0,length-1.65,H-1.35,width-1.54)
  box('hull',L-1.24,(1.49+H)/2,0,1.62,H-1.89,width-1.6,-.51)
  box('pad',L-1.1,H-.48,0,1.82,.27,width-1.46,-.52)
  box('trim',L-.35,H-.94,0,.14,.21,width-1.39,-.52)
  box('iron',L-.18,1.23,0,.34,.38,width-.68)
  box('pad',L-.28,1.72,0,.19,.63,width-1.31,-.25)
  box('steel',-L+.13,1.59,0,.24,2.18,2.34)
  box('iron',-L+.06,1.58,0,.12,1.94,2.07)
  for(let i=0;i<7;i++)box('steel',-L+.025,.85+i*.24,0,.05,.09,1.95)
  for(const s of sides){
    box('iron',-.04,1.15,s*(W-.6),length-.6,1.05,.85)
    box('panel',-.12,1.97,s*(W-.69),length-.81,.96,1.01)
    box('hull',L-.65,1.87,s*(W-.67),.9,.9,1.08,-.39)
    box('black',L-.28,2.08,s*(W-.69),.28,.45,.79,-.39)
    box('glint',L-.14,2.11,s*(W-.68),.09,.19,.56,-.39)
    box('light',-L+.235,2.04,s*(W-.78),.06,.24,.49)
    box('trim',-.15,2.34,s*(W-.17),length-1.05,.105,.065)
    box('shade',-L+1.43,H-.24,s*(W-1.18),2.2,.65,.98)
    box('black',-L+1.46,H+.087,s*(W-1.18),1.94,.06,.89)
    for(let i=0;i<8;i++)box('steel',-L+.67+i*.224,H+.136,s*(W-1.18),.083,.07,.81,-.25)
    for(let i=0;i<3;i++){
      const x=-L+.7+i*.52
      box('black',x,1.97,s*(W-.147),.38,.49,.079,-.17)
      for(let j=0;j<3;j++)box('steel',x,1.82+j*.145,s*(W-.092),.29,.045,.048)
    }
    const hatch=carrier?-.96:-.34
    box('iron',hatch,1.98,s*(W-.15),1.84,1.84,.2)
    box('pad',hatch,2,s*(W-.078),1.64,1.65,.13)
    box('trim',hatch,2.73,s*(W-.053),1.61,.1,.1)
    for(const x of [-.61,.61])box('steel',hatch+x,1.34,s*(W-.037),.31,.18,.065)
    box('iron',L-2.04,2.04,s*(W-.14),1.21,.44,.16)
    box('glass',L-2.04,2.08,s*(W-.04),.98,.19,.074)
    for(const j of [-1,1])box('trim',L-2.04+j*.33,2.08,s*(W-.03),.07,.35,.06)
    // Separate slatted grav shoes with exposed metal ribs, no track run.
    const count=carrier?7:6,pitch=length/count
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*pitch,z=s*(W-.46)
      const angle=i===0?-.33:i===count-1?.33:0
      const y=angle?.69:.48
      box('black',x,y,z,pitch*.84,.66,.75,angle)
      box('iron',x,y-.06,z,pitch*.86,.33,.91,angle)
      box('shade',x,y+.33,z,pitch*.88,.19,.86,angle)
      for(let j=-1;j<=1;j++)box('steel',x,y+j*.173,s*(W-.031),pitch*.74,.061,.06,angle)
    }
  }
  const hatch=carrier?-.96:-.34
  markings(r,mark,hatch,2.07,W-.006,8.28)
  cyl('iron',frame.mount[1],H,0,1.12,.17)
  box('iron',L-2.06,H-.09,0,.46,.32,1.42)
  for(const s of [-1,0,1])box('glass',L-1.82,H-.06,s*.43,.035,.19,.33)
  for(const s of sides)box('trim',L-1.1,H-.35,s*.88,1.78,.04,.15,-.52)
  return json
}

function turret(frame,colors,option){
  const [, , , ,h,end]=frame.mount
  const light=frame===groundFrames.buggy,laser=frame===groundFrames.tank
  const bbox=light?[2.98,1.14,1.54]:laser?[8.1,1.67,3.16]:[4.71,1.67,3.16]
  const {box,cyl,json}=recipe(option||frame.role,bbox,colors)
  const k=light?.49:1
  cyl('black',0,.12,0,1.07*k,.24)
  box('hull',-.29*k,h,0,2.79*k,1.03*k,2.14*k)
  box('panel',-.35*k,h+.5*k,0,2.48*k,.13*k,1.9*k)
  cyl('iron',-.67*k,h+.59*k,0,.58*k,.11*k)
  cyl('pad',-.67*k,h+.66*k,0,.5*k,.13*k)
  for(const s of sides){
    box('pad',-.22*k,h,s*1.12*k,2.26*k,.86*k,.55*k,0,s*.125)
    box('trim',-.22*k,h+.31*k,s*1.398*k,2.24*k,.09*k,.06*k,0,s*.125)
    box('black',.84*k,h,s*.93*k,.35*k,.46*k,.64*k)
    box(s<0?'light':'glint',1.03*k,h,s*.93*k,.07*k,.25*k,.43*k)
  }
  if(!light){
    box('iron',.25,h+.66,-.67,.74,.38,.46)
    box('light',.63,h+.68,-.67,.06,.17,.3)
    box('black',-1.66,h,0,.21,.78,1.84)
    for(const s of sides)for(let i=0;i<3;i++)cyl('steel',-1.11,h+.12-i*.21,s*1.33,.116,.73,true)
  }
  cyl('iron',k,h,0,.52*k,.83*k,true)
  if(['meltaMount','talonMount','twinLasMount'].includes(option)){
    const melta=option==='meltaMount',dist=melta?.175:.285,r=melta?.14:.205
    const start=k*1.27
    for(const side of sides){
      const z=side*dist
      cyl('black',(start+end)/2,h,z,r,end-start,true,12)
      for(let j=0;j<4;j++){
        const x=start+(j+.5)*(end-start)*.19
        cyl(melta?'trim':'steel',x,h,z,r*1.18,.135,true)
        if(melta)cyl('jet',x+.083,h,z,r*1.03,.034,true)
      }
      box('panel',start+.25,h+r,z,.73,.13,r*1.78)
      cyl('steel',end-.2,h,z,r*1.21,.34,true,12)
      cyl('black',end-.04,h,z,r,.077,true)
      cyl(melta?'jet':'light',end-.01,h,z,r*.64,.02,true,10)
    }
  }else if(laser){
    cyl('steel',3.72,h,0,.216,4.9,true,12)
    for(const x of [1.83,2.94,4.05]){
      cyl('black',x,h,0,.34,.96,true)
      cyl('trim',x+.38,h,0,.346,.12,true)
      box('panel',x,h+.31,0,.93,.16,.42)
      for(const s of sides)box('glint',x,h,s*.34,.57,.063,.034)
    }
    box('iron',end-.51,h,0,.97,.69,.72)
    box('black',end-.04,h,0,.08,.49,.52)
    cyl('glint',end-.024,h,0,.163,.052,true)
    for(const s of sides)for(let i=0;i<3;i++)box('steel',end-.79+i*.23,h,s*.372,.12,.48,.04,.21)
    for(const s of sides){
      const frag=option==='fragMount'
      box('iron',1.12,h+.06,s*.94,.71,.44,.58)
      for(const dz of sides){
        cyl('steel',1.54,h+.06,s*.94+dz*.136,frag?.132:.076,.51,true)
        cyl('black',1.81,h+.06,s*.94+dz*.136,frag?.111:.086,.16,true)
      }
    }
  }else{
    const radius=light?.19:.266,start=k*1.34
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      cyl('steel',(start+end)/2,h+Math.cos(a)*radius,Math.sin(a)*radius,.42*radius,end-start,true,8)
    }
    for(const x of [start+.14,end-.32])cyl('black',x,h,0,radius*1.56,.24,true,12)
    cyl('trim',end-.29,h,0,radius*1.58,.065,true)
  }
  if(frame===groundFrames.apc){
    for(const s of sides){
      const las=option==='cannonMount'||option==='twinLasMount'
      const z=s*.91
      box('iron',1.13,h,z,.65,.37,.48)
      cyl('steel',1.66,h,z,las?.137:.09,las?1.15:.72,true)
      cyl('black',las?2.2:1.98,h,z,.142,.18,true)
      if(las)cyl('light',2.297,h,z,.094,.016,true)
    }
  }
  return json
}

export function groundRecipes(colors,mark){
  const props={}
  for(const f of Object.values(groundFrames)){
    props[f.hull]=f.base.endsWith('Hull')?gravHull(f,colors,mark):lightVehicle(f,colors,mark)
    if(f.mount)props[f.mount[0]]=turret(f,colors)
  }
  for(const [kind,items] of Object.entries(batteries))for(const b of items.slice(1)){
    const key=b[4]
    props[key]=turret(groundFrames[kind],colors,key)
  }
  return props
}

export function fitGround(api,colors,mark,mounts,fleet){
  const id=key=>api.id+':'+key
  for(const [key,model] of Object.entries(groundRecipes(colors,mark))){
    if(mounts?.[key])model.parts=mounts[key]
    api.registerRecipe(id(key),fleet?.recipe(key,model)||model)
  }
  const w=api.getTable('WEAPONS')
  const guns=Object.fromEntries(Object.entries(vehicleGuns(w)).map(([k,{name,...stats}])=>[id(k),stats]))
  api.patchTable({table:'WEAPONS',add:guns})
  const patch={}
  for(const [key,f] of Object.entries(groundFrames)){
    const row=patch[key]={name:f.name,prop:id(f.hull),bbox:f.bbox,info:f.role,weapon:id(f.weapon)}
    const second=batteries[key][0][1]
    if(second)row.weapon2=id(second)
    if(f.mount){
      const [prop,x,y,traverse,h,barrel]=f.mount
      row.turret={prop:id(prop),x,y,traverse}
      row.gun={fwd:x,h:y+h,barrel}
    }
  }
  patch.buggy.pintle=false
  patch.bike.seats=['pilot','passenger']
  patch.bike.gun={fwd:0,h:1.4,barrel:1.78}
  patch.apc.seats=['driver','gunner',...Array(10).fill('passenger')]
  for(const key of ['apc','tank'])patch[key].gun.h+=lift
  api.patchTable({table:'VEHICLES',patch})
}

export function garageName(name,kind){
  const f=groundFrames[kind]
  const stock={buggy:/^(Runabout|Buggy)/i,bike:/^Scout Bike/i,apc:/^APC/i,tank:/^Tank/i}
  if(!f||!name)return name
  const match=name.match(stock[kind])
  if(!match)return name
  const suffix=name.slice(match[0].length)
  return /^(| (?:\d+|[A-Z]-\d+))$/.test(suffix)?f.name+suffix:name
}

// One depth-tested draw per hull. The angled end shoes sit slightly
// higher than the centre row. Anchor light below each shoe, never on a door.
const emitters=new Map()
export function gravLight(T,kind,hull){
  if(!T?.ac||!hull?.add||(kind!=='apc'&&kind!=='tank'))return
  if(hull.children.some(c=>c.name==='Ironwake • grav plates'))return
  if(!emitters.has(kind)){
    const [length,,width]=groundFrames[kind].bbox
    const count=kind==='apc'?7:6,pitch=length/count,lines=[]
    for(const sign of sides)for(let j=0;j<count;j++){
      const a=j===0?-.33:j===count-1?.33:0
      const x=(j-(count-1)/2)*pitch+.336*Math.sin(a)
      const z=sign*(width/2-.12),y=a?.215:.002
      const dx=pitch*.31*Math.cos(a),dy=pitch*.31*Math.sin(a)
      lines.push([x,y,z,dx,dy,0,.29,.64],[x,y-.08,z,dx,dy,0,.78,.16])
    }
    emitters.set(kind,glow(T,lines,0x419dff,false,false))
  }
  const light=emitters.get(kind)()
  light.name='Ironwake • grav plates'
  hull.add(light)
}

export function groundSystem(api,boot,T){
  // The standard livery pass paints over the hand-authored door stencils and
  // adds an aerial to every hull. Our recipes already carry the campaign paint.
  // Only skip that pass for these models. Keep the livery on the saved unit.
  const proto=boot?.D7?.prototype,put=proto?.putProp
  if(put){
    const props=new Set(Object.values(groundFrames).flatMap(f=>[f.hull,f.mount?.[0]])
      .filter(Boolean).map(key=>api.id+':'+key))
    proto.putProp=function(key,...args){
      // The biome renderer reads hover from the spawned vehicle's private
      // definition. These fields aren't part of the patchable VEHICLES table.
      if(this.def && (this.kind==='apc'||this.kind==='tank') &&
          key===api.id+':'+groundFrames[this.kind].hull && this.def!==boot.gp?.[this.kind]){
        this.def.drive='hover'
        this.def.hover=lift
      }
      const self=this.side==='friendly'&&props.has(key)?Object.create(this,{livery:{value:null}}):this
      const mount=battery(api.id,this.kind,this.kit?.weapon)?.[4]
      if(self!==this&&key===this.turretDef?.prop&&mount)key=api.id+':'+mount
      const mesh=put.call(self,key,...args)
      if(key===api.id+':'+groundFrames[this.kind]?.hull)gravLight(T,this.kind,mesh)
      return mesh
    }
  }
  // Preserve the native ids, upgrades and player names. Returned stock vehicles
  // may carry explicit pre-mod model ids that override the new chassis table.
  function garage(c){
    for(const rec of c?.ship?.garage||[]){
      const f=groundFrames[rec.kind]
      if(!f||rec.model||rec.arch)continue
      rec.name=garageName(rec.name,rec.kind)
      if(rec.prop===f.base){
        delete rec.prop
        delete rec.turret
      }
    }
  }
  function restore(g){
    garage(g.campaign)
    for(const v of g.vehicles||[]){
      const f=groundFrames[v.kind],d=boot?.gp[v.kind]
      if(!f||d?.prop!==api.id+':'+f.hull||v.side!=='friendly'||v.dead||v.def.model||v.prop!==f.base)continue
      const refit=v.def.fitW
      Object.assign(v.def,{...d,...refit?{weapon:refit}:{}})
      v.name=garageName(v.name,v.kind)
      v.prop=d.prop
      v.turretDef=d.turret
      v.bbox=d.bbox
      v.len=d.bbox[0]
      v.width=d.bbox[2]
      v.r=v.width/2+.35
      v.weaponKey=v.def.weapon
      v.reach()
      v.burstLeft=v.w.burst
      boot.a0u.assignSeats(v)
      boot.a0u.repaintHull(v)
    }
  }
  return {name:'motorPool',campaignLoaded:garage,campaignUpdate:garage,init:restore,siteLoaded:restore}
}
