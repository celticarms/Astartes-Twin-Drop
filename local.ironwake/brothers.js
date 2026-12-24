// Map the native seeded crew roll to a fixed name pool. Never advance the
// campaign random stream. The preview and actual recruits use the same input.
export function brotherName(pool,source,role,used=new Set()){
  let h=2166136261
  for(const ch of String(source)+'/'+role)h=Math.imul(h^ch.charCodeAt(0),16777619)
  const n=pool.first.length,m=pool.last.length
  for(let i=0;i<n*m;i++){
    const j=((h>>>0)+i*(n+1))%(n*m)
    const name=pool.first[j%n]+' '+pool.last[Math.floor(j/n)]
    if(!used.has(name))return name
  }
  return pool.first[0]+' '+pool.last[0]+' '+(used.size+1)
}

export function brothers(api,pool,joint){
  const field=api.registerCampaignField('brothers',()=>false)
  const installed=new WeakSet()
  const voice=u=>{
    u.sex='m';u.female=false
    // Existing saves can still have a voice from before the armour refit.
    // A soldier keeps the same native voice id across suit changes.
    if(!/^m[1-4]$/.test(u.voice)){
      let h=17
      for(const c of String(u.id??u.name))h=Math.imul(h,31)+c.charCodeAt(0)
      u.voice='m'+(1+(h&3))
    }
  }
  const stock=/^(Mara|Idris|Lena|Tomas|Yuki|Dmitri|Asha|Bram|Cole|Dara|Ezra|Faye|Gael|Hana|Ilya|Jun|Kofi|Lior|Mina|Nils|Oya|Pax|Quill|Rhea|Sami|Tamsin|Udo|Vera|Wren|Xan|Yara|Zeno|Anouk|Bastien|Chidi|Darya|Emeka|Freya) [A-Za-z'-]+$/
  function init(g){
    if(!g?.campaign||!g.squad?.length)return
    const c=g.campaign
    if(!c[field]){
      const taken=new Set(g.squad.map(u=>u.name))
      for(const u of g.squad){
        if(u.civilian||u.isVehicle||u.dead||joint&&!joint.marine(u)||!stock.test(u.name))continue
        u.name=brotherName(pool,u.name,u.role,taken)
        taken.add(u.name)
      }
      c[field]=true
    }
    for(const u of g.squad)if(!u.isVehicle&&!u.civilian&&(!joint||joint.marine(u)))voice(u)
    if(!g.addRecruit||installed.has(g))return
    installed.add(g)
    const add=g.addRecruit
    g.addRecruit=function(options){
      if(!options||options.civilian||options.isVehicle)return add.apply(this,arguments)
      if(joint&&!joint.recruit(options))return add.apply(this,arguments)
      const used=new Set(this.squad.map(u=>u.name))
      const name=brotherName(pool,options.name||c.seed+':'+this.squad.length,options.role,used)
      const spec={...options,name,sex:'m',female:false}
      if(joint){
        spec.ironwake=true
        const gun=api.id+':'+(options.role==='gunner'?'heavyBolter':'bolter')
        const standard=joint.standard?.(options)??!spec.weapon?.includes(':')
        if(standard&&api.getTable('WEAPONS')?.[gun])spec.weapon=gun
      }
      const unit=add.call(this,spec)
      if(unit&&(!joint||joint.marine(unit)))voice(unit)
      return unit
    }
  }
  const foes=new WeakSet()
  function enemy(g,u){
    if(!u?.look?.garb?.startsWith(api.id+':opponent_')||foes.has(u))return
    foes.add(u)
    voice(u)
    u.name=brotherName(pool,g.campaign.seed+'/'+g.site?.id+'/'+u.id,u.role)
  }
  api.registerSystem({name:'battleBrothers',init,siteLoaded:init,every:.5,update(g){
    for(const u of g.enemies||[])enemy(g,u)
  }})
  return {init,enemy}
}

// Native limbs point along local -Y. Change the cross-section of the two
// instances after IK, leaving elbows, hand transforms and weapon grips fixed.
export function thicken(array,index,k){
  const i=index*16
  for(const j of [0,1,2,8,9,10])array[i+j]*=k
}
export function armouredArms(boot,terms,joint){
  const proto=boot?.a0y?.ArmRig?.prototype,pose=proto?.poseOne
  if(!pose)return
  proto.poseOne=function(u,upper){
    const start=this.n
    const res=pose.apply(this,arguments)
    if(!u.civilian&&((u.look?.kind==='dropnaut'&&(!joint||joint.marine(u)))||u.look?.garb?.startsWith('local.ironwake:opponent_'))){
      const heavy=terms?.wearing(u)||u.body?.indomitus
      for(let i=start;i<this.n;i++){
        thicken(this.im.instanceMatrix.array,i,heavy?1.65:1.33)
        thicken(this.fm.instanceMatrix.array,i,heavy?1.85:1.43)
      }
    }
    return res
  }
}
