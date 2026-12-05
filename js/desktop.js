/* The retro desktop: a small window manager plus the handful of programs
   that run on it. Plain JavaScript, no dependencies, no build step.

   Phones and narrow screens never get here; they keep the single static
   window that index.html already contains. */
(function () {
  'use strict';

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var session = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };

  // The visitor counter is a joke, and says so by only ever counting you.
  var counter = document.getElementById('counter');
  if (counter) {
    var visits = (parseInt(store.get('visits'), 10) || 0) + 1;
    store.set('visits', String(visits));
    counter.textContent = String(4815 + visits).padStart(6, '0');
  }

  // On a phone the same desktop runs as a launcher: Program Manager is the
  // home screen and every program opens full screen, one at a time.
  var phone = !window.matchMedia('(min-width: 800px) and (min-height: 520px)').matches;

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------ helpers

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function svg(body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" shape-rendering="crispEdges" aria-hidden="true">' + body + '</svg>';
  }

  var ICONS = {
    group: svg('<rect x="2.5" y="4.5" width="27" height="23" fill="#fff" stroke="#000"/><rect x="3" y="5" width="26" height="4" fill="#000080"/>' +
      '<rect x="6" y="12" width="5" height="5" fill="#f00"/><rect x="14" y="12" width="5" height="5" fill="#008000"/><rect x="22" y="12" width="5" height="5" fill="#00f"/>' +
      '<rect x="6" y="20" width="5" height="5" fill="#ff0" stroke="#000" stroke-width=".5"/><rect x="14" y="20" width="5" height="5" fill="#808080"/><rect x="22" y="20" width="5" height="5" fill="#800080"/>'),
    web: svg('<path d="M5.5 2.5h15l6 6v21h-21z" fill="#fff" stroke="#000"/><path d="M20.5 2.5v6h6" fill="#c0c0c0" stroke="#000"/>' +
      '<rect x="8" y="7" width="9" height="1" fill="#000"/><rect x="8" y="10" width="9" height="1" fill="#000"/>' +
      '<circle cx="16" cy="20" r="7.5" fill="#00a0ff" stroke="#000"/><path d="M11 17h4v2h3v3h-4v2h-2v-3h-2z" fill="#008000"/><path d="M19 15h3v3h-2z M20 22h2v2h-2z" fill="#008000"/>'),
    notepad: svg('<rect x="5.5" y="5.5" width="21" height="24" fill="#fff" stroke="#000"/><rect x="6" y="6" width="20" height="4" fill="#00a0c0"/>' +
      '<g fill="#000"><rect x="8" y="3" width="2" height="5"/><rect x="13" y="3" width="2" height="5"/><rect x="18" y="3" width="2" height="5"/><rect x="23" y="3" width="2" height="5"/>' +
      '<rect x="9" y="14" width="14" height="1"/><rect x="9" y="18" width="14" height="1"/><rect x="9" y="22" width="10" height="1"/></g>'),
    control: svg('<rect x="2.5" y="6.5" width="27" height="20" fill="#c0c0c0" stroke="#000"/><rect x="5" y="10" width="2" height="13" fill="#000"/><rect x="11" y="10" width="2" height="13" fill="#000"/><rect x="17" y="10" width="2" height="13" fill="#000"/>' +
      '<rect x="3" y="12" width="6" height="3" fill="#f00" stroke="#000" stroke-width=".5"/><rect x="9" y="18" width="6" height="3" fill="#ff0" stroke="#000" stroke-width=".5"/><rect x="15" y="14" width="6" height="3" fill="#00c000" stroke="#000" stroke-width=".5"/>' +
      '<circle cx="25" cy="13" r="2.5" fill="#00f" stroke="#000"/><circle cx="25" cy="21" r="2.5" fill="#fff" stroke="#000"/>'),
    doom: svg('<rect x="2" y="2" width="28" height="28" fill="#200000"/><rect x="2.5" y="2.5" width="27" height="27" fill="none" stroke="#000"/>' +
      '<path d="M6 5l4 6h-3z M26 5l-4 6h3z" fill="#c0c0c0"/><path d="M8 11h16v10l-3 6H11l-3-6z" fill="#c02000"/>' +
      '<rect x="10" y="14" width="4" height="3" fill="#ff0"/><rect x="18" y="14" width="4" height="3" fill="#ff0"/><rect x="12" y="15" width="1" height="2" fill="#000"/><rect x="19" y="15" width="1" height="2" fill="#000"/>' +
      '<rect x="12" y="21" width="8" height="3" fill="#000"/><rect x="13" y="21" width="1" height="2" fill="#fff"/><rect x="18" y="21" width="1" height="2" fill="#fff"/>'),
    color: svg('<rect x="3.5" y="4.5" width="14" height="14" fill="#f00" stroke="#000"/><rect x="14.5" y="8.5" width="14" height="14" fill="#00c000" stroke="#000"/><rect x="8.5" y="14.5" width="14" height="14" fill="#00f" stroke="#000"/>'),
    saver: svg('<rect x="3.5" y="4.5" width="25" height="19" fill="#c0c0c0" stroke="#000"/><rect x="6" y="7" width="20" height="14" fill="#000"/><rect x="11" y="24" width="10" height="2" fill="#808080"/><rect x="8" y="26" width="16" height="2" fill="#c0c0c0" stroke="#000" stroke-width=".5"/>' +
      '<g fill="#fff"><rect x="9" y="10" width="1" height="1"/><rect x="15" y="9" width="2" height="2"/><rect x="22" y="12" width="1" height="1"/><rect x="12" y="16" width="1" height="1"/><rect x="19" y="17" width="2" height="2"/><rect x="8" y="18" width="1" height="1"/></g>'),
    question: svg('<circle cx="16" cy="16" r="13.5" fill="#fff" stroke="#000"/><path d="M11 12c0-4 3-6 6-6s5 2 5 5c0 4-4 4-4 8h-4c0-5 4-5 4-8 0-1-1-2-2-2s-2 1-2 3z" fill="#00f"/><rect x="14" y="22" width="4" height="4" fill="#00f"/>'),
    info: svg('<circle cx="16" cy="16" r="13.5" fill="#fff" stroke="#000"/><rect x="14" y="7" width="4" height="4" fill="#00f"/><path d="M12 14h6v9h2v2h-8v-2h2v-7h-2z" fill="#00f"/>'),
    phone: svg('<rect x="4.5" y="14.5" width="23" height="12" fill="#c0c0c0" stroke="#000"/><path d="M5.5 14.5v-4c0-3 21-3 21 0v4h-5v-3h-11v3z" fill="#808080" stroke="#000"/>' +
      '<g fill="#000"><rect x="11" y="17" width="2" height="2"/><rect x="15" y="17" width="2" height="2"/><rect x="19" y="17" width="2" height="2"/><rect x="11" y="21" width="2" height="2"/><rect x="15" y="21" width="2" height="2"/><rect x="19" y="21" width="2" height="2"/></g>')
  };

  // ----------------------------------------------------------- menus

  var openPop = null;

  function closeMenu() {
    if (!openPop) return;
    openPop.pop.remove();
    if (openPop.label) openPop.label.classList.remove('open');
    openPop = null;
  }

  function showMenu(items, anchor, label) {
    closeMenu();
    var pop = el('div', 'menu-pop');
    pop.setAttribute('role', 'menu');
    items.forEach(function (item) {
      if (item === '-') { pop.appendChild(el('div', 'menu-sep')); return; }
      var b = el('button', 'menu-item', item.label);
      b.type = 'button';
      b.setAttribute('role', 'menuitem');
      if (item.disabled) b.disabled = true;
      b.addEventListener('click', function () { closeMenu(); item.action(); });
      pop.appendChild(b);
    });
    var r = anchor.getBoundingClientRect();
    pop.style.left = r.left + 'px';
    pop.style.top = r.bottom + 'px';
    document.body.appendChild(pop);
    if (label) label.classList.add('open');
    openPop = { pop: pop, label: label };
  }

  document.addEventListener('pointerdown', function (e) {
    if (openPop && !openPop.pop.contains(e.target) && !e.target.closest('.menu-label, .ctl-box')) closeMenu();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  function buildMenuBar(menus) {
    var bar = el('div', 'menu-bar');
    menus.forEach(function (menu) {
      var label = el('button', 'menu-label', menu.label);
      label.type = 'button';
      function open() { showMenu(typeof menu.items === 'function' ? menu.items() : menu.items, label, label); }
      label.addEventListener('click', function () {
        if (openPop && openPop.label === label) closeMenu(); else open();
      });
      label.addEventListener('pointerenter', function () {
        if (openPop && openPop.label && openPop.label !== label && bar.contains(openPop.label)) open();
      });
      bar.appendChild(label);
    });
    return bar;
  }

  // ------------------------------------------------- the window manager

  var zTop = 100;

  function makeContainer(root) {
    var tray = el('div', 'tray');
    root.appendChild(tray);
    return { el: root, tray: tray, wins: [] };
  }

  function makeIcon(icon, label, onOpen) {
    var b = el('button', 'icon');
    b.type = 'button';
    b.innerHTML = icon;
    b.appendChild(el('span', null, label));
    if (phone) b.addEventListener('click', onOpen);
    else b.addEventListener('dblclick', onOpen);
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); onOpen(); } });
    // There is no double-click on a touch screen, so one tap opens.
    if (!phone) b.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') onOpen(); });
    return b;
  }

  function createWindow(o) {
    var c = o.container;
    var win = el('div', 'win');
    var inner = el('div', 'win-inner');
    var bar = el('div', 'title-bar');
    var ctl = el('button', 'tb-btn ctl-box');
    var title = el('span', 'title-text', o.title);
    var body = el('div', 'win-body');
    var w = { el: win, body: body, container: c, title: o.title, icon: o.icon, minimized: false, maximized: false };

    win.setAttribute('role', o.dialog ? 'dialog' : 'group');
    win.setAttribute('aria-label', o.title);
    ctl.type = 'button';
    ctl.setAttribute('aria-label', 'Control menu');
    bar.appendChild(ctl);
    bar.appendChild(title);

    if (!o.dialog) {
      var minB = el('button', 'tb-btn win-ctl win-min');
      minB.type = 'button';
      minB.setAttribute('aria-label', 'Minimize');
      minB.addEventListener('click', function () { w.minimize(); });
      bar.appendChild(minB);
      var closeB = el('button', 'tb-btn win-ctl win-close', 'X');
      closeB.type = 'button';
      closeB.setAttribute('aria-label', 'Close');
      closeB.addEventListener('click', function () { w.close(); });
      bar.appendChild(closeB);
      var maxB = el('button', 'tb-btn win-ctl win-max');
      maxB.type = 'button';
      maxB.setAttribute('aria-label', 'Maximize or restore');
      maxB.addEventListener('click', function () { w.toggleMax(); });
      bar.appendChild(maxB);
    } else {
      win.classList.add('fixed-size');
    }

    inner.appendChild(bar);
    if (o.menus) inner.appendChild(buildMenuBar(o.menus));
    inner.appendChild(body);
    win.appendChild(inner);
    if (o.content) body.appendChild(o.content);

    function bounds() { return c.el.getBoundingClientRect(); }

    function place(x, y) {
      var b = bounds();
      // Keep the title bar reachable.
      x = Math.max(60 - win.offsetWidth, Math.min(x, b.width - 60));
      y = Math.max(0, Math.min(y, b.height - 24));
      win.style.left = Math.round(x) + 'px';
      win.style.top = Math.round(y) + 'px';
    }

    var b0 = bounds();
    var width = Math.min(o.width || 400, b0.width - 8);
    var height = o.height ? Math.min(o.height, b0.height - 8) : null;
    win.style.width = width + 'px';
    if (height) win.style.height = height + 'px';
    c.el.appendChild(win);
    var x0 = o.x != null ? o.x : (b0.width - width) / 2;
    var y0 = o.y != null ? o.y : Math.max(0, (b0.height - (height || win.offsetHeight)) / 2 - 20);
    place(x0, y0);

    w.focus = function () {
      c.wins.forEach(function (other) { other.el.classList.toggle('active', other === w); });
      win.style.zIndex = ++zTop;
      if (o.onFocus) o.onFocus();
    };

    w.close = function () {
      if (o.beforeClose && o.beforeClose() === false) return;
      closeMenu();
      win.remove();
      if (w.trayIcon) w.trayIcon.remove();
      c.wins.splice(c.wins.indexOf(w), 1);
      if (o.onClose) o.onClose();
      var next = c.wins.filter(function (x) { return !x.minimized; })
        .sort(function (a, b) { return b.el.style.zIndex - a.el.style.zIndex; })[0];
      if (next) next.focus();
    };

    w.minimize = function () {
      if (w.minimized || phone) return;
      w.minimized = true;
      win.hidden = true;
      win.classList.remove('active');
      w.trayIcon = makeIcon(o.icon || ICONS.group, o.title, function () { w.restore(); });
      c.tray.appendChild(w.trayIcon);
      if (o.onMinimize) o.onMinimize();
    };

    w.restore = function () {
      if (w.minimized) {
        w.minimized = false;
        win.hidden = false;
        w.trayIcon.remove();
        w.trayIcon = null;
        if (o.onRestore) o.onRestore();
      }
      w.focus();
    };

    w.toggleMax = function () {
      if (o.dialog || phone) return;
      if (!w.maximized) {
        w.saved = { left: win.style.left, top: win.style.top, width: win.style.width, height: win.style.height };
        win.style.left = '0'; win.style.top = '0'; win.style.width = '100%'; win.style.height = '100%';
      } else {
        win.style.left = w.saved.left; win.style.top = w.saved.top;
        win.style.width = w.saved.width; win.style.height = w.saved.height;
      }
      w.maximized = !w.maximized;
      win.classList.toggle('maximized', w.maximized);
    };

    // Control-menu box: one click for the menu, double-click to close.
    ctl.addEventListener('click', function () {
      if (openPop && openPop.label === ctl) { closeMenu(); return; }
      var items = [];
      if (!o.dialog) {
        items.push({ label: 'Restore', disabled: !w.maximized, action: function () { w.toggleMax(); } });
        items.push({ label: 'Minimize', action: function () { w.minimize(); } });
        items.push({ label: 'Maximize', disabled: w.maximized, action: function () { w.toggleMax(); } });
        items.push('-');
      }
      items.push({ label: 'Close', action: function () { w.close(); } });
      showMenu(items, ctl, ctl);
    });
    ctl.addEventListener('dblclick', function () { closeMenu(); w.close(); });

    win.addEventListener('pointerdown', function () { if (c.wins[c.wins.length - 1] !== w || !win.classList.contains('active')) w.focus(); }, true);

    // Drag by the title text.
    title.addEventListener('pointerdown', function (e) {
      if (phone || w.maximized || e.button !== 0) return;
      var sx = e.clientX - win.offsetLeft, sy = e.clientY - win.offsetTop;
      title.setPointerCapture(e.pointerId);
      document.body.classList.add('dragging');
      function move(ev) { place(ev.clientX - sx, ev.clientY - sy); }
      function up() {
        title.removeEventListener('pointermove', move);
        title.removeEventListener('pointerup', up);
        title.removeEventListener('pointercancel', up);
        document.body.classList.remove('dragging');
      }
      title.addEventListener('pointermove', move);
      title.addEventListener('pointerup', up);
      title.addEventListener('pointercancel', up);
    });
    title.addEventListener('dblclick', function () { if (!phone) w.toggleMax(); });

    // Resize from any edge or corner.
    if (!o.dialog) {
      ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].forEach(function (dir) {
        var h = el('div', 'rz rz-' + dir);
        h.addEventListener('pointerdown', function (e) {
          if (e.button !== 0) return;
          e.preventDefault();
          var sx = e.clientX, sy = e.clientY;
          var L = win.offsetLeft, T = win.offsetTop, W = win.offsetWidth, H = win.offsetHeight;
          var minW = o.minWidth || 200, minH = o.minHeight || 110;
          h.setPointerCapture(e.pointerId);
          document.body.classList.add('dragging');
          function move(ev) {
            var dx = ev.clientX - sx, dy = ev.clientY - sy;
            if (dir.indexOf('e') >= 0) win.style.width = Math.max(minW, W + dx) + 'px';
            if (dir.indexOf('s') >= 0) win.style.height = Math.max(minH, H + dy) + 'px';
            if (dir.indexOf('w') >= 0) {
              var nw = Math.max(minW, W - dx);
              win.style.width = nw + 'px';
              win.style.left = (L + W - nw) + 'px';
            }
            if (dir.indexOf('n') >= 0) {
              var nh = Math.max(minH, Math.min(H - dy, T + H));
              win.style.height = nh + 'px';
              win.style.top = (T + H - nh) + 'px';
            }
          }
          function up() {
            h.removeEventListener('pointermove', move);
            h.removeEventListener('pointerup', up);
            h.removeEventListener('pointercancel', up);
            document.body.classList.remove('dragging');
          }
          h.addEventListener('pointermove', move);
          h.addEventListener('pointerup', up);
          h.addEventListener('pointercancel', up);
        });
        win.appendChild(h);
      });
    }

    c.wins.push(w);
    w.focus();
    return w;
  }

  // A modal dialog box. Resolves nothing; each button carries its action.
  function dialog(o) {
    var veil = el('div', 'modal-veil');
    veil.style.zIndex = ++zTop;
    desktop.el.appendChild(veil);
    var content = el('div');
    var bodyRow = el('div', 'dialog-body' + (o.bodyClass ? ' ' + o.bodyClass : ''));
    if (o.icon) bodyRow.insertAdjacentHTML('beforeend', o.icon);
    var text = el('div');
    if (o.node) text.appendChild(o.node);
    (o.lines || []).forEach(function (line) { text.appendChild(el('p', null, line)); });
    bodyRow.appendChild(text);
    content.appendChild(bodyRow);
    var row = el('div', 'dialog-buttons');
    content.appendChild(row);
    var w = createWindow({
      container: desktop, title: o.title, dialog: true, width: o.width || 380, content: content,
      onClose: function () { veil.remove(); document.removeEventListener('keydown', onKey, true); if (o.onClose) o.onClose(); }
    });
    var defaultBtn = null;
    (o.buttons || [{ label: 'OK' }]).forEach(function (b, i) {
      var btn = el('button', 'btn', b.label);
      btn.type = 'button';
      btn.addEventListener('click', function () { w.close(); if (b.action) b.action(); });
      row.appendChild(btn);
      if (i === 0) { btn.classList.add('default'); defaultBtn = btn; }
    });
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); w.close(); }
    }
    document.addEventListener('keydown', onKey, true);
    if (defaultBtn) defaultBtn.focus();
    w.text = text;
    return w;
  }

  // ------------------------------------------------------- the desktop

  var shell = document.getElementById('static-shell');
  var browserEl = document.getElementById('browser');
  browserEl.remove();
  shell.remove();
  document.body.classList.add('desktop-mode');
  if (phone) document.body.classList.add('phone');

  var desktopEl = el('div');
  desktopEl.id = 'desktop';
  document.body.appendChild(desktopEl);
  var desktop = makeContainer(desktopEl);
  var view = desktopEl.getBoundingClientRect();

  var apps = {};

  function single(name, build) {
    return function () {
      if (apps[name]) { apps[name].restore(); return; }
      apps[name] = build(function () { apps[name] = null; });
    };
  }

  // ---- WebCruiser, showing the resume as a home page

  var dialled = false;

  function openBrowser() {
    var viewport = browserEl.querySelector('.viewport');
    var status = browserEl.querySelector('.status-bar');
    apps.resume = createWindow({
      container: desktop, title: "WebCruiser - [Jordan Lapid's Home Page]", icon: ICONS.web,
      width: Math.min(820, view.width - 60), height: Math.min(640, view.height - 50),
      x: Math.max(40, view.width - Math.min(820, view.width - 60) - 40), y: 14, minWidth: 320, minHeight: 220, content: browserEl,
      menus: [
        { label: 'File', items: [
          { label: 'Save PDF...', action: function () { browserEl.querySelector('a[download]').click(); } },
          { label: 'Print...', action: function () { window.open('resume/resume.pdf', '_blank', 'noopener'); } },
          '-',
          { label: 'Exit', action: function () { apps.resume.close(); } }
        ] },
        { label: 'Navigate', items: [
          { label: 'Home', action: function () { viewport.scrollTop = 0; } },
          { label: 'Reload', action: reload }
        ] },
        { label: 'Help', items: [{ label: 'About WebCruiser...', action: function () {
          dialog({ title: 'About WebCruiser', icon: ICONS.web, lines: ['WebCruiser 1.0', 'Your window on the Information Superhighway.', 'The page you are reading is Jordan Lapid\'s resume, dressed for 1994.'] });
        } }] }
      ],
      onClose: function () { apps.resume = null; }
    });
    function reload() {
      status.textContent = 'Connecting to host...';
      viewport.scrollTop = 0;
      setTimeout(function () { status.textContent = 'Document: Done'; }, 700);
    }
    if (!browserEl.dataset.wired) {
      browserEl.dataset.wired = '1';
      browserEl.querySelector('[data-act="home"]').addEventListener('click', function () { viewport.scrollTop = 0; });
      browserEl.querySelector('[data-act="reload"]').addEventListener('click', reload);
    }
    viewport.scrollTop = 0;
    viewport.focus();
  }

  function launchResume() {
    if (apps.resume) { apps.resume.restore(); return; }
    if (dialled || reducedMotion) { openBrowser(); return; }
    if (apps.dialling) return;
    var steps = ['Dialing 555-0131...', 'Connecting at 14,400 bps...', 'Verifying user name and password...', 'Connected.'];
    var cancelled = false, timer;
    var line = el('p', null, steps[0]);
    var d = dialog({
      title: 'Dial-Up Connection', icon: ICONS.phone, node: line, width: 340,
      buttons: [{ label: 'Cancel' }],
      onClose: function () { cancelled = true; clearTimeout(timer); apps.dialling = null; }
    });
    apps.dialling = d;
    var i = 0;
    (function next() {
      timer = setTimeout(function () {
        i += 1;
        if (cancelled) return;
        if (i < steps.length) { line.textContent = steps[i]; next(); return; }
        dialled = true;
        cancelled = true;
        d.close();
        openBrowser();
      }, 520);
    })();
  }

  // ---- DOOM

  var launchDoom = single('doom', function (gone) {
    var wrap = el('div');
    wrap.style.cssText = 'flex:1;display:flex;flex-direction:column;min-height:0';
    var frame = el('iframe', 'doom-frame');
    frame.title = 'DOOM';
    frame.src = 'doom/index.html';
    var status = el('div', 'status-bar', phone
      ? 'Use the on-screen controls. Turn the phone sideways for a bigger picture.'
      : 'Arrows move  |  Ctrl fire  |  Space open  |  Shift run  |  Alt strafe  |  Esc menu  |  Click the game to play');
    wrap.appendChild(frame);
    wrap.appendChild(status);
    var w = Math.min(646, view.width - 40);
    var h = Math.min(Math.round((w - 6) * 3 / 4) + 70, view.height - 20);

    function loop(method) {
      try { frame.contentWindow.Module[method](); } catch (e) {}
    }
    function grab() { try { frame.contentWindow.focus(); } catch (e) {} }

    var win = createWindow({
      container: desktop, title: 'DOOM (Shareware)', icon: ICONS.doom, width: w, height: h,
      minWidth: 330, minHeight: 280, content: wrap,
      menus: [
        { label: 'Game', items: [
          { label: 'Restart', action: function () { frame.src = 'doom/index.html'; } },
          '-',
          { label: 'Exit', action: function () { win.close(); } }
        ] },
        { label: 'Help', items: [
          { label: 'Controls...', action: function () {
            dialog({ title: 'DOOM Controls', icon: ICONS.info, width: 360, lines: [
              'Arrow keys: move and turn', 'Ctrl: fire', 'Space: open doors, use switches', 'Shift: run',
              'Alt + arrows, or comma and period: strafe', '1 to 7: change weapon', 'Tab: map', 'Esc: menu',
              'Click inside the game first so it receives the keyboard.'] });
          } },
          { label: 'About...', action: function () {
            var p = el('p');
            p.innerHTML = 'The engine is free software under the GNU GPL, built from <a href="https://github.com/ozkl/doomgeneric" target="_blank" rel="noopener">doomgeneric</a>; see <a href="doom/README.txt" target="_blank">doom/README.txt</a>.';
            var d = dialog({ title: 'About DOOM', icon: ICONS.doom, width: 400, lines: [
              'DOOM shareware episode, "Knee-Deep in the Dead", by id Software.',
              'Running in your browser as WebAssembly. Sound effects only; there is no music.'] });
            d.text.appendChild(p);
          } }
        ] }
      ],
      onFocus: grab,
      onMinimize: function () { loop('pauseMainLoop'); },
      onRestore: function () { loop('resumeMainLoop'); },
      onClose: function () { window.removeEventListener('message', onMessage); gone(); }
    });

    function onMessage(e) {
      if (e.origin !== location.origin || !e.data || e.data.source !== 'doom') return;
      if (e.data.type === 'quit') win.close();
      if (e.data.type === 'ready' && win.el.classList.contains('active')) grab();
    }
    window.addEventListener('message', onMessage);
    return win;
  });

  // A click inside the game's frame never reaches this document, so watch
  // for focus moving into it and bring its window to the front.
  window.addEventListener('blur', function () {
    setTimeout(function () {
      if (apps.doom && document.activeElement && document.activeElement.classList.contains('doom-frame')) {
        closeMenu();
        if (!apps.doom.el.classList.contains('active')) apps.doom.focus();
      }
    }, 0);
  });

  // ---- Notepad

  var README = [
    'README.TXT',
    '==========',
    '',
    'Hi, I\'m Jordan Lapid, a senior software engineer in',
    'San Diego.',
    '',
    'The first computer I ever used ran Windows 3.1, so I',
    'rebuilt my portfolio the way I remember it.',
    '',
    'HOW TO USE THIS DESKTOP',
    '',
    phone ? '  * Tap an icon to open it.' : '  * Double-click an icon to open it.',
    '  * "My Resume" dials up the Information Superhighway',
    '    and loads my resume as a home page. You can save',
    '    it as a PDF from there.',
    '  * "DOOM" in the Games group is the real 1993',
    '    shareware episode.',
    '  * "PizzaCalc" in Accessories works out pizza dough,',
    '    flour blends and bake times.',
    '  * "Control Panel" changes the colours. Try Hot Dog',
    '    Stand.',
    '  * Leave the mouse alone for a couple of minutes and',
    '    the screen saver starts.',
    '',
    'GET IN TOUCH',
    '',
    '  E-mail    jordanlapid@gmail.com',
    '  LinkedIn  linkedin.com/in/jordanlapid',
    '  GitHub    github.com/jordanlapid',
    ''
  ].join('\n');

  var launchReadme = single('readme', function (gone) {
    var ta = el('textarea', 'notepad');
    ta.value = README;
    ta.spellcheck = false;
    ta.setAttribute('aria-label', 'README.TXT');
    var w = createWindow({
      container: desktop, title: 'Notepad - README.TXT', icon: ICONS.notepad,
      width: Math.min(500, view.width - 40), height: Math.min(610, view.height - 60),
      x: Math.max(20, view.width - 540), y: 30, content: ta,
      menus: [
        { label: 'File', items: [{ label: 'Exit', action: function () { w.close(); } }] },
        { label: 'Contact', items: [
          { label: 'Send e-mail', action: function () { location.href = 'mailto:jordanlapid@gmail.com'; } },
          { label: 'LinkedIn', action: function () { window.open('https://linkedin.com/in/jordanlapid', '_blank', 'noopener'); } },
          { label: 'GitHub', action: function () { window.open('https://github.com/jordanlapid', '_blank', 'noopener'); } }
        ] }
      ],
      onClose: gone
    });
    return w;
  });

  // ---- Control Panel

  var SCHEMES = [
    ['', 'Default'], ['arizona', 'Arizona'], ['leather', 'Black Leather Jacket'], ['fluorescent', 'Fluorescent'],
    ['hotdog', 'Hot Dog Stand'], ['mono', 'Monochrome'], ['ocean', 'Ocean']
  ];

  function setScheme(id) {
    if (id) document.documentElement.setAttribute('data-scheme', id);
    else document.documentElement.removeAttribute('data-scheme');
  }

  function colorDialog() {
    if (apps.color) { apps.color.focus(); return; }
    var before = store.get('scheme') || '';
    var chosen = before;
    var kept = false;
    var pane = el('div');
    var label = el('label', null, 'Color Schemes');
    var list = el('select', 'scheme-list');
    list.size = SCHEMES.length;
    list.id = 'scheme-list';
    label.htmlFor = 'scheme-list';
    SCHEMES.forEach(function (s) {
      var opt = el('option', null, s[1]);
      opt.value = s[0];
      list.appendChild(opt);
    });
    list.value = before;
    list.addEventListener('change', function () { chosen = list.value; setScheme(chosen); });
    pane.appendChild(label);
    pane.appendChild(list);
    apps.color = dialog({
      title: 'Color', node: pane, bodyClass: 'scheme-pane', width: 290,
      buttons: [
        { label: 'OK', action: function () { kept = true; store.set('scheme', chosen); } },
        { label: 'Cancel' }
      ],
      onClose: function () { apps.color = null; setTimeout(function () { if (!kept) setScheme(before); }, 0); }
    });
    list.focus();
  }

  var launchControl = single('control', function (gone) {
    var grid = el('div', 'icon-grid');
    grid.appendChild(makeIcon(ICONS.color, 'Color', colorDialog));
    grid.appendChild(makeIcon(ICONS.saver, 'Screen Saver', function () { startSaver(); }));
    var w = createWindow({
      container: desktop, title: 'Control Panel', icon: ICONS.control, width: 300, height: 170,
      x: 120, y: 120, content: grid,
      menus: [{ label: 'Settings', items: [
        { label: 'Color...', action: colorDialog },
        { label: 'Screen Saver', action: function () { startSaver(); } },
        '-',
        { label: 'Exit', action: function () { w.close(); } }
      ] }],
      onClose: gone
    });
    return w;
  });

  // ---- Screen saver

  var saver = null;
  var idleTimer = null;
  var IDLE_MS = 120000;

  function startSaver() {
    if (saver) return;
    closeMenu();
    var canvas = el('canvas');
    canvas.id = 'saver';
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var W, H, stars = [], raf = 0, started = Date.now();
    function size() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; }
    size();
    for (var i = 0; i < 220; i++) stars.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() });
    function draw() {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      stars.forEach(function (s) {
        if (!reducedMotion) s.z -= 0.006;
        if (s.z <= 0.02) { s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; s.z = 1; }
        var px = W / 2 + (s.x / s.z) * W / 2, py = H / 2 + (s.y / s.z) * H / 2;
        var r = Math.max(1, Math.round(3 * (1 - s.z)));
        if (px >= 0 && px < W && py >= 0 && py < H) ctx.fillRect(Math.round(px), Math.round(py), r, r);
        else s.z = 0;
      });
      if (!reducedMotion) raf = requestAnimationFrame(draw);
    }
    draw();
    function stop(e) {
      // Ignore the click or key that started the preview.
      if (Date.now() - started < 400) return;
      if (e) e.preventDefault();
      cancelAnimationFrame(raf);
      ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(function (t) { window.removeEventListener(t, stop, true); });
      window.removeEventListener('resize', size);
      canvas.remove();
      saver = null;
      resetIdle();
    }
    ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(function (t) { window.addEventListener(t, stop, true); });
    window.addEventListener('resize', size);
    saver = { stop: stop };
  }

  function resetIdle() {
    clearTimeout(idleTimer);
    if (reducedMotion) return;
    idleTimer = setTimeout(function () {
      // Keys pressed inside the game never reach this page, so don't
      // mistake someone playing DOOM for someone who has walked away.
      var playing = document.activeElement && document.activeElement.classList.contains('doom-frame');
      if (playing || document.hidden || overlayUp) { resetIdle(); return; }
      startSaver();
    }, IDLE_MS);
  }
  ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach(function (t) {
    window.addEventListener(t, function () { if (!saver) resetIdle(); }, { passive: true });
  });

  // ---- Program Manager

  var overlayUp = false;

  function exitSession() {
    dialog({
      title: 'Exit', icon: ICONS.question, lines: ['This will end your session and drop you to the command prompt.'],
      buttons: [{ label: 'OK', action: showPrompt }, { label: 'Cancel' }]
    });
  }

  function about() {
    dialog({ title: 'About Program Manager', icon: ICONS.group, width: 400, lines: [
      'Jordan Lapid\'s Portfolio, Version 3.1',
      'Hand-built in HTML, CSS and JavaScript as a tribute to the first operating system I ever used. Not affiliated with Microsoft.',
      '386 Enhanced Mode',
      'Memory: 15,360 KB Free     System Resources: 84% Free'] });
  }

  var pmBody = el('div');
  pmBody.style.cssText = 'flex:1;display:flex;flex-direction:column;min-height:0';
  var mdiEl = el('div', 'mdi');
  pmBody.appendChild(mdiEl);
  pmBody.appendChild(el('div', 'pm-status', phone ? 'Tap an icon to open it.' : 'Double-click an icon to open it.'));

  var groups = {};
  var pmW = Math.min(520, view.width - 40), pmH = Math.min(400, view.height - 90);

  var pm = createWindow({
    container: desktop, title: 'Program Manager', icon: ICONS.group, width: pmW, height: pmH,
    x: 24, y: 24, minWidth: 300, minHeight: 200, content: pmBody,
    menus: [
      { label: 'File', items: [
        { label: 'Open My Resume', action: launchResume },
        { label: 'Open DOOM', action: launchDoom },
        '-',
        { label: 'Exit...', action: exitSession }
      ] },
      { label: 'Window', items: function () {
        return Object.keys(groups).map(function (name) {
          return { label: name, action: function () { groups[name].restore(); } };
        });
      } },
      { label: 'Help', items: [
        { label: 'Read Me', action: launchReadme },
        { label: 'About Program Manager...', action: about }
      ] }
    ],
    beforeClose: function () { exitSession(); return false; }
  });

  var mdi = makeContainer(mdiEl);
  if (phone) mdiEl.classList.add('mdi-list');

  function makeGroup(name, x, y, w, h, icons) {
    var grid = el('div', 'icon-grid');
    icons.forEach(function (i) { grid.appendChild(makeIcon(i[0], i[1], i[2])); });
    if (phone) {
      // No room for overlapping group windows: stack the groups instead.
      var panel = el('section', 'pm-group');
      var head = el('h2', 'title-bar');
      head.appendChild(el('span', 'title-text', name));
      panel.appendChild(head);
      panel.appendChild(grid);
      mdiEl.insertBefore(panel, mdi.tray);
      groups[name] = { restore: function () { panel.scrollIntoView(); } };
      return groups[name];
    }
    var g = createWindow({
      container: mdi, title: name, icon: ICONS.group, width: w, height: h, x: x, y: y,
      minWidth: 150, minHeight: 100, content: grid,
      // Group windows cannot be closed, only put away.
      beforeClose: function () { g.minimize(); return false; }
    });
    groups[name] = g;
    return g;
  }

  var launchPizza = single('pizza', function (gone) {
    return window.PizzaCalc.open({ el: el, createWindow: createWindow, dialog: dialog, desktop: desktop, view: view, onClose: gone });
  });

  var groupSpecs = [
    ['Games', 180, 160, 170, 130, [[ICONS.doom, 'DOOM', launchDoom]]],
    ['Accessories', 8, 160, 165, 130, window.PizzaCalc ? [[window.PizzaCalc.icon, 'PizzaCalc', launchPizza]] : []],
    ['Main', 8, 8, 330, 140, [
      [ICONS.web, 'My Resume', launchResume],
      [ICONS.notepad, 'Read Me', launchReadme],
      [ICONS.control, 'Control Panel', launchControl]
    ]]
  ];
  // Windows are created back to front; the phone's list reads top to bottom.
  if (phone) groupSpecs.reverse();
  groupSpecs.forEach(function (g) { if (g[5].length) makeGroup.apply(null, g); });

  // ---- Boot sequence, splash and the command prompt

  function splash(done) {
    var s = el('div', 'fullscreen splash');
    s.innerHTML = '<div class="blocks"><i style="background:#f00"></i><i style="background:#ff0"></i><i style="background:#0c0"></i><i style="background:#0ff"></i><i style="background:#f0f"></i></div>' +
      '<h1>Jordan Lapid</h1><div class="ver">Portfolio &nbsp;Version 3.1</div><div class="mode">Starting in 386 Enhanced Mode...</div>';
    document.body.appendChild(s);
    var t = setTimeout(finish, 1500);
    function finish() {
      clearTimeout(t);
      s.removeEventListener('pointerdown', finish);
      document.removeEventListener('keydown', finish, true);
      s.remove();
      done();
    }
    s.addEventListener('pointerdown', finish);
    document.addEventListener('keydown', finish, true);
  }

  function boot(done) {
    var screen = el('div', 'fullscreen');
    var out = el('span');
    var hint = el('div', 'hint', phone ? 'Tap to skip' : 'Press any key to skip');
    screen.appendChild(out);
    screen.appendChild(hint);
    document.body.appendChild(screen);
    var script = [
      [0, 'Portfolio BIOS v3.10\n'],
      [250, '640K Base Memory OK\n'],
      [250, '15360K Extended Memory OK\n\n'],
      [350, 'HIMEM is testing extended memory...done.\n\n'],
      [400, 'C:\\>']
    ];
    var typed = 'win', timers = [], finished = false, at = 0;
    script.forEach(function (step) {
      at += step[0];
      timers.push(setTimeout(function () { out.textContent += step[1]; }, at));
    });
    typed.split('').forEach(function (ch) {
      at += 170;
      timers.push(setTimeout(function () { out.textContent += ch; }, at));
    });
    timers.push(setTimeout(finish, at + 450));
    function finish() {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      screen.removeEventListener('pointerdown', skip);
      document.removeEventListener('keydown', skip, true);
      screen.remove();
      splash(done);
    }
    function skip(e) { e.preventDefault(); e.stopPropagation(); finish(); }
    screen.addEventListener('pointerdown', skip);
    document.addEventListener('keydown', skip, true);
  }

  function showPrompt() {
    overlayUp = true;
    var screen = el('div', 'fullscreen');
    var out = el('span', 'cursor');
    var typed = '';
    function render() { out.textContent = 'Thanks for visiting.\n\n' + (phone ? 'Tap anywhere' : 'Type WIN and press Enter') + ' to return to the desktop.\n\nC:\\>' + typed; }
    render();
    screen.appendChild(out);
    screen.appendChild(el('div', 'hint', phone ? 'Tap anywhere to return' : 'Or click anywhere'));
    document.body.appendChild(screen);
    function back() {
      document.removeEventListener('keydown', onKey, true);
      screen.remove();
      splash(function () { overlayUp = false; });
    }
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Enter') {
        if (typed.trim().toLowerCase() === 'win' || typed.trim() === '') { back(); return; }
        typed = '';
        out.textContent = 'Bad command or file name\n\nC:\\>';
        return;
      }
      if (e.key === 'Backspace') typed = typed.slice(0, -1);
      else if (e.key.length === 1 && typed.length < 40) typed += e.key;
      if (out.textContent.indexOf('Bad command') === 0) out.textContent = 'Bad command or file name\n\nC:\\>' + typed;
      else render();
    }
    document.addEventListener('keydown', onKey, true);
    screen.addEventListener('pointerdown', back);
  }

  function ready() {
    overlayUp = false;
    resetIdle();
  }

  if (session.get('booted') || reducedMotion) {
    ready();
  } else {
    session.set('booted', '1');
    overlayUp = true;
    boot(ready);
  }
})();
