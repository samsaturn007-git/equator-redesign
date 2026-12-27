/* Line rise and Print settle affect individual leaves. The lamps own Light pass. */
(() => {
  'use strict';
  const EQ = window.EQ;
  if (!EQ) return;
  const { reduced } = EQ;
  const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const line = 'translateY(16px)';
  const print = 'translateY(24px) rotate(-4deg)';
  function installReferenceReveals(root = document) {
    const elements = [...root.querySelectorAll('[data-reveal]')];
    const animations = new Map();
    const finish = element => {
      element.dataset.revealPlayed = 'true';
      observer?.unobserve(element);
      animations.get(element)?.cancel();
      animations.delete(element);
    };
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target;
        observer.unobserve(element);
        element.dataset.revealPlayed = 'true';
        if (reduced.matches || document.hidden || entry.boundingClientRect.bottom <= 0) finish(element);
        else animations.get(element)?.play();
      }
    }, {threshold:0, rootMargin:'0px 0px 96px 0px'}) : null;
    function animate(element, from, duration, delay, hero = false) {
      const start = {transform:from}, end = {transform:'none'};
      if (!hero) { start.opacity = 0; end.opacity = 1; }
      const animation = element.animate([start,end], {duration, easing, delay:Math.min(delay,240), fill:'backwards'});
      if (!hero) animation.pause();
      animation.onfinish = () => finish(element);
      animations.set(element, animation);
    }
    if (EQ.fresh && !reduced.matches && !document.hidden && Element.prototype.animate) {
      for (const [selector,from,duration,stagger] of [
        ['.hero .line','translateY(.32em)',650,75],
        ['.fan .print',print,700,60],
      ]) {
        [...root.querySelectorAll(selector)].filter(el => el.offsetWidth).forEach((el,i) => {
          animate(el, from, duration, stagger*i, true);
        });
      }
    }
    for (const el of elements) {
      if (el.dataset.revealPlayed) continue;
      const box = el.getBoundingClientRect();
      if (!box.width || box.top < innerHeight || !observer || !el.animate || reduced.matches || document.hidden) {
        finish(el);
        continue;
      }
      const media = el.dataset.reveal === 'media';
      const duration = media ? (el.closest('.tiles') ? 620 : el.closest('.strip') ? 680 : el.closest('.ring') ? 720 : 650) :
        (el.closest('.services') ? 520 : 560);
      const from = el.closest('.ring') ? 'translateY(-24px) rotate(4deg)' :
        el.closest('.tiles') ? 'translateY(20px) rotate(-4deg)' : media ? print : line;
      animate(el,from,duration,Number(el.dataset.delay || 0));
      observer.observe(el);
    }
    const stop = () => {
      observer?.disconnect();
      for (const el of animations.keys()) finish(el);
    };
    let last = scrollY;
    function catchUp() {
      if (!animations.size) return;
      const jump = Math.abs(scrollY - last) > innerHeight * .5;
      last = scrollY;
      for (const [el,a] of animations) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom <= 0 || (jump && rect.top <= innerHeight + 96) ||
            (a.playState === 'paused' && rect.top < innerHeight - 64)) finish(el);
      }
    }
    const preference = () => { if (reduced.matches) stop(); };
    const events = new AbortController();
    const options = {passive:true,signal:events.signal};
    window.addEventListener('scroll',catchUp,options);
    window.addEventListener('resize',catchUp,options);
    window.addEventListener('pageshow',catchUp,options);
    document.addEventListener('focusin',e => {
      for (const el of animations.keys()) if (el.contains(e.target)) finish(el);
    },options);
    reduced.addEventListener('change',preference,options);
    return () => { events.abort(); stop(); };
  }
  const cleanup = installReferenceReveals();
  addEventListener('pagehide',cleanup,{once:true});

  // Native scrolling controls the two registered comparisons. No pins or scroll overrides.
  const {gsap,ScrollTrigger} = window;
  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  let manualAt = null;
  const update = (scene, progress, duration) => {
    const notify = () => EQ.say('p:' + scene, scene === 'process' && manualAt !== null);
    if (gsap && !reduced.matches) {
      gsap.to(EQ.p, {[scene]:progress, duration, overwrite:'auto', ease:'power2.out', onUpdate:notify});
    } else { EQ.p[scene] = progress; notify(); }
  };
  EQ.hear('chooseStep', progress => {
    manualAt = scrollY;
    update('process',progress,.24);
  });
  if (gsap && ScrollTrigger) {
    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      ScrollTrigger.create({trigger:'.pair', start:'top 92%', end:'center 48%',
        onUpdate:self => update('statement',self.progress,.16)});
      ScrollTrigger.create({trigger:'.process__grid',start:'top 55%',end:'bottom 45%',
        onUpdate:self => {
          if (manualAt !== null && Math.abs(scrollY-manualAt) < 40) return;
          manualAt = null;
          update('process',self.progress,.16);
        }});
      return () => gsap.killTweensOf(EQ.p);
    });
    new ResizeObserver(() => ScrollTrigger.refresh()).observe(document.body);
  }
})();
