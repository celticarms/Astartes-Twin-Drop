// Keep passengers in the native wave queue, including during descent.
// Dropnauts saves this queue and won't mark a wave clear while it has riders.
const FALL=2.6, EXIT=1.1, HEIGHT=320, TAU=Math.PI*2
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const offset=(p,a,r)=>({x:p.x+Math.sin(a)*r,z:p.z+Math.cos(a)*r})
const free=(nav,p)=>(!nav.live||nav.live(p.x,p.z,1)) && nav.at(p.x,p.z)===0
const cell=(nav,p)=>({x:Math.floor(p.x-nav.minX)+nav.minX+.5,z:Math.floor(p.z-nav.minZ)+nav.minZ+.5})

// Look along the original approach lane. Reserve two hulls and ten distinct
// ramp exits together, so an obstructed second landing never splits a squad.
export function landingPair(game,entry,reserved=[]) {
  const {nav}=game
  const anchor=game.arrivalPoint?.(entry,{goal:entry.ai?.goal})||entry
  const pad=game.L?.pad||{x:0,z:0}
  const inward=Math.atan2(pad.x-anchor.x,pad.z-anchor.z)
  for(const radius of [0,5,10,16,24,36,48]){
    for(let i=0;i<(radius?16:1);i++){
      const mid=offset(anchor,inward+i*TAU/16,radius)
      for(const turn of [0,1,-1,2]){
        const angle=inward+Math.PI/2+turn*Math.PI/4
        const centers=[-3.6,3.6].map(r=>cell(nav,offset(mid,angle,r)))
        if(centers.some(p=>!free(nav,p)||reserved.some(q=>gap(p,q)<6))) continue
        if(centers.some(p=>[0,1,2,3].some(j=>!free(nav,offset(p,j*TAU/4,1.1))))) continue
        const exits=[]
        for(const center of centers){
          for(let seat=0;seat<5;seat++){
            const yaw=inward+(seat+.5)*TAU/5
            const exit=[2.6,2.1,3.2,3.8].map(r=>cell(nav,offset(center,yaw,r)))
              .find(q=>free(nav,q)&&centers.every(p=>gap(p,q)>1.45)&&
                exits.every(p=>gap(p,q)>=1.2)&&free(nav,offset(center,yaw,1.5)))
            if(!exit) break
            exits.push(exit)
          }
        }
        if(exits.length===10) return {centers,exits,yaw:inward}
      }
    }
  }
  return null
}

function splitPlan(plan,roles,opposition) {
  const groups=new Map(),remaining=[]
  function add(row) {
    const key=row.ai?.team??null
    if(!groups.has(key)) groups.set(key,[])
    groups.get(key).push(row)
  }
  for(const row of [...(plan.spawns||[]),...(plan.tail||[])]){
    if(row.ironwakeDrop) {remaining.push(row);continue}
    if(roles.has(row.role)){add(row);continue}
    const riders=row.ai?.drop?.roles
    if(Array.isArray(riders)&&riders.some(k=>roles.has(k))){
      const {drop,carries,...ai}=row.ai
      for(const role of riders.filter(k=>roles.has(k))) add({...row,role,ai})
      const others=riders.filter(k=>!roles.has(k))
      if(others.length) remaining.push({...row,ai:{...ai,carries:others.length,drop:{...drop,roles:others}}})
      continue
    }
    remaining.push(row)
  }
  // The siege system can attach a native officer to a Marine team.
  const keep=remaining.filter(row=>{
    if(row.role!=='officer' || !groups.has(row.ai?.team) ||
       (row.ai.faction!==opposition && row.ai.roster!==opposition)) return true
    add(row)
    return false
  })
  return {groups,keep}
}

export function enemyDrops(api,schemes,build) {
  const opposition=api.id+':opposition',models=new Map(),states=new WeakMap()
  function clear(game){
    const state=states.get(game)
    if(!state) return
    for(const flight of state.flights.values()) for(const m of flight) m.removeFromParent()
    for(const m of state.landed) m.removeFromParent()
    states.delete(game)
  }
  function stateFor(game){
    if(states.get(game)?.site!==game.site) clear(game)
    if(!states.has(game)) states.set(game,{site:game.site,flights:new Map(),landed:[]})
    return states.get(game)
  }
  function animate(game,state,lead) {
    const {id,chapter,centers,yaw}=lead.ironwakeDrop
    const t=game.time-lead.at+FALL+EXIT
    if(t<0 || !build || !schemes[chapter]) return
    if(!models.has(chapter)) models.set(chapter,build(schemes[chapter]))
    const model=models.get(chapter)
    if(!state.flights.has(id)){
      const pair=centers.map(({x,z},index)=>{
        const mesh=model.create()
        mesh.name=api.id+':enemyPod'
        mesh.userData={chapter,team:lead.ai.team,index,passengers:5}
        mesh.position.set(x,HEIGHT,z)
        game.scene.add(mesh)
        return mesh
      })
      state.flights.set(id,pair)
      if(t<FALL) api.playSound('droppod_descent',centers[0])
    }
    const pair=state.flights.get(id)
    if(pair[0].userData.open) return
    if(t<FALL){
      for(const mesh of pair){
        const p=mesh.position
        p.y=HEIGHT*(1-(t/FALL)**2)
        mesh.rotation.y=yaw+(t-FALL)*3
        if(p.y<200) game.fx?.glow?.spawn?.({x:p.x,y:p.y+3,z:p.z,vx:0,vy:18,vz:0,
          life:.22,s0:1.5,s1:.4,a:1.4,c0:[1,.8,.5],c1:[1,.4,.15]})
      }
      return
    }
    for(const mesh of pair){
      mesh.position.y=0
      mesh.rotation.y=yaw
      mesh.geometry=model.deployed
      mesh.userData.open=true
      const {x,z}=mesh.position
      game.fx?.flash?.(x,2.2,z,2.2,0xffe4a2)
      game.fx?.dust?.(x,z,5,18)
    }
    api.playSound('droppod_doors',centers[0])
  }

  function install(game,roles,formation) {
    const {runWave,releaseWave}=game
    if(![runWave,releaseWave,game.spawnQueued].every(f=>typeof f==='function')){
      api.warn('Enemy pod arrivals unavailable on this game build')
      return
    }
    let sequence=0
    game.runWave=function(plan,...args){
      if(!this.site||!this.nav||!plan?.spawns) return runWave.call(this,plan,...args)
      const {groups,keep}=splitPlan(plan,roles,opposition)
      if(!groups.size) return runWave.call(this,plan,...args)
      const reserved=(this.waveQueue||[]).flatMap(q=>q.ironwakeDrop?.centers||[])
      const incoming=[],teams=[]
      const tail=new Set(plan.tail||[])
      const seed=this.campaign?.seed,site=this.site.id
      for(const [key,group] of groups){
        for(let start=0;start<group.length;start+=10){
          const riders=group.slice(start,start+10)
          const first=riders[0],team=key!=null&&!start?key:'ironwake:'+this.waveN+':'+sequence
          const slot=formation(seed,site,team)
          const chapter=api.getTable('OUTFITS')[slot.outfit].label
          let pair=landingPair(this,first,reserved)
          if(!pair){
            for(const entry of this.L?.entries||[]){
              pair=landingPair(this,entry,reserved)
              if(pair) break
            }
          }
          if(pair) reserved.push(...pair.centers)
          else api.warn('No clear pod landing zone at '+site+'. Sending the full squad by ground.')
          const id=JSON.stringify([site,team,this.time,sequence++])
          const delay=Math.max(0,Math.min(...riders.map(r=>r.delay||0)))+FALL+EXIT
          const roster=[]
          // Retain the roles originally rolled. Fill vacant seats at the
          // roster's 5:3:2 ratio, respecting the gunner's wave-two unlock.
          const kinds=['line','assault','line','support','line','line','assault','support','line','assault']
          const list=kinds.map(k=>k==='support'&&(plan.composition?.wave??this.waveN??1)<2?'line':k)
          for(const r of riders){
            const index=list.indexOf(roles.get(r.role))
            list.splice(index<0?0:index,1)
          }
          for(let i=0;i<10;i++){
            const r=riders[i]
            const role=r?(slot.troops[roles.get(r.role)]||r.role):slot.troops[list.shift()]
            const pos=pair?pair.exits[i]:{x:first.x,z:first.z}
            const ai={...((r||first).ai),team,roster:opposition,faction:opposition,entry:{...pos}}
            const row={...r,...pos,role,ai,delay}
            if(pair){
              row.via='pod'
              row.ironwakeDrop={id,seat:i,chapter}
              if(!i) Object.assign(row.ironwakeDrop,{centers:pair.centers,yaw:pair.yaw})
            }
            incoming.push(row)
            roster.push(role)
          }
          teams.push({id:team,delay,roles:roster})
        }
      }
      if(!incoming.length) return runWave.call(this,plan,...args)
      plan.spawns=[...keep.filter(r=>!tail.has(r)),...incoming]
      if(plan.tail) plan.tail=keep.filter(r=>tail.has(r))
      if(plan.composition){
        const c=plan.composition
        c.teams=[...(c.teams||[]).filter(t=>!groups.has(t.id)),...teams]
        const counts={}
        for(const r of plan.spawns) counts[r.role]=(counts[r.role]||0)+1
        for(const [k,n] of Object.entries(c.counts||{})) if(k==='lander'||k.startsWith('a_')) counts[k]=n
        if(plan.tail?.length) counts.tail=plan.tail.length
        c.counts=counts
      }
      return runWave.call(this,plan,...args)
    }
    game.releaseWave=function(...args){
      const queue=this.waveQueue
      if(queue?.length || states.get(this)?.flights.size){
        const state=stateFor(this),active=new Set(),due=new Set()
        for(const row of queue||[]){
          if(row.ironwakeDrop?.seat!==0) continue
          const {id}=row.ironwakeDrop
          active.add(id)
          animate(this,state,row)
          if(row.at<=this.time) due.add(id)
        }
        for(const [id,pair] of state.flights) {
          if(due.has(id)) state.landed.push(...pair)
          else if(!active.has(id)) for(const m of pair) m.removeFromParent()
          else continue
          state.flights.delete(id)
        }
        while(state.landed.length>24) state.landed.shift().removeFromParent()
        // Native releaseWave time-slices individual soldiers. Release both
        // five-seat manifests in one tick, then resume normal queue handling.
        if(due.size) for(let i=0;i<queue.length;){
          const r=queue[i]
          if(!due.has(r.ironwakeDrop?.id)){i++;continue}
          queue.splice(i,1)
          this.spawnQueued(r)
        }
      }
      return releaseWave.apply(this,args)
    }
  }
  return {install,clear}
}
