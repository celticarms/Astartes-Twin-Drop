import {recipe as palette} from './gunships.js'

// Each tile has a millimetre XYZ stream with split corner normals and an
// unsigned 16-bit triangle list. Never bake the preview chapter into a hull.
function bytes(s){
  const str=atob(s),b=new Uint8Array(str.length)
  for(let j=0;j<str.length;j++)b[j]=str.charCodeAt(j)
  return new DataView(b.buffer)
}
function geometry(T,entries,paint){
  const pos=[],normal=[],detail=[],indices=[]
  for(const [tile,[v,i]] of entries){
    const verts=bytes(v),faces=bytes(i),base=pos.length/3
    const rgb=paint&&new T.C(paint[tile].color)
    for(let j=0;j<verts.byteLength;j+=9){
      const x=verts.getInt16(j,true)*.001,y=verts.getInt16(j+2,true)*.001,z=verts.getInt16(j+4,true)*.001
      pos.push(x,y,z)
      normal.push(verts.getInt8(j+6)/127,verts.getInt8(j+7)/127,verts.getInt8(j+8)/127)
      if(rgb)detail.push(rgb.r,rgb.g,rgb.b)
      else detail.push(x+.45*z,y-.6*z)
    }
    for(let j=0;j<faces.byteLength;j+=2)indices.push(base+faces.getUint16(j,true))
  }
  const geo=new T.e()
  geo.setAttribute('position',new T.F(pos,3))
  geo.setAttribute('normal',new T.F(normal,3))
  geo.setAttribute(paint?'color':'uv',new T.F(detail,paint?3:2))
  geo.setIndex(indices)
  return geo
}

export function fleetFoundry(T,models){
  if(!models.podOpen||!models.podSealed||!T.F)throw Error('Incomplete vehicle library')
  return {
    // This build's worker accepts only serialized JSON recipes. Bake the
    // code recipes in the renderer before the game queues its preload jobs.
    prime(boot,id,paint){
      for(const key of Object.keys(models)){
        if(key==='podOpen'||key==='podSealed')continue
        const prop=id+':'+key
        const def=boot.dK(prop)
        if(def?.bbox)boot.o(prop,def.bbox)
      }
      // Garage prefetch requests a separate painted cache entry even
      // when a scripted hull is already coloured. Use the game's own
      // variant keys and keep these recipes on the renderer as well.
      if(!paint||!boot.vehicleJobs||!boot.variantProp)return
      for(const kind of ['buggy','bike','apc','tank']){
        for(const job of boot.vehicleJobs(kind,'friendly',{livery:paint})){
          if(job.id?.startsWith(id+':')&&models[job.id.slice(id.length+1)]&&job.vk?.startsWith(job.id+':'))
            boot.variantProp(job.id,job.paint,job.vk.slice(job.id.length+1))
        }
      }
    },
    recipe(key,base){
      const model=models[key]
      if(!model)return base
      const entries=Object.entries(model.tiles)
      const marks=base.parts.filter(p=>p.tile==='mark'&&(p.d===.025||p.d===.037))
      const [x,y,z]=model.fit
      return {name:base.name,bbox:base.bbox,worlds:base.worlds,build(P){
        P.origin=[0,0]
        const tiles={...base.tiles,coil:{color:'#469ffe',mat:'glass'}}
        for(const [id,row] of Object.entries(tiles)){
          if(!model.tiles[id]&&!(id==='mark'&&marks.length))continue
          P.tile(id,brush=>{
            brush.fill(row.color)
            const noise=row.fx?.find(f=>f[0]==='mottle')
            if(noise)brush.mottle(noise[1])
          },{mat:row.mat})
        }
        for(const entry of entries){
          const geo=geometry(T,[entry])
          P.add(entry[0],geo,{uvWhole:true})
          geo.dispose()
        }
        // Campaign heraldry stays separate from the Blender paint masks.
        for(const p of marks)P.box(p.tile,p.w*x,p.h*y,p.d*z,p.x*x,(p.y-model.floor)*y,p.z*z,
          {center:true,rx:p.rx,ry:p.ry,rz:p.rz})
      }}
    },
    pod(key,colors){
      const tiles=palette(key,[],colors).json.tiles
      tiles.hazard={color:'#efad32'}
      const geo=geometry(T,Object.entries(models[key].tiles),tiles)
      geo.name='Ironwake '+key
      return geo
    }
  }
}
