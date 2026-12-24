import {slots,wargear} from './wargear.js'
// Ship refit and teleport insertion for the 20261219 rig. The campaign stores
// team and soldier ids only. Weapons, health and veterancy stay on the units.
export function pattern(source,choice,mark){
  if(choice.name==='Dark Angels')return source
  const row=JSON.parse(JSON.stringify(source))
  const [base,pad,trim,lens,crest,helmet=base,pack=base]=choice.colors
  const tint=(hex,k)=>'#'+hex.slice(1).match(/../g).map(v=>
    Math.min(255,Math.round(parseInt(v,16)*k)).toString(16).padStart(2,'0')).join('')
  const map={'#e0d3ae':base,'#e7d9b7':pad,'#918876':tint(base,.66),'#fff3cf':tint(base,1.32),
    '#105233':crest,'#b58a40':trim,'#ff201a':lens,'#a21927':trim}
  for(const k in row.paint)row.paint[k]=map[row.paint[k]]||row.paint[k]
  for(const [parts,primary] of [[row.torso,base],[row.heads[0],helmet],[row.leg,base],[row.gears[0],pack]]){
    for(const p of parts)p.color=p.color==='#e0d3ae'?primary:map[p.color]||p.color
  }
  row.torso=row.torso.filter(p=>!(p.at[0]<-.32&&p.at[2]>=.249))
  if(mark){
    for(const [x,y,w,h,a] of mark[0])row.torso.push({op:'box',color:mark[1],
      size:[w,h,.018],at:[-.451+x,.515+y,.249],rot:[0,0,a]})
  }
  row.label='Indomitus • '+choice.name
  return row
}

const teamOf=(g,id)=>g.campaign?.teams?.list?.find(t=>t.id===id)
const aboard=(g,u)=>u&&!u.dead&&u.extracted&&!u.away&&!u.mounted&&!u.boarded&&!u.inbound&&
  !u.downed&&!u.inCraft&&!g.medbay?.includes(u)&&!g.returnQueue?.includes(u)
const busy=g=>g.visit||g.__pods?.pick||g.__pods?.falling?.length||g.campaign?.encounter||
  g.ship?.mission?.kind==='insert'||g.squad.some(u=>!u.dead&&(!u.extracted||u.inbound||u.mounted||u.inCraft))
export function refit(g,key,id,chosen,joint){
  const c=g.campaign,t=teamOf(g,id),old=c?.[key]?.find(r=>r.team===id)
  if(!t||!Array.isArray(c[key]))return 'Select a squad aboard ship.'
  if(busy(g))return 'Finish the mission and recover your Marines first.'
  const free=uid=>aboard(g,g.squad.find(u=>u.id===uid))
  if(!t.ids.every(free))return 'All squad members must be fit and aboard.'
  if(chosen===null){
    if(!old)return 'Already wearing Mk X.'
    const assigned=new Set(c.teams.list.filter(a=>a!==t).flatMap(a=>a.ids))
    const reserve=old.original.filter(uid=>!assigned.has(uid)&&free(uid)&&!t.ids.includes(uid))
    t.ids=[...t.ids,...reserve].slice(0,10)
    c[key]=c[key].filter(r=>r!==old)
  }else{
    if(old||!Array.isArray(chosen)||chosen.length!==5||new Set(chosen).size!==5||
        !chosen.every(uid=>t.ids.includes(uid)))return 'Choose five different Marines from this squad.'
    if(joint&&chosen.some(uid=>!joint.marine(g.squad.find(u=>u.id===uid))))
      return 'Only Space Marines can wear Indomitus armour.'
    c[key].push({team:id,original:t.ids.slice()})
    t.ids=chosen.slice()
  }
  c.teams.sel=id
  for(const u of g.squad)if(aboard(g,u)){
    if(t.ids.includes(u.id))g.party.add(u.id)
    else g.party.delete(u.id)
  }
  return null
}

export function berths(units,seats,heavy){
  let left=seats,count=0
  for(const u of units){
    left-=heavy(u)?2:1
    if(left<0)return count
    count++
  }
  return count+left
}

export function terminators(api,boot,sizes,joint){
  const key=api.registerCampaignField('indomitus',()=>[])
  if(!boot?.a0W?.podSpots||!boot?.YP?.[api.id+':indomitus']||!boot.qC||!boot.e){
    api.warn('Indomitus refit unavailable on this game build.')
    return
  }
  let game
  const armoury=wargear(api,boot,joint)
  const eligible=u=>!!u&&(!joint||joint.marine(u))
  const ids=new Set()
  const wearing=u=>ids.has(u?.id)&&game?.squad?.includes(u)&&eligible(u)
  const isHeavy=(g,id)=>g.campaign[key]?.some(r=>r.team===id)
  const flights=c=>{
    if(!ids.size||game?.campaign!==c)return []
    const picked=game.squad.filter(u=>!u.dead&&game.party.has(u.id))
    return picked.length?picked:game.squad.filter(u=>!u.dead&&!u.extracted)
  }
  const cabin=(c,n)=>berths(flights(c),n,wearing)
  function sync(g){
    game=g
    const c=g.campaign
    ids.clear()
    if(!c?.[key])return
    // The native Teams editor permits dragging people into an existing
    // squad. Limit this pattern to five and keep replacements in reserve.
    if(c[key].some(rec=>!teamOf(g,rec.team)))c[key]=c[key].filter(rec=>!!teamOf(g,rec.team))
    for(const rec of c[key]){
      const team=teamOf(g,rec.team)
      if(joint){
        // The native team editor can move a Guard recruit into a refitted
        // squad. Keep their gear, identity and roster spot intact.
        const mixed=team.ids.filter(uid=>{
          const u=g.squad.find(v=>v.id===uid)
          return u&&!eligible(u)
        })
        if(mixed.length){
          team.ids=team.ids.filter(uid=>!mixed.includes(uid))
          for(const uid of mixed)g.party.delete(uid)
          g.alert?.('Terminator squads take Marines only. Guard members remain in reserve.','info',4)
        }
      }
      if(team.ids.length>5){
        for(const uid of team.ids.splice(5))g.party.delete(uid)
        g.alert?.('Indomitus squad full. Extra Marines remain in reserve.','info',4)
      }
      for(const uid of team.ids)ids.add(uid)
    }
    armoury.apply(g,wearing)
  }
  const convert=api.registerOrder('refitIndomitus',(g,id,chosen,changes={})=>{
    const t=teamOf(g,id)
    if(!t||busy(g))return 'Complete the current mission first.'
    if(!changes||Array.isArray(changes)||typeof changes!=='object')return 'Invalid armoury selection.'
    for(const [uid,k] of Object.entries(changes)){
      const u=g.squad.find(v=>String(v.id)===uid)
      if(!eligible(u)||!aboard(g,u)||!t.ids.includes(u.id)||Array.isArray(chosen)&&!chosen.includes(u.id)||!armoury.accepts(g.campaign,k,u))
        return 'Invalid armoury selection.'
    }
    if(chosen==='gear'){
      if(!isHeavy(g,id)||!t.ids.every(uid=>aboard(g,g.squad.find(u=>u.id===uid))))return 'Squad unavailable.'
    }else{
      const reason=refit(g,key,id,chosen,joint)
      if(reason)return reason
    }
    if(chosen)armoury.store(g,changes)
    sync(g)
    system.refresh?.(g.campaign)
    sizes.system.update(g)
    // Plate replacement swaps the upper mesh. Attach the pod before the
    // next tick, including when the ship is paused.
    armoury.apply(g,wearing)
    system.heads?.draw()
    g.ui?.refreshRoster?.()
    return null
  })
  const vehicle=boot.a0u?.Vehicle?.prototype
  const free=vehicle&&Object.getOwnPropertyDescriptor(vehicle,'seatsFree')
  if(free?.get&&free.configurable){
    Object.defineProperty(vehicle,'seatsFree',{...free,get(){
      const left=free.get.call(this)
      if(!ids.size||this.side!=='friendly')return left
      return Math.max(0,left-this.crew.filter(r=>wearing(r.u)).length)
    }})
  }
  function checkSeats(g){
    if(!ids.size)return
    for(const v of g.vehicles||[]){
      if(v.dead||v.side!=='friendly'||!v.crew?.length)continue
      // Native boarding checks for one vacant space. Reject a two-space
      // passenger who tried to board with only one space left.
      const used=v.crew.reduce((n,r)=>n+(wearing(r.u)?2:1),0)
      if(used>v.def.seats.length){
        boot.a0u.dismount(v.crew.at(-1).u,g,v)
        g.alert?.('Indomitus plate requires two free spaces.','warn',4)
      }
    }
  }
  const arrivals=new WeakMap()
  function beam(g,u,x,z){
    if(u.dead)return
    Object.assign(u,{extracted:false,boarded:false,downed:false,carriedBy:null,carrying:null,
      path:null,order:null,target:null,selected:false,away:null,inbound:false})
    g.rearmSoldier?.(u)
    u.pos.set(x,0,z)
    if(u.mesh){
      u.mesh.position.copy(u.pos)
      u.mesh.rotation.x=0
      u.mesh.visible=true
      g.scene.add(u.mesh,u.ring)
    }
    if(!g.units.includes(u))g.units.push(u)
    u.deployments=(u.deployments||0)+1
    g.fx?.flash?.(x,.24,z,2.4,0x6acfff)
    g.fx?.flash?.(x,2.2,z,1.6,0xf2ffff)
    for(let j=0;j<20;j++){
      const a=j*2.4
      g.fx?.glow?.spawn({x:x+.7*Math.cos(a),y:.13*j,z:z+.7*Math.sin(a),
        vx:0,vy:3.2,vz:0,life:.55,s0:.25,s1:.02,a:.9,c0:[.83,1,1],c1:[.17,.52,1]})
    }
    g.ui?.refreshRoster?.()
    api.emit(api.id+':teleported',g,u)
  }
  function intercept(g,u,x,z){
    if(!wearing(u))return false
    // launchPods debits supply then writes each rider's cost to falling.at(-1).
    // Hand it a synchronous receipt only. No mesh, flight, impact or wreck.
    const falling=g.__pods.falling
    const retire=()=>{const i=falling.indexOf(receipt);if(i>=0)falling.splice(i,1)}
    const receipt={set paid(n){retire()}}
    falling.push(receipt)
    queueMicrotask(retire)
    beam(g,u,x,z)
    arrivals.set(g,(arrivals.get(g)||0)+1)
    return true
  }
  api.on('podsLaunched',g=>{
    const n=arrivals.get(g)
    if(!n)return
    arrivals.delete(g)
    g.alert?.('Teleport complete • '+n+' Terminators on station.','info',4)
  })
  const hooked=new WeakSet()
  function attach(g){
    sync(g)
    const orb=globalThis.__sys?.get?.('orbital')
    if(orb?.spawnPod&&!hooked.has(orb)){
      const spawn=orb.spawnPod
      orb.spawnPod=function(g,m,p){
        if(m.kind!=='reinforce'||!wearing(m.unit))return spawn.apply(this,arguments)
        const u=m.unit
        m.unit=null
        beam(g,u,p.x,p.z)
      }
      hooked.add(orb)
    }
  }
  api.registerSystem({name:'indomitus',init:attach,siteLoaded:attach,every:.1,update(g){sync(g);checkSeats(g)}})
  const system={wearing,cabin,intercept,armoury}
  if(typeof document!=='undefined')refitMenu(()=>game,isHeavy,convert,system,eligible,joint)
  return system
}

function refitMenu(current,isHeavy,convert,system,eligible,joint){
  const css=document.createElement('style')
  css.textContent=`
    .iw-refit{display:flex;align-items:center;gap:8px;margin:6px 0;color:#e6d4ac}
    .iw-refit button{flex:1;min-height:32px}
    #iw-plate{margin:auto;box-sizing:border-box;width:min(1020px,96vw);max-height:88vh;overflow:auto;
      border:1px solid #9c8659;background:#10191e;color:#ecf2ee;padding:22px;font:15px/1.45 system-ui}
    #iw-plate::backdrop{background:#03070bcc}
    #iw-plate h2{margin:0 0 6px;font-size:23px;color:#eddbb3}
    #iw-plate p{margin:10px 0;color:#b6c8cc}
    #iw-plate .iw-line{display:grid;grid-template-columns:minmax(200px,1.5fr) 1.25fr 1fr 1fr;align-items:center;
      gap:10px;padding:8px;border-bottom:1px solid #354746}
    #iw-plate label{display:flex;align-items:center;gap:8px;min-width:0;overflow-wrap:anywhere}
    #iw-plate select{background:#111f26;font:14px system-ui;color:#f3ebd6;border:1px solid #596768;
      border-radius:3px;padding:7px 4px;width:100%;min-width:0;box-sizing:border-box}
    #iw-plate select:disabled{opacity:.4}
    #iw-plate > .gsel{z-index:100;pointer-events:auto}
    #iw-plate .iw-line:has(:checked){background:#1b3430}
    #iw-plate .iw-slot{display:block;color:#dec58e;text-transform:uppercase;font-size:11px;letter-spacing:1px}
    #iw-plate .iw-slot select{display:block;margin-top:4px;letter-spacing:normal;text-transform:none}
    #iw-plate .iw-name{display:flex;flex-direction:column;gap:2px}
    @media(max-width:820px){#iw-plate .iw-line{grid-template-columns:repeat(3,minmax(0,1fr))}
      #iw-plate .iw-person{grid-column:1/-1}#iw-plate footer{flex-wrap:wrap}}
    #iw-plate input{accent-color:#e1bb76;width:16px;height:16px}
    #iw-plate small{text-transform:uppercase;color:#abc0c6;font-size:11px}
    #iw-plate footer{position:sticky;bottom:0;background:#10191e;display:flex;gap:10px;justify-content:flex-end;align-items:center;padding:12px 0}
    #iw-plate output{margin-right:auto;color:#e9cc91}
    #iw-plate [role=alert]{color:#ffbd86}
  `
  document.head.append(css)
  function show(g,t){
    if(!t||g!==current()||document.querySelector('#iw-plate'))return
    const revert=isHeavy(g,t.id),deathwing=g.campaign['mod:local.ironwake:chapter']?.name==='Dark Angels'
    const dlg=document.createElement('dialog')
    dlg.id='iw-plate'
    dlg.innerHTML='<h2></h2><p></p><div></div><p role="alert"></p><footer><output></output><button class="ui-btn" data-close>Cancel</button><button class="ui-btn" data-gear>Apply weapons</button><button class="ui-btn" data-issue></button></footer>'
    const pick=s=>dlg.querySelector(s)
    pick('h2').textContent=t.name+'  /  '+(deathwing?'Deathwing • Indomitus':'Indomitus')
    pick('p').textContent=revert?'Change weapons or restore Mk X armour. Restoring Mk X returns the earlier weapons and recalls available squadmates from reserve.':
      'Choose five Marines. Each uses two spaces and teleports on orbital drop. The ship stores their Mk X weapons until they switch back. Other squadmates remain in reserve.'
    if(joint&&!revert)pick('p').textContent+=' Guard members return to the squad when you restore Mk X if they are still available.'
    const rows=[]
    for(const id of t.ids){
      const u=g.squad.find(a=>a.id===id)
      if(!eligible(u)||u.dead)continue
      const label=document.createElement('label'),box=document.createElement('input'),role=document.createElement('small')
      box.type='checkbox'
      box.checked=revert||rows.length<5
      box.disabled=revert
      role.textContent=u.role
      const line=document.createElement('div'),name=document.createElement('span')
      line.className='iw-line'
      line.dataset.iwUnit=String(id)
      label.className='iw-person'
      name.className='iw-name'
      name.append(u.name,role)
      const gear={},current=system.armoury.selection(g,u)
      const face=document.createElement('canvas')
      face.className='iw-mini'
      const paint=()=>system.heads?.paint(face,g.campaign['mod:local.ironwake:chapter'],box.checked,u.role==='medic',false)
      box.onchange=()=>{paint();refresh()}
      paint()
      label.append(box,face,name)
      line.append(label)
      for(const [slot,caption] of Object.entries({right:'Right hand',left:'Left hand',shoulder:'Shoulder'})){
        const field=document.createElement('label'),select=document.createElement('select')
        field.className='iw-slot'
        select.dataset.iwSlot=slot
        select.setAttribute('aria-label',u.name+' • '+caption)
        for(const [value,title] of Object.entries(slots[slot])){
          if(system.armoury.accepts(g.campaign,{...current,[slot]:value},u))select.add(new Option(title,value))
        }
        if([...select.options].some(opt=>opt.value===current[slot]))select.value=current[slot]
        gear[slot]=select
        field.append(caption,select)
        line.append(field)
      }
      pick('div').append(line)
      rows.push({box,id,gear})
    }
    const selected=()=>rows.filter(r=>r.box.checked).map(r=>r.id)
    const issue=pick('[data-issue]')
    const change=pick('[data-gear]')
    change.hidden=!revert
    issue.textContent=revert?'Restore Mk X':'Convert squad'
    function refresh(){
      const n=selected().length
      for(const row of rows)for(const select of Object.values(row.gear))select.disabled=!row.box.checked
      pick('output').textContent=revert?'':n+' / 5'
      issue.disabled=!revert&&n!==5
      pick('[role=alert]').textContent=busy(g)?'Refit is available between missions.':!revert&&rows.length<5?'Assign at least five Marines to this team.':''
      change.disabled=!!busy(g)
      if(busy(g))issue.disabled=true
    }
    function commit(onlyGear){
      const choices=Object.fromEntries(rows.filter(r=>r.box.checked).map(r=>[r.id,
        Object.fromEntries(Object.entries(r.gear).map(([slot,el])=>[slot,el.value]))]))
      const err=convert(g,t.id,onlyGear?'gear':revert?null:selected(),onlyGear||!revert?choices:{})
      if(err){pick('[role=alert]').textContent=err;return}
      dlg.close()
      globalThis.__director?.updatePanel?.()
      draw()
    }
    issue.onclick=()=>commit(false)
    change.onclick=()=>commit(true)
    pick('[data-close]').onclick=()=>dlg.close()
    // Dropnauts appends its fixed list to body, which is inert behind a
    // modal dialog. Move only this dialog's open list before the next paint.
    // Keep the game's positioning, scrolling, keyboard and click handlers.
    const menus=new MutationObserver(records=>{
      if(!dlg.open||!records.some(({target})=>target.matches('select[data-iw-slot][aria-expanded="true"]')))return
      const list=document.querySelector('body > .gsel[data-gsel][role="listbox"]')
      if(list)dlg.append(list)
    })
    menus.observe(dlg,{subtree:true,attributes:true,attributeFilter:['aria-expanded']})
    dlg.onclose=()=>{menus.disconnect();dlg.remove()}
    dlg.onkeydown=e=>e.stopPropagation()
    refresh()
    document.body.append(dlg)
    dlg.showModal()
  }
  function draw(){
    const g=current()
    if(!g?.campaign?.teams)return
    for(const parent of document.querySelectorAll('.tm-group.vp-team,.dn-strip')){
      const id=parent.querySelector('[data-team-name]')?.dataset.teamName
      const teams=g.campaign.teams
      const t=teamOf(g,id?Number(id):teams.sel)||(!id&&teams.list[0])
      if(!t)continue
      let row=parent.querySelector(':scope > .iw-refit')
      if(!row){
        row=document.createElement('div')
        row.className='iw-refit'
        row.innerHTML='<button type="button" class="ui-btn ui-btn--sm" data-iw-refit></button>'
        row.dataset.k='iw-plate-'+t.id
        parent.append(row)
      }
      const btn=row.firstChild,active=isHeavy(g,t.id)
      const text=t.name+'  /  '+(active?'Indomitus • '+t.ids.length+' of 5 • Refit':'Refit • Indomitus Terminators')
      if(btn.textContent!==text)btn.textContent=text
      btn.onclick=e=>{e.stopPropagation();show(g,t)}
    }
  }
  // The native keyed panel can refresh while the simulation is paused.
  const observer=new MutationObserver(changes=>{
    if(changes.some(c=>c.target.matches?.('.tm-group,.dn-strip')||
      Array.from(c.addedNodes).some(n=>n.nodeType===1&&
      (n.matches('.tm-group,.dn-strip,.tm-head,.dn-tiles')||n.querySelector('.tm-group,.dn-strip')))))draw()
  })
  observer.observe(document.documentElement,{childList:true,subtree:true})
}
