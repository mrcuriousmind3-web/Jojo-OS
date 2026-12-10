/**
 * Jojo-OS Linux Window Manager
 * - Crisp SVG vector icons (with emoji fallback for custom store apps)
 * - Workspaces (1-4)
 * - Edge Window Snapping (Left / Right / Maximize)
 * - Bottom Dock + Top Panel + Activities Launcher
 * - Systemd-style kernel boot log + Real Linux VM auto-launch
 */
(function () {
  const windowLayer = document.getElementById('window-layer');
  const snapPreview = document.getElementById('snap-preview');
  const dockEl = document.getElementById('dock');
  const startMenu = document.getElementById('start-menu');
  const startBtn = document.getElementById('start-btn');
  const startAppsEl = document.getElementById('start-apps');
  const startSearch = document.getElementById('start-search');
  const desktopIconsEl = document.getElementById('desktop-icons');
  const contextMenu = document.getElementById('context-menu');

  const SVG_ICONS = {
    linuxvm: `<svg viewBox="0 0 24 24" fill="none" stroke="#facc15" stroke-width="2"><rect x="2" y="3" width="20" height="15" rx="2" fill="#090d16"/><path d="M8 21h8M12 18v3M7 9l3 2.5L7 14M12 14h4"/></svg>`,
    terminal: `<svg viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="3" fill="#0f172a"/><path d="M6 9l4 3-4 3M12 15h5"/></svg>`,
    files: `<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V6z" fill="#0c4a6e"/></svg>`,
    notepad: `<svg viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" fill="#1e1b4b"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>`,
    appstore: `<svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><path d="M6 7h12l1 13H5L6 7z" fill="#451a03"/><path d="M9 7V5a3 3 0 016 0v2"/></svg>`,
    sysmon: `<svg viewBox="0 0 24 24" fill="none" stroke="#ec4899" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2" fill="#1e1b4b"/><path d="M5 13h3l2-5 3 8 2-4h4"/></svg>`,
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`,
    minicraft: `<svg viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2"><path d="M12 2l9 5v10l-9 5-9-5V7l9-5z" fill="#14532d"/><path d="M12 22V12M21 7l-9 5-9-5"/></svg>`,
    jojofighter: `<svg viewBox="0 0 24 24" fill="none" stroke="#facc15" stroke-width="2"><polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9" fill="#4c1d95"/></svg>`,
    duckypad: `<svg viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="5" fill="#1e293b"/><path d="M6 12h4M8 10v4"/><circle cx="15" cy="11" r="1" fill="#fbbf24"/><circle cx="17" cy="13" r="1" fill="#fbbf24"/></svg>`,
    calc: `<svg viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2" fill="#1e293b"/><path d="M8 6h8M8 11h2M14 11h2M8 15h2M14 15h2"/></svg>`,
    paint: `<svg viewBox="0 0 24 24" fill="none" stroke="#f472b6" stroke-width="2"><circle cx="12" cy="12" r="9" fill="#3b0764"/><circle cx="9" cy="10" r="1.5" fill="#facc15"/><circle cx="14" cy="9" r="1.5" fill="#38bdf8"/><circle cx="15" cy="14" r="1.5" fill="#4ade80"/></svg>`,
    about: `<svg viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2"><circle cx="12" cy="12" r="9" fill="#1e1b4b"/><path d="M12 16v-4M12 8h.01"/></svg>`
  };

  function iconMarkup(app) {
    return SVG_ICONS[app.id] || `<span style="font-size:20px;">${app.icon || '📦'}</span>`;
  }

  let zCounter = 20;
  let winCounter = 0;
  let currentWorkspace = 1;
  const windows = new Map();
  const appsRegistry = [];

  function registerApp(app) {
    const idx = appsRegistry.findIndex((a) => a.id === app.id);
    if (idx !== -1) appsRegistry[idx] = app;
    else appsRegistry.push(app);
  }

  function unregisterApp(appId) {
    const idx = appsRegistry.findIndex((a) => a.id === appId);
    if (idx !== -1) appsRegistry.splice(idx, 1);
  }

  function renderDock() {
    dockEl.innerHTML = '';
    const openByApp = new Map();
    windows.forEach((w) => {
      if (!openByApp.has(w.appId)) openByApp.set(w.appId, []);
      openByApp.get(w.appId).push(w);
    });

    appsRegistry.forEach((app) => {
      const btn = document.createElement('button');
      btn.className = 'dock-item';
      const list = openByApp.get(app.id) || [];
      if (list.length) btn.classList.add('running');
      if (list.some((w) => w.el.classList.contains('focused') && w.workspace === currentWorkspace)) {
        btn.classList.add('active');
      }
      btn.title = app.title;
      btn.innerHTML = iconMarkup(app);
      btn.onclick = () => {
        if (list.length) {
          const target = list[list.length - 1];
          if (target.workspace !== currentWorkspace) switchWorkspace(target.workspace);
          if (target.minimized || !target.el.classList.contains('focused')) {
            focusWindow(target.id);
          } else {
            target.minimized = true;
            target.el.classList.add('hidden');
            renderDock();
          }
        } else {
          openApp(app.id);
        }
      };
      dockEl.appendChild(btn);
    });
  }

  function renderAppLaunchers(filter = '') {
    const q = filter.trim().toLowerCase();
    startAppsEl.innerHTML = '';
    appsRegistry
      .filter((a) => !q || a.title.toLowerCase().includes(q) || a.id.includes(q))
      .forEach((app) => {
        const btn = document.createElement('div');
        btn.className = 'start-app-item';
        btn.innerHTML = `<div class="glyph">${iconMarkup(app)}</div><div class="name">${app.title}</div>`;
        btn.onclick = () => {
          startMenu.classList.add('hidden');
          openApp(app.id);
        };
        startAppsEl.appendChild(btn);
      });

    if (!q) {
      desktopIconsEl.innerHTML = '';
      appsRegistry.forEach((app) => {
        const icon = document.createElement('div');
        icon.className = 'desktop-icon';
        icon.innerHTML = `<div class="icon-glyph">${iconMarkup(app)}</div><div class="icon-label">${app.title}</div>`;
        icon.ondblclick = () => openApp(app.id);
        icon.onclick = (e) => {
          if (e.detail === 2) openApp(app.id);
        };
        desktopIconsEl.appendChild(icon);
      });
    }
    renderDock();
  }

  function switchWorkspace(ws) {
    currentWorkspace = ws;
    document.querySelectorAll('.ws-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.ws) === ws);
    });
    windows.forEach((w) => {
      const show = w.workspace === ws && !w.minimized;
      w.el.classList.toggle('hidden', !show);
    });
    renderDock();
  }

  document.getElementById('ws-strip').onclick = (e) => {
    const btn = e.target.closest('.ws-btn');
    if (btn) switchWorkspace(Number(btn.dataset.ws));
  };

  function focusWindow(winId) {
    const winObj = windows.get(winId);
    if (!winObj) return;
    if (winObj.workspace !== currentWorkspace) switchWorkspace(winObj.workspace);
    zCounter += 1;
    winObj.el.style.zIndex = zCounter;
    winObj.el.classList.remove('hidden');
    winObj.minimized = false;
    windows.forEach((w, id) => w.el.classList.toggle('focused', id === winId));
    renderDock();
  }

  function closeWindow(winId) {
    const winObj = windows.get(winId);
    if (!winObj) return;
    winObj.el.remove();
    windows.delete(winId);
    renderDock();
  }

  function listWindows() {
    return Array.from(windows.values()).map((w) => ({
      id: w.id,
      title: w.el.querySelector('.title-text').textContent,
      workspace: w.workspace
    }));
  }

  function openApp(appId, launchArgs = {}) {
    const app = appsRegistry.find((a) => a.id === appId);
    if (!app) return null;

    winCounter += 1;
    const winId = `win-${winCounter}`;
    const offset = (winCounter % 6) * 24;
    const width = Math.min(app.width || 640, window.innerWidth - 40);
    const height = Math.min(app.height || 440, window.innerHeight - 110);

    const el = document.createElement('div');
    el.className = 'os-window';
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
    el.style.left = `${Math.max(20, 90 + offset)}px`;
    el.style.top = `${Math.max(12, 24 + offset)}px`;

    el.innerHTML = `
      <div class="window-titlebar">
        <div class="window-title">${iconMarkup(app)}<span class="title-text">${app.title}</span></div>
        <div class="window-controls">
          <button class="win-btn min" title="Minimize">─</button>
          <button class="win-btn max" title="Maximize">□</button>
          <button class="win-btn close" title="Close">✕</button>
        </div>
      </div>
      <div class="window-body"></div>
      <div class="window-resize"></div>
    `;

    const body = el.querySelector('.window-body');
    const titlebar = el.querySelector('.window-titlebar');
    const resizeHandle = el.querySelector('.window-resize');

    const winObj = { id: winId, appId, el, body, workspace: currentWorkspace, minimized: false };
    windows.set(winId, winObj);
    windowLayer.appendChild(el);

    el.addEventListener('mousedown', () => focusWindow(winId));

    el.querySelector('.min').onclick = (e) => {
      e.stopPropagation();
      winObj.minimized = true;
      el.classList.add('hidden');
      renderDock();
    };
    el.querySelector('.max').onclick = (e) => {
      e.stopPropagation();
      el.classList.toggle('maximized');
    };
    el.querySelector('.close').onclick = (e) => {
      e.stopPropagation();
      closeWindow(winId);
    };

    // Dragging + Edge Snapping
    let dragState = null;
    let snapMode = null;
    titlebar.addEventListener('mousedown', (e) => {
      if (e.target.closest('.win-btn')) return;
      if (el.classList.contains('maximized')) el.classList.remove('maximized');
      dragState = {
        startX: e.clientX,
        startY: e.clientY,
        origLeft: el.offsetLeft,
        origTop: el.offsetTop
      };
    });

    let resizeState = null;
    resizeHandle.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      if (el.classList.contains('maximized')) return;
      resizeState = {
        startX: e.clientX,
        startY: e.clientY,
        origW: el.offsetWidth,
        origH: el.offsetHeight
      };
    });

    const onMove = (e) => {
      if (dragState) {
        el.style.left = `${dragState.origLeft + (e.clientX - dragState.startX)}px`;
        el.style.top = `${Math.max(0, dragState.origTop + (e.clientY - dragState.startY))}px`;

        if (e.clientX < 18) {
          snapMode = 'left';
          snapPreview.style.cssText = 'top:0;left:0;width:50%;height:100%;';
          snapPreview.classList.remove('hidden');
        } else if (e.clientX > window.innerWidth - 18) {
          snapMode = 'right';
          snapPreview.style.cssText = 'top:0;left:50%;width:50%;height:100%;';
          snapPreview.classList.remove('hidden');
        } else if (e.clientY < 42) {
          snapMode = 'max';
          snapPreview.style.cssText = 'top:0;left:0;width:100%;height:100%;';
          snapPreview.classList.remove('hidden');
        } else {
          snapMode = null;
          snapPreview.classList.add('hidden');
        }
      } else if (resizeState) {
        el.style.width = `${Math.max(280, resizeState.origW + (e.clientX - resizeState.startX))}px`;
        el.style.height = `${Math.max(200, resizeState.origH + (e.clientY - resizeState.startY))}px`;
      }
    };

    const onUp = () => {
      if (dragState && snapMode) {
        const layerH = windowLayer.clientHeight;
        const layerW = windowLayer.clientWidth;
        if (snapMode === 'left') {
          el.style.left = '0px';
          el.style.top = '0px';
          el.style.width = `${Math.floor(layerW / 2)}px`;
          el.style.height = `${layerH}px`;
        } else if (snapMode === 'right') {
          el.style.left = `${Math.floor(layerW / 2)}px`;
          el.style.top = '0px';
          el.style.width = `${Math.floor(layerW / 2)}px`;
          el.style.height = `${layerH}px`;
        } else if (snapMode === 'max') {
          el.classList.add('maximized');
        }
      }
      snapMode = null;
      snapPreview.classList.add('hidden');
      dragState = null;
      resizeState = null;
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);

    app.mount(body, {
      winId,
      launchArgs,
      setTitle: (t) => {
        el.querySelector('.title-text').textContent = t;
      },
      close: () => closeWindow(winId)
    });

    focusWindow(winId);
    return winId;
  }

  startBtn.onclick = (e) => {
    e.stopPropagation();
    startMenu.classList.toggle('hidden');
    if (!startMenu.classList.contains('hidden')) {
      startSearch.value = '';
      renderAppLaunchers('');
      startSearch.focus();
    }
  };

  startSearch.oninput = () => renderAppLaunchers(startSearch.value);

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#start-menu') && !e.target.closest('#start-btn')) {
      startMenu.classList.add('hidden');
    }
    if (!e.target.closest('#context-menu')) {
      contextMenu.classList.add('hidden');
    }
  });

  document.getElementById('desktop').addEventListener('contextmenu', (e) => {
    if (e.target.closest('.os-window') || e.target.closest('.top-panel') || e.target.closest('.dock')) return;
    e.preventDefault();
    contextMenu.style.left = `${Math.min(e.clientX, window.innerWidth - 190)}px`;
    contextMenu.style.top = `${Math.min(e.clientY, window.innerHeight - 200)}px`;
    contextMenu.classList.remove('hidden');
  });

  contextMenu.onclick = (e) => {
    const action = e.target.dataset.action;
    contextMenu.classList.add('hidden');
    if (action === 'new-file') {
      const name = prompt('New file name:', 'untitled.txt');
      if (name) {
        window.JojoVFS.writeFile(`/home/user/Documents/${name}`, '');
        openApp('notepad', { path: `/home/user/Documents/${name}` });
      }
    } else if (action === 'new-folder') {
      const name = prompt('New folder name:', 'NewFolder');
      if (name) window.JojoVFS.mkdir(`/home/user/Documents/${name}`);
    } else if (action === 'open-terminal') {
      openApp('terminal');
    } else if (action === 'open-settings') {
      openApp('settings');
    } else if (action === 'open-about') {
      openApp('about');
    }
  };

  function updateClocks() {
    const now = new Date();
    const day = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    document.getElementById('taskbar-clock').textContent = `${day}  ${time}`;
    document.getElementById('lock-time').textContent = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    document.getElementById('lock-date').textContent = now.toLocaleDateString([], {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    });
  }
  setInterval(updateClocks, 1000);
  updateClocks();

  document.getElementById('unlock-btn').onclick = () => {
    document.getElementById('lock-screen').classList.add('hidden');
    document.getElementById('desktop').classList.remove('hidden');
  };

  document.getElementById('lock-btn').onclick = () => {
    startMenu.classList.add('hidden');
    document.getElementById('desktop').classList.add('hidden');
    document.getElementById('lock-screen').classList.remove('hidden');
  };

  document.getElementById('reboot-btn').onclick = () => location.reload();

  function runBoot() {
    const bootEl = document.getElementById('boot-screen');
    const lines = [
      '[    0.000000] Linux version 6.8.0-jojo-web (Stand-WebKernel x86_64)',
      '[  <span class="boot-ok">OK</span>  ] Mounted Virtual FHS Root Filesystem (/bin, /etc, /home, /proc).',
      '[  <span class="boot-ok">OK</span>  ] Loaded v86 WebAssembly x86 Hypervisor.',
      '[  <span class="boot-ok">OK</span>  ] Started DuckyPad &amp; Gamepad Input Daemon.',
      '[  <span class="boot-ok">OK</span>  ] Reached target Graphical Interface.'
    ];
    let idx = 0;
    const timer = setInterval(() => {
      if (idx >= lines.length) {
        clearInterval(timer);
        setTimeout(() => {
          bootEl.classList.add('hidden');
          document.getElementById('desktop').classList.remove('hidden');
          renderAppLaunchers();
          openApp('linuxvm');
        }, 200);
        return;
      }
      const div = document.createElement('div');
      div.innerHTML = lines[idx];
      bootEl.appendChild(div);
      idx += 1;
    }, 140);
  }

  window.JojoOS = {
    registerApp,
    unregisterApp,
    refreshLaunchers: () => renderAppLaunchers(''),
    openApp,
    focusWindow,
    closeWindow,
    listWindows,
    switchWorkspace,
    setTheme: (themeKey, label) => {
      localStorage.removeItem('jojo_os_custom_theme');
      const root = document.documentElement;
      ['--bg-desktop', '--accent', '--accent-2', '--glass', '--glass-border', '--text', '--muted'].forEach((v) =>
        root.style.removeProperty(v)
      );
      root.setAttribute('data-theme', themeKey);
      localStorage.setItem('jojo_os_theme', themeKey);
      document.getElementById('tray-theme').textContent = label || themeKey;
    }
  };

  const savedTheme = localStorage.getItem('jojo_os_theme');
  if (savedTheme) window.JojoOS.setTheme(savedTheme, savedTheme);

  window.addEventListener('DOMContentLoaded', runBoot);
})();
