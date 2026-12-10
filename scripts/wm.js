/**
 * Jojo-OS Window Manager, Desktop, Start Menu & Boot Sequence
 */
(function () {
  const windowLayer = document.getElementById('window-layer');
  const taskbarWindows = document.getElementById('taskbar-windows');
  const startMenu = document.getElementById('start-menu');
  const startBtn = document.getElementById('start-btn');
  const startAppsEl = document.getElementById('start-apps');
  const startSearch = document.getElementById('start-search');
  const desktopIconsEl = document.getElementById('desktop-icons');
  const contextMenu = document.getElementById('context-menu');

  let zCounter = 20;
  let winCounter = 0;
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

  function renderAppLaunchers(filter = '') {
    const q = filter.trim().toLowerCase();
    startAppsEl.innerHTML = '';
    appsRegistry
      .filter((a) => !q || a.title.toLowerCase().includes(q) || a.id.includes(q))
      .forEach((app) => {
        const btn = document.createElement('div');
        btn.className = 'start-app-item';
        btn.innerHTML = `<div class="glyph">${app.icon}</div><div class="name">${app.title}</div>`;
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
        icon.innerHTML = `<div class="icon-glyph">${app.icon}</div><div class="icon-label">${app.title}</div>`;
        icon.ondblclick = () => openApp(app.id);
        icon.onclick = (e) => {
          if (e.detail === 2) openApp(app.id);
        };
        desktopIconsEl.appendChild(icon);
      });
    }
  }

  function focusWindow(winId) {
    const winObj = windows.get(winId);
    if (!winObj) return;
    zCounter += 1;
    winObj.el.style.zIndex = zCounter;
    winObj.el.classList.remove('hidden');
    winObj.minimized = false;

    windows.forEach((w, id) => {
      w.el.classList.toggle('focused', id === winId);
      w.taskBtn.classList.toggle('active', id === winId);
    });
  }

  function closeWindow(winId) {
    const winObj = windows.get(winId);
    if (!winObj) return;
    winObj.el.remove();
    winObj.taskBtn.remove();
    windows.delete(winId);
  }

  function listWindows() {
    return Array.from(windows.values()).map((w) => ({
      id: w.id,
      title: w.el.querySelector('.title-text').textContent
    }));
  }

  function openApp(appId, launchArgs = {}) {
    const app = appsRegistry.find((a) => a.id === appId);
    if (!app) return null;

    winCounter += 1;
    const winId = `win-${winCounter}`;
    const offset = (winCounter % 6) * 26;
    const width = Math.min(app.width || 620, window.innerWidth - 40);
    const height = Math.min(app.height || 440, window.innerHeight - 80);

    const el = document.createElement('div');
    el.className = 'os-window';
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
    el.style.left = `${Math.max(20, 80 + offset)}px`;
    el.style.top = `${Math.max(16, 40 + offset)}px`;

    el.innerHTML = `
      <div class="window-titlebar">
        <div class="window-title"><span>${app.icon}</span><span class="title-text">${app.title}</span></div>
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

    const taskBtn = document.createElement('button');
    taskBtn.className = 'taskbar-item';
    taskBtn.innerHTML = `<span>${app.icon}</span><span>${app.title}</span>`;
    taskBtn.onclick = () => {
      const w = windows.get(winId);
      if (!w) return;
      if (w.minimized || !w.el.classList.contains('focused')) {
        focusWindow(winId);
      } else {
        w.minimized = true;
        w.el.classList.add('hidden');
        w.taskBtn.classList.remove('active');
      }
    };
    taskbarWindows.appendChild(taskBtn);

    const winObj = { id: winId, el, body, taskBtn, minimized: false };
    windows.set(winId, winObj);
    windowLayer.appendChild(el);

    el.addEventListener('mousedown', () => focusWindow(winId));

    el.querySelector('.min').onclick = (e) => {
      e.stopPropagation();
      winObj.minimized = true;
      el.classList.add('hidden');
      taskBtn.classList.remove('active');
    };
    el.querySelector('.max').onclick = (e) => {
      e.stopPropagation();
      el.classList.toggle('maximized');
    };
    el.querySelector('.close').onclick = (e) => {
      e.stopPropagation();
      closeWindow(winId);
    };

    // Dragging
    let dragState = null;
    titlebar.addEventListener('mousedown', (e) => {
      if (e.target.closest('.win-btn') || el.classList.contains('maximized')) return;
      dragState = {
        startX: e.clientX,
        startY: e.clientY,
        origLeft: el.offsetLeft,
        origTop: el.offsetTop
      };
    });

    // Resizing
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
      } else if (resizeState) {
        el.style.width = `${Math.max(280, resizeState.origW + (e.clientX - resizeState.startX))}px`;
        el.style.height = `${Math.max(200, resizeState.origH + (e.clientY - resizeState.startY))}px`;
      }
    };

    const onUp = () => {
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
        taskBtn.querySelector('span:last-child').textContent = t;
      },
      close: () => closeWindow(winId)
    });

    focusWindow(winId);
    return winId;
  }

  // Start menu & context menu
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
    if (e.target.closest('.os-window') || e.target.closest('.taskbar')) return;
    e.preventDefault();
    contextMenu.style.left = `${Math.min(e.clientX, window.innerWidth - 180)}px`;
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

  // Clocks & Lock / Boot
  function updateClocks() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    document.getElementById('taskbar-clock').textContent = timeStr;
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

  document.getElementById('reboot-btn').onclick = () => {
    location.reload();
  };

  function runBoot() {
    const bar = document.getElementById('boot-progress');
    const status = document.getElementById('boot-status');
    const steps = [
      [25, 'Mounting Virtual Filesystem...'],
      [55, 'Awakening Stand Window Manager...'],
      [85, 'Connecting DuckyPad & App Store...'],
      [100, 'Ready!']
    ];
    let idx = 0;
    const timer = setInterval(() => {
      if (idx >= steps.length) {
        clearInterval(timer);
        document.getElementById('boot-screen').classList.add('hidden');
        document.getElementById('desktop').classList.remove('hidden');
        renderAppLaunchers();
        openApp('terminal');
        return;
      }
      bar.style.width = `${steps[idx][0]}%`;
      status.textContent = steps[idx][1];
      idx += 1;
    }, 240);
  }

  window.JojoOS = {
    registerApp,
    unregisterApp,
    refreshLaunchers: () => renderAppLaunchers(''),
    openApp,
    focusWindow,
    closeWindow,
    listWindows,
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
  if (savedTheme) {
    window.JojoOS.setTheme(savedTheme, savedTheme.replace('-', ' '));
  }

  window.addEventListener('DOMContentLoaded', runBoot);
})();
