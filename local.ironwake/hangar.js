import {wingFrames} from './strike-wing.js'
import {groundFrames,garageName,gravLight} from './ground.js'
import {battery,batteries,kitOf,labels,gunNames} from './mounted.js'
import {airGuns} from './air-weapons.js'

const calls=Object.fromEntries(Object.values(wingFrames).map(f=>[f.call.toLowerCase(),f.name]))
// The native command hangar and Vehicle Deck cache their own labels and
// thumbnails outside CRAFT. Adapt their output only on the verified build.
// Do not change the fleet ids, saved dock records or hangar drag targets.
export function flightText(text){
  return text.replace(/\b(kestrel|mule(?: heavy lander)?|(?:kite|lance|shrike)(?= \d+\b))\b(?!\s+(?:light|pad)\b)/gi,word=>{
    const name=calls[word.toLowerCase()]||(/^k/i.test(word)?'Stormraven':'Thunderhawk')
    return word===word.toUpperCase()?name.toUpperCase():name
  })
}

function commandHangar(boot){
  const room=boot.UO.find(r=>r.id==='hangar')
  const view=boot._i.prototype
  const {label,roomLine}=view
  if(!room||!label||!roomLine)throw Error('Missing command hangar')
  room.info='Stormraven and Thunderhawk berth, refuel lines and the No.3 crane.'
  view.roomLine=function(id,...args){
    const line=roomLine.call(this,id,...args)
    if(id!=='hangar')return line
    const primary=this.campaign.ship.craft?.primary
    if(!/^heavyLander\d*$/.test(primary))return line
    return line.replace(/^STORMRAVEN (?=DOCKED|DOCKING|UNDOCKING|BERTHED OUT)/,'THUNDERHAWK ')
  }
  view.label=function(ctx,x,y,title,color,sub,...rest){
    // Translate before the native label measures its background.
    if(/^(DOCKED|DOCKING|UNDOCKING) · /.test(sub) && /^(?:KESTREL|MULE(?: HEAVY LANDER)?|KITE|LANCE|SHRIKE)(?: \d+)?$/.test(title))
      title=flightText(title)
    if(/^KESTREL · /.test(title))
      title=title.replace(/^KESTREL/,/^heavyLander/.test(this.campaign.ship.craft?.primary)?'THUNDERHAWK':'STORMRAVEN')
    return label.call(this,ctx,x,y,title,color,sub,...rest)
  }
}

// Make plan and detail images from the registered hulls. The game's renderer
// owns the texture atlas. Render both views once per hull and campaign.
async function thumbnails(boot,T,renderer,id,heavy,pods){
  const frames=['kestrel','heavyLander',...Object.keys(wingFrames),
    ...Object.keys(groundFrames).filter(k=>boot.gp[k].prop.startsWith(id+':'))]
  const defs=frames.map(key=>groundFrames[key]?boot.gp[key]:boot.xi[key])
  for(const [kind,items] of Object.entries(batteries)){
    for(const [,,,,mount] of items.slice(1)){
      const d=boot.gp[kind]
      frames.push(kind)
      defs.push({...d,variant:mount,turret:{...d.turret,prop:id+':'+mount}})
    }
  }
  if(heavy)defs.push(heavy.model)
  if(!T||!renderer||!defs.every(d=>d.prop.startsWith(id+':')))throw Error('Missing fleet renderer')
  await boot.k(defs.flatMap(d=>d.turret?.prop?[d.prop,d.turret.prop]:[d.prop]))
  if(pods?.sealed)defs.push({pod:'sealed'},{pod:'deployed'})
  const size=448,icons=new Map()
  const target=new T.aI(size,size,{samples:4})
  target.texture.colorSpace=renderer.outputColorSpace
  const before=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  const buffer=new Uint8Array(size*size*4),image=ctx.createImageData(size,size)
  try{
    for(const [i,def] of defs.entries()){
      const ground=groundFrames[frames[i]]
      const mesh=def.pod?new T.v(pods[def.pod],pods.material):boot.o(def.prop,def.bbox),scene=new T.aC()
      if(ground&&def.turret){
        const t=def.turret,gun=boot.o(t.prop,boot.dK(t.prop).bbox)
        gun.position.set(t.x,t.y,0).divideScalar(mesh.scale.x)
        gun.scale.divideScalar(mesh.scale.x)
        mesh.add(gun)
      }
      const {min,max}=new T.r().setFromObject(mesh,true)
      if(ground)gravLight(T,frames[i],mesh)
      mesh.position.set(-(min.x+max.x)/2,-(min.y+max.y)/2,-(min.z+max.z)/2)
      const key=new T.aB(0xfff4db,2.9),rim=new T.aB(0xc7e5ff,2.5)
      key.position.set(13,17,6)
      rim.position.set(-4,6,-10)
      scene.add(new T.aA(0xe8f9ff,0x9cabb9,2.3),key,rim,mesh)
      for(const view of ['plan','iso']){
        if((def===heavy?.model||def.pod)&&view==='plan')continue
        const radius=Math.max(max.x-min.x,max.y-min.y,max.z-min.z)*(view==='plan'?.56:.76)
        const cam=new T.aH(-radius,radius,radius,-radius,.1,200)
        if(view==='plan'&&ground)cam.position.set(0,0,50)
        else if(view==='plan'){
          cam.up.set(1,0,0)
          cam.position.set(0,50,0)
        }else if(def.pod)cam.position.set(12,15,42)
        else cam.position.set(26,26,40)
        cam.lookAt(0,0,0)
        // A multisample read resolves into a separate framebuffer. Rebind
        // before the next view so readback cannot repeat the previous hull.
        renderer.setRenderTarget(target)
        renderer.setClearAlpha(0)
        renderer.clear()
        renderer.render(scene,cam)
        renderer.readRenderTargetPixels(target,0,0,size,size,buffer)
        renderer.setRenderTarget(before)
        let x0=size,y0=size,x1=-1,y1=-1
        for(let y=0;y<size;y++){
          const start=(size-1-y)*size*4
          image.data.set(buffer.subarray(start,start+size*4),y*size*4)
          for(let x=0;x<size;x++)if(buffer[start+x*4+3]){
            x0=Math.min(x0,x);x1=Math.max(x1,x)
            y0=Math.min(y0,y);y1=Math.max(y1,y)
          }
        }
        if(x1<x0)throw Error('Empty fleet preview')
        canvas.width=x1-x0+1
        canvas.height=y1-y0+1
        ctx.putImageData(image,-x0,-y0)
        // The URL helper maps "plan" to the vehicle's side image itself.
        const key=def.pod||(def===heavy?.model?'thunderhawkTransporter':boot.hG(frames[i],view))
        icons.set(key+(def.variant||''),{url:canvas.toDataURL(),metres:ground?max.x-min.x:0,kind:frames[i]})
      }
    }
  }finally{
    renderer.setRenderTarget(before)
    renderer.setClearAlpha(alpha)
    target.dispose()
  }
  return icons
}

// Custom parts otherwise share an identical wrench icon. Preserve the native
// buttons, costs, click handlers and queued refit bar, including on old saves.
function showWeapons(deck,boot,fleet){
  const box=deck.querySelector('.craft-fit[data-k^="craftfit-"]')
  if(!box)return
  const tail=box.dataset.k.slice(9),def=boot.xi[tail],kind=def?.of||tail
  const layout=airGuns[kind]
  if(!layout)return
  const parts=boot.a0t.CRAFT_PARTS.weapons
  const current=fleet?.[tail]?.loadout?.weapons??def.loadout.weapons
  const part=parts[current],group=box.querySelector('[data-slot="weapons"]')?.closest('.vp-field')
  if(!group)return
  const text=(node,s)=>{if(node&&node.textContent!==s)node.textContent=s}
  text(group.querySelector('.ui-label'),'Weapon refit')
  for(const button of group.querySelectorAll('[data-slot="weapons"]')){
    const key=button.dataset.part
    const label=key==='none'?'Standard armament':parts[key]?.name
    if(!label)continue
    button.dataset.iwWeapon=label
    button.setAttribute('aria-label',label)
  }
  const fixed=box.querySelector('span.ui-chip.is-on')
  text(fixed,layout.main)
  text(fixed?.closest('.vp-field')?.querySelector('.ui-label'),'Standard battery')
  let fitted=layout.main
  if(current!=='none'&&part){
    const guns=layout.main.split(' + ')
    if(part.primary||part.heavyGun)guns[kind==='fighter'||kind==='gunship'?1:0]=part.name
    else if(part.secondary)guns[1]=part.name
    else guns.push(part.name)
    fitted=guns.join(' + ')
  }
  const arms=deck.querySelector('.hp-arms')
  if(arms&&arms.textContent.trim()!==fitted){
    const icon=arms.querySelector('svg')
    arms.replaceChildren(...(icon?[icon]:[]),fitted)
  }
}

function updateNames(deck,fleet,aircraft,weaponLabels){
  // The air-pool count may still be zero on the first paused frame of a save.
  const multiple=prefix=>Object.keys(fleet).some(k=>k!==prefix&&k.startsWith(prefix)&&fleet[k].owned)
  const names={Kestrel:multiple('kestrel')?'Stormraven 1':'Stormraven',Mule:multiple('heavyLander')?'Thunderhawk 1':'Thunderhawk'}
  const translate=s=>{
    if(Object.hasOwn(names,s))return names[s]
    if(s.includes('local.ironwake:'))for(const [key,name] of weaponLabels)s=s.replaceAll(key,name)
    return garageName(flightText(s),'buggy')
  }
  const walker=document.createTreeWalker(deck,NodeFilter.SHOW_TEXT)
  for(let node;node=walker.nextNode();){
    const label=translate(node.data)
    if(node.data!==label)node.data=label
  }
  for(const attr of ['data-tip','data-tip-html','data-tip-detail','aria-label','title']){
    for(const el of deck.querySelectorAll('['+attr+']')){
      const old=el.getAttribute(attr),label=translate(old)
      if(label!==old)el.setAttribute(attr,label)
    }
  }
  // The original heading sometimes repeats the model name before the pilot.
  const header=deck.querySelector('.hp-dh'),detail=header?.querySelector('small')
  const frame=deck.querySelector('.hp-art')?.dataset.k?.slice(4)
  const role=wingFrames[frame]?.role
  if(detail&&groundFrames[frame])detail.textContent=groundFrames[frame].role
  if(detail&&(role||frame==='kestrel'||frame==='heavyLander')){
    const subtitle=role||aircraft[frame].base.seats+' Marine seats'
    const pilot=detail.textContent.replace(/^(?:Stormraven|Thunderhawk|Stormhawk|Fire Raptor|Stormtalon)(?: \d+)?(?: · |$)/i,'')
    if(!pilot.startsWith(subtitle))detail.textContent=[subtitle,pilot].filter(Boolean).join(' · ')
  }
  for(const b of deck.querySelectorAll('.hp-slot__nm b')){
    if(/^(Stormraven|Thunderhawk|Stormhawk|Fire Raptor|Stormtalon|Invader ATV|Outrider|Repulsor|Gladiator Lancer)\b/i.test(b.textContent))b.parentElement.classList.add('iw-airframe')
  }
}

// Only replace generated callsigns. IDs, pilot assignments, refits and player
// names stay intact, including when loading a fleet from before the mod.
export function nameWing(campaign){
  for(const tail of campaign?.ship?.craft?.wing||[]){
    const frame=wingFrames[tail.kind]
    if(frame && tail.name?.startsWith(frame.call+' ') && /^\d+$/.test(tail.name.slice(frame.call.length+1)))
      tail.name=frame.name+tail.name.slice(frame.call.length)
  }
}

export function wingSystem(api,boot){
  let ready=false
  const owns=kind=>wingFrames[kind]&&boot?.xi[kind]?.prop===api.id+':'+wingFrames[kind].hull
  return {
    name:'strikeWing',
    campaignLoaded:nameWing,
    campaignUpdate:nameWing,
    init(game){
      nameWing(game.campaign)
      if(!boot||!Object.keys(wingFrames).every(owns))return
      boot.k(Object.keys(wingFrames).map(kind=>boot.xi[kind].prop))
        .then(()=>{ready=true}).catch(err=>api.warn('Aircraft preload failed: '+err.message))
    },
    shipView(view){
      if(!boot||typeof view.dock?.model!=='function')return
      // The ship's renderer otherwise falls back to hard-coded fighter props.
      // Pass the slot to its existing CRAFT path on a temporary render record.
      const model=view.dock.model
      view.dock.model=function(rec){
        return model.call(this,ready&&rec.tail&&owns(rec.kind)?{...rec,airframe:rec.kind}:rec)
      }
      // Orbital engagements reuse one class for multiple factions. Only change
      // a ship linked by wingId to the active fleet. Retain its native glow,
      // heading, transform and simulation object.
      const done=new WeakSet()
      return {update(){
        const c=view.campaign,enc=c.encounter
        if(!ready||!enc?.allies?.length)return
        const battle=view.ext.find(x=>x.ships instanceof Map&&typeof x.drawList==='function')
        if(!battle)return
        for(const ally of enc.allies){
          if(!ally.wingId||ally.side!=='ally'||ally.faction!=='player')continue
          const visual=battle.ships.get(ally.id)
          if(!visual?.h||done.has(visual))continue
          const tail=c.ship.craft?.wing?.find(t=>t.id===ally.wingId)
          if(!tail||!owns(tail.kind))continue
          done.add(visual)
          try{
            const def=boot.xi[tail.kind],mesh=boot.o(def.prop,def.bbox)
            const root=visual.h
            for(const old of [...root.children])if(old!==visual.glow)root.remove(old)
            root.add(mesh)
            root.userData.propId=def.prop
          }catch(err){api.warn('Space aircraft preview unavailable: '+err.message)}
        }
      }}
    }
  }
}

export function installHangar(api,boot,T,bay,heavy,pods,chapter){
  if(!boot)throw Error('Unknown game build')
  commandHangar(boot)
  const craft=boot.$r,bind=craft.bindCraft
  const weaponLabels=Object.entries(gunNames).flatMap(([gun,name])=>{
    const key=api.id+':'+gun
    return [[key,name],[key.replace(/([a-z])([A-Z])/g,'$1 $2'),name]]
  })
  if(typeof bind!=='function')throw Error('Missing Vehicle Deck')
  const fields=craft.vehKitFields
  const apply=craft.applyKit
  // A paint refit stored before installation must not tint the campaign
  // scheme. Read a temporary kit and retain the original in the save.
  craft.applyKit=function(game,vehicle){
    const kits=game.campaign?.ship?.craft?.vehKits
    const old=kits?.[vehicle.kind]
    if(!groundFrames[vehicle.kind]||!old?.paint)return apply.call(this,game,vehicle)
    const {paint,...other}=old
    kits[vehicle.kind]=other
    try{return apply.call(this,game,vehicle)}finally{kits[vehicle.kind]=old}
  }
  craft.vehKitFields=function(c,kind,def,slots){
    return fields.call(this,c,kind,def,groundFrames[kind]?slots.filter(s=>s!=='paint'):slots)
  }
  const style=document.createElement('style')
  style.textContent= `
    .hp .iw-pods {display:flex;gap:5px;align-items:center;white-space:nowrap;
      color:var(--text-2);font:600 var(--fs-label)/1 var(--font-head);letter-spacing:.05em}
    .hp .iw-pods img {height:32px;width:auto}
    @media(max-width:1150px){.hp .iw-pods span {display:none}}
    .hp .hp-slot__nm.iw-airframe {container-type:inline-size;gap:3px;padding-inline:4px}
    .hp .hp-slot__nm.iw-airframe b {font-size:clamp(9px,11.2cqw,13px);letter-spacing:.03em}
    .hp .hp-slot__nm.iw-airframe small {font-size:clamp(8px,9cqw,11px)}
    .hp .hp-slot__nm.iw-airframe b.iw-long {font-size:clamp(8px,8.2cqw,12px)}
    .hp .hp-slot__bay.iw-ground {container-type:size;inset:14px 5px 20px}
    .hp .craft-fit button[data-iw-weapon] {
      display:flex;align-items:center;justify-content:flex-start;gap:6px;
      flex:1 0 100%;width:100%;height:auto;min-height:32px;box-sizing:border-box;
      padding:5px 9px;letter-spacing:.025em
    }
    .hp .craft-fit button[data-iw-weapon]::before {
      content:attr(data-iw-weapon);text-align:left;white-space:normal;line-height:1.15;
      font-size:14px;margin-right:auto;pointer-events:none
    }
    .hp .craft-fit button[data-iw-weapon] > svg:first-child {display:none}
    .hp .craft-fit button[data-iw-weapon].is-on::after {content:'FITTED';font-size:12px}
    .hp .craft-fit button[data-iw-weapon].is-queued::after {content:'QUEUED';font-size:12px}
    .hp .iw-bay {display:grid;gap:5px;margin:5px 0 10px}
    .hp .iw-bay small {color:var(--text-2);line-height:1.25}
    .hp .iw-bay button.is-on {border-color:#e8b755;color:#172126;background:#edbc64;text-shadow:none}
    .hp .iw-bay button:disabled {color:#a7b4b9;opacity:.73;cursor:default}
    .hp [data-gbring][hidden] {display:none}
    .hp .iw-transporter {
      display:flex;align-items:center;gap:10px;padding:8px 0;
      border-block:1px solid var(--line-1);margin:6px 0
    }
    .hp .iw-transporter img {width:22%;max-width:112px;max-height:72px;object-fit:contain}
    .hp .iw-transporter div {flex:1;min-width:0}
    .hp .iw-transporter b {display:block;font:600 15px/1.1 var(--font-head);text-transform:uppercase}
    .hp .iw-transporter small {display:block;margin-top:4px;line-height:1.25;color:var(--text-2)}
    .hp .iw-transporter [hidden] {display:none}

    /* Legacy HUD only. The redesigned vehicle orders have their own grid.
       Keep the status, order groups and recovery cost reachable on short HUDs.
       The native orders use a wrapping column, which overflows to the right. */
    #card.hud-card--veh:not(.is-hud-cl):has(.vcp-foot) > .vcp {
      min-height:86px;flex:1 1000 auto;gap:6px;overflow-y:auto;
      padding:5px 12px;overflow-wrap:anywhere
    }
    #card.hud-card--veh:has(.vcp-foot) .vcp > * {flex:none;min-width:0}
    #card.hud-card--veh .vcp .vcp-hero {
      grid-template-columns:84px minmax(0,1fr);gap:9px
    }
    #card.hud-card--veh .vcp .vcp-art {width:84px;height:66px}
    #card.hud-card--veh .vcp .vcp-hero__txt {gap:2px}
    #card.hud-card--veh:has(.vcp-foot) .vcp .vcp-seats {font-size:12px;white-space:normal}
    #card.hud-card--veh:not(.is-hud-cl) > .vcp-acts:not(.dz-ord) {
      display:grid;grid-template-columns:minmax(0,1fr);gap:3px;
      width:100%;min-width:0;max-width:100%;box-sizing:border-box;margin:0;
      align-content:start;flex:0 1 auto;min-height:56px;
      padding:4px 9px;overflow-y:auto;border-top:1px solid var(--line-1)
    }
    #card.hud-card--veh .vcp-acts .vcp-row {min-width:0;gap:4px}
    #card.hud-card--veh .vcp-acts .vcp-row > .ui-btn {
      min-width:0;max-width:100%;padding:4px 6px;min-height:27px;
      height:auto;gap:3px;letter-spacing:.025em;font-size:13px;
      line-height:1.1;white-space:normal;flex-wrap:wrap
    }
    #card.hud-card--veh .vcp-acts .vcp-row > .ui-btn > .ui-kbd {
      font-size:11px;letter-spacing:0;white-space:nowrap
    }
    #card.hud-card--veh .vcp-acts .vcp-grp {padding-top:0}
    #card.hud-card--veh .vcp-acts .vcp-grp:has(+ .vcp-row:empty) {display:none}
    #card.hud-card--veh .vcp-acts .vcp-why {font-size:12px;line-height:1.15}
    #card.hud-card--veh:not(.is-hud-cl) > .vcp-foot {
      padding:4px 10px;align-items:center;gap:7px
    }
    #card.hud-card--veh .iw-lift-note {
      margin-right:auto;color:var(--warning);font-size:12px;line-height:1.15;
      overflow:hidden;text-overflow:ellipsis;white-space:nowrap
    }
    #card.hud-card--veh .vcp-foot > .ui-btn {flex:none}
  `
  document.head.append(style)
  let previews
  const iconsFor=renderer=>previews??=thumbnails(boot,T,renderer,api.id,heavy,pods)
    .catch(err=>{api.warn('Fleet previews unavailable: '+err.message);return new Map()})
  // Native hangar-plan calls bindCraft after every keyed UI refresh, even
  // while paused. Repair the visible deck without polling or observing combat.
  craft.bindCraft=function(panel,root,...rest){
    const result=bind.call(this,panel,root,...rest)
    const deck=root.querySelector('.hp')
    if(deck){
      updateNames(deck,panel.campaign.ship.craft?.fleet||{},boot.xi,weaponLabels)
      showWeapons(deck,boot,panel.campaign.ship.craft?.fleet)
      const kind=deck.querySelector('.hp-art')?.dataset.k?.slice(4)
      const fit=battery(api.id,kind,kitOf(panel.campaign,kind))
      if(fit){
        const names=labels(fit)
        const detail=deck.querySelector('.hp-dh small'),arms=deck.querySelector('.hp-arms')
        if(detail&&kind==='buggy')detail.textContent='3 seats · '+names.split(' + ')[0]
        if(arms&&arms.textContent!==names)arms.textContent=names
      }
      bay?.draw(panel,deck)
      const images=iconsFor(panel.game?.pr?.renderer||this.game?.pr?.renderer)
      heavy?.draw(panel,deck,images)
      images.then(icons=>{
        const bar=deck.querySelector('.hp-bar')
        if(bar&&icons.has('deployed')&&!deck.querySelector('.iw-pods')){
          const badge=document.createElement('div')
          badge.className='iw-pods'
          badge.title=chapter+' · Drop pods · 5 Marines each'
          for(const key of ['sealed','deployed']){
            const img=new Image()
            img.alt=chapter+' drop pod · '+key
            img.src=icons.get(key).url
            badge.append(img)
          }
          const label=document.createElement('span')
          label.textContent='PODS  2 × 5'
          badge.append(label)
          bar.querySelector('.hp-sums')?.append(badge)
          if(bar.clientWidth&&bar.scrollWidth>bar.clientWidth+1)bar.closest('.hp')?.querySelector('.hp-drawer')?.append(badge)
        }
        for(const img of deck.querySelectorAll('img[src]')){
          const src=img.getAttribute('src')
          const key=src.startsWith('data:image/')&&img.dataset.iwSrc?img.dataset.iwSrc:src
          const base=icons.get(key)
          if(!base)continue
          img.dataset.iwSrc=key
          const mount=battery(api.id,base.kind,kitOf(panel.campaign,base.kind))?.[4]
          const icon=icons.get(key+(mount||''))
          if(!icon)continue
          if(img.src!==icon.url)img.src=icon.url
          if(icon.metres&&img.classList.contains('hp-slot__pic')){
            img.parentElement.classList.add('iw-ground')
            img.style.width='min('+icon.metres*8.9+'%,'+icon.metres*20+'cqh)'
            img.style.height='auto'
            const title=img.closest('button')?.querySelector('.hp-slot__nm b')
            if(title?.textContent.length>13)title.classList.add('iw-long')
          }
        }
      })
    }
    return result
  }

  // The tactical HUD builds its own stock thumbnail and weapon line. Keep
  // the native card's update, button listeners and disabled states intact.
  const attached=new WeakSet()
  return game=>{
    const ui=game.ui,update=ui.updateCard
    if(attached.has(ui)||typeof update!=='function')return
    attached.add(ui)
    ui.updateCard=function(...args){
      const result=update.apply(this,args)
      const unit=game.selected?.find(u=>u.isVehicle)
      const frame=groundFrames[unit?.kind]
      if(unit?.side!=='friendly')return result
      const card=document.querySelector('#card.hud-card--veh')
      if(!card)return result
      const lift=card.querySelector('[data-va="lift"]')
      heavy?.pickup(game,unit,lift)
      if(!frame||unit.prop!==api.id+':'+frame.hull)return result
      if(lift){
        let note=card.querySelector('.iw-lift-note')
        const why=lift.getAttribute('aria-disabled')==='true'?lift.dataset.tip:''
        if(why&&!note){
          note=document.createElement('span')
          note.className='iw-lift-note'
          // The new three-column orders grid must contain only its native controls.
          const body=lift.closest('.dz-ord') && card.querySelector('.vcp')
          if(body)body.append(note)
          else lift.before(note)
        }
        if(note&&note.dataset.tip!==(why||'')){
          note.dataset.tip=why||''
          note.textContent=why?.split(' — ')[0]||''
          note.hidden=!why
        }
      }
      const img=card.querySelector('.vcp-art img')
      if(img&&img.dataset.iwHull!==frame.hull&&game.pr?.renderer){
        img.dataset.iwHull=frame.hull
        iconsFor(game.pr.renderer).then(icons=>{
          const mount=battery(api.id,unit.kind,unit.kit?.weapon)?.[4]
          const art=icons.get(boot.hG(unit.kind,'iso')+(mount||''))
          if(art&&img.dataset.iwHull===frame.hull)img.src=art.url
        })
      }
      const stats=card.querySelector('#vdl')
      if(stats?.textContent.includes(api.id+':')){
        const walker=document.createTreeWalker(stats,NodeFilter.SHOW_TEXT)
        for(let node;node=walker.nextNode();){
          for(const [key,name] of weaponLabels)if(node.data.includes(key))node.data=node.data.replaceAll(key,name)
        }
      }
      return result
    }
  }
}
