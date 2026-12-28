/* A silent, seekable cut. Drawing from the playhead keeps scrubbing and playback identical. */
(() => {
  const dialog = document.querySelector('[data-reel]');
  const opener = document.querySelector('[data-reel-open]');
  const play = dialog.querySelector('[data-reel-play]');
  const seek = dialog.querySelector('input');
  const time = dialog.querySelector('[data-reel-time]');
  const canvas = dialog.querySelector('canvas');
  const ctx = canvas.getContext('2d', {alpha:false});
  const W = canvas.width, H = canvas.height, duration = 16;
  const {reduced} = window.EQ;
  const clips = ['saltpan-salt-texture','saltpan-cartons-landscape','canopy-leaves-photo',
    'ferry-paper-model','ferry-matching-still','night-ferry-shot-04','night-ferry-shot-09',
    'long-dusk-cinema-landscape','long-dusk-poster','long-dusk-ticket-flat','long-dusk-social-story'];
  const images = new Map();
  let position = 0, raf, start, loading, playing = false;
  const clamp = t => Math.max(0,Math.min(1,t));
  const land = t => 1 - (1-clamp(t)) ** 4;
  const travel = t => { const a = clamp(t); return a*a*a*(10+a*(-15+6*a)); };
  const pan = (t,amount) => reduced.matches ? 1 : 1+amount*t;
  const wipe = t => reduced.matches ? Number(t>.5) : travel(t);

  function load() {
    return loading ??= Promise.all([...clips,'wordmark'].map(async id => {
      const img = new Image();
      img.src = id === 'wordmark' ? 'assets/icons/wordmark.svg' : 'assets/images/'+id+'.webp';
      await img.decode();
      images.set(id,img);
    }));
  }
  function cover(id,zoom=1,x=.5,y=.5,w=W,h=H) {
    const img = images.get(clips[id]);
    const scale = Math.max(w/img.width,h/img.height)*zoom;
    const dw=img.width*scale, dh=img.height*scale;
    ctx.drawImage(img,(w-dw)*x,(h-dh)*y,dw,dh);
  }
  function label(str,x,y,size,color='#fff',align='left') {
    ctx.font = '550 '+size+'px "Instrument Sans",sans-serif';
    ctx.letterSpacing = (-size*.035)+'px';
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(str,x,y);
  }
  function fill(color) {
    ctx.fillStyle=color;
    ctx.fillRect(0,0,W,H);
  }
  function render(t) {
    // An emboss fills the screen, then the whole carton slides into view on the same axis.
    if (t < 3.55) {
      cover(0,pan(1-t/3.55,.3));
      const split = reduced.matches ? Number(t>1.4)*.65 : .65*land((t-.66)/.95);
      if (split>0) {
        const left = W*(1-split);
        ctx.save();
        ctx.translate(left,0);
        cover(1,pan(t/3.55,.07),.5,.5,W*.65,H);
        ctx.restore();
      }
      if (t>.8) {
        const y = reduced.matches ? 0 : 130*(1-land((t-.8)/.62));
        label('Saltpan',64,774+y,116,'#12130f');
      }
    }
    // The red packaging seal becomes a window onto the leaves. A route draws between them.
    if (t>=3 && t<7.1) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(1060,400,1340*wipe((t-3)/.55),0,Math.PI*2);
      ctx.clip();
      cover(2,pan(t-3,.022));
      const line = new Path2D('M-50 734 C410 750 270 50 603 180 S918 720 1200 580 S1250 240 1680 208');
      ctx.strokeStyle = '#ff5721';
      ctx.lineWidth=13;
      ctx.setLineDash([reduced.matches?3000:3000*travel((t-3.3)/2.7),3200]);
      ctx.stroke(line);
      label('Canopy',800,520+(reduced.matches?0:120*(1-land((t-3.4)/.72))),242,'white','center');
      ctx.restore();
    }
    // Matched cameras on the paper model and the final ferry. Then cut closer to the lamp.
    if (t>=6.5 && t<11.5) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0,H*(1-wipe((t-6.5)/.6)),W,H);
      ctx.clip();
      if (t<9.2) cover(t<8.1?3:4,pan(t-6.5,.035),.5,t<8.1?.61:.51);
      else cover(t<10.45?5:6,pan(t-9.2,.035));
      if(t>=8.1 && t<10.45) label('Night Ferry',65,152,116);
      ctx.restore();
    }
    // Amber light carries into the outdoor screening. The programme unfolds in three beats.
    if(t>=11.5 && t<14.95) {
      cover(7,pan(t-11.5,.04));
      // Keep the poster at its print ratio and the countdown sun circular.
      const edges = [0, Math.round(H*4/7), W-680, W];
      for(let i=0;i<3;i++) {
        const p = wipe((t-12.25-i*.12)/.73);
        if (!p) continue;
        ctx.save();
        const width = edges[i+1] - edges[i];
        ctx.translate(edges[i], H*(1-p));
        ctx.beginPath(); ctx.rect(0,0,width,H); ctx.clip();
        cover(8+i, i===1 ? pan(t-12.25,.02) : 1, i===1 ? .18 : .5, 0, width, H);
        ctx.restore();
      }
    }
    if (t>=14.4) {
      ctx.save();
      ctx.translate(W*(1-wipe((t-14.4)/.55)),0);
      fill('#ebebe9');
      ctx.drawImage(images.get('wordmark'),105,284,1390,336);
      ctx.restore();
    }
    seek.value=t;
    const stamp = '0:'+String(Math.floor(t)).padStart(2,'0');
    time.textContent = stamp+' / 0:16';
    seek.setAttribute('aria-valuetext',stamp+' of 16 seconds');
  }
  function tick() {
    position = Math.min(duration,(performance.now()-start)/1000);
    render(position);
    if (position < duration) raf=requestAnimationFrame(tick);
    else run(false);
  }
  function run(on) {
    cancelAnimationFrame(raf);
    playing=on;
    play.setAttribute('aria-label',on?'Pause showreel':'Play showreel');
    play.firstChild.className = on?'ph ph-pause':'ph ph-play';
    if (!on) return;
    if (position>=duration) position=0;
    start=performance.now()-position*1000;
    tick();
  }
  function toggle() { if(!play.disabled) run(!playing); }
  opener.addEventListener('click', async () => {
    dialog.showModal();
    play.disabled = seek.disabled = true;
    position=0;
    seek.value=0;
    time.textContent='0:00 / 0:16';
    fill('#10110f');
    label('Loading showreel…',W/2,H/2,54,'white','center');
    try {
      await load();
      if(!dialog.open) return;
      play.disabled = seek.disabled = false;
      run(true);
    } catch {
      loading=null;
      labelError();
    }
  });
  function labelError() {
    fill('#10110f');
    label('Showreel unavailable. Close and try again.',W/2,H/2,54,'white','center');
  }
  play.addEventListener('click',toggle);
  canvas.addEventListener('click',toggle);
  seek.addEventListener('input',()=>{
    position=Number(seek.value);
    start=performance.now()-position*1000;
    render(position);
  });
  dialog.addEventListener('keydown',e=>{
    if (e.code==='Space' && e.target.tagName!=='BUTTON') {e.preventDefault(); toggle();}
  });
  dialog.addEventListener('close',()=>run(false));
  document.addEventListener('visibilitychange',()=>{if(document.hidden && playing)run(false);});
})();
