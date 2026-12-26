// Opt-in foley. A single bus mutes wind, chirps and interactions together.
export function ambience() {
  const ctx = new AudioContext();
  const bus = ctx.createGain(), wind = ctx.createGain();
  bus.gain.value = wind.gain.value = 0;
  bus.connect(ctx.destination);
  wind.connect(bus);
  let day = 2, volume = 0, timer;
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i] = 2*Math.random()-1;
  const loop = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
  loop.buffer=noise; loop.loop=true;
  filter.frequency.value=420;
  loop.connect(filter).connect(wind);
  loop.start();

  function pulse(delay, hz, end, length, gain, pitched=false) {
    const source=pitched?ctx.createOscillator():ctx.createBufferSource();
    const env=ctx.createGain();
    const t=ctx.currentTime+delay;
    let frequency;
    if(pitched) {
      frequency=source.frequency;
      source.connect(env);
    } else {
      const band=ctx.createBiquadFilter();
      source.buffer=noise;
      band.type="bandpass";band.Q.value=.85;
      frequency=band.frequency;
      source.connect(band).connect(env);
    }
    frequency.setValueAtTime(hz,t);
    frequency.exponentialRampToValueAtTime(end,t+length);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(gain,t+Math.min(.018,length*.25));
    env.gain.exponentialRampToValueAtTime(.00001,t+length);
    env.connect(bus);
    if(pitched) source.start(t);
    else source.start(t,Math.random()*3);
    source.stop(t+length);
  }

  function call(){
    if(!volume || day===1 || document.hidden)return;
    const birds=day===0;
    const pitch=birds?2300+Math.random()*900:3900+Math.random()*240;
    const gain=Math.min(.009,volume*.033);
    for(let i=0;i<(birds?2:4);i++)
      pulse(i*(birds?.17:.077),pitch, pitch*(birds?1.32-i*.53:1.025),birds?.163:.053,gain,true);
    schedule();
  }
  function schedule(){
    clearTimeout(timer);
    if(volume && day!==1)timer=setTimeout(call,(day===0?3700:1350)*(1+Math.random()));
  }
  function level(v) {
    const change=!!volume!==!!v;
    volume=v;
    if(v && ctx.state==="suspended")ctx.resume().catch(()=>{});
    bus.gain.setTargetAtTime(v?1:0,ctx.currentTime,.016);
    wind.gain.setTargetAtTime(v*(day===1?.072:.178),ctx.currentTime,.22);
    filter.frequency.setTargetAtTime([665,350,492,385][day],ctx.currentTime,.3);
    if(change)schedule();
  }
  level.mood=i=>{day=i;level(volume);schedule();};
  level.step=outdoor=>{
    if(!volume)return;
    pulse(0,145,78,.15,.41);
    pulse(.024,outdoor?1370:875,275,.12,.068+Math.random()*.024);
  };
  level.fx=kind=>{
    if(!volume)return;
    if(kind==="seat"){
      pulse(0,864,223,.38,.168);pulse(.084,193,107,.32,.22);
    }else if(kind==="window"){
      pulse(0,1560,611,.46,.11);pulse(.32,661,206,.085,.24);
    }else{
      pulse(0,717,225,.084,.22);pulse(.043,248,107,.21,.26);pulse(.057,288,199,.17,.014,true);
    }
  };
  return level;
}
