import {brotherName} from './brothers.js'

const shade=(hex,k,light=0)=>'#'+hex.slice(1).match(/../g).map(v=>
  Math.min(255,Math.round(parseInt(v,16)*k+light)).toString(16).padStart(2,'0')).join('')
export function helmet(ctx,art,choice,heavy,medic,wide=false){
  const [base,pad,trim,lens,,helm=base]=choice.colors
  const wing=heavy&&choice.name==='Dark Angels'
  const white=!heavy&&medic
  const plate=wing?'#e0d3ae':white?'#e4e8e5':helm
  const palette={K:'#081117','#':'#050b10',P:plate,D:shade(plate,.67),H:shade(plate,1.05,23),
    L:shade(plate,1.12,45),S:'#46535a',M:'#8799a0',R:lens,W:shade(lens,1,145),
    G:white?'#b40c21':wing?'#b98c42':trim}
  const w=wide?36:24,off=(w-24)/2
  ctx.canvas.width=w
  ctx.canvas.height=24
  function rect(c,x,y,a,b){ctx.fillStyle=c;ctx.fillRect(x,y,a,b)}
  rect('#152530',0,0,w,24)
  for(let i=0;i<12;i++)rect(shade('#1e3540',1-i*.036),0,i*2,w,2)
  for(const s of [-1,1]){
    const x=s===-1?0:w-9,p=wing?plate:pad
    rect('#0a1418',x,16,9,8)
    rect(shade(p,.67),x,17,9,7)
    rect(p,x+1,17,7,4)
    rect(shade(p,1.08,32),x+1,17,7,1)
    rect(palette.G,x,21,9,2)
  }
  const rows=heavy?art.indomitus:art.tacticus
  for(const [y,row] of rows.entries())for(let x=0;x<12;x++){
    const k=row[x]
    if(k==='.')continue
    rect(palette[k],off+x,y,1,1)
    rect('PHL'.includes(k)?shade(palette[k],.83):palette[k],off+23-x,y,1,1)
  }
  if(heavy){
    rect('#081117',off+3,0,5,5)
    rect('#637078',off+4,1,3,3)
    rect(lens,off+4,1,2,2)
    rect(palette.W,off+4,1,1,1)
    if(wing){
      rect('#0a512f',off+7,21,10,2)
      rect('#e6d8b4',off+11,21,2,3)
    }
  }else{
    rect('#091316',off+10,3,4,1)
    if(white){
      rect('#ae0c27',off+11,2,2,6)
      rect('#0b1921',off+2,6,5,5)
      rect('#29b8de',off+3,7,3,3)
      rect('#c2ffff',off+3,7,2,1)
    }
  }
  return wing?'Deathwing':heavy?'Indomitus':white?'Apothecary':'Mk X'
}

export function portraits(api,art,pool,terms,choiceFor,joint){
  const style=document.createElement('style')
  style.textContent=`
  .dz-art:has(>canvas[data-iw-head])>.dz-art__i{display:none!important}
  .dz-art>canvas[data-iw-head]{display:block!important;visibility:visible!important;object-fit:contain;
    height:100%!important;width:100%!important}
  .is-kia canvas[data-iw-head]{filter:grayscale(1)}
  canvas[data-iw-head]{image-rendering:pixelated}
  canvas[data-iw-head][data-iw-render]{image-rendering:auto!important}
  .hud-sold__nm .iw-mini{width:16px;height:16px;align-self:center;flex:none;pointer-events:none}
  #iw-plate .iw-mini{width:26px;height:26px;flex:none}
  .tm-row .iw-mini{height:22px;width:22px}
  `
  document.head.append(style)
  let g,scheduled=false
  // Fetch only portraits that are actually displayed. The small pixel
  // helmet is kept as a placeholder if a texture is slow or unavailable.
  const cache=new Map()
  function portrait(name,role){
    const file=name.toLowerCase().replace(/[^a-z]/g,'')+'-'+role+'.png'
    if(!cache.has(file)){
      const image=new Image()
      image.src=api.url+'portraits/'+file
      cache.set(file,image.decode().then(()=>image).catch(()=>{
        api.warn('Portrait could not be loaded • '+file)
        return null
      }))
    }
    return cache.get(file)
  }
  const selector='canvas[data-portrait],canvas[data-lo-pt],.hud-sold[data-id],.tm-row[data-tm-row]'
  function paint(canvas,choice,heavy,medic,wide){
    const key=choice.name+'/'+!!heavy+'/'+!!medic+'/'+wide
    if(canvas.dataset.iwKey===key&&canvas.width===(canvas.dataset.iwRender?(wide?384:256):(wide?36:24)))return
    delete canvas.dataset.iwRender
    const identity=canvas.dataset.portrait
    const type=helmet(canvas.getContext('2d'),art,choice,heavy,medic,wide)
    canvas.dataset.iwHead=type
    canvas.dataset.iwKey=key
    canvas.setAttribute('aria-label',choice.name+' • '+type)
    const role=heavy?'indomitus':medic?'apothecary':'plate'
    portrait(choice.name,role).then(image=>{
      // Switching chapter or toggling a refit can race image decoding.
      if(!image||canvas.dataset.iwKey!==key||canvas.dataset.portrait!==identity)return
      const width=wide?384:256
      canvas.width=width
      canvas.height=256
      const ctx=canvas.getContext('2d')
      ctx.imageSmoothingEnabled=true
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(image,(384-width)/2,0,width,256,0,0,width,256)
      canvas.dataset.iwRender=role
    })
  }
  function draw(){
    scheduled=false
    const choice=choiceFor(g)
    if(!choice)return
    const members=new Map((g?.squad||[]).filter(u=>!u.civilian&&!u.isVehicle&&(!joint||joint.marine(u))).map(u=>[String(u.id),u]))
    const taken=new Set()
    for(const el of document.querySelectorAll(selector)){
      const value=el.dataset.portrait||''
      const candidate=value.startsWith('c:')&&el.closest('.m-crew')
      if(candidate){
        if(joint)continue
        const [,name,role]=value.split(':')
        const next=brotherName(pool,name,role,taken)
        taken.add(next)
        const label=el.closest('.dz-row')?.querySelector('.dz-nm')||el.parentElement?.parentElement?.querySelector('.dz-nm')
        if(label){
          for(const tn of label.childNodes)if(tn.nodeType===3&&tn.textContent!==next)tn.textContent=next
        }
        paint(el,choice,false,role==='medic',!!el.closest('.dz-art'))
        continue
      }
      const uid=el.dataset.loPt??el.dataset.id??el.dataset.tmRow?.slice(2)??(value.startsWith('u')?value.slice(1):'')
      const u=members.get(uid)
      if(!u)continue
      let cv=el
      if(el.tagName!=='CANVAS'){
        const parent=el.querySelector('.hud-sold__nm,.ui-row__lead')
        if(!parent)continue
        cv=parent.querySelector('.iw-mini')
        if(!cv){
          cv=document.createElement('canvas')
          cv.className='iw-mini'
          if(parent.classList.contains('ui-row__lead'))parent.replaceChildren(cv)
          else parent.prepend(cv)
        }
      }
      paint(cv,choice,terms?.wearing(u),u.role==='medic',!!cv.closest('.dz-art'))
    }
  }
  function later(){
    if(!scheduled){scheduled=true;requestAnimationFrame(draw)}
  }
  function attach(game){g=game;later()}
  api.registerSystem({name:'helmets',init:attach,siteLoaded:attach})
  new MutationObserver(changes=>{
    if(changes.some(c=>c.type==='attributes'||Array.from(c.addedNodes).some(n=>n.nodeType===1&&
      (n.matches(selector)||n.querySelector(selector)))))later()
  }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['data-drawn','data-portrait','data-lo-pt']})
  later()
  return {draw:later,paint}
}
