(() => {
  'use strict';

  /* ---------- Settings: the two things to change before launch ---------- */
  const SITE = {
    // Working name for live text. Also update the HTML, metadata and vector wordmark when renaming.
    name: 'Equator',
    // URL that receives enquiries as a POST request. While this is empty, nothing is sent.
    enquiryEndpoint: '',
  };

  const root = document.documentElement;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 767px)');
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const icon = (id) => `<i class="ph ph-${id}" aria-hidden="true"></i>`;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const easeOut = (t) => 1 - (1 - t) ** 3;

  /* ---------- Shared state for motion.js, lab.js and the 3D scenes. The page is complete without any of them ---------- */
  const ears = {};
  const EQ = window.EQ = {
    name: SITE.name,
    reduced,
    compact,
    hover: matchMedia('(hover: hover) and (pointer: fine)'),
    p: { hero: 0, statement: 0, film: 1, process: 0 },   // scroll progress of each scene, 0 to 1
    lamp: {},                                            // where each light is, in panel pixels
    service: { name: 'design', picture: 0, way: 1 },
    hear: (name, fn) => { (ears[name] ??= new Set()).add(fn); return () => ears[name].delete(fn); },
    say: (name, value) => { ears[name]?.forEach((fn) => fn(value)); },
  };

  /* ---------- Controls that only work with this script start off inactive ---------- */
  $$('button[disabled]:not([data-send])').forEach((button) => { button.disabled = false; });
  $$('[data-lamp], [data-stage]').forEach((surface) => { surface.tabIndex = 0; });

  /* ---------- Name ---------- */
  if (SITE.name !== 'Equator') {
    $$('[data-agency]').forEach((el) => { el.textContent = SITE.name; });
    document.title = document.title.replaceAll('Equator', SITE.name);
  }
  const bigName = $('[data-letters]');
  bigName.innerHTML = '<span class="hide"></span><span aria-hidden="true" data-fit></span>';
  bigName.firstChild.textContent = SITE.name;
  [...SITE.name].forEach((letter) => {
    const span = Object.assign(document.createElement('span'), { className: 'l', textContent: letter === ' ' ? '\u00a0' : letter });
    bigName.lastChild.append(span);
  });
  const fitName = () => {
    const text = bigName.lastChild;
    const size = parseFloat(getComputedStyle(bigName).fontSize);
    // offset sizes ignore transforms, so entrance motion never changes this number
    const last = text.lastElementChild;
    const width = last.offsetLeft + last.offsetWidth - text.firstElementChild.offsetLeft;
    if (size && width) bigName.style.setProperty('--fit', (width / size - 0.045).toFixed(4));
  };
  fitName();
  document.fonts?.ready.then(fitName);

  /* ---------- Links: native scrolling, then focus on the section heading ---------- */
  const menu = $('[data-menu]');
  root.classList.add('js');
  const fresh = EQ.fresh = !scrollY && (!location.hash || location.hash === '#hero') &&
    !['reload','back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type);
  const feedback = new Map();
  function enter(el, duration = 200, delay = 0, distance = 8) {
    feedback.get(el)?.cancel();
    if (reduced.matches || !el.animate) return;
    const animation = el.animate({ opacity: [.35,1], transform: [`translateY(${distance}px)`,'none'] }, {duration, delay, easing: 'ease-out'});
    animation.onfinish = () => feedback.delete(el);
    feedback.set(el, animation);
  }
  reduced.addEventListener('change', () => {
    feedback.forEach(a => a.cancel());
    feedback.clear();
  });
  // Keep shared study URLs, Back and Escape in sync with the native dialogs.
  const studies = $$('[data-study-dialog]');
  const syncStudy = () => {
    const target = studies.find(d => '#' + d.id === location.hash);
    for (const dialog of studies) {
      if (dialog.open && dialog !== target) dialog.close();
    }
    if (!target || target.open) return;
    if (!history.state?.openedStudy) {
      $('#selected_work').scrollIntoView({behavior:'instant'});
      $('a[data-study][href="#' + target.id + '"]').focus({preventScroll:true});
    }
    target.showModal();
    target.scrollTop = 0;
    enter(target);
  };
  for (const study of studies) {
    study.addEventListener('close', () => {
      if (location.hash !== '#' + study.id || study.open) return;
      if (history.state?.openedStudy) history.back();
      else history.replaceState(null, '', '#selected_work');
    });
  }
  addEventListener('hashchange', syncStudy);
  syncStudy();
  const navigate = a => {
    const target = document.getElementById(a.hash.slice(1));
    if (!target) return;
    if (menu.open) menu.close();
    if (a.hasAttribute('data-study')) {
      if (location.hash !== a.hash) history.pushState({openedStudy:true}, '', a.hash);
      syncStudy();
      return;
    }
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    const title = target.matches('h1,h2') ? target : $('h1,h2',target);
    title?.focus({preventScroll:true});
    target.scrollIntoView({behavior:reduced.matches ? 'instant' : 'smooth'});
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(a);
  });
  const jump = $('[data-jump]');
  if (/Mac|iPhone|iPad/.test(navigator.platform)) $('kbd',jump).textContent = '⌘ K';
  const openMenu = () => {
    menu.showModal();
    $$('.menu-primary a', menu).forEach((link,i) => enter(link,360,i*48,18));
    enter($('.menu-secondary',menu),300,100,12);
  };
  $('[data-menu-open]').addEventListener('click',openMenu);
  jump.addEventListener('click',openMenu);
  addEventListener('keydown', event => {
    if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
    if (event.target.closest('input,textarea,[contenteditable]') || $('dialog[open]') || document.fullscreenElement) return;
    event.preventDefault();
    openMenu();
    $('.menu-primary a',menu).focus();
  });
  menu.addEventListener('keydown', event => {
    const step = {ArrowDown:1, ArrowUp:-1}[event.key];
    if (!step) return;
    event.preventDefault();
    const links = $$('nav a, a.btn',menu);
    const next = links.indexOf(document.activeElement) + step;
    links[(next+links.length)%links.length].focus();
  });
  const closeMenu = () => {
    const nav = $('nav',menu);
    if (reduced.matches || !nav.animate) { menu.close(); return; }
    feedback.get(nav)?.cancel();
    const exit = nav.animate({opacity:[1,0],transform:['none','translateY(-8px)']},{duration:220,easing:'ease-out'});
    feedback.set(nav,exit);
    exit.finished.catch(() => {}).then(() => {
      if (feedback.get(nav) === exit) feedback.delete(nav);
      if (menu.open) menu.close();
    });
  };
  $$('[data-dialog-close]').forEach(b => b.addEventListener('click', () => {
    const dialog = b.closest('dialog');
    if (dialog === menu) closeMenu(); else dialog.close();
  }));
  const bar = $('[data-bar]');
  const links = $$('[data-nav]');
  const sections = $$('main section,footer');
  let current;
  let previousY = scrollY;
  const orient = () => {
    const section = sections.find(s => s.getBoundingClientRect().bottom > innerHeight * .32) || sections.at(-1);
    if (section !== current) {
      current = section;
      links.forEach(a => {
        if (a.hash === '#' + section.id) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
    }
    bar.classList.toggle('scrolled', scrollY > 30);
    if (Math.abs(scrollY - previousY) > 6 || scrollY < 30) {
      bar.classList.toggle('away', scrollY > 110 && scrollY > previousY);
      previousY = scrollY;
    }
  };
  addEventListener('scroll',orient,{passive:true});
  addEventListener('resize',orient);
  orient();

  const covers = $('.projects');
  const layouts = $$('[data-layout]');
  layouts.forEach(button => button.addEventListener('click', () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    layouts.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    covers.classList.toggle('index-view', button.dataset.layout === 'index');
    enter(covers, 320, 0, 16);
  }));

  for (const cover of $$('.project__cover:has(.detail)')) {
    cover.addEventListener('pointermove', e => {
      if (!EQ.hover.matches || reduced.matches) return;
      const box=cover.getBoundingClientRect();
      cover.style.setProperty('--px', (e.clientX-box.left)+'px');
      cover.style.setProperty('--py', (e.clientY-box.top)+'px');
    }, {passive:true});
  }

  const inspect = $('.inspect');
  const table = $('.studio .lamp');
  $('[data-inspect]').onclick = () => {
    $('[data-enlarge]').append(table);
    inspect.showModal();
    enter(inspect);
  };
  inspect.addEventListener('close', () => $('.studio').prepend(table));
  /* ---------- The lamp: a lit picture shown through a soft round mask over its dim twin ---------- */
  const SCENES = {
    hero: {
      picture: () => (compact.matches
        ? { ratio: 1200 / 2500, spots: { saltpan: [57.4, 20.2], canopy: [82.2, 22.3], ferry: [23.5, 27.2], dusk: [32.7, 16.9] } }
        : { ratio: 2640 / 1600, spots: { saltpan: [68.9, 48.5], canopy: [94.7, 52.8], ferry: [57.8, 62.5], dusk: [77.5, 29.7] } }),
      rest: 'saltpan',
    },
    film: {
      picture: () => (compact.matches
        ? { ratio: 1500 / 2000, spots: { lantern: [81, 67] } }
        : { ratio: 2528 / 1600, spots: { lantern: [67, 65] } }),
      rest: 'lantern',
    },
  };

  $$('[data-lamp-panel]').forEach((panel) => {
    const lamp = $('[data-lamp]', panel);
    const name = panel.dataset.lampPanel;
    const scene = SCENES[name];
    const state = EQ.lamp[name] = { x: 0, y: 0, warm: 1 };
    const buttons = $$('[data-lamp-to]', panel);
    const lit = $('[data-lit]', panel);
    let chosen = scene.rest;
    let now = null;          // where the light is, in panel pixels
    let goal = null;         // where it is heading
    let ease = null;         // set while it glides to a chosen object
    let frame = 0;
    let last = 0;
    let key = null;

    // Turns a point on the picture into a point on the panel, following the same crop as the CSS.
    const spot = (name) => {
      const { ratio, spots } = scene.picture();
      const img = $('.lamp__lit img', lamp);
      const at = getComputedStyle(img).objectPosition.split(' ').map((value) => parseFloat(value) / 100);
      const w = img.offsetWidth;
      const h = img.offsetHeight;
      const width = Math.max(w, h * ratio);
      const height = width / ratio;
      const [x, y] = spots[name];
      return { x: img.offsetLeft + (w - width) * at[0] + width * x / 100, y: img.offsetTop + (h - height) * at[1] + height * y / 100 };
    };
    const place = (p) => {
      now = p;
      show();
    };
    const press = (id) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lampTo === id)));
    const show = () => {
      state.x = now.x; state.y = now.y;
      if (!$('.lamp__scene', lamp).classList.contains('is-covered')) {
        lamp.style.setProperty('--x', `${state.x.toFixed(1)}px`);
        lamp.style.setProperty('--y', `${state.y.toFixed(1)}px`);
      }
      EQ.say(`lamp:${name}`);
    };
    EQ.hear('lost', show);     // the still is back, so its light moves to where the lamp is now
    const tick = (time) => {
      const dt = Math.min(48, time - last);
      last = time;
      if (ease) {
        const t = Math.min(1, (time - ease.start) / ease.time);
        const k = easeOut(t);
        place({ x: ease.from.x + (goal.x - ease.from.x) * k, y: ease.from.y + (goal.y - ease.from.y) * k });
        if (t === 1) ease = null;
      } else {
        const k = 1 - Math.exp(-dt / 55);
        place({ x: now.x + (goal.x - now.x) * k, y: now.y + (goal.y - now.y) * k });
      }
      frame = ease || Math.hypot(goal.x - now.x, goal.y - now.y) > 0.4 ? requestAnimationFrame(tick) : 0;
    };
    const run = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
    const follow = (p) => { goal = p; ease = null; run(); };
    const glide = (name, time = 700) => {
      goal = spot(name);
      if (reduced.matches) { cancelAnimationFrame(frame); frame = 0; ease = null; place(goal); return; }
      ease = { from: now, start: performance.now(), time };
      run();
    };
    // The line above the controls names the object nearest to the light.
    const nameLit = (name) => {
      const button = buttons.find((b) => b.dataset.lampTo === name);
      if (lit && button && lit.textContent !== button.dataset.litName) lit.textContent = button.dataset.litName;
    };
    const nameNearest = (p) => {
      if (!lit) return;
      lit.setAttribute('aria-live', 'off');
      const near = Object.keys(scene.picture().spots).map((name) => { const s = spot(name); return [name, Math.hypot(s.x - p.x, s.y - p.y)]; }).sort((a, b) => a[1] - b[1])[0];
      if (near[1] < lamp.clientWidth * 0.14) nameLit(near[0]);
    };
    const rest = () => { key = null; glide(chosen); nameLit(chosen); };
    const local = (e) => { const box = lamp.getBoundingClientRect(); return { x: e.clientX - box.left, y: e.clientY - box.top }; };

    lamp.addEventListener('pointermove', (e) => {
      if (reduced.matches || (!e.buttons && !EQ.hover.matches) || !lamp.contains(e.target)) return;
      const p = local(e);
      follow(p);
      nameNearest(p);
    });
    lamp.addEventListener('pointerleave', () => { if (!reduced.matches) rest(); });
    lamp.addEventListener('pointercancel', () => { if (!reduced.matches) rest(); });
    lamp.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!step) return;
      e.preventDefault();
      const size = lamp.clientWidth * 0.05;
      const from = key ?? goal ?? now;
      key = { x: clamp(from.x + step[0] * size, 0, lamp.clientWidth), y: clamp(from.y + step[1] * size, 0, lamp.clientHeight) };
      if (reduced.matches) { goal = key; place(key); } else follow(key);
      nameNearest(key);
    });
    lamp.addEventListener('blur', () => { if (key) rest(); });
    buttons.forEach((b) => b.addEventListener('click', () => {
      chosen = b.dataset.lampTo;
      press(chosen);
      lit.setAttribute('aria-live', 'polite');
      nameLit(chosen);
      glide(chosen,180);
    }));
    place(spot(chosen));
    goal = now;
    const pass = duration => {
      if (reduced.matches || document.hidden) return;
      place({ x: lamp.clientWidth * .08, y: now.y - lamp.clientHeight * .08 });
      glide(chosen, duration);
    };
    if (name === 'film' && lamp.getBoundingClientRect().top >= innerHeight && !reduced.matches) {
      const approach = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        approach.disconnect();
        pass(760);
      }, {rootMargin:'0px 0px 96px'});
      approach.observe(lamp);
      reduced.addEventListener('change', () => approach.disconnect(), {once:true});
    }
    // An observer also answers once when it starts. Nothing has changed size then, so the opening move keeps going.
    let size = `${lamp.clientWidth} ${lamp.clientHeight}`;
    new ResizeObserver(() => {
      const next = `${lamp.clientWidth} ${lamp.clientHeight}`;
      if (next === size) return;
      size = next;
      cancelAnimationFrame(frame); frame = 0; ease = null; key = null;
      place(spot(chosen));
      goal = now;
    }).observe(lamp);
    reduced.addEventListener('change', () => { cancelAnimationFrame(frame); frame = 0; ease = null; place(spot(chosen)); goal = now; nameLit(chosen); });
  });

  /* ---------- Sideways rows: mouse drag. Touch and trackpads already scroll natively ---------- */
  function dragToScroll(track) {
    let drag = null;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, on: false };
    });
    track.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.on && Math.abs(dx) > 5) {
        drag.on = true;
        track.setPointerCapture(e.pointerId);
        track.classList.add('is-dragging');
      }
      if (drag.on) track.scrollLeft = drag.left - dx;
    });
    const drop = () => {
      if (drag?.on) {
        // A drag must never count as a click on whatever is under the pointer.
        const block = (e) => { e.preventDefault(); e.stopPropagation(); };
        track.addEventListener('click', block, { capture: true, once: true });
        setTimeout(() => track.removeEventListener('click', block, { capture: true }), 60);
      }
      drag = null;
      track.classList.remove('is-dragging');
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => track.addEventListener(type, drop));
    addEventListener('pointerup', drop);
    track.addEventListener('dragstart', (e) => e.preventDefault());
  }
  const centreOf = (track,item) => item.offsetLeft + item.offsetWidth / 2 - track.clientWidth / 2;

  /* ---------- Canopy trail guide ---------- */
  // Each walk is a path on a 100 by 100 map, so it follows the picture at every size.
  const WALKS = {
    ridge: new Path2D('M6 24C16 10 28 28 42 18S62 6 72 18 82 38 97 28'),
    river: new Path2D('M2 52C16 44 24 58 38 53S58 41 68 51 86 67 98 60'),
    fig: new Path2D('M18 85C12 75 23 67 35 69S53 76 49 86 25 97 18 85Z'),
  };
  $$('[data-guide]').forEach((guide) => {
    const shown = { all: ['fig', 'river', 'ridge'], short: ['fig'], shaded: ['fig', 'river'] };
    const filters = $$('[data-filter]', guide);
    const rows = $$('[data-walk]', guide);
    const tags = $$('[data-tag]', guide);
    const count = $('[data-count]', guide);
    const canvas = $('[data-routes]', guide);
    let filter = 'all';
    let selected = 'fig';

    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const c = canvas.getContext('2d');
      const colors = getComputedStyle(guide);
      c.scale(scale, scale);
      c.lineCap = c.lineJoin = 'round';
      for (const id of shown[filter].toSorted((a, b) => (a === selected) - (b === selected))) {
        const line = new Path2D();
        line.addPath(WALKS[id], new DOMMatrix([width / 100, 0, 0, height / 100, 0, 0]));
        const stroke = (color, thick, alpha) => {
          c.globalAlpha = alpha;
          c.strokeStyle = colors.getPropertyValue(color).trim();
          c.lineWidth = thick;
          c.stroke(line);
        };
        c.setLineDash([]);
        stroke('--color-text', id === selected ? 10 : 7, 0.55);
        // A dotted line marks the walk that is closed.
        if (id === 'ridge') c.setLineDash([1, 9]);
        stroke(id === selected ? '--color-accent' : '--color-canvas', id === selected ? 5 : 3.5, 1);
      }
    };
    const paint = () => {
      const list = shown[filter];
      if (!list.includes(selected)) [selected] = list;
      filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
      rows.forEach((li) => {
        li.hidden = !list.includes(li.dataset.walk);
        $('button', li).setAttribute('aria-pressed', String(li.dataset.walk === selected));
      });
      tags.forEach((tag) => {
        tag.classList.toggle('is-out', !list.includes(tag.dataset.tag));
        tag.classList.toggle('is-on', tag.dataset.tag === selected);
      });
      const text = list.length === 1 ? '1 walk' : `${list.length} walks`;
      if (count.textContent !== text) count.textContent = text;
      draw();
    };
    filters.forEach((b) => b.addEventListener('click', () => { filter = b.dataset.filter; paint(); }));
    rows.forEach((li) => $('button', li).addEventListener('click', () => { selected = li.dataset.walk; paint(); }));
    new ResizeObserver(draw).observe(canvas);
    paint();
  });

  /* ---------- Services ---------- */
  {
    const list = $('[data-services]');
    const items = $$('[data-service]', list);
    items.forEach(li => $('.service__name button', li).setAttribute('aria-pressed', String(li.classList.contains('is-open'))));
    const names = items.map((li) => li.dataset.service);
    const setService = (name) => {
      if (name === EQ.service.name) return;
      // The board turns forwards when moving down the list and backwards when moving up.
      EQ.service.way = Math.sign(names.indexOf(name) - names.indexOf(EQ.service.name));
      EQ.service.name = name;
      $('.services__cta').firstChild.nodeValue = 'Start a ' + (name === 'campaigns' ? 'campaign' : name) + ' brief ';
      EQ.service.picture = shown[name] ?? 0;
      items.forEach((li) => {
        const on = li.dataset.service === name;
        li.classList.toggle('is-open', on);
        const button = $('.service__name button', li);
        button.setAttribute('aria-expanded', String(on)); button.setAttribute('aria-pressed', String(on));
        const mark = $('.ph', button);
        mark.classList.toggle('ph-minus', on);
        mark.classList.toggle('ph-plus', !on);
      });
      enter($('[data-service].is-open .service__text'));
      EQ.say('service');
    };
    const shown = {};
    items.forEach((li) => $('.service__name button', li).addEventListener('click', (e) => {
      setService(li.dataset.service);
      if (!compact.matches) return;
      // When a row above closes, the chosen name must stay on the screen.
      const button = e.currentTarget;
      setTimeout(() => {
        const top = button.getBoundingClientRect().top;
        if (top < 0) scrollBy({ top: top - 12, behavior: reduced.matches ? 'instant' : 'smooth' });
      }, reduced.matches ? 0 : 200);
    }));
    $$('[data-service-link]').forEach((a) => a.addEventListener('click', () => setService(a.dataset.serviceLink)));

    $$('[data-preview]').forEach((preview) => {
      const frame = $('.preview__frame', preview);
      const pictures = $$('img', frame);
      const dots = Object.assign(document.createElement('div'), { className: 'dots' });
      dots.setAttribute('role', 'group');
      dots.setAttribute('aria-label', 'Pictures');
      const service = preview.closest('[data-service]').dataset.service;
      const show = (i) => {
        pictures.forEach((img, n) => img.classList.toggle('is-on', n === i));
        shown[service] = i;
        if (EQ.service.name === service && EQ.service.picture !== i) { EQ.service.picture = i; EQ.say('picture'); }
        buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
      };
      const buttons = pictures.map((_, i) => {
        const b = Object.assign(document.createElement('button'), { type: 'button' });
        b.setAttribute('aria-label', `Picture ${i + 1} of ${pictures.length}`);
        b.addEventListener('click', () => show(i));
        dots.append(b);
        return b;
      });
      preview.append(dots);
      show(0);
      let held = false;
      const scrub = (e) => {
        const box = frame.getBoundingClientRect();
        show(clamp(Math.floor((e.clientX - box.left) / box.width * pictures.length), 0, pictures.length - 1));
      };
      frame.addEventListener('pointerdown', (e) => {
        if (reduced.matches || e.button) return;
        held = true;
        if (e.pointerType === 'mouse') frame.setPointerCapture(e.pointerId);
      });
      frame.addEventListener('pointermove', (e) => { if (held && !reduced.matches) scrub(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => frame.addEventListener(type, () => { held = false; }));
      frame.addEventListener('dragstart', (e) => e.preventDefault());
    });
  }

  /* ---------- Night Ferry ---------- */
  {
    const film = $('[data-film]');
    const SHOTS = ['The lamp on the jetty', 'Rope around a post', 'Empty benches in the boat', 'The boat leaves the jetty', 'Lamp light on the water', 'The bow cuts through the water',
      'The boat, small in the dark', 'The boat in the mist', 'The lamp, close up', 'Reeds on the far shore', 'The boat at the jetty', 'The lamp, left burning'];
    // Slow camera moves: from and to, as scale and sideways travel in percent.
    const MOVES = [[1, 0, 1.05, 0], [1.05, 0.8, 1.05, -0.8], [1.05, 0, 1, 0], [1.05, -0.9, 1.05, 0.9]];
    const HOLD = 3500;
    const player = $('[data-player]', film);
    const title = $('[data-film-title]', film);
    const screen = $('[data-screen]', film);
    const openButton = $('[data-film-open]', film);
    const playButton = $('[data-play]', film);
    const fullButton = $('[data-full]', film);
    const range = $('[data-range]', film);
    const shotText = $('[data-shot]', film);
    const nowText = $('[data-now]', film);
    const marks = $('[data-marks]', film);
    const layers = [];
    let index = 0;
    let playing = false;
    let ended = false;
    let clock = null;        // counts the current shot; pausing it pauses the film
    let move = null;
    let turn = 0;
    let timer = 0;

    marks.innerHTML = SHOTS.map((name, i) => `<li><button type="button" aria-label="Shot ${i + 1} of ${SHOTS.length}: ${name}">${i + 1}</button></li>`).join('');
    const markButtons = $$('button', marks);

    const layer = (i) => {
      if (!layers[i]) {
        const file = `night-ferry-shot-${String(i + 1).padStart(2, '0')}`;
        layers[i] = Object.assign(new Image(), {
          alt: `${SHOTS[i]}.`, draggable: false, sizes: '100vw',
          srcset: `assets/images/small/${file}-1040.webp 1040w, assets/images/${file}.webp 2400w`,
          src: `assets/images/${file}.webp`,
        });
      }
      return layers[i];
    };
    const time = () => {
      const seconds = ended ? SHOTS.length * HOLD / 1000 : (index * HOLD + (Number(clock?.currentTime) || 0)) / 1000;
      const text = `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
      if (nowText.textContent !== text) nowText.textContent = text;
    };
    const setButton = () => {
      const label = playing ? 'Pause' : ended ? 'Play again' : 'Play';
      playButton.innerHTML = icon(playing ? 'pause' : ended ? 'arrow-counter-clockwise' : 'play');
      playButton.setAttribute('aria-label', label);
      shotText.setAttribute('aria-live', playing ? 'off' : 'polite');
      clearInterval(timer);
      if (playing) timer = setInterval(time, 200);
      time();
    };
    const pause = () => {
      if (!playing) return;
      playing = false;
      clock?.pause();
      move?.pause();
      setButton();
    };
    const play = () => {
      playing = true;
      if (ended) show(0);
      else if (clock) { clock.play(); move?.play(); } else show(index);
      setButton();
    };
    async function show(i) {
      const mine = ++turn;
      index = i;
      ended = false;
      clock?.cancel();
      clock = null;
      markButtons.forEach((b, n) => { if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      range.value = String(i + 1);
      range.setAttribute('aria-valuetext', `Shot ${i + 1} of ${SHOTS.length}: ${SHOTS[i]}`);
      shotText.textContent = `Shot ${i + 1} of ${SHOTS.length}. ${SHOTS[i]}.`;
      time();
      const img = layer(i);
      try { await img.decode(); } catch { /* a missing picture must not stop the film */ }
      if (mine !== turn || player.hidden) return;
      move?.cancel();
      move = null;
      screen.replaceChildren(img);
      layer((i + 1) % SHOTS.length);
      if (!reduced.matches) {
        const [s0, x0, s1, x1] = MOVES[i % MOVES.length];
        move = img.animate({ transform: [`scale(${s0}) translateX(${x0}%)`, `scale(${s1}) translateX(${x1}%)`] }, { duration: HOLD, fill: 'both' });
      }
      clock = shotText.animate({ opacity: [1, 1] }, { duration: HOLD, fill: 'forwards' });
      clock.onfinish = () => {
        if (!playing) return;
        if (i < SHOTS.length - 1) { show(i + 1); return; }
        ended = true;
        playing = false;
        setButton();
      };
      if (!playing) { clock.pause(); move?.pause(); }
    }
    const jump = (i) => { const wasEnded = ended; show((i + SHOTS.length) % SHOTS.length); if (wasEnded) setButton(); };

    let filmTransition;
    const crossfade = element => {
      filmTransition?.cancel();
      if (!reduced.matches) filmTransition = element.animate({opacity:[0,1]}, {duration:220,easing:EASE});
    };
    const open = () => {
      player.hidden = false;
      film.dataset.state = 'player';
      ended = false;
      playing = true;
      setButton();
      show(0);
      title.inert = true;
      crossfade(player);
      playButton.focus({ preventScroll: true });
      const box = player.getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight) {
        player.scrollIntoView({block:'center', behavior:reduced.matches ? 'instant' : 'smooth'});
      }
    };
    const close = () => {
      if (player.hidden) return;
      if (document.fullscreenElement) document.exitFullscreen();
      pause();
      turn++;
      clock?.cancel();
      move?.cancel();
      clock = move = null;
      delete film.dataset.state;
      title.inert = false;
      player.hidden = true;
      crossfade(title);
      openButton.focus({ preventScroll: true });
    };

    openButton.addEventListener('click', open);
    playButton.addEventListener('click', () => (playing ? pause() : play()));
    $('[data-prev]', film).addEventListener('click', () => jump(index - 1));
    $('[data-next]', film).addEventListener('click', () => jump(index + 1));
    $('[data-film-close]', film).addEventListener('click', close);
    markButtons.forEach((b, i) => b.addEventListener('click', () => jump(i)));
    range.addEventListener('input', () => jump(Number(range.value) - 1));
    player.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement) { close(); return; }
      if (e.key === ' ' && !e.target.closest('button, input')) { e.preventDefault(); if (playing) pause(); else play(); }
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (step && e.target !== range) { e.preventDefault(); jump(index + step); if (e.target.closest('[data-marks]')) markButtons[index].focus(); }
    });
    screen.addEventListener('click', () => (playing ? pause() : play()));

    if (document.fullscreenEnabled) {
      fullButton.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : player.requestFullscreen()));
      document.addEventListener('fullscreenchange', () => {
        const on = document.fullscreenElement === player;
        fullButton.innerHTML = icon(on ? 'corners-in' : 'corners-out');
        fullButton.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
      });
    } else fullButton.hidden = true;
    new IntersectionObserver((entries) => { if (!entries.at(-1).isIntersecting) pause(); }).observe(film);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    reduced.addEventListener('change', () => { if (reduced.matches) { pause(); move?.cancel(); move = null; filmTransition?.cancel(); } });
  }

  /* ---------- Long Dusk: one evening, five formats ---------- */
  {
    const campaign = $('[data-campaign]');
    const strip = $('[data-strip]', campaign);
    const EVENINGS = {
      thu: { short: 'Thu', day: 'Thursday', film: 'The Orchard Road', time: '20:41', fold: 9, sun: [1.05, 40, 11] },
      fri: { short: 'Fri', day: 'Friday', film: 'Paper Harbour', time: '20:39', fold: 22, sun: [2.62, 66, 6.5] },
      sat: { short: 'Sat', day: 'Saturday', film: 'Nine Swallows', time: '20:37', fold: 36, sun: [4.2, 88, 4] },
    };
    const radios = $$('input[name="evening"]', campaign);
    const days = $$('[data-day]', $('[data-programme]', campaign));
    const social = $('[data-social]', campaign);
    let chosen = 'fri';
    let timers = [];
    // One low sun: across and down over the five cards, and its height above the chair in degrees.
    const chair = $('[data-chair]', campaign);
    let height = EVENINGS.fri.sun[2];
    let fall = 0;
    const drawChair = () => EQ.chair?.(chair, height);
    const setSun = ([x, y, to]) => {
      const row = strip.firstElementChild;
      row.style.setProperty('--sun-x', x);
      row.style.setProperty('--sun-y', y);
      cancelAnimationFrame(fall);
      if (reduced.matches) { height = to; drawChair(); return; }
      const from = height;
      const begin = performance.now();
      const step = (time) => {
        const t = clamp((time - begin) / 200, 0, 1);
        height = from + (to - from) * easeOut(t);
        drawChair();
        if (t < 1) fall = requestAnimationFrame(step);
      };
      fall = requestAnimationFrame(step);
    };
    EQ.hear('chair', drawChair);
    new ResizeObserver(drawChair).observe(chair);
    const setEvening = (id) => {
      if (id === chosen) return;
      chosen = id;
      const evening = EVENINGS[id];
      setSun(evening.sun);
      $('[data-sunset]').textContent = evening.time;
      radios.forEach((r) => { r.checked = r.value === id; });
      days.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.day === id)));
      const steps = [
        () => { $('[data-when]', campaign).textContent = `${evening.short}, ${evening.time}`; },
        () => {
          $('[data-fold]', campaign).style.setProperty('--fold', String(evening.fold));
          $('[data-fold-day]', campaign).textContent = evening.short;
        },
        () => {
          $('[data-film-name]', campaign).textContent = evening.film;
          $('[data-film-time]', campaign).textContent = evening.time;
        },
        () => { campaign.dataset.evening = id; },
        () => { social.dataset.day = id; $('[data-social-time]', campaign).textContent = evening.time; },
      ];
      // The change travels through the formats from left to right.
      timers.forEach(clearTimeout);
      timers = [];
      if (reduced.matches) steps.forEach((step) => step());
      else timers = steps.map((step, i) => setTimeout(() => { step(); enter($(".caption", cards[i])); }, i * 60));
      $('[data-evening-says]', campaign).textContent = `${evening.day}: ${evening.film}, ${evening.time}`;
    };
    radios.forEach((r) => r.addEventListener('change', () => setEvening(r.value)));
    days.forEach((b) => b.addEventListener('click', () => setEvening(b.dataset.day)));

    dragToScroll(strip);
    const cards = [...strip.firstElementChild.children];
    let active = 2;
    campaign.dataset.evening = chosen;
    function center(animate) {
      if (strip.scrollWidth > strip.clientWidth) {
        strip.scrollTo({left:centreOf(strip,cards[active]),behavior:animate && !reduced.matches ? 'smooth' : 'instant'});
      }
    }
    const select = (index, scroll = true) => {
      active = (index + cards.length) % cards.length;
      cards.forEach((card,n) => $('.caption',card).setAttribute('aria-pressed',String(n === active)));
      if (scroll && !proof.open) center(true);
    };
    // Move the live artwork into the viewer. The day picker, shadow
    // canvas and print details keep their state when the viewer closes.
    const proof = $('[data-proof]', campaign);
    const stage = $('[data-proof-stage]', proof);
    const formats = cards.map(card => $('.format',card));
    const restoreFormat = () => {
      if (!stage.firstElementChild) return;
      const previous = formats.indexOf(stage.firstElementChild);
      const card = cards[previous];
      card.prepend(formats[previous]);
      card.style.removeProperty('--reserve');
    };
    const enlarge = i => {
      // A key press inside a live artwork must keep focus in the open viewer.
      if (stage.contains(document.activeElement)) $('[data-proof-next]',proof).focus({preventScroll:true});
      restoreFormat();
      select(i,false);
      const art=formats[active];
      const caption=$('.caption',cards[active]);
      cards[active].style.setProperty('--reserve',art.offsetHeight+'px');
      stage.append(art);
      $('#proof-heading').textContent='Long Dusk / '+$('strong',caption).textContent;
      $('[data-proof-status]').textContent=(active+1)+' of '+cards.length;
      if (!proof.open) proof.showModal();
      enter(art,260,0,10);
    };
    cards.forEach((card,i) => {
      const caption=$('.caption',card);
      caption.setAttribute('aria-haspopup','dialog');
      caption.setAttribute('aria-label','Enlarge '+$('strong',caption).textContent);
      caption.insertAdjacentHTML('beforeend',icon('corners-out'));
      card.addEventListener('focusin', () => { if(!stage.firstElementChild) select(i); });
      card.addEventListener('click', e => {
        if (e.target.closest('[data-day]')) { select(i); return; }
        enlarge(i);
      });
    });
    $('[data-proof-prev]').onclick = () => enlarge(active-1);
    $('[data-proof-next]').onclick = () => enlarge(active+1);
    proof.addEventListener('keydown', event => {
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
        event.preventDefault();
        enlarge(active + (event.key==='ArrowLeft' ? -1 : 1));
      }
    });
    proof.addEventListener('close', () => {
      restoreFormat();
      center(false);
      $('.caption',cards[active]).focus({preventScroll:true});
    });
    $('[data-strip-prev]').onclick = () => select(active-1);
    $('[data-strip-next]').onclick = () => select(active+1);
    strip.addEventListener('scrollend', () => {
      if (proof.open || strip.scrollWidth <= strip.clientWidth) return;
      const deltas = cards.map(card => Math.abs(centreOf(strip,card) - strip.scrollLeft));
      select(deltas.indexOf(Math.min(...deltas)),false);
    });
    new ResizeObserver(() => center(false)).observe(strip);
    center(false);
    reduced.addEventListener('change', () => {
      timers.forEach(clearTimeout);
      const id = chosen;
      chosen = null;
      setEvening(id);
    });
  }

  /* Process. A step stays selected until the next deliberate scroll. */
  {
    const buttons = $$('[data-steps] button');
    const notes = $$('.process__note');
    const fold = $('[data-fold-range]');
    let selected = -1;
    const setStep = i => {
      if (selected === i) return;
      selected = i;
      buttons.forEach((button,n) => {
        button.setAttribute('aria-pressed', String(n === i));
        notes[n].classList.toggle('is-on', n === i);
        $$('[data-carton] img')[n].classList.toggle('is-on', n === i);
      });
    };
    const amount = $('[data-fold-amount]');
    fold.addEventListener('input', () => {
      const value=Number(fold.value)/100;
      setStep(value < .32 ? 0 : value < .78 ? 1 : 2);
      EQ.say('scrubFold',value);
    });
    EQ.hear('p:process', manual => {
      const value = Math.round(EQ.p.process*100);
      fold.value=String(value);
      amount.value=value+'%';
      if (!manual) setStep(EQ.p.process < .32 ? 0 : EQ.p.process < .78 ? 1 : 2);
    });
    buttons.forEach((button,i) => button.onclick = () => {
      setStep(i);
      EQ.say('chooseStep', [.24,.51,1][i]);
    });
    setStep(0);
  }
  /* ---------- Ways to work ---------- */
  const form = $('[data-form]');
  const picked = $('[data-picked]', form);
  function positionChoice() {
    if (compact.matches) $('.prompt').append(picked);
    else $('[data-ways-link]').after(picked);
    $('[data-ways-link]').hidden = !picked.hidden && !compact.matches;
  }
  compact.addEventListener('change', positionChoice);
  positionChoice();
  const setWay = name => {
    $('[data-picked-input]', form).value = name;
    $('[data-picked-name]', form).textContent = name;
    picked.hidden = !name;
    $('[data-ways-link]').hidden = !!name && !compact.matches;
    for (const card of $$('[data-way]')) {
      const selected = card.dataset.way === name;
      const link = $('[data-way-pick]', card);
      card.classList.toggle('is-picked',selected);
      link.classList.toggle('btn--primary',selected);
      link.classList.toggle('btn--secondary',!selected);
      link.firstChild.nodeValue = selected ? 'Selected ' : 'Choose ';
      link.setAttribute('aria-label',(selected ? 'Selected ' : 'Choose ')+card.dataset.way);
    }
  };
  $('[data-picked-remove]', form).addEventListener('click', () => {
    setWay('');
    EQ.say('briefChoice');
    form.elements.name.focus();
  });
  {
    const ways = $('[data-ways]');
    const cards = $$('[data-way]', ways);
    // Only the face turned to the visitor can be read or used.
    const setFace = (face) => {
      ways.dataset.show = face;
      $$('[data-face]', ways).forEach((el) => { el.inert = el.dataset.face !== face; });
    };
    $$('input[name="ways"]', ways).forEach((r) => r.addEventListener('change', () => setFace(r.value)));
    setFace($('input[name="ways"]:checked', ways).value);
    cards.forEach((card) => card.addEventListener('click', (e) => {
      const button = e.target.closest('[data-way-pick]');
      if (!button) return;
      setWay(card.dataset.way);
      EQ.say('briefChoice');
    }));
  }
  /* ---------- Enquiry ---------- */
  {
    const send = $('[data-send]', form);
    const status = $('[data-status]', form);
    const copy = $('[data-copy]', form);
    const done = $('[data-done]', form);
    const local = !SITE.enquiryEndpoint;
    $('[data-local-note]', form).hidden = !local;
    copy.hidden = !local;
    if (local) {
      // A draft can be saved without supplying personal details.
      form.elements.name.required = form.elements.email.required = false;
      $('label[for="f-name"]').textContent = 'Name (optional)';
      $('label[for="f-email"]').textContent = 'Email (optional)';
    } else {
      $('span', send).textContent = 'Send enquiry';
      $('i',send).style.rotate='none';
    }
    const value = (name) => form.elements[name].value.trim();
    const checks = [
      { id: 'name', ok: () => local || value('name'), text: 'Enter your name.' },
      { id: 'email', ok: () => (local || value('email')) && form.elements.email.validity.valid, text: local ? 'Use an address like name@example.com or leave email blank.' : 'Enter an email address we can reply to.' },
      { id: 'about', ok: () => value('about'), text: 'Tell us a little about the project.' },
    ];
    const mark = ({ id, text }, ok) => {
      const error = $(`#e-${id}`, form);
      error.hidden = ok;
      error.innerHTML = ok ? '' : `${icon('warning-circle')}<span>${text}</span>`;
      if (ok) form.elements[id].removeAttribute('aria-invalid');
      else form.elements[id].setAttribute('aria-invalid', 'true');
    };
    const appear = el => enter(el,220,0,6);
    const say = (text, error) => {
      status.innerHTML = `<p class="${error ? 'is-error' : ''}">${icon(error ? 'warning-circle' : 'check')}<span></span></p>`;
      $('span', status).textContent = text;
      appear(status);
    };
    form.addEventListener('input', (e) => {
      const check = checks.find((c) => c.id === e.target.name);
      if (check && !$(`#e-${check.id}`, form).hidden && check.ok()) mark(check, true);
    });
    // Keep unsent drafts local to the tab. Storage can be disabled independently
    // of JavaScript, so do not make availability a condition of using the form.
    const tools = $('.draft-tools', form);
    const clear = $('[data-clear]', form);
    const undo = $('[data-undo]', form);
    const notice = $('[data-draft]', form);
    const key = 'equator.brief.v1';
    const checkboxes = $$('input[name=services]', form);
    const fields = ['name', 'email', 'about'];
    let removed = null;
    function snapshot() {
      return {
        fields: fields.map(id => form.elements[id].value),
        services: checkboxes.filter(el => el.checked).map(el => el.value),
        way: form.elements.way.value,
      };
    }
    function applyDraft(draft) {
      fields.forEach((id,i) => form.elements[id].value = draft?.fields[i] ?? '');
      checkboxes.forEach(el => { el.checked = !!draft?.services.includes(el.value); });
      setWay(draft?.way || '');
      checks.forEach(item => mark(item,true));
      status.textContent = '';
    }
    function remember(restoring=false) {
      status.textContent = '';
      if (!local) return;
      const draft = snapshot();
      const filled = draft.fields.some(Boolean) || draft.services.length || draft.way;
      removed = null;
      undo.hidden = true;
      clear.hidden = false;
      tools.hidden = !filled;
      let hint = restoring ? 'Restored from this tab' : 'Saved in this tab';
      try {
        if (filled) sessionStorage.setItem(key, JSON.stringify(draft));
        else sessionStorage.removeItem(key);
      } catch {
        hint = 'Storage unavailable. Download to keep.';
        $('[data-local-note]',form).textContent = 'Drafts cannot be saved here. Copy or download before leaving.';
      }
      if (notice.textContent !== hint) notice.textContent = hint;
    }
    if (local) {
      let draft;
      try { draft = JSON.parse(sessionStorage.getItem(key)); } catch { /* unavailable or stale */ }
      if (Array.isArray(draft?.fields) && draft.fields.length === fields.length &&
          draft.fields.every(v => typeof v === 'string') && Array.isArray(draft.services) &&
          (!draft.way || $$('[data-way]').some(card => card.dataset.way === draft.way))) {
        applyDraft(draft);
        remember(true);
      }
    }
    form.addEventListener('input', () => remember());
    EQ.hear('briefChoice', () => remember());
    clear.addEventListener('click', () => {
      const previous = snapshot();
      applyDraft(null);
      remember();
      removed = previous;
      tools.hidden = undo.hidden = false;
      clear.hidden = true;
      notice.textContent = 'Draft cleared';
      undo.focus({preventScroll:true});
    });
    undo.addEventListener('click', () => {
      if (!removed) return;
      applyDraft(removed);
      remember(true);
      clear.focus({preventScroll:true});
    });
    $('.services__cta').addEventListener('click', () => {
      const choice = checkboxes.find(el => el.value.toLowerCase() === EQ.service.name);
      if (choice) choice.checked = true;
      remember();
    });
    form.elements.email.addEventListener('blur', () => {
      if (value('email')) mark(checks[1], checks[1].ok());
    });
    const failed = (text) => {
      say(text, true);
      copy.hidden = false;
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (send.getAttribute('aria-disabled') === 'true') return;
      status.textContent = '';
      copy.hidden = !local;
      const wrong = checks.filter((check) => { const ok = Boolean(check.ok()); mark(check, ok); return !ok; });
      if (wrong.length) {
        wrong.forEach(({ id }) => appear($(`#e-${id}`, form)));
        form.elements[wrong[0].id].focus();
        return;
      }
      if (local) {
        const url = URL.createObjectURL(new Blob([brief()], {type:'text/plain;charset=utf-8'}));
        const link = Object.assign(document.createElement('a'), {href:url, download:'Equator-project-brief.txt'});
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        say('Brief prepared for download. Nothing was sent.');
        return;
      }
      send.setAttribute('aria-disabled', 'true');
      $('span', send).textContent = 'Sending your enquiry';
      try {
        const response = await fetch(SITE.enquiryEndpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!response.ok) throw new Error(String(response.status));
        const chosen = $$('input[name="services"]:checked', form);
        const height = form.offsetHeight;
        form.reset();
        setWay('');
        $('[data-fields]', form).hidden = true;
        $('[data-ask-words]', form).hidden = true;
        $('.brief-services', form).hidden = true;
        $('.engagement', form).hidden = true;
        $('#enquiry-title', form).textContent = 'Brief sent';
        form.style.minHeight = `${Math.min(height, innerHeight * 0.6)}px`;
        // The chosen blocks close into one line above the thank-you message.
        const sent = $('[data-sent]', form);
        sent.hidden = !chosen.length;
        sent.replaceChildren(...chosen.map((input) => Object.assign(document.createElement('span'), { textContent: input.value.toLowerCase() })));
        done.hidden = false;
        done.focus({ preventScroll: true });
        done.scrollIntoView({ block: 'center', behavior: 'instant' });
        appear(done);
      } catch { failed('Your enquiry was not sent. Your text is still here. Try again or copy it.'); } finally {
        send.removeAttribute('aria-disabled');
        $('span', send).textContent = 'Send enquiry';
      }
    });
    send.disabled = false;
    function brief() {
      const data = new FormData(form);
      return [
        'Equator project brief',
        data.get('way') && `Way of working: ${data.get('way')}`,
        data.getAll('services').length && `Services needed: ${data.getAll('services').join(', ')}`,
        value('name') && `Name: ${value('name')}`,
        value('email') && `Email: ${value('email')}`,
        `About the project: ${value('about')}`,
      ].filter(Boolean).join('\n');
    }
    copy.addEventListener('click', async () => {
      const invalid = checks.find(item => !item.ok());
      if (invalid && local) {
        mark(invalid,false);
        form.elements[invalid.id].focus();
        return;
      }
      const text = brief();
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch {
        const area = Object.assign(document.createElement('textarea'), { value: text });
        area.className = 'hide';
        form.append(area);
        area.select();
        try { ok = document.execCommand('copy'); } catch { ok = false; }
        area.remove();
        copy.focus({ preventScroll: true });
      }
      say(ok ? 'Brief copied.' : local ? 'Copying failed. Download your brief to keep it.' : 'Copying failed. Your text is still here. Try sending again.', !ok);
    });
  }

})();
