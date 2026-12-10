/**
 * Jojo-OS Real-OS Utilities & Entertaining Obscure Features
 * - Task Manager / System Monitor
 * - DuckyPad & Gamepad Hub (ViGEm + WebSocket Bridge + Live Visualizer)
 * - "To Be Continued ==>" Freeze-Frame Meme Overlay
 * - Wandering Desktop Pet (Iggy)
 * - Floating Menacing (ゴゴゴゴ) Mode
 */
(function () {
  // 1. "To Be Continued ==>" Overlay
  function triggerToBeContinued() {
    const existing = document.getElementById('tbc-overlay');
    if (existing) existing.remove();

    const ov = document.createElement('div');
    ov.id = 'tbc-overlay';
    ov.style.cssText =
      'position:fixed;inset:0;z-index:9998;background:rgba(120,75,20,0.35);backdrop-filter:sepia(0.85) contrast(1.15);display:flex;align-items:flex-end;justify-content:flex-start;padding:48px;cursor:pointer;';
    ov.innerHTML = `
      <div style="background:#1c1917;color:#fef3c7;border:3px solid #f59e0b;padding:12px 26px;font-family:Georgia,serif;font-style:italic;font-weight:700;font-size:28px;box-shadow:0 12px 32px rgba(0,0,0,0.7);transform:skewX(-8deg);">
        ◀═ To Be Continued
      </div>
      <div style="position:fixed;top:24px;right:24px;background:rgba(0,0,0,0.65);color:#fff;padding:6px 12px;border-radius:8px;font-size:12px;">
        Click anywhere to resume
      </div>
    `;
    ov.onclick = () => ov.remove();
    document.body.appendChild(ov);
  }

  // 2. Desktop Pet (Iggy)
  let petEl = null;
  let petTimer = null;
  const PET_QUOTES = [
    'Yare yare daze...',
    'Got any coffee gum?',
    'ゴゴゴゴ...',
    'NIGERUNDAYOOO!',
    'Stand power: 100%!'
  ];

  function togglePet() {
    if (petEl) {
      clearInterval(petTimer);
      petEl.remove();
      petEl = null;
      return false;
    }
    petEl = document.createElement('div');
    petEl.style.cssText =
      'position:fixed;bottom:48px;left:120px;z-index:4900;font-size:32px;cursor:pointer;transition:left 1.8s linear;user-select:none;';
    petEl.textContent = '🐶';
    petEl.title = 'Iggy (Click me!)';
    petEl.onclick = () => {
      const bubble = document.createElement('div');
      bubble.style.cssText =
        'position:absolute;bottom:40px;left:-20px;white-space:nowrap;background:var(--glass);border:1px solid var(--accent);color:var(--text);padding:4px 8px;border-radius:8px;font-size:11px;';
      bubble.textContent = PET_QUOTES[Math.floor(Math.random() * PET_QUOTES.length)];
      petEl.appendChild(bubble);
      setTimeout(() => bubble.remove(), 2200);
    };
    document.body.appendChild(petEl);
    petTimer = setInterval(() => {
      if (!petEl) return;
      const nx = Math.max(20, Math.min(window.innerWidth - 60, Math.random() * window.innerWidth));
      petEl.style.left = `${nx}px`;
    }, 2600);
    return true;
  }

  // 3. Menacing (ゴゴゴゴ) Floating Mode
  let menacingTimer = null;
  function toggleMenacing() {
    if (menacingTimer) {
      clearInterval(menacingTimer);
      menacingTimer = null;
      return false;
    }
    menacingTimer = setInterval(() => {
      const g = document.createElement('div');
      g.textContent = 'ゴ';
      g.style.cssText = `position:fixed;left:${Math.random() * 92}vw;top:${Math.random() * 82}vh;font-size:${22 + Math.random() * 24}px;font-weight:900;color:var(--accent);opacity:0.75;pointer-events:none;z-index:4500;text-shadow:0 0 12px var(--accent);`;
      document.body.appendChild(g);
      setTimeout(() => g.remove(), 1400);
    }, 450);
    return true;
  }

  window.JojoObscure = {
    triggerToBeContinued,
    togglePet,
    toggleMenacing
  };

  // App: Task Manager & Obscure Lab
  window.JojoOS.registerApp({
    id: 'sysmon',
    title: 'Task Manager',
    icon: '📊',
    width: 560,
    height: 430,
    mount(container) {
      container.innerHTML = `
        <div class="app-pad" style="display:flex;flex-direction:column;gap:12px;height:100%;">
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
            <div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.05);">
              <div style="font-size:11px;color:var(--muted);">STAND CPU</div>
              <div id="sm-cpu" style="font-size:20px;font-weight:700;color:var(--accent);">12%</div>
            </div>
            <div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.05);">
              <div style="font-size:11px;color:var(--muted);">MEMORY</div>
              <div id="sm-ram" style="font-size:20px;font-weight:700;color:var(--accent-2);">420 MB</div>
            </div>
            <div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.05);">
              <div style="font-size:11px;color:var(--muted);">WINDOWS</div>
              <div id="sm-wins" style="font-size:20px;font-weight:700;">0</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="tool-btn" id="sm-pet">🐶 Toggle Desktop Pet (Iggy)</button>
            <button class="tool-btn" id="sm-menace">ゴ Toggle Menacing Mode</button>
            <button class="tool-btn" id="sm-tbc" style="border-color:#f59e0b;color:#fcd34d;">◀═ To Be Continued</button>
          </div>
          <div style="flex:1;overflow:auto;background:rgba(0,0,0,0.22);border-radius:10px;padding:10px;">
            <div style="font-size:12px;font-weight:700;margin-bottom:8px;">Running Processes</div>
            <div id="sm-list" style="display:flex;flex-direction:column;gap:6px;"></div>
          </div>
        </div>
      `;

      container.querySelector('#sm-pet').onclick = () => togglePet();
      container.querySelector('#sm-menace').onclick = () => toggleMenacing();
      container.querySelector('#sm-tbc').onclick = () => triggerToBeContinued();

      const timer = setInterval(() => {
        if (!document.body.contains(container)) {
          clearInterval(timer);
          return;
        }
        const wins = window.JojoOS.listWindows ? window.JojoOS.listWindows() : [];
        container.querySelector('#sm-cpu').textContent = `${Math.floor(8 + Math.random() * 18 + wins.length * 4)}%`;
        container.querySelector('#sm-ram').textContent = `${240 + wins.length * 48} MB`;
        container.querySelector('#sm-wins').textContent = String(wins.length);

        const list = container.querySelector('#sm-list');
        list.innerHTML = wins
          .map(
            (w) => `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;border-radius:6px;background:rgba(255,255,255,0.05);font-size:12px;">
              <span>${w.title} (${w.id})</span>
              <div style="display:flex;gap:6px;">
                <button class="tool-btn sm-focus" data-id="${w.id}">Focus</button>
                <button class="tool-btn sm-kill" data-id="${w.id}" style="color:#fca5a5;">End Task</button>
              </div>
            </div>
          `
          )
          .join('');

        list.querySelectorAll('.sm-focus').forEach((b) => (b.onclick = () => window.JojoOS.focusWindow(b.dataset.id)));
        list.querySelectorAll('.sm-kill').forEach((b) => (b.onclick = () => window.JojoOS.closeWindow(b.dataset.id)));
      }, 600);
    }
  });

  // App: DuckyPad Hub
  window.JojoOS.registerApp({
    id: 'duckypad',
    title: 'DuckyPad Hub',
    icon: '🦆',
    width: 520,
    height: 430,
    mount(container) {
      container.innerHTML = `
        <div class="app-pad" style="display:flex;flex-direction:column;gap:12px;height:100%;">
          <div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.05);">
            <div id="dp-status" style="font-weight:700;">Checking controller...</div>
            <div style="font-size:12px;color:var(--muted);margin-top:4px;">
              DuckyPad's ViGEm virtual Xbox/DS4 gamepad is automatically detected by your browser. You can also connect a direct WebSocket bridge below.
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <input id="dp-ws" class="start-search" style="margin:0;flex:1;" placeholder="ws://localhost:8080 (optional WebSocket bridge)" value="ws://localhost:8080" />
            <button class="tool-btn" id="dp-conn">Connect</button>
            <button class="tool-btn" id="dp-disc">Disconnect</button>
          </div>
          <div id="dp-grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;flex:1;"></div>
        </div>
      `;

      container.querySelector('#dp-conn').onclick = () => {
        window.JojoInput.connectWebSocket(container.querySelector('#dp-ws').value.trim());
      };
      container.querySelector('#dp-disc').onclick = () => {
        window.JojoInput.disconnectWebSocket();
      };

      const grid = container.querySelector('#dp-grid');
      const timer = setInterval(() => {
        if (!document.body.contains(container)) {
          clearInterval(timer);
          return;
        }
        const st = window.JojoInput.readState();
        container.querySelector('#dp-status').textContent = st.connected ? `🟢 Connected: ${st.name}` : '⚪ No Controller Detected (Press a button on DuckyPad)';
        let html = '';
        for (let i = 0; i < 16; i++) {
          const active = Boolean(st.buttons[i]);
          html += `<div style="padding:8px;border-radius:8px;text-align:center;font-size:11px;background:${
            active ? 'var(--accent)' : 'rgba(255,255,255,0.06)'
          };border:1px solid rgba(255,255,255,0.1);">${window.JojoInput.labelForButton(i)}</div>`;
        }
        grid.innerHTML = html;
      }, 60);
    }
  });
})();
