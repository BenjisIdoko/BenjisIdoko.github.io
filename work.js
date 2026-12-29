/* Selected work: project details dialogs and grid filter state. */
(() => {
  const grid = document.querySelector('.wk-grid');
  document.querySelectorAll('[data-open-dialog]').forEach(btn => {
    btn.addEventListener('click', () => {
      const dlg = document.getElementById(btn.dataset.openDialog);
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
  });
  document.querySelectorAll('dialog.wk-dialog').forEach(dlg => {
    // a click on the backdrop lands on the dialog element itself
    // only when the press also began on the backdrop (not a text selection dragged out)
    let downOnBackdrop = false;
    dlg.addEventListener('pointerdown', e => { downOnBackdrop = e.target === dlg; });
    dlg.addEventListener('click', e => { if (e.target === dlg && downOnBackdrop) dlg.close(); });
    dlg.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => dlg.close()));
  });
  // let the featured layout know which filter is active
  document.querySelectorAll('[data-filter]').forEach(chip => {
    chip.addEventListener('click', () => {
      if (!grid) return;
      grid.dataset.view = chip.dataset.filter;
      const status = document.getElementById('wk-status');
      if (status) {
        const shown = grid.querySelectorAll('.wk-card:not([hidden])').length;
        const total = grid.querySelectorAll('.wk-card').length;
        status.textContent = 'Showing ' + shown + ' of ' + total + ' projects';
      }
    });
  });

  // card tour: office screen, then one phone tapping from home to clock-in to the pass, then the kiosk
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  // ms: how long each scene holds. drift: slow camera move on a wide shot
  const scenes = [
    { still: true, ms: 2600 },
    { wide: 'assets/hr/slide-office.jpg', drift: ['scale(1)', 'scale(1.09) translate(1.5%,1%)'], ms: 4200 },
    { phone: 'home', tap: [26.7, 51.5], ms: 3000 },
    { phone: 'clockin', tap: [50, 40.8], ms: 2600 },
    { phone: 'done', ms: 2600 },
    { phone: 'pass', ms: 3000 },
    { wide: 'assets/hr/slide-kiosk.jpg', drift: ['scale(1.09)', 'scale(1)'], ms: 4000 }
  ];
  const make = (tag, cls, parent) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    return parent.appendChild(el);
  };
  document.querySelectorAll('.wk-media[data-tour]').forEach(media => {
    let at = 0, seen = false, paused = calm.matches, built = false, timer = 0, tapTimer = 0;
    let stage, device, tap, screen = null;
    const wides = {};
    const btn = make('button', 'wk-pause', media);
    btn.type = 'button';
    make('span', '', btn);
    // built on first play, so the screens are only fetched when the card is seen
    const build = () => {
      built = true;
      stage = make('div', 'wk-stage', media);
      stage.setAttribute('aria-hidden', 'true');
      scenes.forEach(s => {
        if (s.wide) { const i = make('img', '', stage); i.alt = ''; i.src = s.wide; wides[s.wide] = i; }
        if (s.phone) new Image().src = 'assets/hr/app-' + s.phone + '.jpg';
      });
      device = make('div', 'wk-device', stage);
      tap = make('span', 'wk-tap', device);
      media.insertBefore(stage, btn);
    };
    // the next screen pushes in over the last one, the way a page change does in the app
    const push = key => {
      if (screen && screen.dataset.key === key) return;
      const next = make('img', '', device), old = screen;
      next.alt = ''; next.src = 'assets/hr/app-' + key + '.jpg'; next.dataset.key = key;
      device.insertBefore(next, tap);
      screen = next;
      if (!old) return;
      if (calm.matches || !device.classList.contains('on')) { old.remove(); return; }
      const ease = { duration: 800, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' };
      next.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], ease);
      old.animate([{ transform: 'none', filter: 'brightness(1)' }, { transform: 'translateX(-28%)', filter: 'brightness(.75)' }], { ...ease, fill: 'forwards' }).onfinish = () => old.remove();
    };
    const show = () => {
      const s = scenes[at];
      stage.style.opacity = s.still ? 0 : 1;
      Object.keys(wides).forEach(src => wides[src].classList.toggle('on', src === s.wide));
      if (s.drift && !calm.matches) wides[s.wide].animate(s.drift.map(t => ({ transform: t })), { duration: s.ms + 1000, easing: 'cubic-bezier(.33,0,.67,1)', fill: 'forwards' });
      if (s.phone) push(s.phone);
      device.classList.toggle('on', !!s.phone);
      clearTimeout(tapTimer);
      if (s.tap) tapTimer = setTimeout(() => {
        tap.style.left = s.tap[0] + '%'; tap.style.top = s.tap[1] + '%';
        tap.animate([{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(1)', offset: .4 },
          { opacity: 1, transform: 'scale(.75)', offset: .6 }, { opacity: 0, transform: 'scale(1.9)' }], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)' });
      }, s.ms - 750);
    };
    const run = () => {
      clearTimeout(timer); clearTimeout(tapTimer); timer = 0;
      if (seen && !paused && !document.hidden) {
        if (!built) build();
        show();
        const next = () => { timer = setTimeout(() => { at = (at + 1) % scenes.length; show(); next(); }, scenes[at].ms); };
        next();
      }
      btn.firstChild.textContent = paused ? '▶' : '❚❚';
      btn.setAttribute('aria-label', paused ? 'Play app tour' : 'Pause app tour');
    };
    btn.addEventListener('click', () => { paused = !paused; run(); });
    document.addEventListener('visibilitychange', run);
    new IntersectionObserver(([e]) => { if (seen !== e.isIntersecting) { seen = e.isIntersecting; run(); } }, { threshold: 0.5 }).observe(media);
    run();
  });

  // tappable walkthrough of the phone app, built from real screens with demo data
  const screens = {"home":{"title":"Home: next service and clock-in","spots":[["Messages","messages",40.1,91,11.8,7.6],["Community","events",60.9,91,11.8,7.6],["Clock in","clockin",6.2,48.6,41,5.7],["Your pass, further down","pass",0,72,100,17]]},"pass":{"title":"Digital pass with QR code","spots":[["Home","home",6.4,91,24.6,7.6],["Messages","messages",40.1,91,11.8,7.6],["Community","events",60.9,91,11.8,7.6]]},"clockin":{"title":"Clock in: you are at the church","spots":[["Home","home",6.4,91,24.6,7.6],["Messages","messages",40.1,91,11.8,7.6],["Community","events",60.9,91,11.8,7.6],["Clock in now","done",27.4,30.3,45.1,20.9]]},"done":{"title":"Clocked in","spots":[["Done","home",6.2,85.2,87.7,6.6]]},"messages":{"title":"Messages","spots":[["Home","home",6.4,91,11.8,7.6],["Community","events",63.4,91,11.8,7.6]]},"events":{"title":"Community: events","spots":[["Home","home",6.4,91,11.8,7.6],["Messages","messages",23.9,91,11.8,7.6],["Groups","groups",40.1,33.6,23,5.2]]},"groups":{"title":"Community: cell groups","spots":[["Home","home",6.4,91,11.8,7.6],["Messages","messages",23.9,91,11.8,7.6],["Community","events",41.4,91,34.8,7.6],["Events","events",65.1,33.6,21.6,5.2]]}};
  document.querySelectorAll('[data-demo]').forEach(box => {
    const phone = document.createElement('div'); phone.className = 'wk-phone';
    const img = document.createElement('img');
    img.width = 640; img.height = 1385; img.loading = 'lazy';
    phone.appendChild(img);
    const caption = document.createElement('p'); caption.setAttribute('aria-live', 'polite');
    const restart = document.createElement('button');
    restart.type = 'button'; restart.className = 'wk-restart'; restart.textContent = 'Start again';
    const show = (key, keepFocus) => {
      const screen = screens[key];
      img.src = 'assets/hr/app-' + key + '.jpg'; img.alt = screen.title;
      caption.textContent = screen.title + '. Tap a highlighted area.';
      phone.querySelectorAll('.wk-spot').forEach(s => s.remove());
      screen.spots.forEach(([label, to, x, y, w, h]) => {
        const spot = document.createElement('button');
        spot.type = 'button'; spot.className = 'wk-spot'; spot.setAttribute('aria-label', label);
        spot.style.cssText = 'left:' + x + '%;top:' + y + '%;width:' + w + '%;height:' + h + '%';
        spot.addEventListener('click', () => show(to, true));
        phone.appendChild(spot);
      });
      if (keepFocus) { const first = phone.querySelector('.wk-spot'); if (first) first.focus({ preventScroll: true }); }
    };
    restart.addEventListener('click', () => show('home'));
    box.append(phone, caption, restart);
    show('home');
  });
})();
