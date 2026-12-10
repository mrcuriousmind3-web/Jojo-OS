/**
 * Jojo-OS Built-in Applications
 */
(function () {
  const OS = window.JojoOS;
  const VFS = window.JojoVFS;

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 1. Terminal (StandShell)
  OS.registerApp({
    id: 'terminal',
    title: 'StandShell',
    icon: '💻',
    width: 660,
    height: 430,
    mount(container) {
      let cwd = '/home/user';
      const history = [];
      let histIdx = 0;

      container.innerHTML = `<div class="terminal-wrap"></div>`;
      const wrap = container.querySelector('.terminal-wrap');

      function print(text, color) {
        const line = document.createElement('div');
        line.className = 'terminal-line';
        if (color) line.style.color = color;
        line.textContent = text;
        wrap.appendChild(line);
        wrap.scrollTop = wrap.scrollHeight;
      }

      function promptRow() {
        const row = document.createElement('div');
        row.className = 'terminal-input-row';
        row.innerHTML = `<span class="terminal-prompt">user@jojo-os:${cwd}$</span><input class="terminal-input" type="text" autocomplete="off" spellcheck="false" />`;
        wrap.appendChild(row);
        const input = row.querySelector('input');
        input.focus();

        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            const cmdLine = input.value;
            input.disabled = true;
            if (cmdLine.trim()) {
              history.push(cmdLine);
              histIdx = history.length;
            }
            runCommand(cmdLine);
            promptRow();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (histIdx > 0) {
              histIdx -= 1;
              input.value = history[histIdx] || '';
            }
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (histIdx < history.length - 1) {
              histIdx += 1;
              input.value = history[histIdx] || '';
            } else {
              histIdx = history.length;
              input.value = '';
            }
          }
        });
        wrap.scrollTop = wrap.scrollHeight;
      }

      function runCommand(raw) {
        const trimmed = raw.trim();
        if (!trimmed) return;

        // Basic output redirection: cmd > file
        let redirFile = null;
        let cmdPart = trimmed;
        const gtIdx = trimmed.indexOf('>');
        if (gtIdx !== -1) {
          cmdPart = trimmed.slice(0, gtIdx).trim();
          redirFile = trimmed.slice(gtIdx + 1).trim();
        }

        const parts = cmdPart.match(/(?:[^\s"]+|"[^"]*")+/g) || [];
        const cmd = (parts[0] || '').toLowerCase();
        const args = parts.slice(1).map((a) => a.replace(/^"|"$/g, ''));

        let out = '';
        switch (cmd) {
          case 'help':
            out = [
              'Available commands:',
              '  help              Show this help',
              '  ls [path]         List directory contents',
              '  cd [path]         Change directory',
              '  pwd               Print working directory',
              '  cat <file>        Read a file',
              '  echo <text>       Print text (supports > file)',
              '  touch <file>      Create empty file',
              '  mkdir <dir>       Create directory',
              '  rm <path>         Remove file or directory',
              '  open <app>        Launch app (files, notepad, calc, paint, settings, about)',
              '  theme <name>      star-platinum | golden-wind | stone-ocean | classic-dark',
              '  neofetch          Display system info',
              '  ora / nigerundayo Easter eggs',
              '  clear             Clear terminal'
            ].join('\n');
            break;
          case 'clear':
            wrap.innerHTML = '';
            return;
          case 'pwd':
            out = cwd;
            break;
          case 'whoami':
            out = 'mrcuriousmind3';
            break;
          case 'uname':
            out = 'Jojo-OS 2.0 Stand-WebKernel GitHub-Pages';
            break;
          case 'date':
            out = new Date().toString();
            break;
          case 'ls': {
            const list = VFS.ls(args[0] || '.', cwd);
            if (!list) {
              out = `ls: cannot access '${args[0] || '.'}': No such directory`;
            } else {
              out = list.map((i) => (i.type === 'dir' ? `[DIR]  ${i.name}/` : `       ${i.name} (${i.size}B)`)).join('\n') || '(empty)';
            }
            break;
          }
          case 'cd': {
            const target = args[0] || '/home/user';
            const res = VFS.getNode(target, cwd);
            if (!res || res.node.type !== 'dir') {
              out = `cd: ${target}: No such directory`;
            } else {
              cwd = res.path;
            }
            break;
          }
          case 'cat': {
            if (!args[0]) {
              out = 'Usage: cat <file>';
            } else {
              const content = VFS.readFile(args[0], cwd);
              out = content === null ? `cat: ${args[0]}: No such file` : content;
            }
            break;
          }
          case 'echo':
            out = args.join(' ');
            break;
          case 'touch':
            if (!args[0]) out = 'Usage: touch <file>';
            else out = VFS.writeFile(args[0], '', cwd) ? '' : `touch: failed to create ${args[0]}`;
            break;
          case 'mkdir':
            if (!args[0]) out = 'Usage: mkdir <dir>';
            else out = VFS.mkdir(args[0], cwd) ? '' : `mkdir: failed to create ${args[0]}`;
            break;
          case 'rm':
            if (!args[0]) out = 'Usage: rm <path>';
            else out = VFS.rm(args[0], cwd) ? '' : `rm: cannot remove ${args[0]}`;
            break;
          case 'open':
            if (!args[0]) out = 'Usage: open <app>';
            else OS.openApp(args[0].toLowerCase());
            break;
          case 'theme':
            if (!args[0]) out = 'Themes: star-platinum, golden-wind, stone-ocean, classic-dark';
            else OS.setTheme(args[0], args[0]);
            break;
          case 'neofetch':
            out = [
              '   ★  JOJO-OS 2.0',
              '  /|\\ -----------------',
              '  / \\ OS: Jojo-OS (Web)',
              '      Kernel: Stand-WebKernel',
              '      Shell: StandShell v1.0',
              '      Host: GitHub Pages',
              `      User: mrcuriousmind3`
            ].join('\n');
            break;
          case 'ora':
            out = 'ORA ORA ORA ORA ORA ORA ORA!!';
            break;
          case 'nigerundayo':
            out = 'NIGERUNDAYOOO!! SMOKEY!!';
            break;
          default:
            out = `${cmd}: command not found. Type 'help'.`;
        }

        if (redirFile) {
          VFS.writeFile(redirFile, out, cwd);
        } else if (out) {
          print(out);
        }
      }

      wrap.addEventListener('click', () => {
        const inputs = wrap.querySelectorAll('.terminal-input:not(:disabled)');
        if (inputs.length) inputs[inputs.length - 1].focus();
      });

      print('Jojo-OS StandShell [Version 2.0]', '#a855f7');
      print("Type 'help' for commands or 'neofetch' for system info.\n", '#94a3b8');
      promptRow();
    }
  });

  // 2. File Explorer (Files)
  OS.registerApp({
    id: 'files',
    title: 'Files',
    icon: '📁',
    width: 640,
    height: 440,
    mount(container) {
      let cwd = '/home/user';

      function render() {
        const items = VFS.ls(cwd, '/') || [];
        container.innerHTML = `
          <div class="toolbar">
            <button class="tool-btn" id="up-btn">⬆ Up</button>
            <button class="tool-btn" id="home-btn">🏠 Home</button>
            <span style="font-size:12px;color:var(--muted);flex:1;overflow:hidden;text-overflow:ellipsis;">${escHtml(cwd)}</span>
            <button class="tool-btn" id="new-file-btn">+ File</button>
            <button class="tool-btn" id="new-dir-btn">+ Folder</button>
          </div>
          <div class="app-pad" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px;">
            ${
              items.length === 0
                ? '<div style="color:var(--muted);font-size:13px;">Folder is empty</div>'
                : items
                    .map(
                      (item) => `
                <div class="file-tile" data-name="${escHtml(item.name)}" data-type="${item.type}"
                     style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.05);text-align:center;cursor:pointer;position:relative;">
                  <div style="font-size:28px;">${item.type === 'dir' ? '📁' : '📄'}</div>
                  <div style="font-size:12px;margin-top:4px;word-break:break-word;">${escHtml(item.name)}</div>
                  <button class="del-item" data-del="${escHtml(item.name)}" title="Delete"
                          style="position:absolute;top:4px;right:4px;border:none;background:transparent;color:var(--muted);cursor:pointer;font-size:11px;">✕</button>
                </div>`
                    )
                    .join('')
            }
          </div>
        `;

        container.querySelector('#up-btn').onclick = () => {
          cwd = VFS.normalizePath('..', cwd);
          render();
        };
        container.querySelector('#home-btn').onclick = () => {
          cwd = '/home/user';
          render();
        };
        container.querySelector('#new-file-btn').onclick = () => {
          const name = prompt('File name:', 'note.txt');
          if (name) {
            VFS.writeFile(name, '', cwd);
            render();
          }
        };
        container.querySelector('#new-dir-btn').onclick = () => {
          const name = prompt('Folder name:', 'Folder');
          if (name) {
            VFS.mkdir(name, cwd);
            render();
          }
        };

        container.querySelectorAll('.del-item').forEach((btn) => {
          btn.onclick = (e) => {
            e.stopPropagation();
            const target = btn.dataset.del;
            if (confirm(`Delete ${target}?`)) {
              VFS.rm(target, cwd);
              render();
            }
          };
        });

        container.querySelectorAll('.file-tile').forEach((tile) => {
          tile.ondblclick = () => {
            const name = tile.dataset.name;
            const type = tile.dataset.type;
            if (type === 'dir') {
              cwd = VFS.normalizePath(name, cwd);
              render();
            } else {
              OS.openApp('notepad', { path: VFS.normalizePath(name, cwd) });
            }
          };
        });
      }

      render();
    }
  });

  // 3. Notepad (StandPad)
  OS.registerApp({
    id: 'notepad',
    title: 'StandPad',
    icon: '📝',
    width: 600,
    height: 440,
    mount(container, ctx) {
      let currentPath = ctx.launchArgs.path || '/home/user/Documents/welcome.txt';
      const initial = VFS.readFile(currentPath, '/') ?? '';

      container.innerHTML = `
        <div style="display:flex;flex-direction:column;height:100%;">
          <div class="toolbar">
            <button class="tool-btn" id="np-open">Open</button>
            <button class="tool-btn" id="np-save">Save</button>
            <span id="np-path" style="font-size:12px;color:var(--muted);flex:1;">${escHtml(currentPath)}</span>
            <span id="np-status" style="font-size:11px;color:var(--accent-2);"></span>
          </div>
          <textarea id="np-editor" style="flex:1;width:100%;background:rgba(0,0,0,0.22);color:var(--text);border:none;padding:14px;font-family:Consolas,monospace;font-size:13px;resize:none;outline:none;"></textarea>
        </div>
      `;

      const editor = container.querySelector('#np-editor');
      const status = container.querySelector('#np-status');
      const pathEl = container.querySelector('#np-path');
      editor.value = initial;
      ctx.setTitle(`StandPad - ${currentPath.split('/').pop()}`);

      editor.oninput = () => {
        status.textContent = 'Unsaved';
      };

      container.querySelector('#np-save').onclick = () => {
        if (VFS.writeFile(currentPath, editor.value, '/')) {
          status.textContent = 'Saved!';
          setTimeout(() => (status.textContent = ''), 1500);
        } else {
          alert('Failed to save file.');
        }
      };

      container.querySelector('#np-open').onclick = () => {
        const p = prompt('Enter VFS file path:', currentPath);
        if (!p) return;
        const content = VFS.readFile(p, '/');
        if (content === null) {
          alert('File not found: ' + p);
        } else {
          currentPath = p;
          pathEl.textContent = p;
          editor.value = content;
          status.textContent = '';
          ctx.setTitle(`StandPad - ${p.split('/').pop()}`);
        }
      };
    }
  });

  // 4. Calculator
  OS.registerApp({
    id: 'calc',
    title: 'Calculator',
    icon: '🧮',
    width: 310,
    height: 410,
    mount(container) {
      let expr = '';
      container.innerHTML = `
        <div class="app-pad" style="display:flex;flex-direction:column;height:100%;gap:10px;">
          <input id="calc-disp" readonly value="0" style="padding:14px;font-size:24px;text-align:right;border-radius:10px;border:1px solid rgba(255,255,255,0.14);background:rgba(0,0,0,0.35);color:var(--text);" />
          <div id="calc-grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;flex:1;"></div>
        </div>
      `;
      const disp = container.querySelector('#calc-disp');
      const grid = container.querySelector('#calc-grid');
      const keys = ['C', '(', ')', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '='];

      keys.forEach((k) => {
        const btn = document.createElement('button');
        btn.className = 'tool-btn';
        btn.textContent = k;
        btn.style.fontSize = '16px';
        if (k === '=') btn.style.background = 'var(--accent)';
        btn.onclick = () => {
          if (k === 'C') expr = '';
          else if (k === '⌫') expr = expr.slice(0, -1);
          else if (k === '=') {
            try {
              if (!/^[0-9+\-*/().\s]+$/.test(expr)) throw new Error('Invalid');
              expr = String(Function(`"use strict"; return (${expr || 0})`)());
            } catch {
              expr = 'Error';
            }
          } else {
            if (expr === 'Error') expr = '';
            expr += k;
          }
          disp.value = expr || '0';
        };
        grid.appendChild(btn);
      });
    }
  });

  // 5. Paint (Canvas Studio)
  OS.registerApp({
    id: 'paint',
    title: 'Canvas Studio',
    icon: '🎨',
    width: 640,
    height: 460,
    mount(container) {
      container.innerHTML = `
        <div style="display:flex;flex-direction:column;height:100%;">
          <div class="toolbar">
            <label style="font-size:12px;">Color <input type="color" id="p-color" value="#a855f7" /></label>
            <label style="font-size:12px;">Size <input type="range" id="p-size" min="2" max="24" value="5" /></label>
            <button class="tool-btn" id="p-clear">Clear</button>
            <button class="tool-btn" id="p-save">Download PNG</button>
          </div>
          <div style="flex:1;background:#0f172a;display:flex;align-items:center;justify-content:center;overflow:hidden;">
            <canvas id="p-canvas" width="580" height="360" style="background:#ffffff;border-radius:6px;cursor:crosshair;"></canvas>
          </div>
        </div>
      `;

      const canvas = container.querySelector('#p-canvas');
      const ctx2d = canvas.getContext('2d');
      const colorEl = container.querySelector('#p-color');
      const sizeEl = container.querySelector('#p-size');
      let drawing = false;

      function pos(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      canvas.onmousedown = (e) => {
        drawing = true;
        const p = pos(e);
        ctx2d.beginPath();
        ctx2d.moveTo(p.x, p.y);
      };
      canvas.onmousemove = (e) => {
        if (!drawing) return;
        const p = pos(e);
        ctx2d.strokeStyle = colorEl.value;
        ctx2d.lineWidth = Number(sizeEl.value);
        ctx2d.lineCap = 'round';
        ctx2d.lineTo(p.x, p.y);
        ctx2d.stroke();
      };
      window.addEventListener('mouseup', () => (drawing = false));

      container.querySelector('#p-clear').onclick = () => ctx2d.clearRect(0, 0, canvas.width, canvas.height);
      container.querySelector('#p-save').onclick = () => {
        const a = document.createElement('a');
        a.download = 'jojo-os-art.png';
        a.href = canvas.toDataURL('image/png');
        a.click();
      };
    }
  });

  // 6. Settings
  OS.registerApp({
    id: 'settings',
    title: 'Settings',
    icon: '⚙️',
    width: 480,
    height: 380,
    mount(container) {
      const themes = [
        ['star-platinum', 'Star Platinum'],
        ['golden-wind', 'Golden Wind'],
        ['stone-ocean', 'Stone Ocean'],
        ['classic-dark', 'Classic Dark']
      ];
      container.innerHTML = `
        <div class="app-pad" style="display:flex;flex-direction:column;gap:16px;">
          <div>
            <h3 style="margin-bottom:8px;">Desktop Theme</h3>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              ${themes
                .map(([key, label]) => `<button class="tool-btn theme-pick" data-key="${key}" data-label="${label}">${label}</button>`)
                .join('')}
            </div>
          </div>
          <div>
            <h3 style="margin-bottom:8px;">Display</h3>
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
              <input type="checkbox" id="crt-toggle" /> Enable Retro CRT Scanlines
            </label>
          </div>
          <div>
            <h3 style="margin-bottom:8px;">Storage</h3>
            <button class="tool-btn" id="reset-vfs-btn" style="border-color:#ef4444;color:#fca5a5;">Reset Virtual Filesystem</button>
          </div>
        </div>
      `;

      const crt = document.getElementById('crt-overlay');
      const crtToggle = container.querySelector('#crt-toggle');
      crtToggle.checked = !crt.classList.contains('hidden');
      crtToggle.onchange = () => crt.classList.toggle('hidden', !crtToggle.checked);

      container.querySelectorAll('.theme-pick').forEach((btn) => {
        btn.onclick = () => OS.setTheme(btn.dataset.key, btn.dataset.label);
      });

      container.querySelector('#reset-vfs-btn').onclick = () => {
        if (confirm('Reset all files in localStorage to defaults?')) {
          VFS.reset();
          alert('Virtual filesystem reset.');
        }
      };
    }
  });

  // 7. About Jojo-OS
  OS.registerApp({
    id: 'about',
    title: 'About Jojo-OS',
    icon: '★',
    width: 440,
    height: 320,
    mount(container) {
      container.innerHTML = `
        <div class="app-pad" style="text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:10px;">
          <div style="font-size:44px;color:var(--accent-2);">★</div>
          <h2>Jojo-OS v2.0</h2>
          <p style="font-size:13px;color:var(--muted);max-width:340px;">
            A pure HTML, CSS &amp; JavaScript browser operating system built and hosted 100% on GitHub.
          </p>
          <p style="font-size:12px;color:var(--accent);">Created for mrcuriousmind3-web</p>
        </div>
      `;
    }
  });
})();
