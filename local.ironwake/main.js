// The public hooks expose no passenger count. Only adapt the assault system.
// The host runs the simulation. Remote visitPod replicas stay visual-only.
const installed = new WeakSet()

// Palettes affect only the local render recipe, never the campaign seed.
export function recolor(source,colors,mark) {
  const [plate,shoulder,trim,lens,crest,helmet=plate,pack=plate,arms]=colors
  const shade=(s,k)=>'#'+s.slice(1).match(/../g).map(h=>
    Math.min(255,Math.round(parseInt(h,16)*k)).toString(16).padStart(2,'0')).join('')
  const paint={'#104832':plate,'#08291f':shade(plate,.53),'#207154':shade(plate,1.35),
    '#ae8a47':trim,'#ff201a':lens,'#eddfbc':crest}
  const row=JSON.parse(JSON.stringify(source))
  for (const k in row.paint) row.paint[k]=paint[row.paint[k]]||row.paint[k]
  if (arms) row.paint.cloth=arms
  const heads=new Set(row.heads.flat()), packs=new Set(row.gears.flat())
  for (const p of [...row.torso,...row.heads.flat(),...row.gears.flat(),...row.leg]) {
    const pad=row.torso.includes(p)&&Math.abs(p.at[0])>.32
    const base=heads.has(p)?helmet:packs.has(p)?pack:pad?shoulder:plate
    if (p.color==='#104832') p.color=base
    else if (p.color==='#08291f') p.color=shade(base,.53)
    else if (p.color==='#207154') p.color=shade(base,1.35)
    else p.color=paint[p.color]||p.color
  }
  if (mark) {
    const [pattern,color]=mark
    // Small raised markings on each pauldron. Never exceed the 90-part cap.
    for (const side of [-1,1]) for (const [x,y,w,h,angle] of pattern) {
      row.torso.push({op:'box',color,size:[w,h,.015],
        at:[side*(.386+x),.361+y,.245-Math.abs(x)*.36],rot:[0,side*x*5,side*angle]})
    }
  }
  row.label='Mk X Tacticus'
  return row
}

export function allegiance(groups,name) {
  return Object.keys(groups).find(side=>groups[side].includes(name))
}
function chapterMenu({groups,schemes:palettes},initial,key,changed) {
  function expand(colors) {
    const [plate,pad,trim,lens,crest,helmet=plate,pack=plate,arms]=colors
    return [plate,pad,trim,lens,crest,helmet,pack,arms||'#'+plate.slice(1).match(/../g)
      .map(c=>Math.round(parseInt(c,16)*.53).toString(16).padStart(2,'0')).join('')]
  }
  let saved=initial, side=initial.side
  const dlg=document.createElement('dialog')
  dlg.id='ironwake'
  dlg.innerHTML=`
  <style>
  #ironwake{background:#111b21;color:#e5e9e9;border:1px solid #968055;padding:24px;width:min(620px,88vw);max-height:85vh;font:15px/1.4 system-ui;box-shadow:0 12px 55px #000b;margin:auto;pointer-events:auto}
  #ironwake::backdrop{background:#03080bd9}
  #ironwake strong{color:#e4be78;letter-spacing:3px;font-size:19px}
  #ironwake .iw-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:14px 0}
  #ironwake select,#ironwake button{font:inherit;background:#202d36;color:#e4eaeb;border:1px solid #51606b;padding:6px;box-sizing:border-box}
  #ironwake select{width:100%;height:345px;padding:0;display:block}
  #ironwake option{color:#e5e9e9;background:#202d36;font-size:15px;padding:8px 12px;cursor:pointer}
  #ironwake option:checked{background:#e3be77;color:#101619;font-weight:bold}
  #ironwake .iw-swatch{display:flex;align-items:center;justify-content:space-between;margin:4px 0}
  #ironwake .iw-swatch i{width:100px;height:17px;border:1px solid #ffffff40}
  #ironwake button{cursor:pointer;padding:7px 14px}
  #ironwake .iw-actions button:last-child,#ironwake button[aria-pressed=true]{background:#e3be77;color:#101619;font-weight:bold}
  #ironwake .iw-side{display:flex;gap:8px;margin-top:12px;align-items:center}
  #ironwake .iw-side span{font-size:13px;margin-left:auto;color:#e4be78}
  #ironwake .iw-actions{display:flex;gap:10px;justify-content:end}
  #ironwake p{color:#b3c3cf;font-size:13px;max-width:100%;white-space:normal}
  #ironwake svg{width:100%;height:135px;display:block}
  </style>
  <strong>40K &nbsp; / &nbsp; CHAPTER ARMOURY</strong>
  <div class="iw-side" role="group" aria-label="Allegiance"><button data-side="Loyalist">Loyalist</button><button data-side="Chaos">Chaos</button><span></span></div>
  <div class="iw-grid"><select size="9" aria-label="Chapter or Legion"></select>
  <div><svg viewBox="0 0 240 150" aria-label="Armour colour preview">
    <g stroke="#080e13" stroke-width="3" stroke-linejoin="round">
    <path fill="var(--pack)" d="M40 90V28H200V90Z"/>
    <path fill="var(--arms)" d="M18 90H222V135H18Z"/>
    <path fill="var(--plate)" d="M57 135V69H183V135Z"/>
    <path fill="var(--trim)" d="M12 109Q17 34 73 42L93 113ZM228 109Q223 34 167 42L147 113Z"/>
    <path fill="var(--pad)" d="M18 101Q23 44 69 48L84 105ZM222 101Q217 44 171 48L156 105Z"/>
    <path fill="var(--helmet)" d="M80 84V44Q80 6 120 6T160 44V84L132 97H108Z"/>
    <path fill="var(--lens)" d="M88 43L116 52L112 58L90 54ZM152 43L124 52L128 58L150 54Z"/>
    <path fill="none" d="M115 62L105 70M115 71L105 79M115 80L105 88M125 62L135 70M125 71L135 79M125 80L135 88"/>
    <path fill="var(--trim)" d="M72 84Q120 111 168 84L161 97Q120 120 79 97Z"/>
    <path fill="var(--crest)" d="M72 108L120 119L168 108L153 127L120 137L87 127Z"/>
    <circle cx="120" cy="124" r="12" fill="var(--crest)"/><path d="M113 124h5m4 0h5"/>
    </g></svg></div></div>
  <p>Allegiance and colours lock at launch. Armour, assault pods and player vehicles share your scheme. The preview shows base colours only.</p>
  <div class="iw-actions"><button>Cancel</button><button>Confirm selection</button></div>`
  const select=dlg.querySelector('select')
  const fields=['Plate','Shoulders','Trim','Lenses','Chest emblem','Helmet','Backpack','Arms'].map(text=>{
    const label=document.createElement('div'),chip=document.createElement('i')
    label.className='iw-swatch'
    label.textContent=text
    label.append(chip)
    dlg.querySelector('svg').parentNode.append(label)
    return chip
  })
  function preview(){
    const colors=expand(palettes[select.value])
    fields.forEach((chip,i)=>{
      chip.style.backgroundColor=colors[i]
      chip.title=colors[i]
      dlg.style.setProperty('--'+['plate','pad','trim','lens','crest','helmet','pack','arms'][i],colors[i])
    })
  }
  function chooseSide(value,name) {
    side=value
    for (const button of dlg.querySelectorAll('[data-side]'))
      button.setAttribute('aria-pressed',String(button.dataset.side===side))
    dlg.querySelector('.iw-side span').textContent=side==='Chaos'?'Enemy • 9 Loyalist Chapters':'Enemy • 9 Chaos Legions'
    select.replaceChildren(...groups[side].map(n=>new Option(n,n)))
    select.value=name||(side==='Chaos'?'Black Legion':'Dark Angels')
    preview()
  }
  for(const button of dlg.querySelectorAll('[data-side]'))button.onclick=()=>{
    if (side!==button.dataset.side) chooseSide(button.dataset.side)
  }
  select.onchange=preview
  const [close,save]=dlg.querySelectorAll('.iw-actions button')
  close.onclick=()=>dlg.close()
  save.onclick=()=>{
    if (!groups[side].includes(select.value) || !entry.closest('#menu.title .m-nc')) return
    saved={name:select.value,colors:palettes[select.value],side}
    changed(saved)
    updateLabel()
    dlg.close()
  }
  for (const type of ['pointerdown','click','wheel','keyup']) dlg.addEventListener(type,e=>e.stopPropagation())
  function openMenu() {
    if (!entry.closest('#menu.title .m-nc')) return
    chooseSide(saved.side,saved.name)
    if (!dlg.isConnected) document.body.appendChild(dlg)
    window.addEventListener('keydown',guard,true)
    dlg.showModal()
    select.focus()
    select.selectedOptions[0]?.scrollIntoView({block:'nearest'})
  }
  // Setup is rebuilt on difficulty and seed changes. Keep one entry, only
  // on the pre-launch screen. Never install a global campaign hotkey.
  const entry=document.createElement('button')
  entry.type='button'
  entry.id='ironwake-chapter'
  entry.style.cssText='display:flex;align-items:center;gap:8px;width:100%;padding:7px 10px;margin:0 0 6px;background:#17242c;border:1px solid #887044;color:#efce88;font:600 14px system-ui;cursor:pointer'
  function updateLabel(){
    entry.replaceChildren()
    for (const color of saved.colors.slice(0,3)){
      const swatch=document.createElement('i')
      swatch.style.cssText='display:inline-block;width:15px;height:15px;border:1px solid #bcc7ce80;background:'+color
      entry.appendChild(swatch)
    }
    entry.append(saved.side+' · '+saved.name+'  ▾')
  }
  updateLabel()
  entry.onclick=e=>{e.preventDefault();e.stopPropagation();openMenu()}
  let menu
  function addButton() {
    if (!menu) {
      menu=document.getElementById('menu')
      if (!menu) return
      watcher.disconnect()
      watcher.observe(menu,{childList:true,subtree:true})
    }
    const crew=menu.matches('.title') && menu.querySelector('.m-nc .m-crew')
    if (crew && entry.nextElementSibling!==crew) crew.before(entry)
    if (!crew && dlg.open) dlg.close()
  }
  const watcher=new MutationObserver(addButton)
  watcher.observe(document.body,{childList:true,subtree:true})
  addButton()
  function guard(e){
    if (!dlg.open) return
    e.stopImmediatePropagation()
    if (e.code==='Escape'){e.preventDefault();dlg.close()}
  }
  dlg.addEventListener('close',()=>{
    window.removeEventListener('keydown',guard,true)
    dlg.remove()
  })
  // The shell reloads the renderer for Launch. Transfer the draft once
  // and only when the game itself has requested a new campaign.
  function transfer(){
    if (JSON.parse(sessionStorage.getItem('megaship.boot')||'null')?.mode==='new')
      sessionStorage.setItem(key,JSON.stringify(saved))
  }
  window.addEventListener('pagehide',transfer)
}
export function install(pods, models, terms, joint) {
  if (!pods || installed.has(pods)) return
  const {spawnPod, deliver, drop, land, visitPod, visitUpdate} = pods
  if (![spawnPod, deliver, drop, pods.land].every(f => typeof f === 'function')) return
  const batches = new WeakMap()
  const nextSpot = new WeakMap()
  const shared = new WeakSet()
  pods.spawnPod = function(game, x, z, unit, delay = 0) {
    // One synchronous launch loop, with delay zero for its first rider.
    // Do not merge separate orders, test shells or militia reinforcements.
    const last = batches.get(game)
    const marine = unit && game.squad?.includes(unit) && (!joint||joint.marine(unit))
    if(marine&&terms?.intercept(game,unit,x,z))return
    if (marine && delay > 0 && last && game.__pods?.falling.at(-1) === last &&
        last.units.length < 5 && !last.units.includes(unit)) {
      // Prefer the opposite landing point. In tight terrain compare only
      // cells the launcher already approved for this order, to clear ramps.
      const prior=nextSpot.get(last),gap=Math.hypot(last.x-x,last.z-z)
      if(!prior||(prior.gap<6.55&&gap>prior.gap))nextSpot.set(last,{x,z,gap})
      last.units.push(unit)
      return
    }
    batches.delete(game)
    if (marine && delay > 0 && last && nextSpot.has(last)) {
      const point = nextSpot.get(last)
      if(point.gap>=6.55||point.gap>=Math.hypot(last.x-x,last.z-z)){
        x = point.x
        z = point.z
      }
    }
    const result = spawnPod.call(this, game, x, z, unit, marine ? 0 : delay)
    const pod = game.__pods?.falling.at(-1)
    if (marine && pod?.u === unit && !pod.units) {
      pod.units = [unit] // Also read by the game's roster reconciliation.
      if (models) models.flight(pod)
      shared.add(pod)
      batches.set(game, pod)
      queueMicrotask(() => { if (batches.get(game) === pod) batches.delete(game) })
      // The launcher writes each rider's charge to falling.at(-1).paid.
      // Preserve the full amount for the native in-flight cancellation refund.
      let total = 0
      Object.defineProperty(pod, 'paid', {
        configurable: true, enumerable: true,
        get() { return total },
        set(amount) { total += amount }
      })
    }
    return result
  }
  pods.land = function(game,pod) {
    const result = land.call(this,game,pod)
    if (models && shared.has(pod)) models.open(pod)
    return result
  }
  // Visitor pods have no squad ID to distinguish an allied passenger.
  if (!joint && models && visitPod && visitUpdate) {
    pods.visitPod = function(game,...args) {
      visitPod.call(this,game,...args)
      models.flight(game.__pods.falling.at(-1))
    }
    pods.visitUpdate = function(game,dt) {
      visitUpdate.call(this,game,dt)
      for (const p of game.__pods?.landed || []) if (p._v) models.open(p)
    }
  }
  pods.drop = function(game, ...args) {
    batches.delete(game)
    const state = game.__pods
    for (const pod of [...(state?.falling || []), ...(state?.landed || [])]) {
      if (!shared.has(pod) || !pod.u) continue
      for (const u of pod.units.slice(1)) {
        if (u.inbound) { u.inbound = false; u.away = null }
      }
    }
    return drop.call(this, game, ...args)
  }
  pods.deliver = function(game, pod) {
    if (!shared.has(pod)) return deliver.call(this, game, pod)
    const riders = pod.units
    delete pod.units
    shared.delete(pod)
    pod.u = null
    const used = new Set()
    for (const [index, u] of riders.entries()) {
      if (u.dead) continue
      // Reuse the game's walkability search, rearming, stats and events.
      const yaw = pod.yaw + (index+.5) * 2 * Math.PI / 5
      deliver.call(this, game, {...pod, u, yaw})
      const key = () => u.pos.x + ',' + u.pos.z
      if (used.has(key())) {
        // At a wall multiple exit angles can resolve to the same cell.
        const nav = game.nav
        search: for (let r = 1; nav && r <= 4; r++) {
          for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
            const x = u.pos.x + dx, z = u.pos.z + dz
            if (used.has(x + ',' + z) || nav.at(x,z) !== 0 ||
                Math.hypot(x-pod.x,z-pod.z) < 1.5) continue
            if (nav.at(x,u.pos.z) !== 0 && nav.at(u.pos.x,z) !== 0) continue
            u.pos.set(x,0,z)
            u.mesh?.position.copy(u.pos)
            break search
          }
        }
      }
      used.add(key())
    }
  }
  installed.add(pods)
}

export function playerPaint(library,choice) {
  const [plate,pad,trim,lens]=choice.colors
  const num=hex=>parseInt(hex.slice(1),16)
  const paint=library.playerLivery({col:trim,col2:pad,glyph:'star'})
  return {...paint,name:choice.name,base:num(plate),base2:num(pad),acc:num(trim),
    cloth:num(plate),lamp:num(lens),pat:'band',rust:.05}
}

// The game uses armour as a gear index. Give the actual unit a zone
// profile so penetration, flanking, wounds and deflections stay native.
export function protectMarine(u,profile,player){
  if(u.dead||u.isVehicle||u.civilian)return
  const prior=u.maxHp
  // Refit calculates bonuses from maxHp on first issue, then caches them
  // in hpBonus. Preserve injuries and existing kit, drill and veteran gains.
  // Enemy templates already supply baseHp. Migrate old garrisons only.
  if(prior>0&&prior<(player?profile.baseHp:240)&&Number.isFinite(u.hp)){
    const max=profile.baseHp+(player?Math.max(0,prior-100):0)
    if(u.hp>0)u.hp=Math.min(1,u.hp/prior)*max
    if(player&&Number.isFinite(u.hpBonus))u.hpBonus+=max-prior
    u.maxHp=max
  }
  const current=u.zones,plate=profile.zones
  if(current&&current.head>=plate.head&&current.torso>=plate.torso&&
      current.arm>=plate.arm&&current.leg>=plate.leg)return
  const value={}
  for(const [zone,rating] of Object.entries(plate))value[zone]=Math.max(current?.[zone]||0,rating)
  Object.defineProperty(u,'zones',{value,writable:true,configurable:true,enumerable:false})
}

export function apothecaryTorso(source,colors,mark) {
  const [primary,,trim]=colors
  const torso=source.torso.map(p=>{
    const color=({'#104832':primary,'#08291f':primary,'#ae8a47':trim})[p.color]
    return color?{...p,color}:p
  })
  if(mark){
    const [pattern,color]=mark
    for(const [x,y,w,h,angle] of pattern)
      torso.push({op:'box',color,size:[w,h,.015],at:[.386+x,.361+y,.245-Math.abs(x)*.36],rot:[0,x*5,angle]})
  }
  return torso
}

// Squad outfits normally apply to a whole population. Use a private render
// key during the synchronous body build, leaving the saved appearance, team,
// role, weapons and the ordinary squad outfit pool alone.
export function medicUniform(api,boot){
  const outfits=boot?.qC,wearing=new WeakMap()
  if(!outfits||!boot.YP?.[api.id+':apothecary']||!boot.e)return
  return function dress(u,heavy){
    if(!u.mesh||!u.body||u.dead||u.civilian||u.isVehicle||u.look?.kind!=='dropnaut')return
    const id=heavy?api.id+':indomitus':u.role==='medic'?api.id+':apothecary':undefined
    if(id===wearing.get(u.mesh))return
    const prior=outfits[id],G=boot.YP[id],mesh=u.mesh
    const look=id?{...u.look,kind:id,palette:false}:u.look
    let body
    try{
      if(id)outfits[id]=[{id,heads:G.heads,G}]
      body=boot.e(u.role,u.side,u.bodyRoster||u.roster,u.bodyVariant||'',look)
    }finally{
      if(id){
        if(prior===undefined)delete outfits[id]
        else outfits[id]=prior
      }
    }
    body.g.position.copy(mesh.position)
    body.g.quaternion.copy(mesh.quaternion)
    body.g.visible=mesh.visible
    mesh.parent?.add(body.g)
    mesh.removeFromParent()
    u.body=body
    body.indomitus=!!heavy
    u.mesh=body.g
    if(id)wearing.set(u.mesh,id)
  }
}

export function sizeMarines(api,range,scale,profile,joint) {
  const prefix=api.id+':opponent_'
  let dress,terms,pattern,heavyPlate,finish,pose
  const previous=new WeakMap()
  const guard={baseHp:profile.baseHp,zones:{...profile.zones,torso:28,arm:21}}
  function size(u,player=false) {
    if(player&&joint&&!joint.marine(u))return
    const {look}=u
    if(!look || (player?look.kind!=='dropnaut':!look.garb?.startsWith(prefix))) return
    const heavy=player&&terms?.wearing(u)
    const shield=player&&!u.armGone?.L&&(heavy?
      u.ironwakeGear?.off===api.id+':stormShield':
      u.weaponKey===api.id+':swordShield')
    const state=previous.get(u)
    if(state&&(state.heavy!==heavy||state.shield!==shield)){
      u.zones=state.base
      previous.delete(u)
    }
    protectMarine(u,profile,player)
    if((heavy||shield)&&!previous.has(u))previous.set(u,{base:u.zones,heavy,shield})
    if(heavy){
      protectMarine(u,shield?{baseHp:heavyPlate.baseHp,zones:{head:19,torso:42,arm:32,leg:26}}:heavyPlate,player)
    }else if(shield)protectMarine(u,guard,player)
    if(player&&dress){
      try{dress(u,heavy)}catch(err){dress=null;api.warn('Specialist appearance unavailable: '+err.message)}
    }
    const mesh=u.mesh
    if(!mesh?.scale)return
    if(finish)try{finish(u,player,heavy)}catch(err){
      finish=null
      api.warn('Using native outfit models: '+err.message)
    }
    pose?.(u,!!heavy)
    // Map the native 0.94–1.06 roll into the requested height band.
    const variation=Math.max(-1,Math.min(1,((look.h||1)-1)/.06))
    if(heavy){
      mesh.scale.y=(pattern.target+variation*.08)/1.8375
      return
    }
    const height=range.target+variation*(range.max-range.min)*.45
    mesh.scale.y=scale*height/range.target
  }
  function apply(game) {
    for(const u of game.squad||[]) size(u,true)
    for(const u of game.enemies||[]) size(u)
  }
  return {size,setPose(fn){pose=fn},setFinish(fn){finish=fn},setUniform(fn){dress=fn},setTerms(t,h,p){terms=t;pattern=h;heavyPlate=p},
    system:{name:'plateSize',init:apply,siteLoaded:apply,update:apply,every:.25}}
}
// The first three names keep the ids used by earlier saves.
function marineSlots(ns,spec) {
  const roles=Object.keys(spec.roles)
  return Array.from({length:9},(_,index)=>{
    const slot=roles[index]||'unit'+index
    const outfit=ns+':opponent_'+slot
    const troops=Object.fromEntries(roles.map(role=>[role,
      ns+':marine_'+(role===slot?role:slot+'_'+role)]))
    return {outfit,troops}
  })
}

// The game rolls specialties separately for every enemy. Map each roll
// to the equivalent specialty in one formation, without advancing its RNG.
export function marineTeams(ns,spec,buildBody,drops,scaleUnit) {
  const slots=marineSlots(ns,spec),specialties=new Map(),installed=new WeakSet()
  const uniforms=new Set(slots.map(slot=>slot.outfit)),opposition=ns+':opposition'
  for(const slot of slots) for(const [kind,id] of Object.entries(slot.troops))
    specialties.set(id,kind)

  function formation(seed,site,team) {
    // Anonymous guards at the same site share a fallback. Never use the
    // arrival time, order, or a transient engine-generated unit id.
    const key=JSON.stringify([ns,seed,site,team??null])
    let hash=0
    for(let i=0;i<key.length;i++) hash=(Math.imul(hash,31)+key.charCodeAt(i))|0
    return slots[(hash>>>0)%slots.length]
  }
  function resolve(seed,site,team,role) {
    const kind=specialties.get(role)
    return kind ? formation(seed,site,team).troops[kind] : role
  }
  function wavePlan(game,plan) {
    const seed=game.campaign?.seed,site=game.site?.id
    const summary=plan?.composition
    for(const spawn of plan?.spawns||[]) {
      const riders=spawn.ai?.drop?.roles
      if(Array.isArray(riders) && riders.some(k=>specialties.has(k)))
        spawn.ai.drop.roles=riders.map(k=>resolve(seed,site,spawn.ai.team,k))
      const old=spawn.role
      const role=resolve(seed,site,spawn.ai?.team,old)
      if (role===old) continue
      spawn.role=role
      if (summary?.counts?.[old]) {
        if (--summary.counts[old]===0) delete summary.counts[old]
        summary.counts[role]=(summary.counts[role]||0)+1
      }
    }
    for(const team of summary?.teams||[]) {
      if(Array.isArray(team.roles) && team.roles.some(k=>specialties.has(k)))
        team.roles=team.roles.map(role=>resolve(seed,site,team.id,role))
    }
  }
  function matchUniform(game,unit) {
    // A native officer can wear the roster's default armour. An untagged
    // guard can also be assigned to an existing team during native setup.
    if(!buildBody || !uniforms.has(unit?.look?.garb) || !unit.mesh) return
    const team=unit.ai?.team??unit.team?.members?.find(u=>u.ai?.team!=null)?.ai.team
    const slot=formation(game.campaign?.seed,game.site?.id,team)
    if(unit.look.garb===slot.outfit) return
    const kind=specialties.get(unit.role)
    const role=kind?slot.troops[kind]:unit.role
    const look={...unit.look,garb:slot.outfit}
    const body=buildBody(role,unit.side,unit.bodyRoster||unit.roster,unit.bodyVariant||'',look)
    const mesh=unit.mesh
    body.g.position.copy(mesh.position)
    body.g.quaternion.copy(mesh.quaternion)
    body.g.visible=mesh.visible
    mesh.parent?.add(body.g)
    mesh.removeFromParent()
    unit.body=body
    unit.mesh=body.g
    unit.look=look
    if(kind) unit.role=unit.archetype=role
  }
  function init(game) {
    // Garrisons, direct reinforcements and previously queued arrivals
    // bypass wavePlan. Apply the same rule before the body is built.
    if (installed.has(game) || typeof game.spawnEnemy!=='function') return
    const spawn=game.spawnEnemy
    game.spawnEnemy=function(x,z,ai,role,...rest) {
      if (!specialties.has(role) && ai?.roster!==opposition && ai?.faction!==opposition)
        return spawn.apply(this,arguments)
      const target=resolve(this.campaign?.seed,this.site?.id,ai?.team,role)
      const unit=spawn.call(this,x,z,ai,target,...rest)
      // The site's original roll is its saved garrison matching key.
      // Keep that signature even when its visible chapter was reassigned.
      if (target!==role && unit?.spawnSig?.startsWith(target+'|'))
        unit.spawnSig=role+unit.spawnSig.slice(target.length)
      matchUniform(this,unit)
      if(unit) scaleUnit?.(unit)
      return unit
    }
    drops?.install(game,specialties,formation)
    installed.add(game)
  }
  function restoreGame(c,save) {
    // Older live snapshots also restore role and appearance over the
    // newly built unit. Keep health, equipment, AI and spawn keys intact.
    const live=save?.live
    for(const record of live?.hostiles||[]) {
      const role=record.role||record.f?.archetype
      const kind=specialties.get(role)
      if(!kind && !uniforms.has(record.f?.look?.garb)) continue
      const slot=formation(c.seed,live.site,record.ai?.team)
      if(kind) record.role=slot.troops[kind]
      if(record.f) {
        if(kind) record.f.role=record.f.archetype=record.role
        if(record.f.look) record.f.look.garb=slot.outfit
      }
    }
  }
  return {name:'marineTeams',init,wavePlan,restoreGame,
    aboard(game){drops?.clear(game)},siteLoaded(game){drops?.clear(game)}}
}

// All enemy Marines share a single faction. None enter the vanilla
// recruitment pools, so other factions cannot field either Marine force.
export function oppositionPatches(ns,data,spec,base,side,op='add') {
  const enemy=side==='Loyalist'?'Chaos':'Loyalist'
  const {name,short,glyph,col,code,info,...chapters}=spec[enemy]
  const id=ns+':opposition', outfits={},troops={},weights={}
  // Retain the original three outfit and troop ids on both sides. Each
  // chapter has the same odds and the same three combat roles.
  const slots=marineSlots(ns,spec)
  const pool=[...new Set([...Object.values(chapters),...data.groups[enemy]])]
  if(pool.length!==9 || !data.groups[side]) throw Error('Invalid Marine roster')
  for (const [index,chapter] of pool.entries()) {
    const mark=data.marks[chapter]
    if(!data.schemes[chapter] || !data.groups[enemy].includes(chapter) || data.groups[side].includes(chapter))
      throw Error('Invalid enemy chapter '+chapter)
    const {outfit,troops:roles}=slots[index]
    const gear=recolor(base,data.schemes[chapter],mark && [data.patterns[mark[0]],mark[1]])
    delete gear.squad
    delete gear.whole
    gear.label=chapter
    outfits[outfit]=gear
    for(const [role,{title,weight,gun,...stats}] of Object.entries(spec.roles)){
      const soldier=roles[role]
      troops[soldier]={label:chapter+' '+title,weapon:ns+':'+gun,bodyLike:'soldier',outfit,maxHp:spec.marine.baseHp,...stats}
      weights[soldier]=weight
    }
  }
  const [hull,pad,trim,lens]=data.schemes[chapters.line].map(s=>parseInt(s.slice(1),16))
  const paint={hFatigue:hull,hArmor:hull,hHood:pad,hBand:trim,hRust:trim,hMetal:0x828990,visor:lens}
  const roster={name,faction:id,profile:'colonial',garb:ns+':opponent_line',aggression:1,landerChance:0,
    names:['Battle Brother','Veteran','Sergeant'],paint,weights,vehicles:[],air:[],drones:[],airChance:0}
  const faction={name,short,glyph,col,roster:id,aggression:.9,rep0:-100,trades:false,bribable:false,info,
    galaxy:{systems:3,from:['lost','frontier','syndicate','colonial'],like:'syndicate'}}
  const livery={k:id,name:short,base:hull,base2:pad,acc:trim,cloth:hull,lamp:lens,mark:'star',
    code,pat:'band',rust:.08,haz:false,kit:'colonial'}
  const rows={OUTFITS:outfits,ARCHETYPES:troops,ROSTERS:{[id]:roster},LIVERIES:{[id]:livery},
    GALAXY_KIT:{[id]:'colonial'},FACTIONS:{[id]:faction}}
  return Object.entries(rows).map(([table,values])=>({table,[op]:values}))
}

// Optional dependencies order data, but do not imply consent to run code.
// The Guard owner supplies the campaign-scoped identity and hire functions.
export function jointMuster(api){
  let joint
  if(api.mods?.has('local.imperialguard'))api.emit('local.imperialguard:joint',value=>{
    if(value?.v===1&&['marine','muster','recruit'].every(k=>typeof value[k]==='function'))joint=value
  })
  return joint
}

export default async function setup(api) {
  const joint=jointMuster(api)
  const data=await (await fetch(api.url+'chapters.json')).json()
  const spec=await (await fetch(api.url+'opposition.json')).json()
  const draftKey=api.id+':launch'
  let draft
  try { draft=JSON.parse(sessionStorage.getItem(draftKey)) } catch {}
  sessionStorage.removeItem(draftKey)
  const initial={side:'Loyalist',name:'Dark Angels',colors:data.schemes['Dark Angels']}
  function resolveChoice(choice) {
    // Older test saves may refer to a retired scheme. Keep the player's
    // allegiance even when their previous scheme has no current equivalent.
    const side=allegiance(data.groups,choice?.name)
    if (side) return {side,name:choice.name,colors:data.schemes[choice.name]}
    if (choice?.side==='Chaos') return {side:'Chaos',name:'Black Legion',colors:data.schemes['Black Legion']}
    return initial
  }
  // The title screen also builds a dummy campaign. Only its New Campaign
  // panel contains the picker. Real campaigns have no entry or shortcut.
  let preview,heads
  chapterMenu(data,initial,draftKey,value=>{preview=value;heads?.draw()})
  const chosen=resolveChoice(draft)
  const chapter=api.registerCampaignField('chapter',(_campaign,meta)=>meta?initial:chosen)
  const baseArmor=api.getTable('OUTFITS')[api.id+':plate']
  const heights=await (await fetch(api.url+'scale.json')).json()
  const sizes=sizeMarines(api,heights.primaris,baseArmor.scale,spec.marine,joint)
  // Register stable IDs before galaxy generation and save validation.
  // On restore the save supplies the actual allegiance before site loading.
  function configureEnemies(side,op){
    for(const patch of oppositionPatches(api.id,data,spec,baseArmor,side,op)) api.patchTable(patch)
  }
  configureEnemies(chosen.side,'add')
  const base = new URL('./assets/',document.baseURI).href
  const urls = [...document.querySelectorAll('link[rel="modulepreload"],script[type="module"][src]')]
    .map(el=>el.href||el.src)
  // Resource timing is optional. Keep the preload links and known Steam
  // filenames usable even when the renderer denies access to its history.
  try {
    for(const entry of globalThis.performance?.getEntriesByType?.('resource')||[]) urls.push(entry.name)
  } catch {}
  const three = urls.find(x=>x?.startsWith(base) && /\/three-[\w-]+\.js$/.test(x))
  const boot=urls.find(x=>x?.startsWith(base) && /\/boot-[\w-]+\.js(?:\?.*)?$/.test(x))
  let T,library,paint,buildBody,native,attachVehicleCard,specialFile,active=false
  try { T=await import(three || base+'three-BqrrMk75.js')
    // Steam 27744807 moved Mesh, Box3, InstancedMesh and material exports.
    if(T.O?.type==='MeshStandardMaterial' && T.w?.prototype && T.ae===2)
      T={...T,K:T.O,v:T.w,r:T.t,a5:T.a6,ac:T.ad,ad:T.ae} }
  catch (err) { api.warn('Using stock pod art: '+err.message) }
  try {
    const {engine}=await import(api.url+'build.js')
    const {game,native:bindings,special}=await engine(base,boot)
    native=bindings
    specialFile=special
    if(native)buildBody=native.e
    else api.warn('Native Marine guard uniform fallback is unavailable on this build')
    library=Object.values(game).find(x=>x?.PLAYER_LIVERY && typeof x.playerLivery==='function')
    if(!library) api.warn('Player vehicle paint API has changed')
  } catch(err) { api.warn('Vehicle livery unavailable: '+err.message) }
  const {enemyDrops}=await import(api.url+'enemy-drops.js')
  const {fitGunships,gunshipLabels}=await import(api.url+'gunships.js')
  const {fitGround,groundSystem}=await import(api.url+'ground.js')
  const {installBatteries}=await import(api.url+'mounted.js')
  const {installAircraft,installPlasma}=await import(api.url+'air-weapons.js')
  const {installMelee}=await import(api.url+'melee.js')
  const {installBolts}=await import(api.url+'bolts.js')
  installBolts(api)
  installMelee(api,native,joint)
  const specials=native&&specialFile&&await import(base+specialFile).catch(()=>null)
  if(native&&typeof specials?.launch!=='function')api.warn('Aircraft plasma launcher unavailable on this build')
  installPlasma(api,native)
  const {installHangar,wingSystem}=await import(api.url+'hangar.js')
  const {bikeBay}=await import(api.url+'bike-bay.js')
  const {pattern,terminators}=await import(api.url+'indomitus.js')
  const terms=terminators(api,native,sizes,joint)
  // The shoulder rack is not a primary, so the weapon loader never requests it.
  if(terms&&native?.k)try{await native.k([api.id+':cycloneModel'])}
  catch(err){api.warn('Cyclone model unavailable: '+err.message)}
  const {postures}=await import(api.url+'posture.js')
  sizes.setPose(postures(native))
  const {brothers,brotherName,armouredArms}=await import(api.url+'brothers.js')
  const {portraits}=await import(api.url+'portraits.js')
  const pool=await (await fetch(api.url+'high-gothic.json')).json()
  const helmets=await (await fetch(api.url+'helmets.json')).json()
  const men=brothers(api,pool,joint)
  const {installVox}=await import(api.url+'vox.js')
  // Male speech buffers are shared with human units on this build.
  if(!joint)installVox(native?.audio,api)
  armouredArms(native,terms,joint)
  const mounts=await fetch(api.url+'mounts.json').then(r=>r.json()).catch(()=>null)
  let armour
  if(native&&T)try{
    const {forge}=await import(api.url+'forge.js')
    const honours=await (await fetch(api.url+'honours.json')).json()
    armour=forge(T,native,api,await (await fetch(api.url+'ceramite.json')).json(),honours,data)
  }catch(err){api.warn('Using native equipment models: '+err.message)}
  heads=portraits(api,helmets,pool,terms,g=>preview||resolveChoice(g?.campaign?.[chapter]||chosen),joint)
  if(joint){
    joint.previewMarine=(cv,role,g)=>heads.paint(cv,resolveChoice(g.campaign[chapter]),false,role==='medic',true)
    joint.marineName=(name,role,g)=>brotherName(pool,name,role,new Set(g.squad.map(u=>u.name)))
  }
  if(terms)terms.heads=heads
  sizes.setTerms(terms,heights.gravisAndTerminator,spec.indomitus)
  const {transporter}=await import(api.url+'transporter.js')
  let fleet
  if(native&&T)try{
    const {fleetFoundry}=await import(api.url+'fleet.js')
    fleet=fleetFoundry(T,await (await fetch(api.url+'fleet.json')).json())
  }catch(err){api.warn('Using legacy vehicle meshes: '+err.message)}
  const heavy=transporter(api,native,T,fleet)
  const bay=bikeBay(api,native,terms)
  gunshipLabels(api,!!native && !['weapons-special-BdFFVJwA.js','weapons-special-DTznl0dK.js'].includes(specialFile))
  const drops=enemyDrops(api,data.schemes,T?colors=>makePods(T,colors,fleet):null)
  api.registerSystem(marineTeams(api.id,spec,buildBody,drops,u=>{
    sizes.size(u)
    if(globalThis.__game?.campaign)men.enemy(globalThis.__game,u)
  }))
  const models={flight(){},open(){}}
  function applyPaint(){
    if (library && paint && library.PLAYER_LIVERY.cur!==paint) library.PLAYER_LIVERY.cur=paint
  }
  function campaignInit(c){
    if (!c || active) return
    active=true
    const choice=resolveChoice(c[chapter])
    const {side}=choice
    c[chapter]=choice
    if (side!==chosen.side) configureEnemies(side,'patch')
    const mark=data.marks[choice.name]
    const id=api.id+':plate'
    if(terms&&choice.name!=='Dark Angels'){
      const term=api.id+':indomitus'
      const row=pattern(api.getTable('OUTFITS')[term],choice,mark&&[data.patterns[mark[0]],mark[1]])
      api.patchTable({table:'OUTFITS',patch:{[term]:row}})
    }
    try{
      const medic=api.id+':apothecary'
      const torso=apothecaryTorso(api.getTable('OUTFITS')[medic],choice.colors,mark&&[data.patterns[mark[0]],mark[1]])
      api.patchTable({table:'OUTFITS',patch:{[medic]:{torso}}})
      const dress=medicUniform(api,native)
      if(!dress)throw Error('role-specific body builder unavailable on this build')
      sizes.setUniform(dress)
    }catch(err){api.warn('Medics will wear squad plate: '+err.message)}
    if(choice.name!==initial.name) {
      const outfit=recolor(api.getTable('OUTFITS')[id],choice.colors,mark && [data.patterns[mark[0]],mark[1]])
      // Bodies baked during save decoding are cached by outfit id. The
      // campaign row gets its own id before the native restoreGame redress.
      api.patchTable({table:'OUTFITS',patch:{[id]:{squad:[]}},add:{[api.id+':chapterPlate']:outfit}})
    }
    if(armour)sizes.setFinish(armour(choice))
    if (library) {paint=playerPaint(library,choice);applyPaint()}
    if (T) Object.assign(models,makePods(T,choice.colors,fleet))
    try {fitGround(api,choice.colors,mark && [data.patterns[mark[0]],mark[1]],mounts,fleet)}
    catch(err) {api.warn('Garage replacement failed: '+err.message)}
    try {installBatteries(api,native)}
    catch(err) {api.warn('Vehicle weapons unavailable: '+err.message)}
    try {fitGunships(api,choice.colors,fleet)}
    catch(err) {api.warn('Gunship replacement failed: '+err.message);return}
    try {installAircraft(api,native,specials)}
    catch(err) {api.warn('Aircraft armament unavailable: '+err.message)}
    try {heavy?.fit(choice.colors,mark && [data.patterns[mark[0]],mark[1]])}
    catch(err) {api.warn('Transporter model unavailable: '+err.message)}
    try {fleet?.prime(native,api.id,paint)}
    catch(err) {api.warn('Vehicle preload failed: '+err.message)}
    try {attachVehicleCard=installHangar(api,native,T,bay,heavy,models,choice.name)}
    catch(err) {api.warn('Gunship deck UI unavailable: '+err.message)}
  }
  const field = api.registerCampaignField('muster',()=>false)
  function attach(game) {
    if(game?.ui)attachVehicleCard?.(game)
    const sys = globalThis.__sys
    install(sys?.get?.('assaultpods') || sys?.assaultpods,T?models:null,terms,joint)
    applyPaint()
  }
  function init(game) {
    attach(game)
    men.init(game)
    const c = game.campaign
    if (!c || c[field] || !game.squad?.length || !game.addRecruit) return
    if(joint&&!joint.muster(game)){
      // An imported Guard campaign must not receive free Marines, even
      // when it is subsequently opened with Twin Drop alone.
      c[field]=true
      return
    }
    const roles = ['rifleman','gunner','medic','rifleman']
    const count = Math.min(4,10-game.squad.length)
    for (let i=0; i<count; i++) {
      const weapon = ['rifle','mg','smg','rifle'][i]
      const u = game.addRecruit({...(joint?{ironwake:true}:{}),name:c.seed+'/muster/'+i,role:roles[i],weapon,armour:1,kit:'none',
        rank:'Pvt.',history:'Astartes strike force.'})
      if (u) {
        game.party.add(u.id)
        const team = c.teams?.list.find(t=>t.id===c.teams.sel) || c.teams?.list[0]
        if (team && team.ids.length<10 && !team.ids.includes(u.id)) team.ids.push(u.id)
      }
    }
    c[field] = true
    game.ui?.refreshRoster?.()
  }
  api.registerSystem({name:'squadpod',campaignInit,campaignLoaded:applyPaint,init,siteLoaded:attach,
    every:1,update:applyPaint})
  api.registerSystem(sizes.system)
  api.registerSystem(groundSystem(api,native,T))
  api.registerSystem(wingSystem(api,native))
  attach()
}

// One merged mesh per pod, shared between deployments. Five fins frame
// the engine, with the door in each bay folding down into a loading ramp.
export function makePods(T,colors,fleet) {
  const material = new T.K({vertexColors:true,roughness:.68,metalness:.23})
  const [plate,pad,trim,lens]=colors.map(c=>parseInt(c.slice(1),16))
  const dark=0x172235, steel=0x808994, gold=0xf3ab32
  function build(open) {
    const positions=[], colors=[]
    function add(geo,color,angle=0) {
      geo.rotateY(angle)
      const a=geo.attributes.position, c=new T.C(color)
      for (const j of geo.index.array) {
        positions.push(a.getX(j),a.getY(j),a.getZ(j))
        colors.push(c.r,c.g,c.b)
      }
    }
    const drum=(top,bottom,h,y,color)=>add(new T.c(top,bottom,h,10).translate(0,y,0),color)
    drum(1.04,1.12,.24,.14,dark)
    drum(1.07,1.07,.09,.3,steel)
    drum(.36,.5,2.05,1.36,dark)
    drum(.68,.73,.38,2.28,plate)
    drum(.53,.57,.21,2.56,steel)
    drum(.38,.42,.42,2.86,dark)
    drum(.34,.34,.08,3.08,steel)
    for (let i=0;i<5;i++) {
      const a=i*Math.PI*2/5, b=a+Math.PI/5
      const box=(w,h,d,x,y,z,col,tilt=0,angle=a,roll=0)=>
        add(new T.B(w,h,d).rotateZ(roll).rotateX(tilt).translate(x,y,z),col,angle)
      box(.35,2.36,.51,0,1.37,1,plate,-.18)
      box(.25,1.35,.06,0,1.49,1.245,steel,-.18)
      box(.4,.66,.49,0,.52,1.17,pad)
      box(.17,.05,.041,0,.758,1.42,lens)
      for(let j=0;j<4;j++)box(.24,.047,.04,0,.39+j*.09,1.42,dark)
      box(.31,1.51,.41,0,3.07,.619,plate,-.24)
      box(.33,.105,.44,0,2.43,.78,trim,-.24)
      box(.32,.08,.42,0,3.79,.445,trim,-.24)
      box(.53,1.3,.17,0,1.14,.47,steel,0,b)
      box(.44,1.17,.13,0,1.18,.57,dark,0,b)
      box(.51,.16,.32,0,.63,.62,steel,0,b)
      box(.62,.19,.17,0,2.09,.73,pad,0,b)
      box(.29,.051,.03,0,2.1,.824,trim,0,b)
      if (open) {
        box(.96,.115,1.57,0,.178,1.66,dark,.16,b)
        for(let j=0;j<11;j++)box(.75,.052,.09,0,.34-j*.019,1.07+j*.119,steel,.16,b)
        for(const x of [-.45,.45])box(.092,.13,1.55,x,.204,1.66,plate,.16,b)
        for(let j=-2;j<=2;j++)box(.114,.035,.17,j*.18,.135,2.35,gold,.16,b)
      } else {
        box(1.04,2.06,.14,0,1.24,.925,plate,-.12,b)
        box(.74,1.43,.09,0,1.25,1.013,steel,-.12,b)
      }
    }
    const geo=new T.e(), Attribute=new T.B().attributes.position.constructor
    geo.setAttribute('position',new Attribute(new Float32Array(positions),3))
    geo.setAttribute('color',new Attribute(new Float32Array(colors),3))
    geo.computeVertexNormals()
    return geo
  }
  const sealed=fleet?.pod('podSealed',colors)||build(false)
  const deployed=fleet?.pod('podOpen',colors)||build(true), shown=new WeakSet()
  return {
    sealed,deployed,material,
    create() {
      const mesh=new T.v(sealed,material)
      mesh.castShadow=mesh.receiveShadow=true
      return mesh
    },
    flight(p) { if (p?.mesh) {p.mesh.geometry=sealed; p.mesh.material=material} },
    open(p) {
      const holder=p.holder
      if (!holder || shown.has(holder)) return
      shown.add(holder)
      const mesh=new T.v(deployed,material)
      mesh.castShadow=mesh.receiveShadow=true
      mesh.position.copy(holder.position)
      mesh.rotation.y=p.yaw
      holder.visible=false
      holder.parent?.add(mesh)
      const remove=holder.removeFromParent
      holder.removeFromParent=function(){mesh.removeFromParent();return remove.call(this)}
    }
  }
}

