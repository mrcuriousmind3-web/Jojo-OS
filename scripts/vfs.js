/**
 * Jojo-OS Linux Virtual File System (FHS-compliant, localStorage-backed)
 */
(function () {
  const STORAGE_KEY = 'jojo_os_linux_vfs_v2';
  const now = () => Date.now();

  function dir(children = {}, mode = 'drwxr-xr-x', owner = 'user') {
    return { type: 'dir', mode, owner, mtime: now(), children };
  }

  function file(content = '', mode = '-rw-r--r--', owner = 'user') {
    return { type: 'file', mode, owner, mtime: now(), content: String(content) };
  }

  const DEFAULT_FS = dir({
    bin: dir({
      bash: file('#!/bin/bash\n# StandBash Shell', '-rwxr-xr-x', 'root'),
      ls: file('ELF binary (builtin)', '-rwxr-xr-x', 'root'),
      cat: file('ELF binary (builtin)', '-rwxr-xr-x', 'root'),
      grep: file('ELF binary (builtin)', '-rwxr-xr-x', 'root'),
      curl: file('ELF binary (builtin)', '-rwxr-xr-x', 'root'),
      apt: file('ELF binary (builtin)', '-rwxr-xr-x', 'root')
    }, 'drwxr-xr-x', 'root'),
    etc: dir({
      hostname: file('jojo-linux\n', '-rw-r--r--', 'root'),
      'os-release': file(
        'NAME="Jojo-OS Linux"\nVERSION="2.5 LTS (Stand Kernel)"\nID=jojo\nID_LIKE=debian\nPRETTY_NAME="Jojo-OS 2.5 LTS"\nHOME_URL="https://mrcuriousmind3-web.github.io/Jojo-OS/"\n',
        '-rw-r--r--',
        'root'
      ),
      passwd: file(
        'root:x:0:0:root:/root:/bin/bash\nuser:x:1000:1000:mrcuriousmind3:/home/user:/bin/bash\n',
        '-rw-r--r--',
        'root'
      )
    }, 'drwxr-xr-x', 'root'),
    home: dir({
      user: dir({
        Desktop: dir({
          'README.txt': file(
            'Jojo-OS Linux 2.5 LTS\n\n- Super/Activities: Open App Launcher\n- Drag windows to Left/Right/Top edge to snap\n- Workspaces 1-4 in the top bar\n- Open Terminal for real bash pipes (|), grep, curl, wget, apt, node\n',
            '-rw-r--r--'
          )
        }),
        Documents: dir({
          'welcome.txt': file(
            'Welcome to Jojo-OS Linux!\n\nTry running in Terminal:\n  ls -la /etc\n  cat /etc/os-release | grep PRETTY\n  curl https://api.github.com/users/mrcuriousmind3-web\n  neofetch\n'
          ),
          'notes.md': file('# Linux Notes\n\n- [x] FHS directory tree\n- [x] Pipes, grep, curl, apt\n- [x] Workspaces & window snapping\n')
        }),
        Downloads: dir({}),
        Pictures: dir({}),
        Projects: dir({
          'hello.js': file('console.log("Hello from Jojo-OS Linux!");\n')
        }),
        '.bashrc': file('export USER=user\nexport HOSTNAME=jojo-linux\nexport PATH=/usr/local/bin:/usr/bin:/bin\n')
      })
    }, 'drwxr-xr-x', 'root'),
    proc: dir({
      cpuinfo: file('processor\t: 0\nmodel name\t: Stand-WebCore x86_64 @ 3.80GHz\ncpu cores\t: 4\n', '-r--r--r--', 'root'),
      meminfo: file('MemTotal:        8192000 kB\nMemFree:         5412000 kB\nMemAvailable:    6240000 kB\n', '-r--r--r--', 'root'),
      version: file('Linux version 6.8.0-jojo-web (gcc 13.2.0) #1 SMP PREEMPT_DYNAMIC\n', '-r--r--r--', 'root')
    }, 'dr-xr-xr-x', 'root'),
    tmp: dir({}, 'drwxrwxrwt', 'root'),
    var: dir({
      log: dir({
        'syslog': file('[    0.000000] Linux version 6.8.0-jojo-web\n[    0.142000] systemd[1]: Reached target Graphical Interface.\n', '-rw-r-----', 'root')
      }, 'drwxr-xr-x', 'root')
    }, 'drwxr-xr-x', 'root')
  }, 'drwxr-xr-x', 'root');

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const fresh = clone(DEFAULT_FS);
    save(fresh);
    return fresh;
  }

  function save(tree) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tree));
    } catch (_) {}
  }

  let root = load();

  function normalizePath(path, cwd = '/home/user') {
    if (!path || path === '~') return '/home/user';
    let target = path.startsWith('~/')
      ? '/home/user/' + path.slice(2)
      : path.startsWith('/')
        ? path
        : cwd.replace(/\/+$/, '') + '/' + path;

    const parts = [];
    for (const seg of target.split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') parts.pop();
      else parts.push(seg);
    }
    return '/' + parts.join('/');
  }

  function getNode(path, cwd = '/') {
    const abs = normalizePath(path, cwd);
    if (abs === '/') return { node: root, path: '/', parent: null, name: '/' };
    const parts = abs.slice(1).split('/');
    let curr = root;
    let parent = null;
    for (let i = 0; i < parts.length; i++) {
      if (!curr || curr.type !== 'dir' || !curr.children[parts[i]]) return null;
      parent = curr;
      curr = curr.children[parts[i]];
    }
    return { node: curr, path: abs, parent, name: parts[parts.length - 1] };
  }

  function ls(path = '/', cwd = '/') {
    const res = getNode(path, cwd);
    if (!res || res.node.type !== 'dir') return null;
    return Object.entries(res.node.children)
      .map(([name, item]) => ({
        name,
        type: item.type,
        mode: item.mode || (item.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--'),
        owner: item.owner || 'user',
        size: item.type === 'file' ? (item.content || '').length : Object.keys(item.children).length * 4096,
        mtime: item.mtime || item.created || now()
      }))
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
  }

  function readFile(path, cwd = '/') {
    const res = getNode(path, cwd);
    if (!res || res.node.type !== 'file') return null;
    return res.node.content;
  }

  function writeFile(path, content, cwd = '/', append = false) {
    const abs = normalizePath(path, cwd);
    if (abs === '/') return false;
    const parts = abs.slice(1).split('/');
    const filename = parts.pop();
    const parentPath = '/' + parts.join('/');
    const parentRes = getNode(parentPath, '/');
    if (!parentRes || parentRes.node.type !== 'dir') return false;
    const prev = parentRes.node.children[filename];
    const nextContent = append && prev && prev.type === 'file' ? prev.content + String(content) : String(content);
    parentRes.node.children[filename] = {
      type: 'file',
      mode: prev?.mode || '-rw-r--r--',
      owner: prev?.owner || 'user',
      mtime: now(),
      content: nextContent
    };
    save(root);
    return true;
  }

  function mkdir(path, cwd = '/') {
    const abs = normalizePath(path, cwd);
    if (abs === '/') return false;
    const parts = abs.slice(1).split('/');
    let curr = root;
    for (const part of parts) {
      if (!curr.children[part]) {
        curr.children[part] = dir({}, 'drwxr-xr-x', 'user');
      } else if (curr.children[part].type !== 'dir') {
        return false;
      }
      curr = curr.children[part];
    }
    save(root);
    return true;
  }

  function rm(path, cwd = '/') {
    const res = getNode(path, cwd);
    if (!res || !res.parent) return false;
    delete res.parent.children[res.name];
    save(root);
    return true;
  }

  function chmod(path, mode, cwd = '/') {
    const res = getNode(path, cwd);
    if (!res) return false;
    res.node.mode = mode;
    res.node.mtime = now();
    save(root);
    return true;
  }

  function reset() {
    root = clone(DEFAULT_FS);
    save(root);
  }

  window.JojoVFS = {
    normalizePath,
    getNode,
    ls,
    readFile,
    writeFile,
    mkdir,
    rm,
    chmod,
    reset
  };
})();
