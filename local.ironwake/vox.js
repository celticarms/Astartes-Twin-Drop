// Squad callouts only. Dispatchers, PA, settlers, militia, guides, hostiles,
// vehicle crews and other mods have separate files. No game audio is shipped.
const speech=/(?:^|\/)sfx\/voice\/m[1-4]\/[^/?#]+\.mp3(?:[?#].*)?$/i
const patched=new WeakSet()

// Lower pitch four semitones without stretching the line. Crossfade
// matching portions of adjacent grains, keeping the original timing for the
// subtitle, priority queue, interruptions and positional audio.
function lower(x,hz){
  const ratio=2**(-4/12),hop=Math.round(.023*hz),search=Math.round(.009*hz)
  const n=x.length,y=new Float32Array(n),step=Math.max(1,Math.round(hz/10000))
  for(let i=0;i<n;i+=hop){
    let best=i,score=-Infinity
    if(i&&i+hop<n){
      const end=Math.min(i+search,n-Math.ceil(Math.min(2*hop,n-i)*ratio))
      for(let j=i-search;j<=end;j+=step){
        let cross=0,energy=1e-7
        for(let k=0;k<hop;k+=step*2){
          const b=x[j+Math.floor(k*ratio)]
          cross+=b*y[i+k]
          energy+=b*b
        }
        const s=cross/Math.sqrt(energy)-.00001*Math.abs(i-j)
        if(s>score){best=j;score=s}
      }
    }
    for(let k=0;k<2*hop&&i+k<n;k++){
      const a=best+k*ratio,p=Math.floor(a),f=a-p
      const sample=x[p]+((x[p+1]??0)-x[p])*f
      const u=i&&k<hop?k/hop:1
      y[i+k]+=(sample-y[i+k])*u*u*(3-2*u)
    }
  }
  return y
}

export function voxSamples(input,hz){
  const x=lower(input,hz),out=new Float32Array(x.length)
  const coeff=f=>1-Math.exp(-2*Math.PI*f/hz)
  const low=coeff(3650),sub=coeff(68),chest=coeff(230),speaker=coeff(550)
  const delay=Math.round(.014*hz),reflection=Math.round(.037*hz),omega=2*Math.PI*48/hz
  const edge=Math.round(.004*hz)
  let dc=0,air=0,bass=0,mid=0,src=0,wet=0,peak=0
  for(let i=0;i<x.length;i++){
    dc+=(x[i]-dc)*sub
    air+=(x[i]-dc-air)*low
    bass+=(air-bass)*chest
    mid+=(air-mid)*speaker
    // Saturate the speaker band separately. Keep low fundamentals and
    // articulation audible, with two short reflections inside the helmet.
    const grille=Math.tanh(4.7*(air-mid))
    const voice=.17*x[i]+.52*air+.54*bass+.31*grille
    const v=voice+.18*air*Math.sin(omega*i)+.16*(x[i-delay]||0)+.085*(x[i-reflection]||0)
    const sample=out[i]=Math.tanh(1.95*v)*Math.min(1,(x.length-1-i)/edge)
    peak=Math.max(peak,Math.abs(sample))
    wet+=sample*sample;src+=input[i]*input[i]
  }
  const gain=wet?Math.min(.96/peak,Math.sqrt(src/wet),2):0
  for(let i=0;i<out.length;i++)out[i]*=gain
  return out
}

export function installVox(audio,api){
  const cache=audio?.buffers
  if(!(cache instanceof Map)||!Object.isExtensible(cache)){
    api.warn('Marine helmet audio unavailable on this build. Using the original voices.')
    return
  }
  if(patched.has(cache))return
  const done=new WeakSet(),set=cache.set
  function process(url,b){
    if(!b?.getChannelData||!speech.test(url)||done.has(b))return
    try{
      for(let j=0;j<b.numberOfChannels;j++){
        const channel=b.getChannelData(j)
        channel.set(voxSamples(channel,b.sampleRate))
      }
      done.add(b)
    }catch(e){api.warn('Marine voice kept its original sound. '+e.message)}
  }
  // The installed build stores an in-flight promise, then the decoded
  // buffer. Process only that second write, before the first bark plays.
  Object.defineProperty(cache,'set',{configurable:true,writable:true,value:function(url,b){
    process(url,b)
    return set.call(this,url,b)
  }})
  patched.add(cache)
  for(const [url,b] of cache)process(url,b)
}
