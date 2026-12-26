(function () {
  'use strict';

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const LANGS = ['vi', 'en', 'ru'];
  const GREETINGS = { vi: 'Xin chào', ru: 'Привет', en: 'Hello' };
  const LANG_NAMES = { vi: 'Tiếng Việt', en: 'English', ru: 'Русский' };
  const UI = {
    lang: { vi: 'Ngôn ngữ', en: 'Language', ru: 'Язык' }
  };

  const params = new URLSearchParams(location.search);
  const App = window.App = {
    LANGS,
    data: window.PORTFOLIO,
    lang: pickLanguage(),
    editing: params.has('edit'),
    blobs: {},          // ảnh mới chọn nhưng chưa lưu: đường dẫn -> blob URL
    onRender: null,
    render, setLang, get
  };

  function pickLanguage() {
    let saved = null;
    try { saved = localStorage.getItem('lang'); } catch (e) { /* bị chặn */ }
    const browser = (navigator.languages || [navigator.language || ''])
      .map(l => l.slice(0, 2)).find(l => LANGS.includes(l));
    return [params.get('lang'), saved, browser].find(l => LANGS.includes(l)) || 'vi';
  }

  function get(path) {
    return path.split('.').reduce((o, k) => (o == null ? o : o[k]), App.data);
  }

  // Giá trị có thể là chuỗi dùng chung hoặc { vi, en, ru }
  function tr(value) {
    if (value && typeof value === 'object') return value[App.lang] || value.vi || '';
    return value || '';
  }

  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...children.flat().filter(c => c != null && c !== false));
    return el;
  }

  // Phần tử chữ gắn với một đường dẫn trong content.js để trình chỉnh sửa tìm được
  function text(tag, path, cls) {
    return h(tag, { class: cls, 'data-path': path }, tr(get(path)));
  }

  function list(tag, path, kind, cls, renderItem) {
    const items = get(path) || [];
    if (!items.length && !App.editing) return null;
    const el = h(tag, { class: cls, 'data-list': path, 'data-kind': kind });
    items.forEach((_, i) => {
      const item = renderItem(`${path}.${i}`, i);
      item.dataset.item = i;
      el.append(item);
    });
    return el;
  }

  function image(path, opts) {
    const img = get(path);
    return h('img', {
      src: App.blobs[img.src] || img.src,
      width: img.w, height: img.h,
      alt: tr(img.alt || img.caption),
      style: img.pos ? `object-position:${img.pos}` : null,
      'data-img': path,
      ...opts
    });
  }

  /* ---------- Các phần của trang ---------- */

  function header() {
    const link = key => h('a', { href: '#' + key }, text('span', 'nav.' + key));
    return [
      h('a', { class: 'brand', href: '#main' }, text('span', 'nav.brand')),
      h('nav', {}, ['awards', 'journey', 'skills'].map(link)),
      h('div', { class: 'langs', role: 'group', 'aria-label': tr(UI.lang) },
        LANGS.map(l => h('button', {
          type: 'button', lang: l, title: LANG_NAMES[l], 'aria-label': LANG_NAMES[l],
          'aria-pressed': String(l === App.lang), onclick: () => setLang(l)
        }, l.toUpperCase())))
    ];
  }

  function hero() {
    return h('section', { class: 'hero' },
      h('div', { class: 'cover' },
        image('hero.image', { fetchpriority: 'high' }),
        h('div', { class: 'greet', role: 'group', 'aria-label': tr(UI.lang) },
          ['vi', 'ru', 'en'].map(l => h('button', {
            type: 'button', lang: l, title: LANG_NAMES[l],
            'aria-pressed': String(l === App.lang), onclick: () => setLang(l)
          }, GREETINGS[l])))),
      h('div', { class: 'intro wrap' },
        h('div', { class: 'intro-text' },
          text('h1', 'hero.intro'),
          text('p', 'hero.lead', 'lead'),
          text('p', 'hero.goal'),
          h('div', { class: 'buttons' },
            h('a', { class: 'button', href: '#contact' }, text('span', 'hero.contact')),
            // File do xuat-cv.bat tạo ra từ cv.html
            h('a', { class: 'button outline', href: `assets/cv/CV-Phan-Thi-Thu-Hien-${App.lang}.pdf`, download: true }, text('span', 'cv.button')))),
        h('div', { class: 'portrait' }, image('hero.portrait'))));
  }

  // Ảnh của trường, công ty. Ảnh lấy từ nguồn mở phải ghi tên tác giả.
  // Mỗi nơi có thể có hai ảnh: image ở trên tên, image2 ở dưới.
  function placePhoto(entry, key = 'image') {
    const { [key]: img, title } = get(entry);
    const path = `${entry}.${key}`;
    if (!img) return App.editing && h('div', { class: 'no-photo', 'data-add-photo': path });
    return h('figure', { class: 'place-photo' },
      // Khung theo tỉ lệ ảnh để ảnh ngang không bị cắt, chỉ giới hạn ảnh quá cao hoặc quá dài
      h('div', { style: `aspect-ratio:${Math.min(2.1, Math.max(1.33, img.w / img.h)).toFixed(3)}` }, image(path, { loading: 'lazy', alt: tr(img.alt || img.caption || title) })),
      (img.caption || img.credit) && h('figcaption', {},
        img.caption && text('span', path + '.caption'),
        img.credit && h('a', { class: 'credit', href: img.creditUrl, target: '_blank', rel: 'noopener' }, img.credit)));
  }

  function journey() {
    return h('section', { class: 'journey', id: 'journey' },
      h('div', { class: 'wrap' },
        text('h2', 'journey.title'),
        list('ol', 'journey.chapters', 'chapter', 'chapters', c =>
          h('li', { class: 'chapter' },
            h('div', { class: 'place' }, text('h3', c + '.place'), text('p', c + '.period')),
            list('div', c + '.entries', 'entry', 'entries', e =>
              h('article', { class: 'entry' },
                placePhoto(e),
                text('h4', e + '.title'),
                text('p', e + '.meta', 'meta'),
                list('ul', e + '.points', 'text', 'points', p => h('li', {}, text('span', p))),
                placePhoto(e, 'image2')))))));
  }

  function awards() {
    return h('section', { class: 'awards', id: 'awards' },
      h('div', { class: 'awards-photo' }, image('awards.image', { loading: 'lazy' })),
      h('div', { class: 'wrap' },
        text('h2', 'awards.title'),
        h('div', { class: 'awards-body' },
          h('div', {}, list('ul', 'awards.items', 'award', 'awards-list', p =>
            h('li', {}, text('h3', p + '.title'), text('p', p + '.text')))),
          h('div', {}, list('div', 'awards.photos', 'photo', 'awards-photos', p =>
            h('figure', {}, h('div', {}, image(p, { loading: 'lazy' })), text('figcaption', p + '.caption')))))));
  }

  function skills() {
    return h('section', { class: 'skills', id: 'skills' },
      h('div', { class: 'skills-photo' }, image('skills.image', { loading: 'lazy' })),
      h('div', { class: 'wrap' },
        h('div', { class: 'skills-text' },
          text('h2', 'skills.title'),
          list('ul', 'skills.languages', 'language', 'languages', p =>
            h('li', {}, text('span', p + '.name', 'language-name'), text('span', p + '.level', 'level'))),
          list('ul', 'skills.items', 'text', 'skill-list', p => h('li', {}, text('span', p))))));
  }

  function contact() {
    const c = App.data.contact;
    const phone = c.phone.replace(/[^\d+]/g, '').replace(/^0/, '+84');
    const facebook = /^https:\/\//.test(c.facebookUrl)
      ? h('a', { href: c.facebookUrl, target: '_blank', rel: 'noopener' }, text('span', 'contact.facebookName'))
      : text('span', 'contact.facebookName');
    const row = (label, value) => h('div', {}, h('dt', {}, label), h('dd', {}, value));
    return h('section', { class: 'contact', id: 'contact' },
      h('div', { class: 'wrap' },
        text('h2', 'contact.title'),
        text('p', 'contact.text', 'lead'),
        h('a', { class: 'email', href: 'mailto:' + c.email }, text('span', 'contact.email')),
        h('dl', {},
          (c.phone || App.editing) && row(text('span', 'contact.labels.phone'), h('a', { href: 'tel:' + phone }, text('span', 'contact.phone'))),
          (c.facebookName || App.editing) && row('Facebook', facebook),
          row(text('span', 'contact.labels.location'), text('span', 'contact.location')))));
  }

  function render() {
    document.documentElement.lang = App.lang;
    document.title = tr(App.data.site.title);
    document.querySelector('meta[name="description"]').content = tr(App.data.site.description);
    document.getElementById('top').replaceChildren(...header());
    document.getElementById('main').replaceChildren(
      hero(), awards(), journey(), skills(), contact());
    if (App.onRender) App.onRender();
  }

  function setLang(lang) {
    if (lang === App.lang) return;
    const refocus = document.activeElement && document.activeElement.closest('.greet, .langs');
    const group = refocus && refocus.className;
    App.lang = lang;
    try { localStorage.setItem('lang', lang); } catch (e) { /* bị chặn */ }
    try {
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      history.replaceState(null, '', url);
    } catch (e) { /* mở trực tiếp từ file */ }
    const update = () => {
      const y = scrollY;
      render();
      scrollTo({ top: y, behavior: 'instant' });
      if (group) document.querySelector(`.${group} [lang="${lang}"]`).focus({ preventScroll: true });
    };
    if (document.startViewTransition && !reducedMotion.matches && !App.editing) document.startViewTransition(update);
    else update();
  }

  render();

  if (App.editing) {
    document.documentElement.classList.add('editing');
    document.head.append(h('link', { rel: 'stylesheet', href: 'css/editor.css' }));
    document.body.append(h('script', { src: 'js/editor.js' }));
  }
})();
