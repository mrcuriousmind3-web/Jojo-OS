/**
 * Jojo-OS Virtual File System (VFS)
 * Persisted in localStorage so files survive reloads without any backend.
 */
(function () {
  const STORAGE_KEY = 'jojo_os_vfs_v1';

  const DEFAULT_FS = {
    type: 'dir',
    created: Date.now(),
    children: {
      home: {
        type: 'dir',
        created: Date.now(),
        children: {
          user: {
            type: 'dir',
            created: Date.now(),
            children: {
              Documents: {
                type: 'dir',
                created: Date.now(),
                children: {
                  'welcome.txt': {
                    type: 'file',
                    created: Date.now(),
                    content:
                      'Welcome to Jojo-OS!\n\n' +
                      'This is a 100% browser-based operating system hosted on GitHub.\n' +
                      '- Open StandShell (Terminal) and type `help` or `neofetch`.\n' +
                      '- Open Files to browse, create, and edit files.\n' +
                      '- Open Settings to switch themes (Star Platinum, Golden Wind, Stone Ocean, Classic).\n\n' +
                      'NIGERUNDAYOOO!!'
                  },
                  'notes.md': {
                    type: 'file',
                    created: Date.now(),
                    content:
                      '# Stand Notes\n\n' +
                      '- [x] Boot kernel\n' +
                      '- [x] Virtual File System in localStorage\n' +
                      '- [ ] Conquer the browser'
                  }
                }
              },
              Projects: {
                type: 'dir',
                created: Date.now(),
                children: {
                  'hello.js': {
                    type: 'file',
                    created: Date.now(),
                    content: 'console.log("ORA ORA ORA from Jojo-OS!");\n'
                  }
                }
              },
              Pictures: {
                type: 'dir',
                created: Date.now(),
                children: {}
              }
            }
          }
        }
      },
      etc: {
        type: 'dir',
        created: Date.now(),
        children: {
          'os-release': {
            type: 'file',
            created: Date.now(),
            content: 'NAME="Jojo-OS"\nVERSION="2.0"\nKERNEL="Stand-WebKernel"\nHOST="GitHub Pages"\n'
          }
        }
      }
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {
      // Fallback to default FS
    }
    const fresh = clone(DEFAULT_FS);
    save(fresh);
    return fresh;
  }

  function save(tree) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tree));
    } catch (_) {
      // Ignore storage quota errors
    }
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
      if (seg === '..') {
        parts.pop();
      } else {
        parts.push(seg);
      }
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
      if (!curr || curr.type !== 'dir' || !curr.children[parts[i]]) {
        return null;
      }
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
        size: item.type === 'file' ? (item.content || '').length : Object.keys(item.children).length,
        created: item.created
      }))
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
  }

  function readFile(path, cwd = '/') {
    const res = getNode(path, cwd);
    if (!res || res.node.type !== 'file') return null;
    return res.node.content;
  }

  function writeFile(path, content, cwd = '/') {
    const abs = normalizePath(path, cwd);
    if (abs === '/') return false;
    const parts = abs.slice(1).split('/');
    const filename = parts.pop();
    const parentPath = '/' + parts.join('/');
    const parentRes = getNode(parentPath, '/');
    if (!parentRes || parentRes.node.type !== 'dir') return false;
    parentRes.node.children[filename] = {
      type: 'file',
      created: parentRes.node.children[filename]?.created || Date.now(),
      content: String(content)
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
        curr.children[part] = { type: 'dir', created: Date.now(), children: {} };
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
    reset
  };
})();
