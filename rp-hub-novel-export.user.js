// ==UserScript==
// @name         RP-Hub 小说缓存导出
// @namespace    local-rp-hub-tools
// @version      1.2.1
// @match        https://sta1n156.github.io/RP-Hub/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  const start = () => {
    if (window.top !== window.self || location.origin !== 'https://sta1n156.github.io' || !location.pathname.startsWith('/RP-Hub/')) return;
    const disabledKey = 'rp-hub-novel-exporter-disabled';
    try {
      const url = new URL(location.href);
      const enableFromHash = url.hash === '#rp-hub-enable-novel-export';
      if (enableFromHash || url.searchParams.get('rp-hub-export') === 'enable') {
        localStorage.removeItem(disabledKey);
        url.searchParams.delete('rp-hub-export');
        if (enableFromHash) url.hash = '';
        history.replaceState(history.state, '', url);
      }
      if (localStorage.getItem(disabledKey) === '1') return;
    } catch (_) {}
    if (document.getElementById('rp-hub-novel-exporter-host')) return;
    const host = document.createElement('div');
    host.id = 'rp-hub-novel-exporter-host';
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none';
    document.documentElement.append(host);
    const shadow = host.attachShadow({ mode: 'open' });
    const disable = () => {
      try { localStorage.setItem(disabledKey, '1'); }
      catch (_) { window.alert('只能关闭当前页面的导出入口。要彻底停用，请到 Via 的脚本设置。'); }
      host.remove();
    };
    (function mountExporter(root, compactMode, css, viaScriptSource, disableExporter) {
      const content = [
        '<section class="card">',
        '<div class="top"><div><h1>RP-Hub 小说导出</h1><p class="sub">从本机浏览器缓存读取小说；文件只在本机生成，不会上传。</p></div>',
        compactMode ? '<button class="close" data-action="close" aria-label="关闭导出面板">×</button>' : '',
        '</div>',
        '<p class="status" data-status role="status" aria-live="polite"></p>',
        '<div class="notice" data-origin-notice hidden></div>',
        '<div data-library-controls hidden><div class="script-actions"><button data-action="refresh">刷新缓存</button></div><label for="book-select">选择小说</label><select id="book-select" data-book-select disabled aria-label="选择要导出的小说"></select>',
        '<div class="summary" aria-live="polite"><div class="stat"><b data-book-count>—</b><span>缓存书籍</span></div><div class="stat"><b data-chapter-count>—</b><span>所选章节</span></div><div class="stat"><b data-word-count>—</b><span>正文字符</span></div></div>',
        '<div class="actions"><button class="primary" data-action="prepare-original" disabled>生成 RP-Hub 原始 JSON</button><button data-action="prepare-moyun" disabled>生成 Moyun 导入 JSON</button></div>',
        '<section class="result" data-result hidden><div class="result-head" data-file-name></div><div class="result-actions"><a class="download primary" data-download-link download>点击保存 .json 文件</a><button data-action="share" hidden>分享 / 保存文件</button><button data-action="copy-json">复制 JSON</button></div><textarea class="script-box" data-json-text hidden readonly aria-label="小说 JSON 内容"></textarea></section>',
        '<p class="hint">若 Via 无法下载，可用“分享 / 保存文件”（设备支持时显示），或复制 JSON 后另存为 UTF-8 编码的 .json 文件。</p></div>',
        compactMode ? '<div class="script-actions"><button data-action="disable">停用导出插件</button></div><p class="hint">停用后刷新也不会显示入口。可在安装页点“安装后打开并启用”恢复。彻底删除请到 Via 的脚本设置；停用或删除都不会清除小说。</p>' : '',
        compactMode ? '' : '<section data-install><p>请用原来保存小说的 Via 浏览器安装。脚本只在 RP-Hub 里读取本机小说，不会上传。</p>' +
          '<ol><li>点“安装 / 重装 Via 脚本”，在 Via 确认添加。若没出现安装提示，展开下方“手动安装”。</li><li>在 Via → 设置 → 脚本中确认“RP-Hub 小说缓存导出”已保存并启用。</li><li>回到本页点“安装后打开并启用”。即使之前点过停用，也能恢复右下角的“导出小说”。</li></ol>' +
          '<div class="script-actions"><a class="download primary" href="https://yydcm-129.github.io/rp-hub-novel-export/rp-hub-novel-export-v1.2.1.user.js">安装 / 重装 Via 脚本</a><a class="download" href="https://sta1n156.github.io/RP-Hub/novel/?rp-hub-export=enable#rp-hub-enable-novel-export">安装后打开并启用</a></div>' +
          '<details><summary>手动安装</summary><p class="hint">点“复制脚本”，然后在 Via → 设置 → 脚本里新增脚本，粘贴完整代码并保存。如果 Via 的添加窗口只接受网址，长按上面的安装按钮复制链接，再粘贴网址。</p><div class="script-actions"><button data-action="copy-script">复制脚本</button></div><textarea class="script-box" data-script-text readonly aria-label="Via 用户脚本"></textarea></details>' +
          '<p class="hint">仅停用过？直接点“安装后打开并启用”，不用重装。要彻底删除，请到 Via 的脚本设置中删除此脚本。</p></section>',
        '</section>'
      ].join('');
      root.innerHTML = '<style>' + css + '</style>' + (compactMode ? '<button class="launcher" data-action="open">导出小说</button><div class="overlay" data-overlay hidden><div class="dialog">' + content + '</div></div>' : '<main class="app">' + content + '</main>');

      const status = root.querySelector('[data-status]');
      const select = root.querySelector('[data-book-select]');
      const result = root.querySelector('[data-result]');
      const downloadLink = root.querySelector('[data-download-link]');
      const shareButton = root.querySelector('[data-action="share"]');
      const overlay = root.querySelector('[data-overlay]');
      const libraryControls = root.querySelector('[data-library-controls]');
      const jsonText = root.querySelector('[data-json-text]');
      let library = null;
      let bookFileNames = [];
      let reservedNames = new Set();
      const usedNames = new Set();
      let exportFile = null;
      let exportJson = '';
      let objectUrl = '';
      let loadSequence = 0;

      const setStatus = (message, type) => {
        status.textContent = message;
        status.className = 'status' + (type ? ' ' + type : '');
      };
      const selectedBook = () => library && library.books ? library.books[Number(select.value)] || null : null;
      const bookTitle = book => {
        const title = typeof book?.novel?.title === 'string' ? book.novel.title.trim() : '';
        const shelfTitle = typeof book?.title === 'string' ? book.title.trim() : '';
        return title || (book?.novel && shelfTitle === '新书' ? '' : shelfTitle) || '无题';
      };
      const safeName = title => {
        const name = title.replace(/[<>:"/\\|?*]/g, symbol => String.fromCharCode(symbol.charCodeAt(0) + 0xfee0))
          .replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80).replace(/[\ud800-\udbff]$/, '').replace(/[. ]+$/, '');
        return /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(name) ? '_' + name : name || '无题';
      };
      const nameKey = name => name.normalize('NFC').toLowerCase();
      const uniqueName = (base, unavailable) => {
        let name = base;
        for (let number = 1; unavailable(name); number++) name = base + '(' + number + ')';
        return name;
      };
      const revokeExport = () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = '';
        exportFile = null;
        exportJson = '';
        jsonText.value = '';
        jsonText.hidden = true;
        result.hidden = true;
        downloadLink.removeAttribute('href');
        shareButton.hidden = true;
      };
      const setOriginNotice = message => {
        const notice = root.querySelector('[data-origin-notice]');
        notice.textContent = message;
        notice.hidden = !message;
      };
      const updateSelectedBook = () => {
        revokeExport();
        const book = selectedBook();
        const chapters = Array.isArray(book && book.chapters) ? book.chapters : [];
        const words = chapters.reduce((sum, chapter) => sum + (chapter && typeof chapter.content === 'string' ? chapter.content.length : 0), 0);
        root.querySelector('[data-chapter-count]').textContent = String(chapters.length);
        root.querySelector('[data-word-count]').textContent = words.toLocaleString('zh-CN');
        root.querySelectorAll('[data-action="prepare-original"],[data-action="prepare-moyun"]').forEach(button => { button.disabled = !book; });
      };
      const fillBooks = () => {
        const books = Array.isArray(library && library.books) ? library.books : [];
        const baseNames = books.map(book => safeName(bookTitle(book)));
        const originalNames = new Set(baseNames.map(nameKey));
        reservedNames = new Set();
        bookFileNames = baseNames.map(base => {
          const name = uniqueName(base, candidate => reservedNames.has(nameKey(candidate)) || (candidate !== base && originalNames.has(nameKey(candidate))));
          reservedNames.add(nameKey(name));
          return name;
        });
        select.replaceChildren();
        books.forEach((book, index) => {
          const option = document.createElement('option');
          option.value = String(index);
          const label = baseNames[index] === bookFileNames[index] ? bookTitle(book) : bookFileNames[index];
          option.textContent = label + '（' + (Array.isArray(book && book.chapters) ? book.chapters.length : 0) + ' 章）';
          select.append(option);
        });
        root.querySelector('[data-book-count]').textContent = String(books.length);
        select.disabled = books.length === 0;
        if (books.length) {
          const currentIndex = books.findIndex(book => book && book.id === library.currentBookId);
          select.value = String(currentIndex >= 0 ? currentIndex : 0);
        }
        updateSelectedBook();
      };
      const readLibrary = () => new Promise((resolve, reject) => {
        if (!window.indexedDB) return reject(new Error('当前浏览器环境不支持 IndexedDB'));
        let blockedByMissingDatabase = false;
        let request;
        try { request = indexedDB.open('RPHubDB'); }
        catch (error) { reject(error); return; }
        request.onupgradeneeded = () => {
          blockedByMissingDatabase = true;
          try { request.transaction.abort(); } catch (_) {}
        };
        request.onerror = () => reject(blockedByMissingDatabase ? new Error('当前来源没有 RP-Hub 缓存，请在 RP-Hub 同一来源运行此页') : request.error || new Error('打开 RP-Hub 缓存失败'));
        request.onblocked = () => reject(new Error('数据库正在更新，请关闭另一个 RP-Hub 页面后重试'));
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('store')) {
            db.close();
            reject(new Error('找到数据库，但结构与 RP-Hub 不匹配'));
            return;
          }
          let transaction;
          try { transaction = db.transaction('store', 'readonly'); }
          catch (error) { db.close(); reject(error); return; }
          const get = transaction.objectStore('store').get('rp_hub_novel_library');
          get.onsuccess = () => { const value = get.result; db.close(); resolve(value); };
          get.onerror = () => { const error = get.error; db.close(); reject(error || new Error('读取小说缓存失败')); };
        };
      });
      const refresh = async () => {
        const sequence = ++loadSequence;
        libraryControls.hidden = false;
        revokeExport();
        library = null;
        select.replaceChildren();
        select.disabled = true;
        root.querySelector('[data-book-count]').textContent = '—';
        root.querySelector('[data-chapter-count]').textContent = '—';
        root.querySelector('[data-word-count]').textContent = '—';
        setOriginNotice('');
        setStatus('正在读取 RP-Hub 小说缓存…');
        try {
          const value = await readLibrary();
          if (sequence !== loadSequence) return;
          if (!value || !Array.isArray(value.books) || value.books.length === 0) throw new Error('当前来源没有找到小说书籍，请先在 RP-Hub 打开小说生成页并确认书籍已保存');
          library = value;
          fillBooks();
          setStatus('已读取 ' + value.books.length + ' 本小说。', 'ok');
        } catch (error) {
          if (sequence !== loadSequence) return;
          setStatus(error.message || '读取失败', 'error');
          if (error.name === 'SecurityError' || location.protocol === 'file:') {
            setOriginNotice('浏览器不允许这个页面读取 RP-Hub 网站的缓存。请使用 Via 脚本方案，或在 RP-Hub 同一来源运行本页。');
          }
        }
      };
      const moyunBook = book => ({
        _type: 'moyun_clean_book_export',
        novel: {
          title: bookTitle(book),
          worldView: book && book.novel && typeof book.novel.worldView === 'string' ? book.novel.worldView : ''
        },
        chapters: (Array.isArray(book && book.chapters) ? book.chapters : []).map((chapter, index) => ({
          title: String(chapter && chapter.title || '第' + (index + 1) + '章'),
          content: chapter && typeof chapter.content === 'string' ? chapter.content : ''
        }))
      });
      const prepareExport = type => {
        const book = selectedBook();
        if (!book) { setStatus('请先选择一本小说。', 'error'); return; }
        try {
          revokeExport();
          const isMoyun = type === 'moyun';
          const payload = isMoyun ? moyunBook(book) : book;
          const index = Number(select.value);
          const preferredName = bookFileNames[index];
          const name = usedNames.has(nameKey(preferredName))
            ? uniqueName(safeName(bookTitle(book)), candidate => reservedNames.has(nameKey(candidate)) || usedNames.has(nameKey(candidate)))
            : preferredName;
          const filename = name + '.json';
          exportJson = JSON.stringify(payload, null, 2);
          const blob = new Blob([exportJson], { type: 'application/json;charset=utf-8' });
          exportFile = typeof File === 'function' ? new File([blob], filename, { type: 'application/json;charset=utf-8' }) : null;
          objectUrl = URL.createObjectURL(exportFile || blob);
          downloadLink.download = filename;
          downloadLink.href = objectUrl;
          root.querySelector('[data-file-name]').textContent = filename + ' · ' + (blob.size / 1024).toFixed(1) + ' KB';
          result.hidden = false;
          let canShare = false;
          try { canShare = !!exportFile && typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [exportFile] }); } catch (_) {}
          shareButton.hidden = !canShare;
          setStatus('文件已准备好，点击“点击保存 .json 文件”开始下载。', 'ok');
        } catch (error) {
          setStatus('生成文件失败：' + (error.message || '数据过大或浏览器内存不足'), 'error');
        }
      };

      const markUsed = filename => usedNames.add(nameKey(filename.slice(0, -'.json'.length)));
      downloadLink.addEventListener('click', () => markUsed(downloadLink.download));
      root.addEventListener('change', event => {
        if (event.target === select) updateSelectedBook();
      });
      root.addEventListener('click', async event => {
        const target = event.target;
        const button = target && target.closest ? target.closest('[data-action]') : null;
        if (!button) return;
        const action = button.dataset.action;
        if (action === 'open') {
          overlay.hidden = false;
          refresh();
        } else if (action === 'close') {
          overlay.hidden = true;
        } else if (action === 'disable') {
          ++loadSequence;
          revokeExport();
          library = null;
          disableExporter();
        } else if (action === 'refresh') {
          refresh();
        } else if (action === 'prepare-original') {
          prepareExport('original');
        } else if (action === 'prepare-moyun') {
          prepareExport('moyun');
        } else if (action === 'share') {
          if (!exportFile) return;
          const file = exportFile;
          try {
            await navigator.share({ title: file.name, files: [file] });
            markUsed(file.name);
            setStatus('已交给系统分享面板。', 'ok');
          } catch (error) { if (error.name !== 'AbortError') setStatus('分享失败：' + (error.message || '请改用下载按钮'), 'error'); }
        } else if (action === 'copy-script' || action === 'copy-json') {
          const isJson = action === 'copy-json';
          const textarea = isJson ? jsonText : root.querySelector('[data-script-text]');
          const value = isJson ? exportJson : viaScriptSource;
          try { await navigator.clipboard.writeText(value); setStatus(isJson ? 'JSON 已复制。' : 'Via 脚本已复制。', 'ok'); }
          catch (_) {
            textarea.hidden = false;
            textarea.value = value;
            textarea.focus();
            textarea.select();
            setStatus('请长按文本框选择并复制。');
          }
        }
      });

      if (!compactMode) {
        root.querySelector('[data-script-text]').value = viaScriptSource;
        if (location.origin === 'https://sta1n156.github.io') refresh();
        else setOriginNotice('这个页面用来安装脚本，不能直接读取原站缓存。安装后请回原站导出。');
      }
    })(shadow, true, "\n    * { box-sizing: border-box; }\n    body { margin: 0; min-height: 100vh; background: #f5f6f8; color: #20242b; font: 15px/1.55 system-ui, -apple-system, \"Segoe UI\", sans-serif; }\n    #exporter-root { width: min(100%, 820px); margin: 0 auto; padding: 24px 16px; }\n    *{box-sizing:border-box} [hidden]{display:none!important}\n    .app{font:14px/1.55 system-ui,-apple-system,\"Segoe UI\",sans-serif;color:#20242b}\n    .card{background:#fff;border:1px solid #e4e7eb;border-radius:16px;padding:20px;box-shadow:0 8px 28px #1720330b}\n    .top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:18px}\n    h1{margin:0;font-size:22px;line-height:1.25}.sub{margin:7px 0 0;color:#69717d;font-size:13px}\n    .status{min-height:22px;margin:12px 0;color:#526071;font-size:13px}.status.error{color:#b42318}.status.ok{color:#16794b}\n    .notice{padding:12px 14px;margin:12px 0;border:1px solid #f0d39a;border-radius:12px;background:#fff8e8;color:#6f5015;font-size:13px}\n    label{display:block;margin:18px 0 6px;font-weight:650}\n    select{width:100%;min-height:46px;padding:10px 12px;border:1px solid #ccd2da;border-radius:10px;background:#fff;color:inherit;font:inherit}\n    .summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:14px 0}\n    .stat{padding:11px 12px;border-radius:11px;background:#f3f5f7}.stat b{display:block;font-size:16px}.stat span{color:#6b7280;font-size:12px}\n    .actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:16px}\n    button,.download{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 14px;border:1px solid #d7dce2;border-radius:10px;background:#fff;color:#20242b;font:inherit;font-weight:650;text-decoration:none;cursor:pointer}\n    button.primary,.download.primary{border-color:#27364a;background:#27364a;color:#fff}\n    button:disabled{opacity:.5;cursor:not-allowed}\n    .result{margin-top:14px;padding:14px;border:1px solid #dce4ed;border-radius:12px;background:#f8fafc}\n    .result-head{font-weight:650;overflow-wrap:anywhere;margin-bottom:10px}\n    .result-actions{display:flex;flex-wrap:wrap;gap:8px}\n    .hint{margin:14px 0 0;color:#69717d;font-size:12px}\n    details{margin-top:20px;border-top:1px solid #e6e9ed;padding-top:15px}\n    summary{cursor:pointer;font-weight:650}\n    .script-box{width:100%;margin-top:10px;min-height:150px;padding:10px;border:1px solid #ccd2da;border-radius:10px;background:#fbfcfd;color:#333;font:12px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace}\n    .script-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px}\n    .close{width:40px;min-width:40px;padding:0;font-size:22px}\n    .launcher{position:fixed;right:16px;bottom:16px;min-height:46px;padding:0 16px;border:0;border-radius:999px;background:#27364a;color:white;font:600 14px system-ui;box-shadow:0 4px 18px #0004;cursor:pointer;pointer-events:auto}\n    .overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:12px;background:#11182788;pointer-events:auto}\n    .dialog{width:min(560px,100%);max-height:92vh;overflow:auto}\n    .dialog .card{padding:16px}\n    @media(max-width:520px){.card{padding:16px}.summary{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.stat{padding:9px 8px}.stat b{font-size:14px}.actions{grid-template-columns:1fr}.top{align-items:center}h1{font-size:20px}}\n  ", "", disable);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
