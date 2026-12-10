/**
 * Jojo-OS MiniCraft — Simple 2D Voxel Sandbox
 * Supports Keyboard (WASD/Arrows + Space + 1-8) + Mouse mine/place + DuckyPad!
 */
(function () {
  const BLOCKS = [
    { id: 0, name: 'Air', color: null },
    { id: 1, name: 'Grass', color: '#22c55e', top: '#4ade80' },
    { id: 2, name: 'Dirt', color: '#92400e' },
    { id: 3, name: 'Stone', color: '#64748b' },
    { id: 4, name: 'Wood', color: '#78350f' },
    { id: 5, name: 'Leaves', color: '#15803d' },
    { id: 6, name: 'Plank', color: '#d97706' },
    { id: 7, name: 'Diamond', color: '#38bdf8' },
    { id: 8, name: 'TNT', color: '#ef4444' }
  ];

  window.JojoOS.registerApp({
    id: 'minicraft',
    title: 'MiniCraft',
    icon: '⛏️',
    width: 720,
    height: 500,
    mount(container) {
      const COLS = 60;
      const ROWS = 34;
      const TILE = 24;
      let selectedBlock = 1;
      let dayTick = 0;

      // World generation
      const world = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
      function generateWorld() {
        let h = 16;
        for (let x = 0; x < COLS; x++) {
          h += Math.floor(Math.random() * 3) - 1;
          h = Math.max(11, Math.min(22, h));
          for (let y = h; y < ROWS; y++) {
            if (y === h) world[y][x] = 1;
            else if (y < h + 4) world[y][x] = 2;
            else if (y > 26 && Math.random() < 0.08) world[y][x] = 7;
            else world[y][x] = 3;
          }
          // Trees
          if (x > 3 && x < COLS - 3 && Math.random() < 0.14) {
            for (let t = 1; t <= 3; t++) world[h - t][x] = 4;
            for (let lx = -1; lx <= 1; lx++) {
              for (let ly = -5; ly <= -3; ly++) {
                if (world[h + ly] && world[h + ly][x + lx] === 0) world[h + ly][x + lx] = 5;
              }
            }
          }
        }
      }
      generateWorld();

      container.innerHTML = `
        <div style="display:flex;flex-direction:column;height:100%;background:#0b1220;">
          <div class="toolbar" style="justify-content:space-between;">
            <div id="mc-hotbar" style="display:flex;gap:4px;"></div>
            <div style="display:flex;gap:6px;">
              <button class="tool-btn" id="mc-save">Save</button>
              <button class="tool-btn" id="mc-load">Load</button>
              <button class="tool-btn" id="mc-new">New World</button>
            </div>
          </div>
          <div style="position:relative;flex:1;overflow:hidden;display:flex;align-items:center;justify-content:center;">
            <canvas id="mc-cv" width="696" height="390" style="background:#38bdf8;border-radius:6px;cursor:crosshair;"></canvas>
            <div style="position:absolute;bottom:8px;left:14px;font-size:11px;background:rgba(0,0,0,0.55);padding:4px 8px;border-radius:6px;pointer-events:none;">
              Move: A/D or DuckyPad • Jump: Space • Left-Click: Mine • Right-Click / Shift+Click: Place • Keys 1-8: Block
            </div>
          </div>
        </div>
      `;

      const hotbar = container.querySelector('#mc-hotbar');
      function renderHotbar() {
        hotbar.innerHTML = '';
        for (let i = 1; i < BLOCKS.length; i++) {
          const b = BLOCKS[i];
          const btn = document.createElement('button');
          btn.className = 'tool-btn';
          btn.style.display = 'flex';
          btn.style.alignItems = 'center';
          btn.style.gap = '4px';
          if (selectedBlock === b.id) btn.style.borderColor = '#facc15';
          btn.innerHTML = `<span style="width:12px;height:12px;background:${b.color};display:inline-block;border-radius:2px;"></span><span>${i}:${b.name}</span>`;
          btn.onclick = () => {
            selectedBlock = b.id;
            renderHotbar();
          };
          hotbar.appendChild(btn);
        }
      }
      renderHotbar();

      const canvas = container.querySelector('#mc-cv');
      const ctx = canvas.getContext('2d');
      const player = { x: 10 * TILE, y: 8 * TILE, vx: 0, vy: 0, w: 16, h: 36, onGround: false };
      const keys = {};

      const onKeyDown = (e) => {
        keys[e.code] = true;
        if (e.key >= '1' && e.key <= '8') {
          selectedBlock = Number(e.key);
          renderHotbar();
        }
      };
      const onKeyUp = (e) => (keys[e.code] = false);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      function solidAt(px, py) {
        const tx = Math.floor(px / TILE);
        const ty = Math.floor(py / TILE);
        if (tx < 0 || tx >= COLS || ty >= ROWS) return true;
        if (ty < 0) return false;
        return world[ty][tx] !== 0;
      }

      function explodeTNT(tx, ty) {
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nx = tx + dx, ny = ty + dy;
            if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) {
              world[ny][nx] = 0;
            }
          }
        }
      }

      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      canvas.addEventListener('mousedown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const camX = Math.max(0, Math.min(COLS * TILE - canvas.width, player.x - canvas.width / 2));
        const camY = Math.max(0, Math.min(ROWS * TILE - canvas.height, player.y - canvas.height / 2));
        const wx = e.clientX - rect.left + camX;
        const wy = e.clientY - rect.top + camY;
        const tx = Math.floor(wx / TILE);
        const ty = Math.floor(wy / TILE);
        if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return;

        if (e.button === 2 || e.shiftKey) {
          if (world[ty][tx] === 0) world[ty][tx] = selectedBlock;
        } else {
          if (world[ty][tx] === 8) explodeTNT(tx, ty);
          else world[ty][tx] = 0;
        }
      });

      container.querySelector('#mc-save').onclick = () => {
        window.JojoVFS.writeFile('/home/user/Documents/minicraft-world.json', JSON.stringify(world));
        alert('World saved to /home/user/Documents/minicraft-world.json');
      };
      container.querySelector('#mc-load').onclick = () => {
        const raw = window.JojoVFS.readFile('/home/user/Documents/minicraft-world.json');
        if (!raw) return alert('No saved world found.');
        const loaded = JSON.parse(raw);
        for (let r = 0; r < ROWS; r++) world[r] = loaded[r];
      };
      container.querySelector('#mc-new').onclick = () => {
        for (let r = 0; r < ROWS; r++) world[r].fill(0);
        generateWorld();
        player.x = 10 * TILE;
        player.y = 6 * TILE;
      };

      let alive = true;
      function tick() {
        if (!document.body.contains(canvas)) {
          alive = false;
          window.removeEventListener('keydown', onKeyDown);
          window.removeEventListener('keyup', onKeyUp);
          return;
        }

        const pad = window.JojoInput ? window.JojoInput.readState() : { buttons: {}, axes: [0, 0] };
        const moveLeft = keys['KeyA'] || keys['ArrowLeft'] || pad.buttons[14] || pad.axes[0] < -0.35;
        const moveRight = keys['KeyD'] || keys['ArrowRight'] || pad.buttons[15] || pad.axes[0] > 0.35;
        const jump = keys['Space'] || keys['KeyW'] || keys['ArrowUp'] || pad.buttons[0] || pad.buttons[12];

        player.vx = moveLeft ? -3.2 : moveRight ? 3.2 : 0;
        if (jump && player.onGround) {
          player.vy = -7.8;
          player.onGround = false;
        }
        player.vy = Math.min(10, player.vy + 0.42);

        // Horizontal collision
        const nx = player.x + player.vx;
        if (!solidAt(nx, player.y + 4) && !solidAt(nx + player.w, player.y + 4) &&
            !solidAt(nx, player.y + player.h - 4) && !solidAt(nx + player.w, player.y + player.h - 4)) {
          player.x = nx;
        }

        // Vertical collision
        const ny = player.y + player.vy;
        if (player.vy > 0) {
          if (solidAt(player.x + 2, ny + player.h) || solidAt(player.x + player.w - 2, ny + player.h)) {
            player.y = Math.floor((ny + player.h) / TILE) * TILE - player.h;
            player.vy = 0;
            player.onGround = true;
          } else {
            player.y = ny;
            player.onGround = false;
          }
        } else if (player.vy < 0) {
          if (solidAt(player.x + 2, ny) || solidAt(player.x + player.w - 2, ny)) {
            player.vy = 0;
          } else {
            player.y = ny;
          }
        }

        dayTick += 0.002;
        const skyLight = 0.55 + 0.45 * Math.sin(dayTick);
        ctx.fillStyle = `rgb(${Math.floor(30 * skyLight)}, ${Math.floor(140 * skyLight)}, ${Math.floor(230 * skyLight)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const camX = Math.max(0, Math.min(COLS * TILE - canvas.width, player.x - canvas.width / 2));
        const camY = Math.max(0, Math.min(ROWS * TILE - canvas.height, player.y - canvas.height / 2));

        ctx.save();
        ctx.translate(-camX, -camY);

        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const bId = world[r][c];
            if (!bId) continue;
            const b = BLOCKS[bId];
            ctx.fillStyle = b.color;
            ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
            if (b.top) {
              ctx.fillStyle = b.top;
              ctx.fillRect(c * TILE, r * TILE, TILE, 5);
            }
            if (bId === 8) {
              ctx.fillStyle = '#fff';
              ctx.font = 'bold 9px sans-serif';
              ctx.fillText('TNT', c * TILE + 2, r * TILE + 15);
            }
            ctx.strokeStyle = 'rgba(0,0,0,0.18)';
            ctx.strokeRect(c * TILE, r * TILE, TILE, TILE);
          }
        }

        // Player
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(player.x, player.y, player.w, 12); // head
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(player.x, player.y + 12, player.w, 14); // torso
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(player.x, player.y + 26, player.w, 10); // legs

        ctx.restore();
        if (alive) requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
    }
  });
})();
