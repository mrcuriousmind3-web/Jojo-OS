/**
 * Jojo-OS Linux Built-in Applications
 * - Full POSIX-like Bash Shell (pipes |, &&, ;, >, >>, grep, curl, wget, apt, node, ps, kill, ls -la)
 * - Nautilus-style File Manager with sidebar & permissions
 * - Gedit / Code Editor with Run JS
 * - Calculator, Canvas Studio, Settings, About
 */
(function () {
  const OS = window.JojoOS;
  const VFS = window.JojoVFS;
  const bootTime = Date.now();

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 1. Real Bash Terminal
  OS.registerApp({
    id: 'terminal',
    title: 'Terminal (bash)',
    icon: '💻',
    width: 720,
    height: 450,
    mount(container) {
      let cwd = '/home/user';
      const history = [];
      let histIdx = 0;
      const env = {
        USER: 'user',
        HOME: '/home/user',
        HOSTNAME: 'jojo-linux',
        SHELL: '/bin/bash',
        PATH: '/usr/local/bin:/usr/bin:/bin',
        TERM: 'xterm-256color'
      };

      container.innerHTML = `<div class="terminal-wrap"></div>`;
      const wrap = container.querySelector('.terminal-wrap');

      function print(text, color) {
        if (!text && text !== '') return;
        const line = document.createElement('div');
        line.className = 'terminal-line';
        if (color) line.style.color = color;
        line.textContent = text;
        wrap.appendChild(line);
        wrap.scrollTop = wrap.scrollHeight;
      }

      const BUILTINS = [
        'help', 'ls', 'cd', 'pwd', 'cat', 'head', 'tail', 'wc', 'grep', 'find', 'sort', 'uniq',
        'echo', 'touch', 'mkdir', 'rm', 'cp', 'mv', 'chmod', 'whoami', 'id', 'hostname', 'uname',
        'date', 'uptime', 'free', 'df', 'ps', 'kill', 'env', 'export', 'history', 'curl', 'wget',
        'node', 'apt', 'neofetch', 'open', 'theme', 'clear', 'ora', 'nigerundayo', 'tbc'
      ];

      function promptRow() {
        const shortCwd = cwd === '/home/user' ? '~' : cwd.replace(/^\/home\/user\//, '~/');
        const row = document.createElement('div');
        row.className = 'terminal-input-row';
        row.innerHTML = `<span class="terminal-prompt">user@jojo-linux:${shortCwd}$</span><input class="terminal-input" type="text" autocomplete="off" spellcheck="false" />`;
        wrap.appendChild(row);
        const input = row.querySelector('input');
        input.focus();

        input.addEventListener('keydown', async (e) => {
          if (e.key === 'Enter') {
            const cmdLine = input.value;
            input.disabled = true;
            if (cmdLine.trim()) {
              history.push(cmdLine);
              histIdx = history.length;
            }
            await executeLine(cmdLine);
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
          } else if (e.key === 'Tab') {
            e.preventDefault();
            const val = input.value;
            const parts = val.split(/\s+/);
            const last = parts[parts.length - 1] || '';
            if (parts.length === 1) {
              const match = BUILTINS.find((c) => c.startsWith(last));
              if (match) input.value = match + ' ';
            } else {
              const items = VFS.ls('.', cwd) || [];
              const match = items.find((i) => i.name.startsWith(last));
              if (match) {
                parts[parts.length - 1] = match.name + (match.type === 'dir' ? '/' : '');
                input.value = parts.join(' ');
              }
            }
          }
        });
        wrap.scrollTop = wrap.scrollHeight;
      }

      function expandVars(str) {
        return str.replace(/\$([A-Z_][A-Z0-9_]*)/g, (_, name) => (name === 'PWD' ? cwd : env[name] ?? ''));
      }

      async function executeLine(raw) {
        const trimmed = raw.trim();
        if (!trimmed) return;
        const segments = trimmed.split(/\s*(?:&&|;)\s*/);
        for (const seg of segments) {
          if (!seg) continue;
          await executePipeline(seg);
        }
      }

      async function executePipeline(segment) {
        let append = false;
        let redirFile = null;
        let cmdStr = segment;

        const appendMatch = segment.match(/^(.*?)\s*>>\s*(\S+)$/);
        const writeMatch = !appendMatch && segment.match(/^(.*?)\s*>\s*(\S+)$/);
        if (appendMatch) {
          cmdStr = appendMatch[1];
          redirFile = appendMatch[2];
          append = true;
        } else if (writeMatch) {
          cmdStr = writeMatch[1];
          redirFile = writeMatch[2];
        }

        const stages = cmdStr.split(/\s*\|\s*/);
        let stdin = '';
        for (const stage of stages) {
          stdin = await runSingle(expandVars(stage.trim()), stdin);
        }

        if (redirFile) {
          VFS.writeFile(redirFile, stdin + (stdin.endsWith('\n') ? '' : '\n'), cwd, append);
        } else if (stdin) {
          print(stdin);
        }
      }

      async function runSingle(stage, stdin) {
        const parts = stage.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
        const cmd = (parts[0] || '').toLowerCase();
        const args = parts.slice(1).map((a) => a.replace(/^['"]|['"]$/g, ''));
        const flags = new Set(args.filter((a) => a.startsWith('-')).join('').replace(/-/g, '').split(''));
        const pos = args.filter((a) => !a.startsWith('-'));

        switch (cmd) {
          case 'clear':
            wrap.innerHTML = '';
            return '';
          case 'help':
            return [
              'Jojo-OS GNU/Linux Bash Shell — Supported features:',
              '  Pipes (|), Chaining (&&, ;), Redirection (>, >>), $ENV vars, Tab completion',
              '  Files:   ls [-la], cd, pwd, cat, head, tail, wc, grep, find, sort, uniq, cp, mv, rm, mkdir, touch, chmod',
              '  System:  uname [-a], hostname, whoami, id, uptime, free, df, ps, kill, env, export, history, clear',
              '  Network: curl <url>, wget <url>, apt update, apt install <app>',
              '  Dev/OS:  node -e "<js>", open <app>, theme <name>, neofetch, tbc, ora, nigerundayo'
            ].join('\n');
          case 'pwd':
            return cwd;
          case 'whoami':
            return env.USER;
          case 'id':
            return 'uid=1000(user) gid=1000(user) groups=1000(user),27(sudo)';
          case 'hostname':
            return env.HOSTNAME;
          case 'uname':
            return flags.has('a')
              ? 'Linux jojo-linux 6.8.0-jojo-web #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux'
              : 'Linux';
          case 'date':
            return new Date().toString();
          case 'uptime': {
            const mins = Math.floor((Date.now() - bootTime) / 60000);
            return ` ${new Date().toTimeString().slice(0, 8)} up ${mins} min,  1 user,  load average: 0.14, 0.12, 0.08`;
          }
          case 'free':
            return '               total        used        free      shared  buff/cache   available\nMem:           7.8Gi       2.4Gi       5.1Gi       120Mi       340Mi       5.4Gi\nSwap:          2.0Gi          0B       2.0Gi';
          case 'df':
            return 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/vfs0        64G  1.2G   62G   2% /\ntmpfs           3.9G  4.0M  3.9G   1% /tmp';
          case 'env':
            return Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\n');
          case 'export': {
            const eq = (pos[0] || '').indexOf('=');
            if (eq > 0) env[pos[0].slice(0, eq)] = pos[0].slice(eq + 1);
            return '';
          }
          case 'history':
            return history.map((h, i) => `  ${i + 1}  ${h}`).join('\n');
          case 'ps': {
            const wins = OS.listWindows ? OS.listWindows() : [];
            const rows = ['  PID TTY          TIME CMD', '    1 ?        00:00:01 systemd', '   42 pts/0    00:00:00 bash'];
            wins.forEach((w, i) => rows.push(`  ${100 + i} pts/0    00:00:00 ${w.title} (${w.id})`));
            return rows.join('\n');
          }
          case 'kill': {
            if (!pos[0]) return 'Usage: kill <win-id>';
            if (OS.closeWindow) OS.closeWindow(pos[0]);
            return '';
          }
          case 'ls': {
            const target = pos[0] || '.';
            const list = VFS.ls(target, cwd);
            if (!list) return `ls: cannot access '${target}': No such file or directory`;
            const filtered = flags.has('a') ? list : list.filter((i) => !i.name.startsWith('.'));
            if (flags.has('l')) {
              return filtered
                .map((i) => `${i.mode} 1 ${i.owner.padEnd(5)} ${String(i.size).padStart(6)} ${new Date(i.mtime).toTimeString().slice(0, 5)} ${i.name}${i.type === 'dir' ? '/' : ''}`)
                .join('\n');
            }
            return filtered.map((i) => (i.type === 'dir' ? `${i.name}/` : i.name)).join('  ');
          }
          case 'cd': {
            const target = pos[0] || '/home/user';
            const res = VFS.getNode(target, cwd);
            if (!res || res.node.type !== 'dir') return `bash: cd: ${target}: No such file or directory`;
            cwd = res.path;
            return '';
          }
          case 'cat': {
            if (!pos[0]) return stdin;
            const c = VFS.readFile(pos[0], cwd);
            return c === null ? `cat: ${pos[0]}: No such file` : c;
          }
          case 'head': {
            const text = pos[0] ? VFS.readFile(pos[0], cwd) || '' : stdin;
            return text.split('\n').slice(0, 10).join('\n');
          }
          case 'tail': {
            const text = pos[0] ? VFS.readFile(pos[0], cwd) || '' : stdin;
            return text.split('\n').slice(-10).join('\n');
          }
          case 'wc': {
            const text = pos[0] ? VFS.readFile(pos[0], cwd) || '' : stdin;
            const lines = text ? text.split('\n').length : 0;
            const words = text.trim() ? text.trim().split(/\s+/).length : 0;
            return `  ${lines}  ${words} ${text.length}`;
          }
          case 'grep': {
            const pat = pos[0];
            if (!pat) return 'Usage: grep <pattern> [file]';
            const text = pos[1] ? VFS.readFile(pos[1], cwd) || '' : stdin;
            const re = new RegExp(pat, flags.has('i') ? 'i' : '');
            return text.split('\n').filter((l) => re.test(l)).join('\n');
          }
          case 'sort':
            return (pos[0] ? VFS.readFile(pos[0], cwd) || '' : stdin).split('\n').sort().join('\n');
          case 'uniq':
            return [...new Set((pos[0] ? VFS.readFile(pos[0], cwd) || '' : stdin).split('\n'))].join('\n');
          case 'find': {
            const start = pos[0] || '.';
            const out = [];
            function walk(p) {
              const items = VFS.ls(p, cwd) || [];
              items.forEach((it) => {
                const full = VFS.normalizePath(p + '/' + it.name, cwd);
                out.push(full);
                if (it.type === 'dir') walk(full);
              });
            }
            walk(start);
            return out.join('\n');
          }
          case 'echo':
            return pos.join(' ');
          case 'touch':
            if (pos[0]) VFS.writeFile(pos[0], '', cwd);
            return '';
          case 'mkdir':
            if (pos[0]) VFS.mkdir(pos[0], cwd);
            return '';
          case 'rm':
            if (pos[0]) VFS.rm(pos[0], cwd);
            return '';
          case 'cp': {
            if (pos.length < 2) return 'Usage: cp <src> <dst>';
            const content = VFS.readFile(pos[0], cwd);
            if (content === null) return `cp: cannot stat '${pos[0]}': No such file`;
            VFS.writeFile(pos[1], content, cwd);
            return '';
          }
          case 'mv': {
            if (pos.length < 2) return 'Usage: mv <src> <dst>';
            const content = VFS.readFile(pos[0], cwd);
            if (content === null) return `mv: cannot stat '${pos[0]}': No such file`;
            VFS.writeFile(pos[1], content, cwd);
            VFS.rm(pos[0], cwd);
            return '';
          }
          case 'chmod':
            if (pos.length >= 2) VFS.chmod(pos[1], pos[0], cwd);
            return '';
          case 'curl': {
            if (!pos[0]) return 'Usage: curl <url>';
            try {
              const res = await fetch(pos[0]);
              return await res.text();
            } catch (err) {
              return `curl: (6) Could not fetch ${pos[0]}: ${err.message}`;
            }
          }
          case 'wget': {
            if (!pos[0]) return 'Usage: wget <url>';
            try {
              const res = await fetch(pos[0]);
              const txt = await res.text();
              const fname = pos[0].split('/').pop() || 'index.html';
              VFS.writeFile(fname, txt, cwd);
              return `Saved '${fname}' (${txt.length} bytes)`;
            } catch (err) {
              return `wget: failed: ${err.message}`;
            }
          }
          case 'node': {
            const code = pos.join(' ');
            if (!code) return 'Usage: node -e "console.log(1+1)"';
            const logs = [];
            try {
              const fn = new Function('console', code);
              const res = fn({ log: (...a) => logs.push(a.join(' ')) });
              if (res !== undefined) logs.push(String(res));
              return logs.join('\n');
            } catch (e) {
              return `Uncaught ${e.message}`;
            }
          }
          case 'apt': {
            if (pos[0] === 'update') return 'Hit:1 https://mrcuriousmind3-web.github.io/Jojo-OS/registry.json\nReading package lists... Done';
            if (pos[0] === 'install' && pos[1]) {
              try {
                const r = await fetch('./registry.json');
                const reg = await r.json();
                const found = (reg.apps || []).find((a) => a.id.includes(pos[1]) || a.title.toLowerCase().includes(pos[1].toLowerCase()));
                if (!found) return `E: Unable to locate package ${pos[1]}`;
                window.JojoStore.installApp(found);
                return `Unpacking ${found.id} (${found.version})...\nSetting up ${found.title} ... Done!`;
              } catch (e) {
                return `E: apt error: ${e.message}`;
              }
            }
            return 'Usage: apt update | apt install <package>';
          }
          case 'neofetch':
            return [
              '        .-/+oossssoo+/-.               user@jojo-linux',
              '    `:+ssssssssssssssssss+:`           ---------------',
              '  -+ssssssssssssssssssyyssss+-         OS: Jojo-OS 2.5 LTS x86_64',
              ' .ossssssssssssssssssdMMMNysssso.      Kernel: 6.8.0-jojo-web',
              '/ssssssssssshdmmNNmmyNMMMMhssssss/     Shell: bash 5.2 (StandBash)',
              '+ssssssssshmydMMMMMMMNddddyssssssss+   WM: GNOME-Web / Workspaces',
              '/sssssssshNMMMyhhyyyyhmNMMMNhssssss/   Host: GitHub Pages',
              '.ssssssssdMMMNhsssssssssshNMMMdssss.   Packages: ' + (window.JojoStore ? window.JojoStore.loadInstalledApps().length : 0) + ' (apt)',
              ' +sssshhhyNMMNysssssssssssyNMMMysss+   Controller: ' + (window.JojoInput && window.JojoInput.readState().connected ? 'DuckyPad' : 'Keyboard'),
              '  `-+ssssssssssssssssssssssssss+-`'
            ].join('\n');
          case 'open':
            if (pos[0]) OS.openApp(pos[0].toLowerCase());
            return '';
          case 'theme':
            if (pos[0]) OS.setTheme(pos[0], pos[0]);
            return '';
          case 'ora':
            return 'ORA ORA ORA ORA ORA ORA!!';
          case 'nigerundayo':
            return 'NIGERUNDAYOOO!! SMOKEY!!';
          case 'tbc':
            if (window.JojoObscure) window.JojoObscure.triggerToBeContinued();
            return '';
          default:
            return `bash: ${cmd}: command not found`;
        }
      }

      wrap.addEventListener('click', () => {
        const inputs = wrap.querySelectorAll('.terminal-input:not(:disabled)');
        if (inputs.length) inputs[inputs.length - 1].focus();
      });

      print('Jojo-OS Linux 2.5 LTS (GNU/Linux 6.8.0-jojo-web x86_64)', '#22c55e');
      print("Type 'help' for POSIX commands (pipes, grep, curl, wget, apt, node) or 'neofetch'.\n", '#94a3b8');
      promptRow();
    }
  });

  // 2. Nautilus-style File Manager
  OS.registerApp({
    id: 'files',
    title: 'Files',
    icon: '📁',
    width: 720,
    height: 460,
    mount(container) {
      let cwd = '/home/user';
      const places = [
        ['Home', '/home/user'],
        ['Desktop', '/home/user/Desktop'],
        ['Documents', '/home/user/Documents'],
        ['Downloads', '/home/user/Downloads'],
        ['Projects', '/home/user/Projects'],
        ['/ (Root)', '/'],
        ['/etc', '/etc'],
        ['/proc', '/proc']
      ];

      function render() {
        const items = VFS.ls(cwd, '/') || [];
        container.innerHTML = `
          <div style="display:flex;height:100%;">
            <div style="width:155px;background:rgba(0,0,0,0.28);border-right:1px solid rgba(255,255,255,0.08);padding:10px 8px;display:flex;flex-direction:column;gap:4px;">
              <div style="font-size:10px;text-transform:uppercase;color:var(--muted);padding:4px 8px;">Locations</div>
              ${places
                .map(
                  ([label, path]) => `
                  <button class="tool-btn side-loc" data-path="${path}" style="text-align:left;border:none;background:${
                    cwd === path ? 'var(--accent)' : 'transparent'
                  };">${label}</button>
                `
                )
                .join('')}
            </div>
            <div style="flex:1;display:flex;flex-direction:column;">
              <div class="toolbar">
                <button class="tool-btn" id="up-btn">Up</button>
                <span style="font-size:12px;color:var(--text);flex:1;font-family:monospace;">${escHtml(cwd)}</span>
                <button class="tool-btn" id="new-file-btn">+ File</button>
                <button class="tool-btn" id="new-dir-btn">+ Folder</button>
              </div>
              <div style="flex:1;overflow:auto;padding:8px;">
                <table style="width:100%;border-collapse:collapse;font-size:12px;">
                  <thead>
                    <tr style="color:var(--muted);text-align:left;border-bottom:1px solid rgba(255,255,255,0.08);">
                      <th style="padding:6px;">Name</th>
                      <th style="padding:6px;">Permissions</th>
                      <th style="padding:6px;">Size</th>
                      <th style="padding:6px;">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${items
                      .map(
                        (item) => `
                        <tr class="file-row" data-name="${escHtml(item.name)}" data-type="${item.type}" style="cursor:pointer;border-bottom:1px solid rgba(255,255,255,0.04);">
                          <td style="padding:7px 6px;">${item.type === 'dir' ? '📁' : '📄'} ${escHtml(item.name)}</td>
                          <td style="padding:7px 6px;font-family:monospace;color:var(--muted);">${item.mode}</td>
                          <td style="padding:7px 6px;color:var(--muted);">${item.size} B</td>
                          <td style="padding:7px 6px;"><button class="tool-btn del-item" data-del="${escHtml(item.name)}" style="padding:2px 6px;">Delete</button></td>
                        </tr>
                      `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;

        container.querySelectorAll('.side-loc').forEach((b) => {
          b.onclick = () => {
            cwd = b.dataset.path;
            render();
          };
        });
        container.querySelector('#up-btn').onclick = () => {
          cwd = VFS.normalizePath('..', cwd);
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
            if (confirm(`Delete ${btn.dataset.del}?`)) {
              VFS.rm(btn.dataset.del, cwd);
              render();
            }
          };
        });
        container.querySelectorAll('.file-row').forEach((row) => {
          row.ondblclick = () => {
            if (row.dataset.type === 'dir') {
              cwd = VFS.normalizePath(row.dataset.name, cwd);
              render();
            } else {
              OS.openApp('notepad', { path: VFS.normalizePath(row.dataset.name, cwd) });
            }
          };
        });
      }

      render();
    }
  });

  // 3. Text / Code Editor (Gedit)
  OS.registerApp({
    id: 'notepad',
    title: 'Text Editor',
    icon: '📝',
    width: 640,
    height: 450,
    mount(container, ctx) {
      let currentPath = ctx.launchArgs.path || '/home/user/Documents/welcome.txt';
      const initial = VFS.readFile(currentPath, '/') ?? '';

      container.innerHTML = `
        <div style="display:flex;flex-direction:column;height:100%;">
          <div class="toolbar">
            <button class="tool-btn" id="np-open">Open</button>
            <button class="tool-btn" id="np-save">Save</button>
            <button class="tool-btn" id="np-run">Run JS</button>
            <span id="np-path" style="font-size:12px;color:var(--muted);flex:1;">${escHtml(currentPath)}</span>
            <span id="np-status" style="font-size:11px;color:var(--accent-2);"></span>
          </div>
          <textarea id="np-editor" style="flex:1;width:100%;background:#0b0e14;color:#e2e8f0;border:none;padding:14px;font-family:'Cascadia Code',Consolas,monospace;font-size:13px;resize:none;outline:none;line-height:1.5;"></textarea>
        </div>
      `;

      const editor = container.querySelector('#np-editor');
      const status = container.querySelector('#np-status');
      const pathEl = container.querySelector('#np-path');
      editor.value = initial;
      ctx.setTitle(`Editor - ${currentPath.split('/').pop()}`);

      editor.oninput = () => (status.textContent = 'Modified');
      container.querySelector('#np-save').onclick = () => {
        if (VFS.writeFile(currentPath, editor.value, '/')) {
          status.textContent = 'Saved';
          setTimeout(() => (status.textContent = ''), 1500);
        }
      };
      container.querySelector('#np-run').onclick = () => {
        try {
          const out = [];
          new Function('console', editor.value)({ log: (...a) => out.push(a.join(' ')) });
          alert(out.length ? out.join('\n') : 'Executed with no console output.');
        } catch (e) {
          alert('Error: ' + e.message);
        }
      };
      container.querySelector('#np-open').onclick = () => {
        const p = prompt('Enter path:', currentPath);
        if (!p) return;
        const c = VFS.readFile(p, '/');
        if (c === null) return alert('Not found: ' + p);
        currentPath = p;
        pathEl.textContent = p;
        editor.value = c;
        ctx.setTitle(`Editor - ${p.split('/').pop()}`);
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
      ['C', '(', ')', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '='].forEach((k) => {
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

  // 5. Canvas Studio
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
      const pos = (e) => {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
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
              ${themes.map(([key, label]) => `<button class="tool-btn theme-pick" data-key="${key}" data-label="${label}">${label}</button>`).join('')}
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

  // 7. About
  OS.registerApp({
    id: 'about',
    title: 'About System',
    icon: 'ℹ️',
    width: 440,
    height: 300,
    mount(container) {
      container.innerHTML = `
        <div class="app-pad" style="text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:10px;">
          <h2>Jojo-OS Linux 2.5 LTS</h2>
          <p style="font-size:13px;color:var(--muted);max-width:340px;">
            GNU/Linux-style browser desktop with FHS filesystem, Bash pipes, workspaces, window snapping, App Store, MiniCraft, JoJo Stand Fighter, and DuckyPad support.
          </p>
          <p style="font-size:12px;color:var(--accent);">Hosted 100% on GitHub Pages</p>
        </div>
      `;
    }
  });
})();
