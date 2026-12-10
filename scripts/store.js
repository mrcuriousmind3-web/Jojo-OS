/**
 * Jojo-OS App Store, Theme Store & App Studio (Code & Publish)
 */
(function () {
  const APPS_KEY = 'jojo_os_installed_apps_v1';
  const THEMES_KEY = 'jojo_os_installed_themes_v1';

  function loadInstalledApps() {
    try {
      return JSON.parse(localStorage.getItem(APPS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveInstalledApps(list) {
    localStorage.setItem(APPS_KEY, JSON.stringify(list));
  }

  function loadInstalledThemes() {
    try {
      return JSON.parse(localStorage.getItem(THEMES_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveInstalledThemes(list) {
    localStorage.setItem(THEMES_KEY, JSON.stringify(list));
  }

  function applyCustomTheme(themeObj) {
    if (!themeObj || !themeObj.vars) return;
    const root = document.documentElement;
    Object.entries(themeObj.vars).forEach(([k, v]) => root.style.setProperty(k, v));
    localStorage.setItem('jojo_os_custom_theme', JSON.stringify(themeObj));
    const tray = document.getElementById('tray-theme');
    if (tray) tray.textContent = themeObj.name || themeObj.id;
  }

  function registerDynamicApp(appDef) {
    if (!window.JojoOS || !appDef || !appDef.id) return;
    window.JojoOS.registerApp({
      id: appDef.id,
      title: appDef.title || appDef.id,
      icon: appDef.icon || '📦',
      width: appDef.width || 480,
      height: appDef.height || 380,
      isCustom: true,
      mount(container, ctx) {
        container.innerHTML = appDef.html || '<div>Empty App</div>';
        try {
          const fn = new Function('root', 'ctx', 'OS', 'VFS', 'Input', appDef.js || '');
          fn(container, ctx, window.JojoOS, window.JojoVFS, window.JojoInput);
        } catch (err) {
          container.innerHTML += `<pre style="color:#f87171;padding:10px;font-size:12px;">Error: ${err.message}</pre>`;
        }
      }
    });
  }

  function installApp(appDef) {
    const list = loadInstalledApps().filter((a) => a.id !== appDef.id);
    list.push(appDef);
    saveInstalledApps(list);
    registerDynamicApp(appDef);
    if (window.JojoOS.refreshLaunchers) window.JojoOS.refreshLaunchers();
  }

  function uninstallApp(appId) {
    const list = loadInstalledApps().filter((a) => a.id !== appId);
    saveInstalledApps(list);
    if (window.JojoOS.unregisterApp) window.JojoOS.unregisterApp(appId);
    if (window.JojoOS.refreshLaunchers) window.JojoOS.refreshLaunchers();
  }

  // Boot-time restore of installed apps & custom theme
  loadInstalledApps().forEach(registerDynamicApp);
  try {
    const savedCustomTheme = JSON.parse(localStorage.getItem('jojo_os_custom_theme') || 'null');
    if (savedCustomTheme) applyCustomTheme(savedCustomTheme);
  } catch {}

  // Check URL ?install=base64 for instant shared app install
  try {
    const params = new URLSearchParams(location.search);
    const b64 = params.get('install');
    if (b64) {
      const appDef = JSON.parse(decodeURIComponent(escape(atob(b64))));
      if (appDef && appDef.id) {
        installApp(appDef);
      }
    }
  } catch {}

  window.JojoStore = {
    installApp,
    uninstallApp,
    loadInstalledApps,
    applyCustomTheme,
    loadInstalledThemes,
    saveInstalledThemes
  };

  window.JojoOS.registerApp({
    id: 'appstore',
    title: 'App Store & Studio',
    icon: '🛍️',
    width: 760,
    height: 520,
    mount(container) {
      let activeTab = 'apps';
      let registry = { apps: [], themes: [] };

      async function fetchRegistry() {
        try {
          const res = await fetch('./registry.json?_=' + Date.now());
          if (res.ok) registry = await res.json();
        } catch {}
        render();
      }

      function render() {
        const installedIds = new Set(loadInstalledApps().map((a) => a.id));
        const installedThemes = loadInstalledThemes();

        container.innerHTML = `
          <div style="display:flex;flex-direction:column;height:100%;">
            <div class="toolbar">
              <button class="tool-btn ${activeTab === 'apps' ? 'active-tab' : ''}" data-tab="apps">📦 Community Apps</button>
              <button class="tool-btn ${activeTab === 'themes' ? 'active-tab' : ''}" data-tab="themes">🎨 Themes</button>
              <button class="tool-btn ${activeTab === 'studio' ? 'active-tab' : ''}" data-tab="studio">🛠️ App Studio (Code &amp; Publish)</button>
              <button class="tool-btn" id="import-url-btn" style="margin-left:auto;">🔗 Install from URL</button>
            </div>
            <div id="store-body" class="app-pad" style="flex:1;overflow:auto;"></div>
          </div>
        `;

        container.querySelectorAll('[data-tab]').forEach((b) => {
          if (b.dataset.tab === activeTab) b.style.background = 'var(--accent)';
          b.onclick = () => {
            activeTab = b.dataset.tab;
            render();
          };
        });

        container.querySelector('#import-url-btn').onclick = async () => {
          const url = prompt('Paste raw JSON URL (GitHub Raw / Gist) for an app or registry:');
          if (!url) return;
          try {
            const r = await fetch(url);
            const data = await r.json();
            if (data.apps && Array.isArray(data.apps)) {
              data.apps.forEach(installApp);
              alert(`Installed ${data.apps.length} app(s) from URL!`);
            } else if (data.id && data.html) {
              installApp(data);
              alert(`Installed "${data.title || data.id}"!`);
            } else {
              alert('Unrecognized app JSON format.');
            }
            render();
          } catch (e) {
            alert('Failed to fetch: ' + e.message);
          }
        };

        const body = container.querySelector('#store-body');

        if (activeTab === 'apps') {
          const allApps = [...(registry.apps || [])];
          loadInstalledApps().forEach((a) => {
            if (!allApps.some((x) => x.id === a.id)) allApps.push(a);
          });

          body.innerHTML = `
            <p style="font-size:12px;color:var(--muted);margin-bottom:12px;">
              Download community apps or code your own in <b>App Studio</b> and publish them for everyone.
            </p>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;">
              ${allApps
                .map((app) => {
                  const isInst = installedIds.has(app.id);
                  return `
                    <div style="padding:12px;border-radius:12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);display:flex;flex-direction:column;gap:6px;">
                      <div style="display:flex;align-items:center;gap:8px;">
                        <span style="font-size:26px;">${app.icon || '📦'}</span>
                        <div>
                          <div style="font-weight:700;font-size:14px;">${app.title}</div>
                          <div style="font-size:11px;color:var(--muted);">by ${app.author || 'community'}</div>
                        </div>
                      </div>
                      <div style="font-size:12px;color:var(--muted);flex:1;">${app.description || ''}</div>
                      <div style="display:flex;gap:6px;margin-top:6px;">
                        ${
                          isInst
                            ? `<button class="tool-btn open-inst" data-id="${app.id}" style="flex:1;background:var(--accent);">Open</button>
                               <button class="tool-btn uninst" data-id="${app.id}">Remove</button>`
                            : `<button class="tool-btn inst" data-id="${app.id}" style="flex:1;background:var(--accent);">Install</button>`
                        }
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          `;

          body.querySelectorAll('.inst').forEach((btn) => {
            btn.onclick = () => {
              const app = allApps.find((a) => a.id === btn.dataset.id);
              if (app) {
                installApp(app);
                render();
              }
            };
          });
          body.querySelectorAll('.open-inst').forEach((btn) => {
            btn.onclick = () => window.JojoOS.openApp(btn.dataset.id);
          });
          body.querySelectorAll('.uninst').forEach((btn) => {
            btn.onclick = () => {
              uninstallApp(btn.dataset.id);
              render();
            };
          });
        } else if (activeTab === 'themes') {
          const themes = [...(registry.themes || []), ...installedThemes];
          body.innerHTML = `
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;">
              ${themes
                .map(
                  (t, i) => `
                  <div style="padding:14px;border-radius:12px;background:${t.vars['--bg-desktop']};border:1px solid ${t.vars['--accent']};display:flex;flex-direction:column;gap:8px;">
                    <div style="font-weight:700;color:${t.vars['--text']};">${t.name}</div>
                    <div style="font-size:11px;color:${t.vars['--muted']};">by ${t.author || 'community'}</div>
                    <button class="tool-btn apply-th" data-idx="${i}" style="background:${t.vars['--accent']};color:#fff;border:none;">Apply Theme</button>
                  </div>
                `
                )
                .join('')}
            </div>
          `;
          body.querySelectorAll('.apply-th').forEach((btn) => {
            btn.onclick = () => applyCustomTheme(themes[Number(btn.dataset.idx)]);
          });
        } else if (activeTab === 'studio') {
          body.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:10px;height:100%;">
              <div style="display:grid;grid-template-columns:1fr 80px 1fr;gap:8px;">
                <input id="st-title" class="start-search" style="margin:0;" placeholder="App Title (e.g. My Cool App)" value="Hello Stand" />
                <input id="st-icon" class="start-search" style="margin:0;text-align:center;" placeholder="Icon" value="⚡" />
                <input id="st-desc" class="start-search" style="margin:0;" placeholder="Short description" value="Custom Jojo-OS app" />
              </div>
              <label style="font-size:12px;color:var(--muted);">HTML Markup:</label>
              <textarea id="st-html" style="height:95px;background:rgba(0,0,0,0.35);color:#e2e8f0;border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:8px;font-family:Consolas,monospace;font-size:12px;"><div style="padding:16px;text-align:center;">
  <h2>⚡ Custom App</h2>
  <p id="msg">Click the button below!</p>
  <button id="go" class="btn-primary">ORA!</button>
</div></textarea>
              <label style="font-size:12px;color:var(--muted);">JavaScript (available: <code>root, OS, VFS, Input</code>):</label>
              <textarea id="st-js" style="flex:1;min-height:110px;background:rgba(0,0,0,0.35);color:#e2e8f0;border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:8px;font-family:Consolas,monospace;font-size:12px;">root.querySelector('#go').onclick = () => {
  root.querySelector('#msg').textContent = 'ORA ORA ORA! ' + new Date().toLocaleTimeString();
};</textarea>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button id="st-install" class="btn-primary">Install &amp; Run Locally</button>
                <button id="st-share" class="tool-btn">Copy Shareable Link</button>
                <button id="st-publish" class="tool-btn" style="border-color:var(--accent-2);color:var(--accent-2);">Publish to Public Store (GitHub)</button>
              </div>
            </div>
          `;

          const buildDef = () => {
            const title = body.querySelector('#st-title').value.trim() || 'Custom App';
            return {
              id: 'custom-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
              title,
              icon: body.querySelector('#st-icon').value.trim() || '📦',
              author: 'community-dev',
              version: '1.0.0',
              description: body.querySelector('#st-desc').value.trim(),
              width: 440,
              height: 360,
              html: body.querySelector('#st-html').value,
              js: body.querySelector('#st-js').value
            };
          };

          body.querySelector('#st-install').onclick = () => {
            const def = buildDef();
            installApp(def);
            window.JojoOS.openApp(def.id);
          };

          body.querySelector('#st-share').onclick = () => {
            const def = buildDef();
            const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(def))));
            const url = `${location.origin}${location.pathname}?install=${encodeURIComponent(b64)}`;
            navigator.clipboard?.writeText(url);
            alert('Shareable install URL copied to clipboard! Anyone opening it gets your app.');
          };

          body.querySelector('#st-publish').onclick = () => {
            const def = buildDef();
            const issueTitle = encodeURIComponent(`[App Submission] ${def.title}`);
            const issueBody = encodeURIComponent(
              `Please add this app to \`registry.json\`:\n\n\`\`\`json\n${JSON.stringify(def, null, 2)}\n\`\`\``
            );
            window.open(
              `https://github.com/mrcuriousmind3-web/Jojo-OS/issues/new?title=${issueTitle}&body=${issueBody}`,
              '_blank'
            );
          };
        }
      }

      fetchRegistry();
    }
  });
})();
