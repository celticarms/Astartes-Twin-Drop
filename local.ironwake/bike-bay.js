const capacity=10,slotsPerBike=4,bikes=2
const riders=capacity-bikes*slotsPerBike
const thunder=id=>/^heavyLander(?:[2-4])?$/.test(id)
const primary=c=>c?.ship?.craft?.primary
const dropRecord=({kind,name,hp,fuel,prop,turret,wreck})=>({kind,name,hp,fuel,prop,turret,wreck})

export function bikeBay(api,boot,terms){
  const key=api.registerCampaignField('outriders',()=>null)
  const pool=boot?.a0Y
  if(!pool?.slungDown||!pool.slungUp||!boot.a0u?.spawnVehicle||!boot.SB){
    api.warn('Thunderhawk bike bay unavailable on this build')
    return null
  }
  let game
  // Every Thunderhawk shares the same base definition. This is a reservation
  // for the next insertion, never an extra cabin upgrade or a second sling.
  const room=(c,n)=>terms?terms.cabin(c,n):n
  function capacityFor(c){
    const seats=room(c,c?.[key]?riders:capacity)
    const patch={}
    for(const id of boot.a0t.MULE_IDS)
      if(boot.xi[id].base.seats!==seats)patch[id]={base:{seats}}
    if(terms&&boot.xi.kestrel){
      const n=room(c,5)
      for(const [id,row] of Object.entries(boot.xi))
        if((row.of||id)==='kestrel'&&row.base.seats!==n)patch[id]={base:{seats:n}}
    }
    if(Object.keys(patch).length)api.patchTable({table:'CRAFT',patch})
  }
  if(terms)terms.refresh=capacityFor
  function available(c){
    const locked=pool.slingInbound()
    return (c.ship.garage||[]).filter(v=>v.kind==='bike'&&v.hp>0&&v!==locked&&!v.model)
  }
  function pair(c){
    const ready=available(c)
    return (c[key]?.ids||[]).map(id=>ready.find(r=>r.id===id)).filter(Boolean)
  }
  function clear(c){
    c[key]=null
    capacityFor(c)
  }
  function cancel(c){
    for(const rec of c[key]?.cargo||[])pool.slungUp(c,rec)
    clear(c)
  }
  function reason(c){
    if(c[key]?.cargo)return 'Outriders in flight'
    if(c[key])return ''
    if(c.ship.slingNext||pool.slingInbound())return 'Clear the vehicle sling first'
    if(available(c).length<bikes)return 'Requires two serviceable Outriders in the garage'
    return ''
  }
  const choose=api.registerOrder('bikeBay',function(c,on){
    if(!c?.ship||typeof on!=='boolean')return 'No campaign'
    if(!!c[key]===on)return null
    const why=reason(c)
    if(why)return why
    const records=available(c).slice(0,bikes)
    if(on&&new Set(records.map(r=>r.id)).size!==bikes)return 'Choose two distinct Outriders'
    c[key]=on?{ids:records.map(r=>r.id)}:null
    capacityFor(c)
    return null
  })

  // An active garage reservation is soft until dispatch. A sale, a refit
  // replacing the hull, or a conflicting sling releases it without spawning.
  function validate(c){
    const ship=c?.ship
    if(!ship)return
    const selected=ship.garage?.find(r=>r.id===ship.slingNext)
    if(selected?.kind==='bike'&&thunder(primary(c))&&!ship.slingPaid){
      pool.setSlingNext(c,null)
      game?.alert?.('Choose the Outrider pair on the Thunderhawk in Vehicle Deck.','info',4)
    }
    if(c[key]&&!c[key].cargo&&(pair(c).length!==bikes||ship.slingNext))clear(c)
  }
  function load(g,party,site){
    const c=g.campaign,plan=c?.[key]
    if(!c?.ship||!thunder(boot.SB(c)))return
    validate(c)
    if(!plan||!c[key]||plan.cargo||!party?.length||party.length>room(c,riders)||!site)return
    const records=pair(c)
    if(records.length!==bikes||pool.slingInbound())return
    plan.site=site?.id
    plan.cargo=records.map(r=>({...r}))
    for(const r of records)pool.slungDown(c,r.id)
    return plan
  }
  function setDown(g){
    const c=g.campaign,plan=c?.[key]
    if(!plan?.cargo||plan.site!==g.site?.id)return
    const pad=g.L?.pad
    if(!pad||g.ship?.wrecked||g.ship?.mission?.cancelled)return cancel(c)
    const yaw=g.ship?.g?.rotation.y||0,dist=(pad.r||4)+3.5
    const placed=[]
    try{
      for(const [i,vehicle] of plan.cargo.entries()){
        const angle=yaw+(i?1:-1)*.41
        const v=boot.a0u.spawnVehicle(g,'bike','friendly',
          pad.x+Math.cos(angle)*dist,pad.z-Math.sin(angle)*dist,
          {...dropRecord(vehicle),yaw})
        if(!v)throw Error('Outrider unavailable')
        placed.push(v)
      }
    }catch(err){
      for(const v of placed)v.removeFrom(g)
      cancel(c)
      api.warn('Outriders returned to garage: '+err.message)
      return
    }
    clear(c)
    g.alert?.('Two Outriders unloaded at the landing zone.','info',4)
  }

  api.on('insertLive',(g,party)=>load(g,party,g.site))
  api.on('kestrelLanded',(g,ship)=>{
    if(ship===g.ship&&ship.mission?.kind==='insert')setDown(g)
  })
  api.on('insertPad',(g,party)=>{
    if(load(g,party,g.site))setDown(g)
  })
  api.on('insertOffscreen',(g,site,party)=>{
    if(!site?.state)return
    const plan=load(g,party,site)
    if(!plan)return
    const ext=site.state.ext??={}
    const vehicles=ext.vehicles??={list:[]}
    const drop=vehicles.drop??=[]
    drop.push(...plan.cargo.map(dropRecord))
    clear(g.campaign)
  })
  function update(g){
    const c=g.campaign,plan=c?.[key],ship=g.ship
    if(!plan?.cargo||!ship)return
    if(ship.wrecked||ship.mission?.cancelled||ship.state==='wrecked'||
      plan.site!==g.site?.id||ship.mission?.kind!=='insert'){
      cancel(c)
    }else if(ship.state==='landed')setDown(g)
  }
  api.registerSystem({
    name:'bikeBay',
    init(g){game=g;capacityFor(g.campaign)},
    campaignLoaded(c){capacityFor(c)},
    campaignUpdate(c){validate(c);capacityFor(c)},update
  })

  function draw(panel,deck){
    const c=panel.campaign,art=deck.querySelector('.hp-art'),kind=art?.dataset.k?.slice(4)
    const bike=kind==='bike'&&thunder(primary(c))
    const bring=deck.querySelector('[data-gbring]')
    if(bring)bring.hidden=bike
    if(!bike&&!thunder(kind)){
      deck.querySelector('.iw-bay')?.remove()
      return
    }
    const loading=!!c[key],why=reason(c)
    let row=deck.querySelector('.iw-bay')
    if(!row){
      row=document.createElement('div')
      row.className='iw-bay'
      row.innerHTML='<div class="ui-btns"><button type="button" class="ui-btn ui-btn--sm" data-iw-troops>10 Marines</button><button type="button" class="ui-btn ui-btn--sm" data-iw-pair>2 bikes + 2 Marines</button></div><small></small>'
      art.after(row)
    }
    for(const active of [false,true]){
      const btn=row.querySelector(active?'[data-iw-pair]':'[data-iw-troops]')
      const n=room(c,active?riders:capacity)
      btn.textContent=(active?'2 bikes + ':'')+n+(n===(active?riders:capacity)?' Marines':' aboard')
      btn.classList.toggle('is-on',loading===active)
      btn.setAttribute('aria-pressed',String(loading===active))
      btn.disabled=!!why&&loading!==active
      btn.onclick=ev=>{
        ev.stopPropagation()
        if(active===!!c[key])return
        const err=choose(c,active)
        if(err)panel.game?.alert?.(err,'warn',4)
        draw(panel,deck)
        panel.d?.updatePanel?.()
      }
    }
    row.querySelector('small').textContent=why||(loading?'Next Thunderhawk drop · 4 spaces per Outrider':'Next Thunderhawk drop · 10 spaces')
    if(!bike){
      const subtitle=deck.querySelector('.hp-dh small')
      if(subtitle)subtitle.textContent=subtitle.textContent.replace(/^\d+ Marine seats/,room(c,loading?riders:capacity)+' Marine seats')
    }
  }
  return {draw}
}
