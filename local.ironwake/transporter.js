import {recipe} from './gunships.js'

export const carrier={name:'Thunderhawk Transporter',hull:'thunderhawkTransporter',bbox:[27,7.8,20]}
const sides=[-1,1]
const isHawk=id=>/^heavyLander(?:[234])?$/.test(id)

// Same cockpit, armour and motors as the gunship family. The ventral bay
// is open from end to end, with four turbines on two swept wing roots.
export function transportModel(colors,mark){
  const {box,cyl,engine,canopy,turret,gear,lift,json}=recipe(carrier.name,carrier.bbox,colors)
  box('iron',-.18,3.18,0,22.66,.93,4.14)
  box('shade',-.32,4.35,0,23.45,1.57,4.57)
  box('panel',-.06,5.02,0,22.9,.86,4.86)
  box('pad',-.08,5.49,0,13.37,.3,2.58)
  for(let i=-2;i<=2;i++){
    box('iron',2.5*i,5.69,0,1.91,.14,1.86)
    for(let j=-2;j<=2;j++)box('steel',2.5*i+.34*j,5.78,0,.13,.09,1.71,.1)
  }
  // Armoured forward cabin and winch housing aft of the load rails.
  box('panel',10.13,3.55,0,5.78,4.15,5.83)
  box('hull',12.7,3.33,0,1.3,3.25,5.31,-.08)
  box('pad',12.96,2.48,0,.71,1.02,5.58,-.19)
  box('iron',13.32,3.61,0,.23,1.4,3.39)
  for(let i=-3;i<=3;i++)box('steel',13.46,3.61,i*.44,.074,1.21,.27)
  canopy(9.88,5.99,1.94)
  box('panel',-10.17,3.34,0,5.72,3.89,5.58)
  box('shade',-13.12,3.47,0,.63,2.61,4.63)
  for(const s of sides){
    const z=n=>n*s
    box('hull',-1.23,4.72,z(5.41),6.46,.91,7.42,0,-s*.22)
    box('panel',-.29,5.14,z(5.09),4.72,.37,6.48,0,-s*.22)
    box('trim',1.96,4.78,z(5.52),.28,1.03,7.44,0,-s*.22)
    box('pad',-1.63,4.71,z(9.47),3.78,1.17,.5,.12,0,-s*.27)
    box('mark',-1.11,4.83,z(9.71),.51,1.21,.1,.12,0,-s*.27)
    for(const [x,d,len,r] of [[-.56,4.6,11.26,1.51],[-2.17,7.92,9.42,1.32]]){
      engine(x,4.37,z(d),len,r)
      lift(x-1.66,3.08,z(d),.91)
      box('hull',x,5.69,z(d),len*.56,.49,1.29)
      box('trim',x+len*.16,5.96,z(d),.39,.075,1.16)
      box('mark',x-len*.12,5.96,z(d),.74,.075,.79)
    }
    turret(2.24,2.51,z(6.45),1.09)
    box('iron',1.25,3.78,z(6.43),2.86,1.41,.67)
    box('trim',2.24,3.26,z(6.45),1.39,.14,1.17)
    box('light',-1.37,4.79,z(9.77),.22,.22,.09)
    // Clamp carriages run on the two longitudinal rails.
    box('steel',0,2.97,z(2.21),14.95,.53,.45)
    for(const d of [-5.8,-3,3,5.8]){
      box('panel',d,3.97,z(2.43),1.6,2.48,.39)
      box('trim',d,4.91,z(2.64),1.58,.23,.13)
      box('black',d,3.7,z(2.64),.64,.57,.09)
      box('light',d,3.7,z(2.7),.42,.25,.07)
    }
    // Recessed crew door, inset porthole and footholds beside the insignia.
    box('black',8.7,3.36,z(2.94),1.85,2.96,.1)
    box('panel',8.7,3.38,z(3.01),1.62,2.77,.12)
    box('iron',8.7,4.04,z(3.1),1.28,.77,.11)
    box('glass',8.7,4.04,z(3.19),1.05,.54,.09)
    box('glint',8.7,4.21,z(3.25),.98,.06,.04)
    box('steel',8.12,3.34,z(3.12),.18,.44,.17)
    for(let j=0;j<3;j++)box('steel',8.73,2.16+.34*j,z(3.12),.91,.086,.17)
    for(const x of [10.22,12.38])for(const y of [2.81,4.64])
      box('steel',x,y,z(3.12),.12,.12,.1)
    for(let i=0;i<4;i++)box('iron',10.47+.53*i,2.09,z(2.94),.33,.4,.11,-.36)
    box('pad',11.3,3.87,z(2.96),2.48,2.55,.26)
    box('trim',11.3,4.96,z(3.12),2.49,.18,.1)
    const glyph=mark?.[0]||[[0,0,.022,.13,0],[-.034,.02,.067,.023,-.34],[.034,.02,.067,.023,.34]]
    if(mark)json.tiles.mark={...json.tiles.mark,color:mark[1]}
    for(const [dx,dy,w,h,a] of glyph)box('mark',11.3+dx*12,3.84+dy*12,z(3.11),w*12,h*12,.037,a)
    box('light',13.41,3.98,z(2.18),.09,.28,.47)
    box('iron',-10.9,4.72,z(3.68),3.63,.42,5.95,0,-s*.22)
    box('hull',-10.22,5.91,z(2.51),4.24,3.16,.46,.12,0,-s*.24)
    box('trim',-10.36,7.38,z(2.89),4.22,.23,.55,.12)
    box('mark',-11.17,6.17,z(2.92),.78,2.43,.12,.38,0,-s*.24)
    box('pad',-10.21,3.51,z(2.81),3.94,2.48,.29)
    box('panel',-10.9,4.96,z(4.86),3.39,.17,2.9,0,-s*.22)
    box('trim',-10.91,4.75,z(6.63),3.6,.47,.15,0,-s*.22)
    for(let i=-1;i<=1;i++)box('shade',-10.62+i*.51,5.08,z(4.92),.27,.11,1.84,0,-s*.22)
    for(let j=-2;j<=2;j++)box('steel',-10.17+j*.61,3.51,z(3),.27,1.57,.17,-.31)
    for(const x of [10.51,-10.19]){
      gear(x,z(2.23),1.96,1.78)
      lift(x-1.73,1.61,z(1.75),.81)
    }
    cyl('iron',-13.16,3.41,z(1.27),.81,.52,true,12)
    cyl('black',-13.46,3.41,z(1.27),.64,.08,true,12)
  }
  return json
}

// Include unfamiliar chassis by their actual footprint. The two Marine
// grav tanks always qualify, as do trucks, walkers and similarly large hulls.
export function heavyVehicle(record,def){
  if(!record)return false
  if(record.kind==='tank'||record.kind==='apc')return true
  const [length,height,width]=record.bbox||record.def?.bbox||def?.bbox||[]
  return length>=6||width>=3||height>=4
}

// The native sling hangs a vehicle by its origin. Measure the complete mesh,
// including the gun, in the sling's axes (+Z forward). Keep the load at 1:1.
// A long load has to clear the feet as well as the open bay.
export function rigFor(bounds){
  const {min,max}=bounds
  const width=max.x-min.x,length=max.z-min.z
  const oversize=Math.max(Math.abs(min.z),Math.abs(max.z))>6.8||width>7
  const depth=Math.max(4.5,max.y+(oversize?.85:-1.3))
  return {width,length,depth,oversize,
    pitch:Math.min(4.5,length*.24),span:Math.max(Math.abs(min.x),Math.abs(max.x))+.22,
    grip:Math.max(.48,(max.y-min.y)*.34)+min.y-depth}
}

function clampFrame(ship,T,colors){
  const group=new ship.g.constructor(),geo=new T.B(1,1,1)
  group.name='Thunderhawk magnetic clamps'
  const paints=[colors[0],colors[2],'#313e47','#83929a',colors[3],'#e9ae42','#16191b'].map(color=>
    new T.K({color,roughness:.57,metalness:.35}))
  const parts=[]
  function plate(mat,w,h,d){
    const mesh=new T.v(geo,paints[mat])
    mesh.scale.set(w,h,d)
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
    return mesh
  }
  for(const end of sides){
    const rail=plate(2,1,.39,.93)
    const arms=sides.map(side=>({
      side,cap:plate(0,1.04,.89,1.33),cuff:plate(1,1.09,.17,1.39),
      piston:plate(3,.48,1,.59),shroud:plate(0,.71,1,.94),band:plate(1,.76,.18,1.01),
      shoe:plate(2,.52,1.23,1.56),lamp:plate(4,.12,.17,.76),
      face:plate(6,.1,.48,1.47),stripes:[-1,0,1].map(()=>plate(5,.12,.43,.22))
    }))
    parts.push({end,rail,arms})
  }
  ship.g.add(group)
  return {
    place({pitch,span,grip}){
      for(const {end,rail,arms} of parts){
        const z=end*pitch,run=2.84-grip
        rail.scale.x=span*2+.52
        rail.position.set(0,2.84,z)
        for(const a of arms){
          const x=a.side*span
          a.cap.position.set(x,2.81,z)
          a.cuff.position.set(x,2.58,z)
          a.piston.position.set(x,2.84-run*.5,z)
          a.piston.scale.y=run
          a.shroud.position.set(x,2.84-run*.25,z)
          a.shroud.scale.y=run*.53
          a.band.position.set(x,2.84-run*.5,z)
          a.shoe.position.set(x,grip,z)
          a.lamp.position.set(x+a.side*.26,grip+.22,z)
          a.face.position.set(x+a.side*.25,grip-.24,z)
          a.stripes.forEach((m,i)=>{
            m.position.set(x+a.side*.26,grip-.24,z+(i-1)*.45)
            m.rotation.x=.49
          })
        }
      }
    },
    dispose(){
      group.removeFromParent()
      geo.dispose()
      for(const mat of paints)mat.dispose()
    }
  }
}

const stowed={pitch:3.3,span:2.62,grip:1.04}

// The stock sling spawns everything at one pad edge, including successive
// deliveries. Search the vehicle nav grid in a fixed order so consecutive
// tanks have room to drive away. Keep the native spawn if the LZ is packed.
function landingSpot(g,boot,def){
  if(!def?.bbox||!g.nav||!g.L?.pad)return
  const {x,z,r}=g.L.pad,grid=boot.s_(g.nav),travel=boot.Ek(def,'friendly')
  const [length,,width]=def.bbox,reach=Math.hypot(length,width)/2
  for(const offset of [0,7,14])for(let i=0;i<16;i++){
    const a=Math.PI*(i-6)/8,d=(r||4)+reach+offset
    const tile=grid.nearest(x+d*Math.cos(a),z+d*Math.sin(a),width/2+.35,travel,3)
    if(!tile)continue
    const px=g.nav.minX+tile[0]+.5,pz=g.nav.minZ+tile[1]+.5
    if(Math.hypot(px-x,pz-z)<reach+(r||4)-1)continue
    if(g.units.some(u=>!u.dead&&!u.removed&&u.pos&&
      Math.hypot(u.pos.x-px,u.pos.z-pz)<reach+(u.isVehicle?Math.hypot(u.len,u.width)/2+1:1)))continue
    return {x:px,z:pz}
  }
}
export function transporter(api,boot,T,fleet){
  if(!boot?.a0Y||!boot.wv||!boot.SB||!T)return null
  const prop=api.id+':'+carrier.hull,pool=boot.a0Y
  const isHeavy=v=>heavyVehicle(v,v?.kind==='arch'?pool.entryDef(v):boot.gp[v?.kind])
  const model={prop,bbox:carrier.bbox}
  let colors,active
  function fit(palette,mark){
    colors=palette
    const hull=transportModel(colors,mark)
    api.registerRecipe(prop,fleet?.recipe(carrier.hull,hull)||hull)
  }
  function finish(){
    if(!active)return
    const {ship,frame,hang,cables}=active
    active=null
    ship.hang=hang
    if(ship.cables)ship.cables.visible=cables
    frame.dispose()
    if(ship.spec?.hullProp===prop)ship.outfit()
  }
  function dispatch(g,kind){
    if(kind!=='sling'||!colors||!isHawk(boot.SB(g.campaign)))return
    const ship=g.ship,mission=ship?.mission
    const record=mission?.lift||pool.slingInbound()
    if(!mission||!isHeavy(record))return
    if(active?.mission===mission)return
    finish()
    const spec={...ship.spec,hullProp:prop,bbox:model.bbox,ramp:null,rampProp:null,parts:[],
      gear:null,lift:0,mounts:{},paint:null,paintKey:null}
    ship.outfit(spec)
    const frame=clampFrame(ship,T,colors)
    frame.place(stowed)
    const hang=ship.hang
    const current=active={ship,mission,frame,hang,cables:ship.cables?.visible??true,spec}
    // Pickup normally targets the equipment rack well above the load. Come
    // down to the clamp contact height before the stock winch takes over.
    if(mission.lift&&mission.path?.[1]){
      const mesh=mission.lift.mesh.clone()
      mesh.position.set(0,0,0)
      mesh.rotation.set(0,0,0)
      // The path controller advances within 1.5 m of each waypoint.
      mission.path[1].y=rigFor(new T.r().setFromObject(mesh,true)).depth-1
    }else if(!mission.lift){
      const spot=landingSpot(g,boot,pool.entryDef(record))
      if(spot){
        mission.lz=spot
        current.drop={spot,record,prior:new Set(g.vehicles)}
      }
    }
    ship.hang=function(payload,depth){
      if(active!==current||ship.mission!==mission)return hang.call(this,payload,depth)
      const copy=payload.clone()
      copy.position.set(0,0,0)
      copy.rotation.set(0,0,0)
      const rig=rigFor(new T.r().setFromObject(copy,true))
      const result=hang.call(this,payload,rig.depth)
      if(this.cables)this.cables.visible=false
      current.rig=rig
      frame.place(rig)
      return result
    }
    g.alert?.(carrier.name+' · '+(mission.lift?'Recovering ':'Delivering ')+record.name,'info',4)
  }
  function update(g){
    const ship=g.ship
    if(active&&(active.ship!==ship||ship.mission!==active.mission||ship.state==='away'||
        ship.state==='wrecked'||ship.wrecked)){
      finish()
    }
    if(!active)return
    if(ship.spec?.hullProp!==prop)ship.outfit(active.spec)
    if(active.rig&&!ship.payload){
      const drop=active.drop
      if(drop&&!active.mission.cancelled&&ship.state==='descend'&&!pool.slingInbound()){
        const {spot,record,prior}=drop
        const v=g.vehicles.find(u=>!prior.has(u)&&u.kind===record.kind&&u.name===record.name)
        if(v){
          v.pos.set(spot.x,0,spot.z)
          v.sync()
          // The rig just cleared the vehicle. Leave from the hover instead
          // of touching down on the roof as a troop insertion would.
          ship.state='ascend'
          ship.t=0
        }
      }
      active.frame.place(stowed)
      active.rig=null
    }
  }
  api.on('kestrelDispatch',dispatch)
  api.registerSystem({name:'transporter',update,
    init(){boot.k([prop]).catch(err=>api.warn('Transporter preview: '+err.message))},
    siteLoaded(g){if(active&&active.ship!==g.ship)finish()},
    aboard:finish
  })

  // Route explicit orders through Air Ops with the heavy sling requirement.
  // It checks pilots, availability and costs and owns the queue, disembark,
  // garage transfer and save restrictions. There is no second cargo ledger.
  function cost(c){
    // Stock HUD prices the primary dropship, which can be a Stormraven.
    const id=boot.a0t.MULE_IDS.find(k=>c.ship.craft?.fleet?.[k]?.owned&&!c.ship.craft.fleet[k].wreck)
    const {fuel,sling=1}=boot.BX(c,id||'heavyLander')
    return fuel+Math.max(1,Math.round(fuel*sling))
  }
  function why(g,action,record){
    const c=g?.campaign
    if(!c?.ship||!g.site||!g.L?.pad)return 'Select an active landing zone'
    if(!record||!isHeavy(record))return 'Heavy vehicle required'
    if(!boot.a0t.MULE_IDS.some(id=>c.ship.craft?.fleet?.[id]?.owned))return 'Requires a Thunderhawk'
    if(action==='lift')return pool.liftRefusal(g,record)||(c.ship.supply<cost(c)?'Insufficient supply':null)
    if(pool.slingInbound()===record||[...c.air?.queue||[],...c.air?.tasks||[]].some(m=>m.veh===record.id))
      return 'Already dispatched'
    if(record.hp<=0)return 'Repair this vehicle first'
    if(c.ship.supply<cost(c))return 'Insufficient supply'
    return null
  }
  const order=api.registerOrder('heavyTransport',(g,action,id)=>{
    if(!['lift','drop'].includes(action))return 'Unknown order'
    const c=g.campaign
    const record=(action==='lift'?g.vehicles:c.ship.garage)?.find(v=>v.id===id)
    const block=why(g,action,record)
    if(block)return block
    const run=boot.wv(g,'sling',g.site,{sling:2,[action==='lift'?'lift':'veh']:id})
    if(!run)return 'Transport unavailable. Check Air Ops.'
    if(action==='drop'&&c.ship.slingNext===id)pool.setSlingNext(c,null)
    return null
  })
  function request(g,action,id){
    const err=order(g,action,id)
    if(err)g.alert?.(err,'warn',4)
    return err
  }

  const bound=new WeakSet()
  function pickup(g,unit,button){
    if(!button)return
    if(!isHeavy(unit)||!boot.a0t.MULE_IDS.some(id=>g.campaign?.ship?.craft?.fleet?.[id]?.owned)){
      delete button.dataset.iwLift
      return
    }
    button.dataset.iwLift=unit.id
    const fuel=cost(g.campaign)
    const text=document.createTreeWalker(button,NodeFilter.SHOW_TEXT)
    for(let n;n=text.nextNode();)if(/^\s*\d+\s*$/.test(n.data)&&+n.data!==fuel)n.data=String(fuel)
    if(button.getAttribute('aria-disabled')!=='true'){
      const low=g.campaign.ship.supply<fuel
      button.dataset.tip=low?'Insufficient supply — need '+fuel:'Thunderhawk Transporter · Recover this vehicle to the garage for '+fuel+' supply.'
      if(low){
        button.setAttribute('aria-disabled','true')
        button.classList.add('is-off')
      }
    }
    if(bound.has(button))return
    bound.add(button)
    button.addEventListener('click',e=>{
      if(!button.dataset.iwLift)return
      e.preventDefault()
      e.stopImmediatePropagation()
      if(button.getAttribute('aria-disabled')==='true')return
      request(g,'lift',+button.dataset.iwLift)
    },true)
  }
  function draw(panel,deck,icons){
    const g=panel.game||boot.$r.game,art=deck.querySelector('.hp-art'),frame=art?.dataset.k?.slice(4)
    const id=deck.querySelector('[data-gbring]')?.dataset.gbring
    const record=panel.campaign.ship.garage?.find(v=>v.id===id)
    const heavy=id&&isHeavy(record)
    let section=deck.querySelector('.iw-transporter')
    if(!heavy&&frame!=='heavyLander'){section?.remove();return}
    if(!section){
      section=document.createElement('div')
      section.className='iw-transporter'
      section.innerHTML='<img alt=""><div><b>Thunderhawk Transporter</b><small></small></div><button type="button" class="ui-btn ui-btn--sm">Deliver</button>'
      const anchor=deck.querySelector('.iw-bay')||art
      anchor.after(section)
    }
    const img=section.querySelector('img')
    icons.then(map=>{
      const url=map.get(carrier.hull)?.url
      if(url&&img.src!==url)img.src=url
    })
    const button=section.querySelector('button'),detail=section.querySelector('small')
    button.hidden=!heavy
    if(!heavy){
      detail.textContent='Twin heavy bolters · Select one heavy vehicle in the garage to deliver it.'
      return
    }
    const block=why(g,'drop',record)
    detail.textContent=block||'To '+(g.site?.name||'the landing zone')+' · '+cost(g.campaign)+' supply'
    button.disabled=!!block
    button.onclick=ev=>{
      ev.stopPropagation()
      if(!request(g,'drop',record.id)){
        button.disabled=true
        detail.textContent='Transport requested'
      }
      panel.d?.updatePanel?.()
    }
  }
  return {fit,draw,model,pickup}
}
