/**
 * JoJo's Bizarre Arena — Heritage-inspired PC Stand Fighting Game
 * Features:
 * - Playable Stand Users (Jotaro, DIO, Josuke, Giorno)
 * - Stand On/Off toggle, Light/Medium/Heavy, Dash, Guard, Super ("THE WORLD" / "ORA RUSH")
 * - 1P vs CPU & 2P Local
 * - Full Controls Customization Tab (Keyboard + DuckyPad / Gamepad)
 */
(function () {
  const CONTROLS_KEY = 'jojo_fighter_controls_v1';

  const DEFAULT_CONTROLS = {
    p1: {
      left: { key: 'KeyA', pad: 14 },
      right: { key: 'KeyD', pad: 15 },
      jump: { key: 'KeyW', pad: 12 },
      crouch: { key: 'KeyS', pad: 13 },
      light: { key: 'KeyJ', pad: 2 },
      medium: { key: 'KeyK', pad: 3 },
      heavy: { key: 'KeyL', pad: 1 },
      stand: { key: 'KeyU', pad: 5 },
      super: { key: 'KeyI', pad: 7 }
    },
    p2: {
      left: { key: 'ArrowLeft', pad: null },
      right: { key: 'ArrowRight', pad: null },
      jump: { key: 'ArrowUp', pad: null },
      crouch: { key: 'ArrowDown', pad: null },
      light: { key: 'Numpad1', pad: null },
      medium: { key: 'Numpad2', pad: null },
      heavy: { key: 'Numpad3', pad: null },
      stand: { key: 'Numpad4', pad: null },
      super: { key: 'Numpad5', pad: null }
    }
  };

  const ROSTER = [
    { id: 'jotaro', name: 'Jotaro', stand: 'Star Platinum', color: '#3b82f6', standColor: '#a855f7', cry: 'ORA ORA ORA!' },
    { id: 'dio', name: 'DIO', stand: 'The World', color: '#eab308', standColor: '#facc15', cry: 'MUDA MUDA MUDA!' },
    { id: 'josuke', name: 'Josuke', stand: 'Crazy Diamond', color: '#6366f1', standColor: '#ec4899', cry: 'DORA RARA RA!' },
    { id: 'giorno', name: 'Giorno', stand: 'Gold Experience', color: '#ec4899', standColor: '#f59e0b', cry: 'MUDA! GOLD!' }
  ];

  function loadControls() {
    try {
      const saved = JSON.parse(localStorage.getItem(CONTROLS_KEY) || 'null');
      if (saved && saved.p1 && saved.p2) return saved;
    } catch {}
    return JSON.parse(JSON.stringify(DEFAULT_CONTROLS));
  }

  function saveControls(ctrl) {
    localStorage.setItem(CONTROLS_KEY, JSON.stringify(ctrl));
  }

  window.JojoOS.registerApp({
    id: 'jojofighter',
    title: "JoJo's Bizarre Arena",
    icon: '🥊',
    width: 820,
    height: 540,
    mount(container) {
      let activeTab = 'arena';
      let mode = 'cpu'; // 'cpu' | '2p'
      let p1Pick = 0;
      let p2Pick = 1;
      let controls = loadControls();
      let listening = null; // { player, action }

      const keysDown = {};
      const justPressed = {};
      const onKeyDown = (e) => {
        if (listening) {
          e.preventDefault();
          controls[listening.player][listening.action].key = e.code;
          saveControls(controls);
          listening = null;
          render();
          return;
        }
        if (!keysDown[e.code]) justPressed[e.code] = true;
        keysDown[e.code] = true;
      };
      const onKeyUp = (e) => (keysDown[e.code] = false);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      let unsubPad = null;
      if (window.JojoInput) {
        unsubPad = window.JojoInput.onButtonDown((ev) => {
          if (listening) {
            controls[listening.player][listening.action].pad = ev.button;
            saveControls(controls);
            listening = null;
            render();
          } else {
            justPressed['PAD_' + ev.button] = true;
          }
        });
      }

      function isActionDown(playerKey, action) {
        const bind = controls[playerKey][action];
        if (bind.key && keysDown[bind.key]) return true;
        if (bind.pad !== null && window.JojoInput) {
          const st = window.JojoInput.readState();
          if (st.buttons[bind.pad]) return true;
          if (action === 'left' && st.axes[0] < -0.45) return true;
          if (action === 'right' && st.axes[0] > 0.45) return true;
          if (action === 'jump' && st.axes[1] < -0.55) return true;
          if (action === 'crouch' && st.axes[1] > 0.55) return true;
        }
        return false;
      }

      function isActionJust(playerKey, action) {
        const bind = controls[playerKey][action];
        if (bind.key && justPressed[bind.key]) return true;
        if (bind.pad !== null && justPressed['PAD_' + bind.pad]) return true;
        return false;
      }

      function render() {
        container.innerHTML = `
          <div style="display:flex;flex-direction:column;height:100%;background:#090612;">
            <div class="toolbar">
              <button class="tool-btn" data-tab="arena" style="${activeTab === 'arena' ? 'background:var(--accent);' : ''}">🥊 Arena</button>
              <button class="tool-btn" data-tab="controls" style="${activeTab === 'controls' ? 'background:var(--accent);' : ''}">🎮 Controls &amp; DuckyPad</button>
              <div style="margin-left:auto;display:flex;gap:6px;align-items:center;">
                <select id="jf-mode" class="tool-btn" style="background:#111827;">
                  <option value="cpu" ${mode === 'cpu' ? 'selected' : ''}>1P vs CPU</option>
                  <option value="2p" ${mode === '2p' ? 'selected' : ''}>2P Local</option>
                </select>
                <select id="jf-p1" class="tool-btn" style="background:#111827;">
                  ${ROSTER.map((r, i) => `<option value="${i}" ${p1Pick === i ? 'selected' : ''}>P1: ${r.name}</option>`).join('')}
                </select>
                <select id="jf-p2" class="tool-btn" style="background:#111827;">
                  ${ROSTER.map((r, i) => `<option value="${i}" ${p2Pick === i ? 'selected' : ''}>P2: ${r.name}</option>`).join('')}
                </select>
                <button class="tool-btn" id="jf-reset">Reset Match</button>
              </div>
            </div>
            <div id="jf-body" style="flex:1;overflow:auto;"></div>
          </div>
        `;

        container.querySelectorAll('[data-tab]').forEach((b) => {
          b.onclick = () => {
            activeTab = b.dataset.tab;
            render();
          };
        });
        container.querySelector('#jf-mode').onchange = (e) => {
          mode = e.target.value;
          render();
        };
        container.querySelector('#jf-p1').onchange = (e) => {
          p1Pick = Number(e.target.value);
          render();
        };
        container.querySelector('#jf-p2').onchange = (e) => {
          p2Pick = Number(e.target.value);
          render();
        };
        container.querySelector('#jf-reset').onclick = () => render();

        const body = container.querySelector('#jf-body');
        if (activeTab === 'controls') {
          renderControlsTab(body);
        } else {
          renderArenaTab(body);
        }
      }

      function renderControlsTab(body) {
        const actions = [
          ['left', 'Move Left'],
          ['right', 'Move Right'],
          ['jump', 'Jump'],
          ['crouch', 'Crouch / Guard'],
          ['light', 'Light Attack'],
          ['medium', 'Medium Attack'],
          ['heavy', 'Heavy Attack'],
          ['stand', 'Summon / Dismiss Stand'],
          ['super', 'Super Move (100% Stand Gauge)']
        ];
        const padState = window.JojoInput ? window.JojoInput.readState() : { connected: false, name: 'Unavailable' };

        body.innerHTML = `
          <div class="app-pad" style="display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-radius:10px;background:rgba(255,255,255,0.05);">
              <div>
                <div style="font-weight:700;">Controller / DuckyPad Status: ${padState.connected ? '🟢 Connected' : '⚪ Not Detected'}</div>
                <div style="font-size:12px;color:var(--muted);">${padState.name} (ViGEm / Gamepad API auto-detected)</div>
              </div>
              <div style="display:flex;gap:8px;">
                <button class="tool-btn" id="preset-wasd">Preset: WASD + JKL</button>
                <button class="tool-btn" id="preset-arrows">Preset: Arrows + ZXC</button>
                <button class="tool-btn" id="preset-default">Reset Defaults</button>
              </div>
            </div>
            ${
              listening
                ? `<div style="padding:10px;border-radius:8px;background:var(--accent);text-align:center;font-weight:700;">
                     Press any Keyboard Key or DuckyPad Button for ${listening.player.toUpperCase()} → ${listening.action.toUpperCase()}...
                   </div>`
                : ''
            }
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
              ${['p1', 'p2']
                .map(
                  (pk) => `
                  <div style="background:rgba(255,255,255,0.04);padding:12px;border-radius:10px;">
                    <h3 style="margin-bottom:10px;">${pk === 'p1' ? 'Player 1 (Keyboard + DuckyPad)' : 'Player 2 (Local Versus)'}</h3>
                    <div style="display:flex;flex-direction:column;gap:6px;">
                      ${actions
                        .map(([act, label]) => {
                          const b = controls[pk][act];
                          const padTxt = b.pad !== null && window.JojoInput ? window.JojoInput.labelForButton(b.pad) : 'None';
                          return `
                            <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
                              <span>${label}</span>
                              <button class="tool-btn rebind-btn" data-p="${pk}" data-a="${act}">
                                ${b.key || 'None'} | ${padTxt}
                              </button>
                            </div>
                          `;
                        })
                        .join('')}
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        `;

        body.querySelectorAll('.rebind-btn').forEach((btn) => {
          btn.onclick = () => {
            listening = { player: btn.dataset.p, action: btn.dataset.a };
            render();
          };
        });

        body.querySelector('#preset-wasd').onclick = () => {
          controls.p1 = JSON.parse(JSON.stringify(DEFAULT_CONTROLS.p1));
          saveControls(controls);
          render();
        };
        body.querySelector('#preset-arrows').onclick = () => {
          controls.p1 = {
            left: { key: 'ArrowLeft', pad: 14 },
            right: { key: 'ArrowRight', pad: 15 },
            jump: { key: 'ArrowUp', pad: 12 },
            crouch: { key: 'ArrowDown', pad: 13 },
            light: { key: 'KeyZ', pad: 2 },
            medium: { key: 'KeyX', pad: 3 },
            heavy: { key: 'KeyC', pad: 1 },
            stand: { key: 'KeyS', pad: 5 },
            super: { key: 'KeyA', pad: 7 }
          };
          saveControls(controls);
          render();
        };
        body.querySelector('#preset-default').onclick = () => {
          controls = JSON.parse(JSON.stringify(DEFAULT_CONTROLS));
          saveControls(controls);
          render();
        };
      }

      function renderArenaTab(body) {
        body.innerHTML = `
          <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:8px;">
            <canvas id="jf-cv" width="780" height="420" style="border:1px solid var(--glass-border);border-radius:10px;background:#0f172a;"></canvas>
          </div>
        `;
        const canvas = body.querySelector('#jf-cv');
        const ctx = canvas.getContext('2d');
        const GROUND = 360;

        function makeFighter(x, facing, rosterIdx) {
          const r = ROSTER[rosterIdx];
          return {
            x,
            y: GROUND,
            vx: 0,
            vy: 0,
            facing,
            hp: 100,
            meter: 30,
            standOn: false,
            attackTimer: 0,
            attackType: '',
            hitCooldown: 0,
            crouching: false,
            combo: 0,
            ...r
          };
        }

        const f1 = makeFighter(180, 1, p1Pick);
        const f2 = makeFighter(600, -1, p2Pick);
        let timeStop = 0;
        let bannerText = 'READY... FIGHT!';
        let bannerTimer = 90;
        const sparks = [];

        function startAttack(f, type) {
          if (f.attackTimer > 0) return;
          if (type === 'super') {
            if (f.meter < 100) return;
            f.meter = 0;
            f.attackType = 'super';
            f.attackTimer = 34;
            timeStop = 45;
            bannerText = f.cry;
            bannerTimer = 60;
          } else {
            f.attackType = type;
            f.attackTimer = type === 'light' ? 12 : type === 'medium' ? 18 : 24;
          }
        }

        function stepFighter(f, opp, pk, isCPU) {
          f.facing = f.x <= opp.x ? 1 : -1;
          if (f.attackTimer > 0) f.attackTimer -= 1;
          if (f.hitCooldown > 0) f.hitCooldown -= 1;

          let left = false, right = false, jump = false, crouch = false;
          if (!isCPU) {
            left = isActionDown(pk, 'left');
            right = isActionDown(pk, 'right');
            jump = isActionDown(pk, 'jump');
            crouch = isActionDown(pk, 'crouch');
            if (isActionJust(pk, 'stand')) f.standOn = !f.standOn;
            if (isActionJust(pk, 'light')) startAttack(f, 'light');
            if (isActionJust(pk, 'medium')) startAttack(f, 'medium');
            if (isActionJust(pk, 'heavy')) startAttack(f, 'heavy');
            if (isActionJust(pk, 'super')) startAttack(f, 'super');
          } else if (timeStop <= 0) {
            const dist = Math.abs(f.x - opp.x);
            if (dist > 95) {
              if (f.x < opp.x) right = true;
              else left = true;
            } else {
              if (Math.random() < 0.04) startAttack(f, Math.random() < 0.5 ? 'light' : 'medium');
              if (Math.random() < 0.01) f.standOn = !f.standOn;
              if (f.meter >= 100 && Math.random() < 0.05) startAttack(f, 'super');
            }
          }

          f.crouching = crouch && f.y >= GROUND;
          const speed = f.standOn ? 4.4 : 3.6;
          f.vx = left ? -speed : right ? speed : 0;
          if (jump && f.y >= GROUND) f.vy = -10.5;
          f.vy += 0.55;
          f.x = Math.max(40, Math.min(740, f.x + f.vx));
          f.y = Math.min(GROUND, f.y + f.vy);
          if (f.y >= GROUND) f.vy = 0;

          // Hitbox check
          if (f.attackTimer === Math.floor((f.attackType === 'light' ? 12 : f.attackType === 'medium' ? 18 : 24) / 2)) {
            const reach = (f.standOn ? 92 : 64) + (f.attackType === 'heavy' ? 18 : 0) + (f.attackType === 'super' ? 45 : 0);
            const dx = (opp.x - f.x) * f.facing;
            if (dx > 0 && dx < reach && Math.abs(opp.y - f.y) < 75) {
              let dmg = f.attackType === 'light' ? 6 : f.attackType === 'medium' ? 11 : f.attackType === 'heavy' ? 16 : 28;
              if (f.standOn) dmg = Math.round(dmg * 1.25);
              if (opp.crouching) dmg = Math.max(2, Math.round(dmg * 0.35));
              opp.hp = Math.max(0, opp.hp - dmg);
              f.meter = Math.min(100, f.meter + 14);
              opp.meter = Math.min(100, opp.meter + 8);
              opp.x = Math.max(40, Math.min(740, opp.x + f.facing * 18));
              f.combo += 1;
              for (let s = 0; s < 8; s++) {
                sparks.push({ x: opp.x, y: opp.y - 45, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, life: 16 });
              }
            }
          }
        }

        function drawFighter(f) {
          const h = f.crouching ? 52 : 76;
          // Stand behind fighter
          if (f.standOn) {
            ctx.save();
            ctx.globalAlpha = 0.72;
            ctx.fillStyle = f.standColor;
            const sx = f.x - f.facing * 28 + (f.attackTimer > 0 ? f.facing * 36 : 0);
            ctx.fillRect(sx - 18, f.y - h - 14, 36, h);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px sans-serif';
            ctx.fillText(f.stand, sx - 28, f.y - h - 20);
            ctx.restore();
          }

          // Fighter body
          ctx.fillStyle = f.color;
          ctx.fillRect(f.x - 16, f.y - h, 32, h);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(f.x - 10, f.y - h - 18, 20, 18);

          // Attack punch visual
          if (f.attackTimer > 0) {
            ctx.fillStyle = f.standOn ? f.standColor : '#facc15';
            const reach = f.standOn ? 58 : 34;
            ctx.fillRect(f.x + (f.facing > 0 ? 14 : -14 - reach), f.y - h + 14, reach, 14);
          }
        }

        function loop() {
          if (!document.body.contains(canvas)) {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('keyup', onKeyUp);
            if (unsubPad) unsubPad();
            return;
          }

          if (f1.hp > 0 && f2.hp > 0) {
            stepFighter(f1, f2, 'p1', false);
            if (timeStop <= 0) stepFighter(f2, f1, 'p2', mode === 'cpu');
            else timeStop -= 1;
          } else {
            bannerText = f1.hp <= 0 ? `${f2.name.toUpperCase()} WINS!` : `${f1.name.toUpperCase()} WINS!`;
            bannerTimer = 10;
          }

          Object.keys(justPressed).forEach((k) => delete justPressed[k]);

          // Background
          const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
          grad.addColorStop(0, timeStop > 0 ? '#1e1b4b' : '#311042');
          grad.addColorStop(1, '#090612');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Floor
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(0, GROUND, canvas.width, canvas.height - GROUND);
          ctx.strokeStyle = '#a855f7';
          ctx.beginPath();
          ctx.moveTo(0, GROUND);
          ctx.lineTo(canvas.width, GROUND);
          ctx.stroke();

          drawFighter(f1);
          drawFighter(f2);

          // Sparks
          for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            ctx.fillStyle = '#facc15';
            ctx.fillRect(sp.x, sp.y, 4, 4);
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.life -= 1;
            if (sp.life <= 0) sparks.splice(i, 1);
          }

          // HUD
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.fillRect(24, 18, 300, 18);
          ctx.fillRect(456, 18, 300, 18);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(24, 18, (f1.hp / 100) * 300, 18);
          ctx.fillRect(456 + (1 - f2.hp / 100) * 300, 18, (f2.hp / 100) * 300, 18);

          // Stand Meter
          ctx.fillStyle = '#334155';
          ctx.fillRect(24, 42, 220, 8);
          ctx.fillRect(536, 42, 220, 8);
          ctx.fillStyle = '#a855f7';
          ctx.fillRect(24, 42, (f1.meter / 100) * 220, 8);
          ctx.fillRect(536, 42, (f2.meter / 100) * 220, 8);

          ctx.fillStyle = '#fff';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText(`${f1.name} (${f1.stand})`, 24, 66);
          ctx.fillText(`${f2.name} (${f2.stand})`, 560, 66);

          if (bannerTimer > 0) {
            bannerTimer -= 1;
            ctx.fillStyle = '#facc15';
            ctx.font = 'bold 28px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(bannerText, canvas.width / 2, 120);
            ctx.textAlign = 'left';
          }

          requestAnimationFrame(loop);
        }

        requestAnimationFrame(loop);
      }

      render();
    }
  });
})();
