/* 체험 화면 공통 부품. 각 화면 파일(onm.js, police.js, qos.js, rtk.js, coupon.js)이 이 함수들을 씁니다. */
window.Demos = {};
window.DemoKit = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const pad = n => String(n).padStart(2, '0');
  const day = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const time = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const stamp = t => `${day(t)} ${time(t)}`;
  const num = n => n.toLocaleString('ko-KR');
  const options = (list, cur, all) => (all ? `<option value="">${all}</option>` : '') + list.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const status = (cls, label) => `<span class="st ${cls}">${label}</span>`;
  const sizes = s => `<select class="dm-in-s" data-size aria-label="한 번에 볼 개수">${options([[10, '10개씩 보기'], [20, '20개씩 보기'], [40, '40개씩 보기']], s)}</select>`;
  const page = (list, p, size) => list.slice((p - 1) * size, p * size);
  function pager(total, p, size) {
    const n = Math.ceil(total / size); if (n < 2) return '';
    const a = Math.max(1, Math.min(p - 2, n - 4));
    return `<nav class="dm-page" aria-label="페이지">${Array.from({ length: Math.min(5, n) }, (_, i) => a + i).map(i => `<button data-page="${i}"${i === p ? ' aria-current="page"' : ''}>${i}</button>`).join('')}</nav>`;
  }
  function save(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const csv = (name, rows) => save(name, '\ufeff' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n'), 'text/csv');

  /* 닫힘 애니메이션이 끝난 뒤 창을 닫습니다 */
  async function shut(d) {
    if (!d.open || d.classList.contains('closing')) return;
    d.classList.add('closing'); await Promise.all(d.getAnimations().map(a => a.finished.catch(() => {})));
    d.classList.remove('closing'); if (d.open) d.close();
  }

  /* 선 차트. 마우스, 터치, 키보드로 같은 값을 읽습니다. series: [{ name, color, data }] */
  function charts() {
    const plots = {}, compact = v => v >= 1e4 ? `${num(+(v / 1e4).toFixed(1))}만` : num(v); let read = null, again;
    function plot(id, title, labels, series) {
      const raw = Math.max(1, ...series.flatMap(s => s.data)), p = 10 ** Math.floor(Math.log10(raw)), max = [1, 2, 4, 5, 10].map(n => n * p).find(n => n >= raw), n = Math.max(1, labels.length - 1);
      const x = i => labels.length > 1 ? i / n * 100 : 50, y = v => 100 - v / max * 100, ticks = [0, max / 4, max / 2, max * .75, max].filter(Number.isInteger); plots[id] = { labels, series };
      return `<section class="dm-sec"><h5>${title}</h5><div class="dm-legend dm-sub">${series.map(s => `<span><i class="kd" style="background:${s.color}"></i>${s.name}</span>`).join('')}</div>
        <div class="dm-plot" data-plot="${id}" tabindex="0" role="img" aria-label="${title} 선 차트. 화살표 키로 시간을 옮길 수 있습니다.">${ticks.map(t => `<span class="gl" style="top:${y(t)}%"><small>${compact(t)}</small></span>`).join('')}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${series.map(s => `<polyline points="${(s.data.length > 1 ? s.data : [s.data[0], s.data[0]]).map((v, i) => `${x(s.data.length > 1 ? i : 0).toFixed(2)},${y(v).toFixed(2)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="${labels.length > 1 ? 2 : 9}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`).join('')}</svg><div class="cross" hidden></div></div>
        <div class="dm-x dm-px">${labels.length > 1 ? `<span>${labels[0]}</span><span>${labels[labels.length - 1]}</span>` : `<span style="margin:auto">${labels[0]}</span>`}</div></section>`;
    }
    function bind(A) {
      const tip = Object.assign(document.createElement('div'), { className: 'dm-tip' });
      const hide = () => { tip.remove(); read = null; A.main.querySelectorAll('.cross').forEach(c => { c.hidden = true; }); };
      function point(id, i) {
        const p = A.main.querySelector(`[data-plot="${id}"]`), d = plots[id]; if (!p) return hide(); hide();
        const k = d.labels.length - 1, at = Math.max(0, Math.min(k, i)), x = k ? at / k : .5, c = p.querySelector('.cross'); read = [id, at]; c.hidden = false; c.style.left = `${x * 100}%`;
        tip.innerHTML = `<small>${d.labels[at]}</small>${[...d.series].sort((a, b) => b.data[at] - a.data[at]).map(s => `<span><i class="kd" style="background:${s.color}"></i><b>${num(s.data[at])}</b> ${s.name}</span>`).join('')}`;
        p.append(tip); tip.style.left = `${Math.max(0, Math.min(x * p.clientWidth + (x > .5 ? -tip.offsetWidth - 10 : 10), p.clientWidth - tip.offsetWidth))}px`; tip.style.top = '6px';
      }
      const hover = e => { const p = e.target.closest?.('[data-plot]'); if (p) { const r = p.getBoundingClientRect(); point(p.dataset.plot, Math.round((e.clientX - r.left) / r.width * (plots[p.dataset.plot].labels.length - 1))); } else if (read) hide(); };
      A.on('pointermove', hover); A.on('pointerdown', hover); A.on('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
      A.on('focusin', e => { if (e.target.matches('[data-plot]') && !read) point(e.target.dataset.plot, 0); }); A.on('focusout', e => { if (read && e.target.isConnected && e.target.dataset.plot === read[0]) hide(); });
      A.on('keydown', e => { if (e.target.matches('[data-plot]') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); point(e.target.dataset.plot, (read?.[1] ?? 0) + (e.key === 'ArrowLeft' ? -1 : 1)); } });
      again = fn => { const r = read; fn(); if (r && plots[r[0]]) point(...r); };
    }
    /* keep: 다시 그린 뒤에도 읽던 지점을 유지합니다 */
    return { plot, bind, keep: fn => again(fn) };
  }

  /* menu: [[묶음 이름, 화면 키, 메뉴 이름]], views: { 키: () => html } */
  function app(root, { name, menu, views, start }) {
    const ac = new AbortController(), timers = [];
    root.innerHTML = `<div class="dm"><nav class="dm-nav" aria-label="${esc(name)} 메뉴"><b>${esc(name)}</b>${menu.map(([g, k, l]) => (g ? `<small>${g}</small>` : '') + `<button data-go="${k}">${l}</button>`).join('')}</nav><div class="dm-main"></div></div>`;
    const main = root.querySelector('.dm-main');
    const toastEl = Object.assign(document.createElement('div'), { className: 'dm-toast' });
    toastEl.setAttribute('role', 'status'); root.after(toastEl);
    let view, toastT, sheetEl;
    const self = {
      main,
      on: (type, fn) => main.addEventListener(type, fn, { signal: ac.signal }),
      every: (ms, fn) => timers.push(setInterval(fn, ms)),
      is: k => view === k,
      draw(animate) { main.innerHTML = `<div class="${animate ? 'dm-in' : ''}">${views[view]()}</div>`; },
      /* 다시 그린 뒤에도 키보드 초점을 같은 요소에 둡니다 */
      keep(fn) {
        const a = document.activeElement, at = main.contains(a) ? [...a.attributes].filter(x => x.name.startsWith('data-') || x.name === 'name') : [];
        fn(); if (at.length) main.querySelector(a.tagName + at.map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join(''))?.focus({ preventScroll: true });
      },
      go(k) {
        view = k; self.draw(true);
        const key = k.split('/')[0];
        root.querySelectorAll('[data-go]').forEach(b => b.dataset.go === key ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
        const nav = root.querySelector('.dm-nav'), b = nav.querySelector('[aria-current]'); if (b) nav.scrollLeft = b.offsetLeft - nav.offsetLeft - 60;
      },
      toast(msg) { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600); },
      /* 작은 창. onSubmit이 문자열을 돌려주면 오류로 보여 주고 창을 유지합니다. submit이 없으면 보기 전용입니다. */
      sheet(title, body, submit, onSubmit, cancel = submit ? '취소' : '닫기') {
        sheetEl?.remove();
        const s = sheetEl = document.createElement('dialog'); s.className = 'dm-sheet'; s.setAttribute('aria-label', title);
        s.innerHTML = `<form novalidate><h4>${title}</h4>${body}<p class="dm-err" role="alert"></p><div class="dm-acts"><button type="button" class="dm-btn" data-x>${cancel}</button>${submit ? `<button class="dm-btn on">${submit}</button>` : ''}</div></form>`;
        root.after(s); s.showModal(); s.scrollTop = 0;
        s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-x]')) shut(s); });
        s.addEventListener('cancel', e => { e.preventDefault(); shut(s); });
        s.addEventListener('close', () => s.remove());
        s.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const err = onSubmit?.(new FormData(e.target)); if (typeof err === 'string') s.querySelector('.dm-err').textContent = err; else shut(s); });
        return s;
      },
      destroy() { ac.abort(); timers.forEach(clearInterval); clearTimeout(toastT); sheetEl?.remove(); },
    };
    root.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) self.go(b.dataset.go); }, { signal: ac.signal });
    queueMicrotask(() => self.go(start));
    return self;
  }
  return { esc, day, time, stamp, num, options, status, sizes, page, pager, csv, save, shut, charts, app };
})();
