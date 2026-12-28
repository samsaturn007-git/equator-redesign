/* Line rise and Print settle affect individual leaves. The lamps own Light pass. */
(() => {
  'use strict';
  const EQ = window.EQ;
  if (!EQ) return;
  const { reduced } = EQ;
  // Two-to-three-frame offsets at 24 fps. Each layer arrives before the preceding move ends.
  const easing = 'cubic-bezier(.16, 1, .3, 1)';
  const active = new Set();
  function play(el, frames, duration, delay = 0) {
    if (!el?.animate || reduced.matches || document.hidden) return;
    const animation = el.animate(frames, { duration, delay, easing, fill:'backwards' });
    active.add(animation);
    animation.onfinish = animation.oncancel = () => active.delete(animation);
  }
  if (EQ.fresh) {
    play(document.querySelector('.masthead'), {clipPath:['inset(0 0 100% 0)','inset(0)']}, 840);
    play(document.querySelector('.orbit'), {transform:['translateY(8%) rotate(-12deg)','none']}, 1150);
    for (const [i, el] of [...document.querySelectorAll('.hero__copy,.reel-link')].entries()) {
      play(el, {transform:['translateY(30px)','none']}, 700, i*90);
    }
  }
  if ('IntersectionObserver' in window) {
    const views = new IntersectionObserver(entries => {
      for (const {target, isIntersecting, boundingClientRect:rect} of entries) {
        if (!isIntersecting) continue;
        views.unobserve(target);
        if (rect.top < 80 || target.matches(':focus-within')) continue;
        const media = target.dataset.reveal === 'media';
        const frames = media ? {clipPath:['inset(0 0 22% 0)','inset(0)']}
          : {transform:['translateY(22px)','none']};
        play(target, frames, media ? 900 : 640, Number(target.dataset.delay || 0));
      }
    }, {rootMargin:'0px 0px 30px'});
    document.querySelectorAll('[data-reveal]').forEach(el => views.observe(el));
  }
  reduced.addEventListener('change', () => { if (reduced.matches) active.forEach(a => a.finish()); });

  // Native scrolling controls the two registered comparisons. No pins or scroll overrides.
  const {gsap,ScrollTrigger} = window;
  if (gsap && ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  let manualAt = null, pairAt = null;
  const match = document.querySelector('[data-match]');
  match.addEventListener('input', () => {
    pairAt = scrollY;
    gsap?.killTweensOf(EQ.p,'statement');
    EQ.p.statement = Number(match.value)/100;
    EQ.say('p:statement');
  });
  EQ.hear('p:statement', () => { match.value=Math.round(EQ.p.statement*100); });
  EQ.hear('scrubFold', progress => {
    manualAt = scrollY;
    gsap?.killTweensOf(EQ.p,'process');
    EQ.p.process=progress;
    EQ.say('p:process',true);
  });
  const update = (scene, progress, duration) => {
    const notify = () => EQ.say('p:' + scene, scene === 'process' && manualAt !== null);
    if (gsap && !reduced.matches) {
      gsap.to(EQ.p, {[scene]:progress, duration, overwrite:'auto', ease:'power2.out', onUpdate:notify});
    } else { EQ.p[scene] = progress; notify(); }
  };
  EQ.hear('chooseStep', progress => {
    manualAt = scrollY;
    update('process',progress,.68);
  });
  if (gsap && ScrollTrigger) {
    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      ScrollTrigger.create({trigger:'.pair', start:'top 92%', end:'center 48%',
        onUpdate:self => {
          if(pairAt!==null && Math.abs(scrollY-pairAt)<60)return;
          pairAt=null;
          update('statement',self.progress,.16);
        }});
      ScrollTrigger.create({trigger:'.film__title',start:'top bottom',end:'center 54%',
        onUpdate:self=>update('film',self.progress,.22)});
      ScrollTrigger.create({trigger:'.process__grid',start:'top 70%',end:'bottom 30%',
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
