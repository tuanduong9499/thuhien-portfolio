/* Chế độ chỉnh sửa: sửa chữ và ảnh ngay trên trang, rồi ghi vào content.js và assets/images. */
(function () {
  'use strict';

  const App = window.App;
  const LANG_LABEL = { vi: 'Tiếng Việt', en: 'English', ru: 'Русский' };
  const MAX_SIDE = 1800;
  const MAX_SIDE_BACKGROUND = 3000;   // ảnh nền trải hết màn hình nên cần lớn hơn
  const t3 = (vi, en, ru) => ({ vi, en, ru });

  // Nội dung ban đầu khi bấm nút thêm
  const NEW = {
    text: () => t3('Nội dung mới', 'New text', 'Новый текст'),
    chapter: () => ({ place: t3('Nơi mới', 'New place', 'Новое место'), period: t3('Năm', 'Year', 'Год'), entries: [NEW.entry()] }),
    entry: () => ({ title: t3('Tên trường hoặc công ty', 'School or company', 'Учёба или работа'), meta: t3('Vai trò, thời gian', 'Role, dates', 'Должность, даты'), type: 'work', points: [] }),
    award: () => ({ title: t3('Thành tích mới', 'New achievement', 'Новое достижение'), text: NEW.text() }),
    language: () => ({ name: 'Ngôn ngữ', level: t3('Trình độ', 'Level', 'Уровень') })
  };
  const newCaption = () => t3('Chú thích ảnh', 'Photo caption', 'Подпись к фото');
  const ADD_LABEL = {
    text: 'Thêm dòng', chapter: 'Thêm chặng', entry: 'Thêm trường hoặc công ty',
    award: 'Thêm thành tích', language: 'Thêm ngôn ngữ', photo: 'Thêm ảnh'
  };

  const newFiles = new Map();   // đường dẫn ảnh -> Blob chưa lưu
  const stale = new Map();      // đối tượng {vi,en,ru} -> các ngôn ngữ chưa cập nhật theo
  let dirty = false;

  function el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }
  const button = (label, onclick, props) => el('button', { type: 'button', textContent: label, onclick, ...props });

  function parentOf(path) {
    const at = path.lastIndexOf('.');
    return [App.get(path.slice(0, at)), path.slice(at + 1)];
  }

  /* ---------- Thanh công cụ ---------- */

  const status = el('span', { className: 'ed-status' });
  status.setAttribute('role', 'status');
  const saveButton = button('Lưu', save, { className: 'primary' });
  document.body.append(el('div', { className: 'ed-bar' },
    status, button('Thông tin khác', openPanel), button('Xem trang', leave), saveButton));

  function showStatus(message) {
    if (message) { status.textContent = message; return; }
    const live = [...stale].filter(([value]) => isUsed(value)).map(([, langs]) => langs);
    const waiting = App.LANGS
      .map(l => [l, live.filter(langs => langs.has(l)).length])
      .filter(([, n]) => n);
    if (waiting.length) {
      status.textContent = 'Cần dịch lại: ' + waiting.map(([l, n]) => `${l.toUpperCase()} (${n})`).join(', ');
    } else {
      status.textContent = dirty ? 'Có thay đổi chưa lưu' : `Đang sửa bản ${LANG_LABEL[App.lang]}`;
    }
  }

  // Mục đã xóa thì không cần nhắc dịch nữa
  function isUsed(value, node = App.data) {
    if (node === value) return true;
    return !!node && typeof node === 'object' && Object.values(node).some(child => isUsed(value, child));
  }

  function changed() { dirty = true; showStatus(); }

  addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

  function leave() {
    if (dirty && !confirm('Bạn có thay đổi chưa lưu. Rời đi sẽ mất các thay đổi này.')) return;
    dirty = false;
    location.href = 'index.html?lang=' + App.lang;
  }

  /* ---------- Gắn công cụ vào trang sau mỗi lần vẽ lại ---------- */

  App.onRender = decorate;

  function rerender() {
    const y = scrollY;
    App.render();
    scrollTo({ top: y, behavior: 'instant' });
  }

  function decorate() {
    document.querySelectorAll('[data-path]').forEach(setupText);
    document.querySelectorAll('[data-list]').forEach(setupList);
    document.querySelectorAll('[data-img]').forEach(setupImage);
    document.querySelectorAll('[data-add-photo]').forEach(node => {
      node.append(button('+ Thêm ảnh địa điểm', async () => {
        const photo = await pickImage();
        if (!photo) return;
        const [owner, key] = parentOf(node.dataset.addPhoto);
        owner[key] = { ...photo, pos: '50% 50%', caption: newCaption() };
        changed(); rerender();
      }, { className: 'ed-add' }));
    });
    // CV tách học vấn và kinh nghiệm thành hai mục
    document.querySelectorAll('.entry').forEach(node => {
      const entry = App.get(node.parentElement.dataset.list)[node.dataset.item];
      const study = entry.type === 'study';
      node.append(button(`Trong CV: ${study ? 'Học vấn' : 'Kinh nghiệm'} (bấm để đổi)`, () => {
        entry.type = study ? 'work' : 'study';
        changed(); rerender();
      }, { className: 'ed-add' }));
    });
    showStatus();
  }

  // Bấm vào chữ nằm trong liên kết thì sửa chữ, không chuyển trang
  document.addEventListener('click', e => {
    if (e.target.closest('main a, .top a')) e.preventDefault();
  });

  function setupText(node) {
    const path = node.dataset.path;
    const value = App.get(path);
    const isStale = () => stale.has(value) && stale.get(value).has(App.lang);
    node.contentEditable = 'plaintext-only';
    node.spellcheck = false;
    node.classList.toggle('stale', isStale());
    node.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); node.blur(); }
    });
    node.addEventListener('input', () => {
      const next = node.textContent.replace(/\s+/g, ' ');
      if (!next.trim()) node.textContent = '';
      if (value && typeof value === 'object') {
        value[App.lang] = next.trim();
        if (!stale.has(value)) stale.set(value, new Set(App.LANGS));
        stale.get(value).delete(App.lang);
      } else {
        const [owner, key] = parentOf(path);
        owner[key] = next.trim();
      }
      node.classList.remove('stale');
      changed();
    });
    // Đã xem lại bản dịch và thấy vẫn đúng: chỉ cần bấm vào rồi bấm ra
    node.addEventListener('blur', () => {
      if (!isStale()) return;
      stale.get(value).delete(App.lang);
      node.classList.remove('stale');
      showStatus();
    });
  }

  function setupList(node) {
    const path = node.dataset.list;
    const kind = node.dataset.kind;
    const items = App.get(path);
    const move = (from, to) => {
      items.splice(to, 0, ...items.splice(from, 1));
      changed(); rerender();
    };
    [...node.children].filter(c => c.dataset.item).forEach(child => {
      const i = Number(child.dataset.item);
      child.append(el('div', { className: 'ed-tools' },
        button('↑', () => move(i, i - 1), { title: 'Đưa lên trước', disabled: i === 0 }),
        button('↓', () => move(i, i + 1), { title: 'Đưa xuống sau', disabled: i === items.length - 1 }),
        button('✕', () => {
          if (!confirm('Xóa mục này ở cả ba ngôn ngữ?')) return;
          items.splice(i, 1);
          changed(); rerender();
        }, { title: 'Xóa' })));
    });
    node.after(button('+ ' + ADD_LABEL[kind], async () => {
      if (kind === 'photo') {
        const photo = await pickImage();
        if (!photo) return;
        items.push({ ...photo, caption: newCaption() });
      } else {
        items.push(NEW[kind]());
      }
      changed(); rerender();
    }, { className: 'ed-add' }));
  }

  /* ---------- Ảnh ---------- */

  function setupImage(img) {
    const data = App.get(img.dataset.img);
    const holder = img.parentElement;
    const isPlace = img.closest('.place-photo');
    holder.classList.add('ed-photo');
    const bar = el('div', { className: 'ed-photo-bar' }, button('Đổi ảnh', async () => {
      const photo = await pickImage(img.closest('.cover, .awards-photo, .skills-photo') ? MAX_SIDE_BACKGROUND : MAX_SIDE);
      if (!photo) return;
      Object.assign(data, photo);
      if (data.pos) data.pos = '50% 50%';
      // Mô tả và tên tác giả là của ảnh cũ
      delete data.credit;
      delete data.creditUrl;
      if (isPlace || data.caption) data.caption = newCaption();
      changed(); rerender();
    }));
    if (isPlace) {
      bar.append(button('Bỏ ảnh', () => {
        const [owner, key] = parentOf(img.dataset.img);
        delete owner[key];
        changed(); rerender();
      }));
    }
    if (data.pos) {
      bar.prepend(el('span', { textContent: 'Kéo ảnh để căn khung' }));
      img.dataset.posDrag = '';
      img.draggable = false;
      img.addEventListener('pointerdown', e => {
        e.preventDefault();
        img.setPointerCapture(e.pointerId);
        const [px, py] = data.pos.split(' ').map(parseFloat);
        const scale = Math.max(img.clientWidth / data.w, img.clientHeight / data.h);
        const spareX = data.w * scale - img.clientWidth;
        const spareY = data.h * scale - img.clientHeight;
        const shift = (start, delta, spare) =>
          spare < 1 ? start : Math.round(Math.min(100, Math.max(0, start - (delta / spare) * 100)));
        const onMove = m => {
          data.pos = `${shift(px, m.clientX - e.clientX, spareX)}% ${shift(py, m.clientY - e.clientY, spareY)}%`;
          img.style.objectPosition = data.pos;
          changed();
        };
        img.addEventListener('pointermove', onMove);
        const stop = () => img.removeEventListener('pointermove', onMove);
        img.addEventListener('pointerup', stop, { once: true });
        img.addEventListener('pointercancel', stop, { once: true });
      });
    }
    holder.append(bar);
  }

  function pickImage(maxSide = MAX_SIDE) {
    return new Promise(resolve => {
      const input = el('input', { type: 'file', accept: 'image/*' });
      input.addEventListener('cancel', () => resolve(null));
      input.addEventListener('change', async () => {
        const file = input.files[0];
        if (!file) return resolve(null);
        try {
          showStatus('Đang xử lý ảnh…');
          resolve(await importImage(file, maxSide));
        } catch (err) {
          alert('Không đọc được ảnh này. Hãy dùng ảnh JPG, PNG hoặc WebP. Ảnh HEIC từ iPhone cần đổi sang JPG trước.');
          showStatus();
          resolve(null);
        }
      });
      input.click();
    });
  }

  // Thu nhỏ và nén ảnh. Vẽ lại qua canvas cũng xóa luôn vị trí GPS kèm trong ảnh.
  async function importImage(file, maxSide) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = el('canvas', { width: w, height: h });
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', 0.85));
    if (!blob) throw new Error('toBlob');
    const base = file.name.replace(/\.[^.]*$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'anh';
    const ext = blob.type === 'image/webp' ? 'webp' : 'png';
    const src = `assets/images/${base}-${Date.now().toString(36)}.${ext}`;
    newFiles.set(src, blob);
    App.blobs[src] = URL.createObjectURL(blob);
    return { src, w, h };
  }

  /* ---------- Các thông tin không nhìn thấy trực tiếp trên trang ---------- */

  function openPanel() {
    const l = App.lang;
    const d = App.data;
    const field = (label, owner, key, multiline) => {
      const input = el(multiline ? 'textarea' : 'input', { value: owner[key] || '' });
      input.addEventListener('input', () => { owner[key] = input.value.trim(); changed(); });
      return el('label', {}, label, input);
    };
    const facebook = field('Link Facebook (bắt đầu bằng https://)', d.contact, 'facebookUrl');
    facebook.querySelector('input').placeholder = 'https://www.facebook.com/…';
    const panel = el('dialog', { className: 'ed-panel' },
      el('h2', { textContent: 'Thông tin khác' }),
      el('p', { textContent: `Phần chữ bên dưới là của bản ${LANG_LABEL[l]}. Đổi ngôn ngữ ở góc trên trang để sửa bản khác.` }),
      facebook,
      field('Họ tên trong CV', d.cv.name, l),
      field('Dòng giới thiệu dưới họ tên trong CV', d.cv.headline, l),
      field('Ngày sinh trong CV (để trống nếu không muốn hiện)', d.cv.born, l),
      field('Quê quán trong CV (để trống nếu không muốn hiện)', d.cv.hometown, l),
      field('Tiêu đề trên tab trình duyệt', d.site.title, l),
      field('Mô tả khi tìm trên Google', d.site.description, l, true),
      field('Mô tả ảnh bìa (cho người khiếm thị)', d.hero.image.alt, l),
      field('Mô tả ảnh chân dung (cho người khiếm thị)', d.hero.portrait.alt, l),
      button('Xong', () => panel.close(), { className: 'close' }));
    panel.addEventListener('close', () => { panel.remove(); rerender(); });
    document.body.append(panel);
    panel.showModal();
  }

  /* ---------- Lưu ---------- */

  function contentFile() {
    return '// Toàn bộ chữ và ảnh của trang nằm ở đây.\n' +
      '// Cách sửa dễ nhất: mở edit.html. File này sẽ được ghi lại khi bấm Lưu.\n' +
      'window.PORTFOLIO = ' + JSON.stringify(App.data, null, 2) + ';\n';
  }

  // Nhớ thư mục đã chọn để lần sau không phải chọn lại
  function handleStore(mode, run) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open('portfolio-editor', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('handles');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const request = run(open.result.transaction('handles', mode).objectStore('handles'));
        request.onsuccess = () => { open.result.close(); resolve(request.result); };
        request.onerror = () => { open.result.close(); reject(request.error); };
      };
    });
  }

  async function isPortfolio(dir) {
    try {
      await dir.getFileHandle('content.js');
      await dir.getFileHandle('edit.html');
      return true;
    } catch (e) { return false; }
  }

  async function getFolder() {
    const saved = await handleStore('readonly', s => s.get('dir')).catch(() => null);
    if (saved && await saved.requestPermission({ mode: 'readwrite' }) === 'granted' && await isPortfolio(saved)) return saved;
    const dir = await askFolder();
    if (!await isPortfolio(dir)) throw new Error('Thư mục này không có content.js và edit.html. Bấm Lưu để chọn lại.');
    await handleStore('readwrite', s => s.put(dir, 'dir')).catch(() => {});
    return dir;
  }

  // Trình duyệt chỉ mở hộp chọn thư mục ngay sau một cú bấm, nên cần nút riêng
  function askFolder() {
    return new Promise((resolve, reject) => {
      const panel = el('dialog', { className: 'ed-panel' },
        el('h2', { textContent: 'Lưu vào đâu?' }),
        el('p', { textContent: 'Chọn thư mục thuhien-portfolio trên máy (thư mục có file content.js), rồi cho phép trình duyệt chỉnh sửa. Lần sau sẽ không phải chọn lại.' }),
        button('Chọn thư mục', () => {
          showDirectoryPicker({ mode: 'readwrite' }).then(resolve, reject).finally(() => panel.close());
        }, { className: 'close' }));
      panel.addEventListener('cancel', () => reject(new DOMException('', 'AbortError')));
      panel.addEventListener('close', () => panel.remove());
      document.body.append(panel);
      panel.showModal();
    });
  }

  async function write(dir, path, data) {
    const parts = path.split('/');
    const name = parts.pop();
    for (const part of parts) dir = await dir.getDirectoryHandle(part, { create: true });
    const stream = await (await dir.getFileHandle(name, { create: true })).createWritable();
    await stream.write(data);
    await stream.close();
  }

  function download(name, blob) {
    const link = el('a', { href: URL.createObjectURL(blob), download: name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  async function save() {
    saveButton.disabled = true;
    try {
      const content = contentFile();
      // Chỉ ghi những ảnh mới còn được dùng
      const files = [...newFiles].filter(([src]) => content.includes(JSON.stringify(src)));
      if (window.showDirectoryPicker) {
        const dir = await getFolder();
        showStatus('Đang lưu…');
        for (const [src, blob] of files) { await write(dir, src, blob); newFiles.delete(src); }
        await write(dir, 'content.js', content);
        dirty = false;
        showStatus('Đã lưu. Chạy xuat-cv.bat để cập nhật CV');
      } else {
        for (const [src, blob] of files) download(src.split('/').pop(), blob);
        download('content.js', new Blob([content], { type: 'text/javascript' }));
        dirty = false;
        alert('Trình duyệt này không ghi thẳng vào thư mục được nên các file đã được tải xuống.\n\nChép content.js đè lên file cũ' +
          (files.length ? ', và chép các ảnh vào assets/images.' : '.') + '\n\nDùng Chrome hoặc Edge để lưu trực tiếp.');
        showStatus('Đã tải file xuống');
      }
    } catch (err) {
      showStatus(err.name === 'AbortError' ? 'Chưa lưu: bạn chưa chọn thư mục' : 'Chưa lưu được: ' + err.message);
    } finally {
      saveButton.disabled = false;
    }
  }

  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (!saveButton.disabled) save(); }
  });

  decorate();
})();
