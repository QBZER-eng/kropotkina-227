/* Логика сайта. Все данные — в data.js */
(function () {
  'use strict';

  var SHOP = window.SHOP;
  if (!SHOP) return;

  var STORAGE_KEY = 'shinodemo.prices.' + SHOP.name;
  var telHref = 'tel:' + String(SHOP.phoneHref || SHOP.phone).replace(/[^\d+]/g, '');
  var waNumber = String(SHOP.whatsapp || '').replace(/\D/g, '');
  var waHref = waNumber
    ? 'https://wa.me/' + waNumber + '?text=' + encodeURIComponent('Здравствуйте! Хочу уточнить по шиномонтажу.')
    : telHref;

  /* ---------- сохранённые цены ---------- */

  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      if (Array.isArray(saved) && saved.length === SHOP.tabs.length) {
        for (var i = 0; i < saved.length; i++) {
          if (saved[i] && Array.isArray(saved[i].items) && saved[i].items.length === SHOP.tabs[i].items.length) {
            SHOP.tabs[i].items = saved[i].items;
          }
        }
      }
    }
  } catch (e) { /* приватный режим */ }

  function savePrices() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SHOP.tabs.map(function (t) {
        return { id: t.id, items: t.items };
      })));
    } catch (e) { /* ignore */ }
  }

  /* ---------- подстановка данных ---------- */

  function setText(selector, value) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (el) {
      el.textContent = value;
    });
  }

  setText('[data-shop="name"]', SHOP.name);
  setText('[data-shop="addressShort"]', SHOP.addressShort);
  setText('[data-shop="fullAddress"]', SHOP.fullAddress);
  setText('[data-shop="phone"]', SHOP.phone);
  setText('[data-shop="hours"]', SHOP.hours);
  setText('[data-shop="hoursShort"]', SHOP.hoursShort);

  Array.prototype.forEach.call(document.querySelectorAll('[data-tel]'), function (el) {
    el.setAttribute('href', telHref);
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-wa]'), function (el) {
    el.setAttribute('href', waHref);
    el.setAttribute('target', '_blank');
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-route]'), function (el) {
    el.setAttribute('href', SHOP.routeLink);
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-reviews]'), function (el) {
    el.setAttribute('href', SHOP.reviewsLink);
  });

  var map = document.getElementById('map');
  if (map && SHOP.mapEmbed) map.setAttribute('src', SHOP.mapEmbed);

  document.title = SHOP.name + ' на Кропоткина, 227 — ' + SHOP.city + ' | ' + SHOP.hoursShort;

  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- цены: вкладки ---------- */

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var tabsEl = document.getElementById('tabs');
  var panelsEl = document.getElementById('panels');

  function renderPrices() {
    if (!tabsEl || !panelsEl) return;

    tabsEl.innerHTML = SHOP.tabs.map(function (tab, i) {
      return '<button class="tab" type="button" role="tab" id="tab-' + i + '" aria-controls="panel-' + i + '"' +
        ' aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + escapeHtml(tab.title) + '</button>';
    }).join('');

    panelsEl.innerHTML = SHOP.tabs.map(function (tab, i) {
      var rows = tab.items.map(function (item, j) {
        var sub = item.note ? '<span class="price-sub">' + escapeHtml(item.note) + '</span>' : '';
        return '<div class="price-row">' +
          '<span class="price-name">' + escapeHtml(item.name) + sub + '</span>' +
          '<span class="price-value" data-tab="' + i + '" data-item="' + j + '">' + escapeHtml(item.price) + '</span>' +
          '</div>';
      }).join('');

      return '<div class="panel" role="tabpanel" id="panel-' + i + '" aria-labelledby="tab-' + i + '"' + (i === 0 ? '' : ' hidden') + '>' +
        '<div class="price-grid">' + rows + '</div>' +
        '</div>';
    }).join('');

    bindTabs();
    bindPriceEditing();
    if (editing) setEditing(true);
  }

  function bindTabs() {
    var tabs = Array.prototype.slice.call(tabsEl.querySelectorAll('.tab'));

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { selectTab(i); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) {
          e.preventDefault();
          selectTab(next);
          tabs[next].focus();
        }
      });
    });
  }

  function selectTab(index) {
    Array.prototype.forEach.call(tabsEl.querySelectorAll('.tab'), function (tab, i) {
      var active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.setAttribute('tabindex', active ? '0' : '-1');
    });
    Array.prototype.forEach.call(panelsEl.querySelectorAll('.panel'), function (panel, i) {
      if (i === index) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
    });
  }

  /* ---------- режим редактирования цен ---------- */

  var editing = new URLSearchParams(location.search).get('edit') === '1';
  var panel = document.getElementById('edit-panel');

  function setEditing(on) {
    editing = on;
    document.body.classList.toggle('editing', on);
    if (panel) panel.hidden = !on;

    Array.prototype.forEach.call(document.querySelectorAll('.price-value'), function (el) {
      if (on) {
        el.setAttribute('contenteditable', 'true');
        el.setAttribute('spellcheck', 'false');
      } else {
        el.removeAttribute('contenteditable');
      }
    });
  }

  function bindPriceEditing() {
    Array.prototype.forEach.call(document.querySelectorAll('.price-value'), function (el) {
      el.addEventListener('input', function () {
        var ti = +el.getAttribute('data-tab');
        var ii = +el.getAttribute('data-item');
        if (SHOP.tabs[ti] && SHOP.tabs[ti].items[ii]) {
          SHOP.tabs[ti].items[ii].price = el.textContent.trim();
          savePrices();
        }
      });

      el.addEventListener('blur', function () {
        var ti = +el.getAttribute('data-tab');
        var ii = +el.getAttribute('data-item');
        var item = SHOP.tabs[ti] && SHOP.tabs[ti].items[ii];
        if (!item) return;

        var value = el.textContent.trim();
        if (/^\d[\d\s]*$/.test(value)) value += ' ₽';
        if (!value) value = '—';

        item.price = value;
        el.textContent = value;
        savePrices();
      });
    });
  }

  renderPrices();

  if (editing) setEditing(true);

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && e.shiftKey && (e.key === 'E' || e.key === 'e' || e.key === 'У' || e.key === 'у')) {
      e.preventDefault();
      setEditing(!editing);
    }
    if (editing && e.key === 'Escape') setEditing(false);
  });

  /* ---------- статус «открыто / закрыто» ---------- */

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function updateStatus() {
    var el = document.getElementById('status');
    if (!el) return;

    var now = new Date();
    var hour = now.getHours() + now.getMinutes() / 60;

    if (hour >= SHOP.openHour && hour < SHOP.closeHour) {
      el.textContent = 'Сейчас открыто · до ' + pad2(SHOP.closeHour) + ':00';
      el.classList.remove('is-closed');
    } else if (hour < SHOP.openHour) {
      el.textContent = 'Закрыто · откроемся в ' + pad2(SHOP.openHour) + ':00';
      el.classList.add('is-closed');
    } else {
      el.textContent = 'Закрыто · завтра с ' + pad2(SHOP.openHour) + ':00';
      el.classList.add('is-closed');
    }
  }

  updateStatus();
  setInterval(updateStatus, 60000);

  /* ---------- экспорт и сброс ---------- */

  function toJsFile() {
    return '/* Данные шиномонтажа.\n' +
      '   Файл сгенерирован из режима редактирования цен.\n' +
      '   Замените им site-kropotkina/data.js и обновите сайт. */\n\n' +
      'window.SHOP = ' + JSON.stringify(SHOP, null, 2) + ';\n';
  }

  var saveBtn = document.getElementById('save-data');
  if (saveBtn) {
    saveBtn.addEventListener('click', function () {
      var blob = new Blob([toJsFile()], { type: 'text/javascript;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'data.js';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    });
  }

  var resetBtn = document.getElementById('reset-data');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      location.reload();
    });
  }
})();
