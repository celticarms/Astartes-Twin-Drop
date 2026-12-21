import {joint,hang} from './posture.js'
// Blender exports, in rig coordinates. Retain the original animated joints,
// simulation, loadout ids and hitboxes. Never mutate a stock geometry.
function buffers(T,model,color,offset=0,decals=[],detail=[]){
  const pos=[],norm=[],tint=[],indices=[],emission=[]
  function read(row){
    const bytes=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0))
    const v=new DataView(bytes(row.v).buffer),i=new DataView(bytes(row.i).buffer)
    const base=pos.length/3
    const palette=row.palette.map((key,k)=>new T.C(color(key,k)))
    for(let n=0;n<v.byteLength;n+=10){
      const j=v.getUint8(n+9),c=palette[j]
      pos.push(v.getInt16(n,true)*.0001+offset,v.getInt16(n+2,true)*.0001,v.getInt16(n+4,true)*.0001)
      norm.push(v.getInt8(n+6)/127,v.getInt8(n+7)/127,v.getInt8(n+8)/127)
      tint.push(c.r,c.g,c.b)
      emission.push(row.lamps?.length&&['field','arc','blue'].includes(row.palette[j])?1:0)
    }
    for(let n=0;n<i.byteLength;n+=2)indices.push(base+i.getUint16(n,true))
  }
  read(model)
  for(const d of detail)read(d)
  for(const p of decals){
    const g=new T.B(...p.size),c=new T.C(p.color),start=pos.length/3
    const [x,y,z]=p.rot||[0,0,0]
    g.rotateZ(z).rotateY(y).rotateX(x).translate(...p.at)
    pos.push(...g.attributes.position.array)
    norm.push(...g.attributes.normal.array)
    for(let i=0;i<g.attributes.position.count;i++){tint.push(c.r,c.g,c.b);emission.push(0)}
    for(const i of g.index.array)indices.push(start+i)
    g.dispose()
  }
  const geo=new T.e()
  for(const [key,data,size] of [['position',pos,3],['normal',norm,3],['color',tint,3],['field',emission,1]])
    geo.setAttribute(key,new T.F(data,size))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  geo.name='Ironwake • Blender'
  return geo
}

// A depth-tested halo around the physical aperture. Project the light along
// each blade edge in view space. Follow the same depth slope as the edge.
export function glow(T,lines,color,eyes=false,instanced=!eyes){
  const g=new T.e(),pos=[],spans=[],params=[],corners=[]
  for(const [x,y,z,dx,dy,dz,r,opacity] of lines){
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      pos.push(x,y,z);spans.push(dx,dy,dz);params.push(r,opacity);corners.push(a,b)
    }
  }
  for(const [name,data,n] of [['position',pos,3],['halfAxis',spans,3],['lamp',params,2],['corner',corners,2]])
    g.setAttribute(name,new T.F(data,n))
  const shader=new T.ac({
    transparent:true,depthTest:true,depthWrite:false,toneMapped:false,blending:T.ad,
    uniforms:{tint:{value:new T.C(color)},visor:{value:eyes?1:0}},
    vertexShader:`
      attribute vec3 halfAxis;
      attribute vec2 lamp, corner;
      varying vec2 delta, axis;
      varying float strength;
      uniform float visor;
      void main(){
        mat4 m=modelViewMatrix;
        #ifdef USE_INSTANCING
          m=m*instanceMatrix;
        #endif
        float scale=max(.0001,length(m[0].xyz));
        vec3 d=mat3(m)*halfAxis;
        float radius=lamp.x*scale;
        vec4 p=m*vec4(position,1.);
        axis=d.xy/radius;
        delta=corner*(abs(axis)+1.);
        float t=clamp(dot(delta,axis)/max(.00001,dot(axis,axis)),-1.,1.);
        p.xy+=delta*radius;
        p.z+=t*d.z+.006*scale;
        strength=lamp.y*mix(1.,smoothstep(.04,.5,m[2].z/scale),visor);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      varying vec2 delta, axis;
      varying float strength;
      void main(){
        float t=clamp(dot(delta,axis)/max(.00001,dot(axis,axis)),-1.,1.);
        vec2 d=delta-axis*t;
        float d2=dot(d,d);
        float a=(.69*exp(-4.8*d2)+.31*exp(-36.*d2))*(1.-smoothstep(.65,1.,d2));
        gl_FragColor=vec4(tint,a*strength);
        #include <colorspace_fragment>
      }`
  })
  return ()=>{
    const m=instanced?new T.a5(g,shader,0):new T.v(g,shader)
    m.name=eyes?'Ironwake • lenses':'Ironwake • field'
    m.frustumCulled=false
    m.userData.noInstance=true
    m.raycast=()=>{}
    return m
  }
}

// Add only Marine gauntlets to the native instanced forearm pass. The
// output buffer is shared by every matching suit in this view.
function gauntlets(T,boot){
  const proto=boot.a0y.ArmRig.prototype,pose=proto.poseOne,end=proto.end
  const finishes=new WeakMap(),groups=new WeakMap()
  const enamel=new T.K({vertexColors:true,roughness:.56,metalness:.17})
  proto.poseOne=function(u,upper){
    const first=this.n,rig=this.fm
    const result=pose.apply(this,arguments)
    let group=groups.get(rig)
    if(first===0&&group)for(const m of group.values())m.count=0
    const geo=finishes.get(u.body?.upper?.children[0]?.geometry)
    if(!geo||this.n===first)return result
    if(!group){group=new Map();groups.set(rig,group)}
    let m=group.get(geo)
    if(!m){
      m=new T.a5(geo,enamel,rig.instanceMatrix.count)
      m.count=0
      m.name='Ironwake • gauntlets'
      m.frustumCulled=false
      m.userData.noInstance=true
      group.set(geo,m)
      rig.add(m)
    }
    const src=rig.instanceMatrix.array
    m.instanceMatrix.array.set(src.subarray(first*16,this.n*16),m.count*16)
    m.count+=this.n-first
    return result
  }
  proto.end=function(){
    const result=end.apply(this,arguments)
    const group=groups.get(this.fm)
    if(group)for(const m of group.values()){
      if(!this.n)m.count=0
      m.visible=m.count>0
      if(m.visible)m.instanceMatrix.needsUpdate=true
    }
    return result
  }
  return finishes
}

export function forge(T,boot,api,atlas,honours,data){
  const proto=boot.a0y.HandWeapons.prototype
  const arms=new Map(),done=new WeakSet(),original=proto.kind
  const steel=new T.K({vertexColors:true,roughness:.52,metalness:.23})
  const enamel=new T.K({vertexColors:true,roughness:.4,metalness:.21})
  const linen=new T.K({vertexColors:true,roughness:.89,metalness:0,side:2})
  const cloth=new Map()
  function drape(chaos){
    if(!cloth.has(chaos)){
      const g=buffers(T,honours.tabard,(tag,i)=>chaos?['#47161a','#ac3734'][i]:tag)
      g.translate(0,0,-.225)
      cloth.set(chaos,g)
    }
    return cloth.get(chaos)
  }
  // Emission belongs to the lit parts only. It remains visible at night.
  steel.onBeforeCompile=s=>{
    s.vertexShader='attribute float field; varying float power;\n'+s.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n power=field;')
    s.fragmentShader='varying float power;\n'+s.fragmentShader.replace(
      '#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=power*diffuseColor.rgb*1.45;')
  }
  function baked(id){
    if(!arms.has(id)){
      const spec=atlas.hands[id]
      const geometry=buffers(T,spec,(_,i)=>spec.colors[i])
      const field=spec.lamps.length&&glow(T,spec.lamps,'#24beff')
      arms.set(id,{geometry,field})
    }
    return arms.get(id)
  }
  proto.kind=function(id){
    const batch=original.apply(this,arguments),m=batch?.im
    if(!atlas.hands[id]||!m?.isInstancedMesh||done.has(m))return batch
    done.add(m)
    try{
      const {geometry,field}=baked(id)
      if(field){
        const halo=field()
        halo.instanceMatrix=m.instanceMatrix
        Object.defineProperty(halo,'count',{get:()=>m.count})
        m.add(halo)
      }
      m.geometry=geometry
      m.material=steel
    }catch(err){api.warn('Using native model for '+id+' • '+err.message)}
    return batch
  }
  const fitted=new WeakSet(),gloves=gauntlets(T,boot)
  return choice=>{
    const outfits=api.getTable('OUTFITS'),suits=new Map(),ns=api.id+':'
    function uniform(which,key){
      if(suits.has(key))return suits.get(key)
      const row=outfits[key],src=atlas.suits[which]
      const chapter=key.startsWith(ns+'opponent_')?row.label:choice.name
      const chaos=data.groups.Chaos.includes(chapter)
      const death=which==='indomitus'&&chapter==='Dark Angels'
      const term=which==='indomitus'
      const tr=row.torso.slice()
      // The Indomitus pattern removes five Deathwing parts, preserving
      // the Crux on the opposite shoulder. Realign Blender material ids.
      if(term&&!death)for(const i of [35,40,41,43,44])tr.splice(i,0,null)
      const sections={T:tr,L:row.leg,P:row.gears[0],H:row.heads[0]}
      const thread=term?{fabric:death?'#0b492e':chaos?'#941d29':'#e6cda0',
        lining:death?'#071f18':chaos?'#321319':'#604834',trim:death?'#d8a448':tr[7].color,
        ruby:'#af1424',ivory:'#fff0cc'}:{}
      const color=tag=>tag[0]==='#'?tag:thread[tag]||sections[tag[0]][Number(tag.slice(1))].color
      const details=[]
      const marks=tr.slice(term?46:35)
      if(term){
        details.push(honours.armature)
        if(!chaos)details.push(honours.vow)
        if(death)details.push(honours.brokenSword)
      }
      if(which==='plate'){
        if(!chaos)details.push(honours.seal)
        if(chapter==='Dark Angels')details.push(honours.badge)
        else if(!data.marks[chapter]){
          // Field markings for suits without a bespoke chapter motif.
          const tint=data.schemes[chapter][4]
          for(const [x,y,w,h,angle] of data.patterns[chaos?'rune':'tactical'])
            marks.push({color:tint,size:[w,h,.018],at:[-.406+x,.409+y,.247-Math.abs(x)*.3],rot:[0,x*5,angle]})
        }
      }
      const upper=buffers(T,src.upper,color,0,marks,details)
      const gloveColors={plate:row.paint.vest,trim:term?tr[7].color:tr[1].color,seal:'#191f25',steel:'#697781'}
      gloves.set(upper,buffers(T,atlas.bracer,k=>gloveColors[k]))
      const light=glow(T,src.eyes.map(([x,y,z,w,h,a])=>
        [x,y,z,.42*w*Math.cos(a),.42*w*Math.sin(a),0,.094,.93]),row.paint.eyes,true)
      const tabard=term?buffers(T,honours.mantle,color,0,[],death?[honours.embroidered]:[]).translate(0,0,-.263):drape(chaos)
      const set={upper,light,tabard,legL:buffers(T,src.leg,color,-.067),legR:buffers(T,src.leg,color,.067)}
      if(src.shin&&src.thigh)for(const [part,x] of [['legL',-.067],['legR',.067]])
        set[part+'Joint']=[buffers(T,src.thigh,color,x),buffers(T,src.shin,color,x)]
      suits.set(key,set)
      return set
    }
    return (u,player,heavy)=>{
      const b=u.body
      if(!b?.merged||fitted.has(b)||u.civilian||u.dead||u.isVehicle)return
      const which=heavy?'indomitus':player&&u.role==='medic'?'apothecary':'plate'
      const key=!player?u.look.garb:ns+(which==='plate'&&choice.name!=='Dark Angels'?'chapterPlate':which)
      if(!outfits[key])return
      const set=uniform(which,key)
      const nodes=['upper','legL','legR'].map(k=>[k,b[k]?.children.find(m=>m.isMesh&&m.castShadow)])
      if(nodes.some(([,m])=>!m))return
      // The private palette pool caches the original indexed meshes.
      // Opt out only for these dressed bodies. Keep the native emissive
      // pass (lenses, apothecary optic, beacon) and all animation parents.
      b.pool=null
      for(const [part,m] of nodes){
        m.geometry=set[part]
        m.material=enamel
        m.name='Ironwake • '+which+' '+part
        if(set[part+'Joint'])joint(T,m,...set[part+'Joint'])
      }
      hang(b,new T.v(set.tabard,linen),heavy)
      const lenses=set.light()
      lenses.rotation.copy(nodes[0][1].rotation)
      b.upper.add(lenses)
      fitted.add(b)
    }
  }
}
