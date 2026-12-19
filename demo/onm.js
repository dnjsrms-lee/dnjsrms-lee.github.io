/* LBS 백오피스 체험 화면. 센터, 서비스, 번호, 좌표, 통계, 설정은 모두 지어낸 더미 데이터입니다. */
Demos.onm = root => {
  const { esc, day, time, stamp, num, options, status, sizes, page, pager, csv, app } = DemoKit;
  const MIN = 6e4, HOUR = 36e5, DAY = 864e5, now = Date.now(), D0 = { page: 1, size: 10 };
  // 같은 입력에는 늘 같은 값을 돌려주는 난수. 통계와 대시보드가 같은 숫자를 보게 합니다
  const hash = (...n) => { let v = 2166136261; for (const x of n) { v ^= x + 40503; v = Math.imul(v, 16777619); v ^= v >>> 13; } v = Math.imul(v ^ (v >>> 16), 2246822507); return ((v ^ (v >>> 13)) >>> 0) / 4294967296; };
  const seeded = s => { let i = 0; return () => hash(s, ++i); };

  /* ── 기준 정보 ── */
  const CENTER = ['센터 A', '센터 B'], COLORS = ['#0071e3', '#c9620c', '#0a9468', '#7a55c7', '#c2377e'];
  const QOS = ['CELL', 'GPS', 'WIFI', 'FUSED'], MODEL = ['예시폰 A', '예시폰 B', '예시폰 C'];
  const SVC = [['SVC-A', '길찾기 예시', 2100, [1, 3], 'SI'], ['SVC-B', '안심 예시', 1500, [0, 3], 'NI'], ['SVC-C', '차량 예시', 1150, [1, 2], 'SI'], ['SVC-D', '배달 예시', 820, [2, 3], 'SI'], ['SVC-E', '물류 예시', 520, [0, 1], 'NI'], ['SVC-F', '시험 예시', 60, [0, 2], 'SI']].map(([code, name, base, qos, op]) => ({ code, name, base, qos, op }));
  const FAIL = [['1001', '시간 초과', .36], ['1002', '신호 부족', .27], ['2001', '단말 미응답', .19], ['2002', '요청 거절', .12], ['9001', '처리 오류', .06]], OKC = '0000';
  const codeName = c => c === OKC ? '성공' : FAIL.find(f => f[0] === c)[1];
  const today = () => day(Date.now()), dayNo = d => Math.round(new Date(d + 'T12:00').getTime() / DAY);

  /* ── 시간대별 집계: (센터, 날짜)마다 서비스 × 모델 × QOS 셀을 만듭니다 ── */
  function each(c, d, fn) {
    const t = new Date(), td = day(t), n = dayNo(d); if (d > td) return;
    const off = [0, 6].includes(new Date(d + 'T12:00').getDay()) ? .72 : 1, last = d === td ? t.getHours() : 23;
    for (let h = 0; h <= last; h++) {
      const part = d === td && h === last ? (t.getMinutes() * 60 + t.getSeconds() + 30) / 3600 : 1, wave = .16 + .84 * Math.max(0, Math.sin((h - 4.5) / 19 * Math.PI)) ** 1.3;
      SVC.forEach((s, i) => MODEL.forEach((_, m) => s.qos.forEach((q, k) => {
        const r = hash(c, n, h, i, m, k), cnt = Math.round(s.base * (c ? .78 : 1) * off * wave * part * [.5, .32, .18][m] * (k ? .42 : .58) * (.82 + r * .36));
        const ok = Math.min(cnt, Math.round(cnt * ([.991, .964, .982, .994][q] - hash(n, h, q, c) * .012))), fails = [], u = hash(h, n, c, i, m, q); let sum = 0, used = 0;
        // 누적 비율로 나눠 반올림 오차가 한 코드에 몰리지 않게 합니다
        FAIL.forEach((f, j) => { sum += f[2]; const to = j === 4 ? cnt - ok : Math.min(cnt - ok, Math.floor((cnt - ok) * sum + u)); fails.push(to - used); used = to; });
        fn({ h, i, m, q, cnt, ok, fails, sec: [.42, 1.9, .95, 1.25][q] * (.9 + r * .2) });
      })));
    }
  }

  /* ── 서비스 이력 ── */
  let seq = 0; const logs = [];
  const tel = n => `010-0000-${1001 + n}`;
  for (let t = now - 3 * DAY, k = 1; t < now - 20000; k++) {
    const r = seeded(k * 31 + 7), i = Math.min(5, Math.floor(r() * r() * 7)), s = SVC[i], q = s.qos[r() < .6 ? 0 : 1], x = r(), code = x < .93 ? OKC : FAIL[Math.min(4, Math.floor((x - .93) / .016))][0];
    logs.push({ id: ++seq, c: r() < .56 ? 0 : 1, at: t, sec: code === '1001' ? 10 : [.4, 1.9, .9, 1.2][q] * (.7 + r() * .7), s, op: s.op, q, code, req: tel(20 + Math.floor(r() * 6)), tgt: tel(Math.floor(r() * 16)), model: MODEL[Math.floor(r() * 3)], tr: `TR${String(700000 + k * 37).padStart(8, '0')}`, x: 90 + r() * 820, y: 60 + r() * 320 });
    t += (1.5 + r() * 6) * MIN;
  }
  logs.reverse();
  function info(l) {
    const r = seeded(l.id * 101 + 3), near = d => { const a = r() * 6.283, v = d * (.35 + r() * .65); return { x: l.x + Math.cos(a) * v, y: l.y + Math.sin(a) * v }; }, ok = l.code === OKC;
    return {
      pos: ok ? [{ x: l.x, y: l.y, m: QOS[l.q], how: '최종 결과' }, { ...near(52), m: 'CELL', how: '기지국 중심' }, { ...near(38), m: 'WIFI', how: '신호 세기 가중' }, { ...near(30), m: 'GPS', how: '위성 측위' }] : [],
      cell: Array.from({ length: 4 }, (_, i) => ({ ...near(40 + i * 16), id: `CELL-${100 + Math.floor(r() * 800)}`, type: ['LTE', '5G', 'LTE', '5G'][i], r: 34 + i * 10 })),
      wifi: Array.from({ length: 5 }, (_, i) => ({ ...near(28), id: `DEMO-AP-${10 + Math.floor(r() * 89)}`, type: `${-46 - i * 7}dBm`, r: 9 })),
      sub: [['위치 서버', '-', .05], ['단말 게이트웨이', QOS[l.q], .55], ['측위 엔진', QOS[l.q], .32], ['이력 저장', '-', .08]].slice(0, ok ? 4 : 3).map(([sys, m, p], i, a) => ({ sys, m, sec: l.sec * p, code: !ok && i === a.length - 1 ? l.code : OKC })),
    };
  }

  /* ── 엔진 설정 ── */
  const DT = { S: 'String', I: 'Integer', D: 'Double', B: 'Boolean', AS: 'Array(String)', AI: 'Array(Integer)', AD: 'Array(Double)' };
  const BASE = [['CELL_RANGE_SCALE', 'D', '1.15'], ['DEFAULT_METHOD', 'S', 'FUSED'], ['ENABLED_METHODS', 'AS', 'CELL, GPS, WIFI, FUSED'], ['FUSION_WEIGHTS', 'AD', '0.2, 0.5, 0.3'], ['MAX_WAIT_SECONDS', 'I', '10'], ['RETRY_DELAYS', 'AI', '1, 3, 5'], ['SAVE_RAW_LOG', 'B', 'false'], ['WIFI_MIN_AP', 'I', '3']];
  let rowId = 0; const row = ([name, type, value], fresh = false) => ({ id: ++rowId, name, type, value, fresh });
  const saved = [BASE, BASE.map(r => r[0] === 'MAX_WAIT_SECONDS' ? [r[0], 'I', '8'] : r)].map(l => l.map(r => row(r))), draft = saved.map(l => l.map(r => ({ ...r })));
  const changes = c => [...draft[c].flatMap(r => { const o = saved[c].find(x => x.id === r.id); return !o ? [['추가', r.name, '', r]] : o.type !== r.type || o.value !== r.value ? [['변경', r.name, o.value, r]] : []; }), ...saved[c].filter(o => !draft[c].some(r => r.id === o.id)).map(o => ['삭제', o.name, o.value, null])];
  function wrong(r, all) {
    const list = r.value.split(',').map(v => v.trim()), int = v => /^-?\d+$/.test(v), dec = v => v !== '' && Number.isFinite(+v);
    if (!/^[A-Z][A-Z0-9_]*$/.test(r.name)) return '설정명은 영문 대문자, 숫자, 밑줄로 입력해 주세요.';
    if (all.some(o => o !== r && o.name === r.name)) return `${r.name} 설정이 이미 있습니다.`;
    return { S: r.value.trim() ? '' : '값을 입력해 주세요.', I: int(r.value.trim()) ? '' : '정수를 입력해 주세요.', D: dec(r.value.trim()) ? '' : '숫자를 입력해 주세요.', B: '', AS: list.every(Boolean) ? '' : '쉼표로 나눈 값을 입력해 주세요.', AI: list.every(int) ? '' : '정수를 쉼표로 나눠 입력해 주세요.', AD: list.every(dec) ? '' : '숫자를 쉼표로 나눠 입력해 주세요.' }[r.type];
  }

  /* ── 화면 상태 ── */
  const local = t => `${day(t)}T${time(t)}`, first = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
  const fd = { ...D0, c: 0, date: today(), svc: '', every: 10, upd: now };
  const fh = { ...D0, c: 0, from: local(Math.max(first, now - 12 * HOUR)), to: local(now), svc: '', op: '', tgt: '', tr: '', qos: '', code: '' };
  const G = [['svc', '서비스 코드'], ['app', 'App ID'], ['model', '단말 모델'], ['op', 'OP Type'], ['qos', 'QOS'], ['code', '응답 코드']];
  const ft = { ...D0, c: 0, by: 'D', from: day(now - 6 * DAY), to: today(), g: new Set(['svc']), svc: '', model: '', op: '', qos: '', code: '' };
  const ui = { log: null, tab: 'pos', mark: 0, ec: 0 };

  /* ── 공통 조각 ── */
  const tabs = (list, cur, attr, label) => `<div class="dm-tabs" role="tablist" aria-label="${label}">${list.map(([k, l]) => `<button type="button" role="tab" ${attr}="${k}" aria-selected="${String(k) === String(cur)}">${l}</button>`).join('')}</div>`;
  const cTabs = (cur, all) => tabs([[0, CENTER[0]], [1, CENTER[1]], ...(all ? [[2, all]] : [])], cur, 'data-c', '센터');
  const sel = (label, name, list, cur) => `<label class="dm-f">${label}<select name="${name}">${options(list, cur, '전체')}</select></label>`;
  const svcOpt = SVC.map(s => [s.code, s.code]), codeOpt = [[OKC, '0000 성공'], ...FAIL.map(f => [f[0], `${f[0]} ${f[1]}`])], same = l => l.map(v => [v, v]);
  const rate = (ok, n) => n ? (ok / n * 100).toFixed(1) : '-', res = c => status(c === OKC ? 'ok' : 'bad off', codeName(c));
  const compact = v => v >= 1e4 ? `${num(+(v / 1e4).toFixed(1))}만` : num(v);

  /* 선 차트. 마우스, 터치, 키보드로 같은 값을 읽습니다 */
  const plots = {};
  function plot(id, title, labels, series) {
    const raw = Math.max(1, ...series.flatMap(s => s.data)), p = 10 ** Math.floor(Math.log10(raw)), max = [1, 2, 4, 5, 10].map(n => n * p).find(n => n >= raw), n = Math.max(1, labels.length - 1);
    const x = i => labels.length > 1 ? i / n * 100 : 50, y = v => 100 - v / max * 100, ticks = [0, max / 4, max / 2, max * .75, max].filter(Number.isInteger); plots[id] = { labels, series };
    return `<section class="dm-sec"><h5>${title}</h5><div class="dm-legend dm-sub">${series.map(s => `<span><i class="kd" style="background:${s.color}"></i>${s.name}</span>`).join('')}</div>
      <div class="dm-plot" data-plot="${id}" tabindex="0" role="img" aria-label="${title} 선 차트. 화살표 키로 시간을 옮길 수 있습니다.">${ticks.map(t => `<span class="gl" style="top:${y(t)}%"><small>${compact(t)}</small></span>`).join('')}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${series.map(s => `<polyline points="${(s.data.length > 1 ? s.data : [s.data[0], s.data[0]]).map((v, i) => `${x(s.data.length > 1 ? i : 0).toFixed(2)},${y(v).toFixed(2)}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="${labels.length > 1 ? 2 : 9}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`).join('')}</svg><div class="cross" hidden></div></div>
      <div class="dm-x dm-px">${labels.length > 1 ? `<span>${labels[0]}</span><span>${labels[labels.length - 1]}</span>` : `<span style="margin:auto">${labels[0]}</span>`}</div></section>`;
  }

  /* 가상 지도 */
  const ground = (() => { const r = seeded(5); let b = ''; for (let x = 0; x < 1000; x += 100) for (let y = 0; y < 440; y += 88) { const w = 30 + r() * 34; b += `<rect x="${x + 12}" y="${y + 12}" width="${w | 0}" height="${30 + r() * 34 | 0}" rx="4"/><rect x="${x + w + 20 | 0}" y="${y + 14}" width="${70 - w | 0}" height="${26 + r() * 36 | 0}" rx="4"/>`; } return `<rect x="-300" y="-300" width="1600" height="1040" fill="#f1f1f4"/><g fill="#e6e6ea">${b}</g><path d="M-300 330C100 280 300 390 620 330S1000 300 1300 340V376C1000 336 900 330 620 368S100 320-300 368Z" fill="#d9e8f5"/><path d="M-300 92H1300M-300 180H1300M-300 268H1300${Array.from({ length: 11 }, (_, i) => `M${i * 100 + 2} -300V740`).join('')}" stroke="#fff" stroke-width="6"/><path d="M402 -300V740M-300 180H1300" stroke="#fff" stroke-width="13"/>`; })();
  const dot = (m, i, on) => `<g class="mk" data-mark="${i}"><circle cx="${m.x.toFixed(1)}" cy="${m.y.toFixed(1)}" r="${on ? 7 : 4.5}" fill="${m.col}" stroke="#fff" stroke-width="1.2"/>${on ? `<circle cx="${m.x.toFixed(1)}" cy="${m.y.toFixed(1)}" r="10.5" fill="none" stroke="var(--text)" stroke-width="1.2"/>` : ''}</g>`;

  /* ── 조회 ── */
  function dash() {
    const svc = new Map(), fail = FAIL.map(() => []), rows = new Map(); let n = 0, ok = 0, sec = 0, hours = 0;
    each(fd.c, fd.date, v => {
      const s = SVC[v.i]; if (fd.svc && s.code !== fd.svc) return; hours = Math.max(hours, v.h + 1);
      const a = svc.get(v.i) || svc.set(v.i, []).get(v.i); a[v.h] = (a[v.h] || 0) + v.cnt; v.fails.forEach((f, j) => { fail[j][v.h] = (fail[j][v.h] || 0) + f; });
      const k = v.h * 1000 + v.i * 10 + v.q, r = rows.get(k) || rows.set(k, { h: v.h, s, q: v.q, n: 0, ok: 0, sec: 0 }).get(k); r.n += v.cnt; r.ok += v.ok; r.sec += v.sec * v.cnt; n += v.cnt; ok += v.ok; sec += v.sec * v.cnt;
    });
    const sum = a => a.reduce((x, y) => x + y, 0), top = [...svc].sort((a, b) => sum(b[1]) - sum(a[1])).slice(0, 5);
    // 아직 끝나지 않은 시간은 급감한 것처럼 보이므로 차트에서 뺍니다
    const part = fd.date === today() && hours > 1, cut = a => part ? a.slice(0, hours - 1) : a;
    return { n, ok, sec, part, labels: Array.from({ length: part ? hours - 1 : hours }, (_, h) => `${String(h).padStart(2, '0')}시`), svc: top.map(([i, data]) => ({ name: SVC[i].code, color: COLORS[i] || '#6e6e73', data: cut(data) })), fail: fail.map((data, j) => ({ name: `${FAIL[j][0]} ${FAIL[j][1]}`, color: COLORS[j], data: cut(data) })), rows: [...rows.values()].sort((a, b) => b.h - a.h || b.n - a.n) };
  }
  const hisList = () => logs.filter(l => (fh.c === 2 || l.c === fh.c) && local(l.at) >= fh.from && local(l.at) <= fh.to && (!fh.svc || l.s.code === fh.svc) && (!fh.op || l.op === fh.op) && l.tgt.replace(/-/g, '').includes(fh.tgt.replace(/\D/g, '')) && l.tr.toLowerCase().includes(fh.tr.trim().toLowerCase()) && (fh.qos === '' || QOS[l.q] === fh.qos) && (!fh.code || l.code === fh.code));
  let cache = ['', null];
  function stat() {
    const id = JSON.stringify([ft.c, ft.by, ft.from, ft.to, [...ft.g], ft.svc, ft.model, ft.op, ft.qos, ft.code, Math.floor(Date.now() / MIN)]); if (cache[0] === id) return cache[1];
    const rows = new Map(), g = k => ft.g.has(k), total = { n: 0, ok: 0, sec: 0 };
    for (let t = new Date(ft.from + 'T12:00'); day(t) <= ft.to; t.setDate(t.getDate() + 1)) for (const c of ft.c === 2 ? [0, 1] : [ft.c]) { const d = day(t); each(c, d, v => {
      const s = SVC[v.i], q = QOS[v.q], m = MODEL[v.m]; if ((ft.svc && s.code !== ft.svc) || (ft.model && m !== ft.model) || (ft.op && s.op !== ft.op) || (ft.qos && q !== ft.qos)) return;
      const put = (n, ok, code) => {
        if (!n || (ft.code && code !== ft.code)) return; const at = ft.by === 'H' ? `${d} ${String(v.h).padStart(2, '0')}시` : d, o = { svc: g('svc') ? s.code : '', app: g('app') ? `APP-${v.i + 1}${v.m ? 2 : 1}` : '', model: g('model') ? m : '', op: g('op') ? s.op : '', qos: g('qos') ? q : '', code: g('code') ? code : '' };
        const k = at + Object.values(o).join('|'), r = rows.get(k) || rows.set(k, { at, ...o, n: 0, ok: 0, sec: 0 }).get(k); for (const b of [r, total]) { b.n += n; b.ok += ok; b.sec += v.sec * n; }
      };
      if (g('code') || ft.code) { put(v.ok, v.ok, OKC); v.fails.forEach((f, j) => put(f, 0, FAIL[j][0])); } else put(v.cnt, v.ok, '');
    }); }
    cache = [id, { total, rows: [...rows.values()].sort((a, b) => b.at.localeCompare(a.at) || b.n - a.n) }]; return cache[1];
  }

  /* ── 화면 ── */
  const clock = t => `${time(t)}:${String(new Date(t).getSeconds()).padStart(2, '0')}`;
  const hm = t => `<span class="dm-hide">${day(t).slice(5)} </span>${clock(t)}`;
  function dashLive() {
    const d = dash(); if (!d.n) return '<p class="dm-none">조건에 맞는 통계가 없습니다.</p>';
    return `<div class="dm-grid dm-kpi dm-kpis">${[['전체 요청', num(d.n), '건'], ['성공률', rate(d.ok, d.n), '%'], ['실패', num(d.n - d.ok), '건'], ['평균 응답', (d.sec / d.n).toFixed(2), '초']].map(([a, b, c]) => `<div><span>${a}</span><strong>${b}</strong> <small>${c}</small></div>`).join('')}</div>
      <div class="dm-grid dm-11 dm-charts">${plot('svc', '위치 조회 트래픽 TOP 5', d.labels, d.svc)}${plot('fail', '실패 응답 코드 TOP 5', d.labels, d.fail)}</div>
      <div class="dm-bar"><p>총 <b>${num(d.rows.length)}</b>건${d.part ? ' <span class="dm-sub">집계 중인 시간은 표에만 표시합니다.</span>' : ''}</p>${sizes(fd.size)}</div>
      <div class="dm-scroll"><table class="dm-t"><thead><tr><th>통계 일시</th><th>서비스 코드</th><th class="dm-hide">측위 방식</th><th class="r">전체</th><th class="r dm-hide">성공</th><th class="r">성공률(%)</th><th class="r dm-hide">평균 응답(초)</th></tr></thead><tbody>${page(d.rows, fd.page, fd.size).map(r => `<tr><td><span class="dm-hide">${fd.date} </span>${String(r.h).padStart(2, '0')}시</td><td>${r.s.code}</td><td class="dm-hide">${QOS[r.q]}</td><td class="r">${num(r.n)}</td><td class="r dm-hide">${num(r.ok)}</td><td class="r">${rate(r.ok, r.n)}</td><td class="r dm-hide">${r.n ? (r.sec / r.n).toFixed(2) : '-'}</td></tr>`).join('')}</tbody></table></div>${pager(d.rows.length, fd.page, fd.size)}`;
  }
  const LIST = { pos: ['측위 목록', ['측위 방식', '알고리즘'], p => [p.m, p.how]], cell: ['기지국 목록', ['CELL ID', '타입'], p => [p.id, p.type]], wifi: ['WiFi 목록', ['SSID', '신호 세기'], p => [p.id, p.type]] }, TINT = { pos: COLORS[0], cell: COLORS[3], wifi: COLORS[1] };
  const views = {
    dash: () => `<div class="dm-head"><h4>대시보드</h4><span class="dm-sub">업데이트 <span data-upd>${clock(fd.upd)}</span></span><button class="dm-btn" data-csv="dash">CSV 다운로드</button></div>${cTabs(fd.c)}
      <form class="dm-filter" data-f="dash"><label class="dm-f">날짜<input type="date" name="date" max="${today()}" value="${fd.date}"></label>${sel('서비스 코드', 'svc', svcOpt, fd.svc)}<label class="dm-f">갱신 주기<select data-every>${options([[5, '5초'], [10, '10초'], [30, '30초']], fd.every)}</select></label><button class="dm-btn on">검색</button></form><div data-live>${dashLive()}</div>`,
    his() {
      const l = hisList(), marks = l.filter(x => x.code === OKC).slice(0, 50);
      return `<div class="dm-head"><h4>서비스 이력 조회</h4></div>${cTabs(fh.c, '통합')}
        <form class="dm-filter" data-f="his"><label class="dm-f wide">조회 기간<span class="dm-range dm-wrap"><input type="datetime-local" name="from" value="${fh.from}" aria-label="시작 일시"><span>~</span><input type="datetime-local" name="to" value="${fh.to}" aria-label="종료 일시"></span></label>${sel('서비스 코드', 'svc', svcOpt, fh.svc)}${sel('OP Type', 'op', same(['SI', 'NI']), fh.op)}<label class="dm-f">대상자<input name="tgt" inputmode="tel" size="11" value="${esc(fh.tgt)}" placeholder="예: 1001"></label><label class="dm-f">TrId<input name="tr" size="11" value="${esc(fh.tr)}"></label>${sel('QOS', 'qos', same(QOS), fh.qos)}${sel('응답 코드', 'code', codeOpt, fh.code)}<button class="dm-btn on">검색</button></form>
        ${fh.c === 2 && !fh.tgt.replace(/\D/g, '') ? '<p class="dm-none">두 센터를 함께 검색하려면 대상자를 입력해 주세요.</p>' : `<div class="dm-bar"><p>총 <b>${num(l.length)}</b>건${fh.c === 2 ? ' <span class="dm-sub">두 센터의 이력을 시간순으로 합쳤습니다.</span>' : ''}</p>${sizes(fh.size)}</div>
        <div class="dm-scroll"><table class="dm-t"><thead><tr><th>요청 일시</th>${fh.c === 2 ? '<th>센터</th>' : ''}<th class="${fh.c === 2 ? 'dm-hide' : ''}">서비스</th><th class="dm-hide dm-mid">OP Type</th><th class="dm-hide dm-mid">요청자</th><th class="dm-hide">대상자</th><th class="dm-hide">QOS</th><th>결과</th><th class="r">응답(초)</th></tr></thead><tbody>${page(l, fh.page, fh.size).map(x => `<tr data-row data-log="${x.id}"><td><button class="lk">${hm(x.at)}</button></td>${fh.c === 2 ? `<td>${CENTER[x.c]}</td>` : ''}<td class="${fh.c === 2 ? 'dm-hide' : ''}">${x.s.code}</td><td class="dm-hide dm-mid">${x.op}</td><td class="dm-hide dm-mid">${x.req}</td><td class="dm-hide">${x.tgt}</td><td class="dm-hide">${QOS[x.q]}</td><td>${res(x.code)}</td><td class="r">${x.sec.toFixed(1)}</td></tr>`).join('') || '<tr><td colspan="9" class="dm-none">조건에 맞는 이력이 없습니다.</td></tr>'}</tbody></table></div>${pager(l.length, fh.page, fh.size)}
        ${marks.length ? `<section class="dm-sec" style="margin-top:34px"><h5 style="border:0">최근 위치 ${marks.length}건</h5><div class="dm-box dm-map"><svg viewBox="0 0 1000 440" preserveAspectRatio="xMidYMid slice" role="group" aria-label="조회한 이력의 위치">${ground}${marks.map(x => `<g class="mk" data-log="${x.id}"><title>${clock(x.at)} ${x.s.code}</title><circle cx="${x.x.toFixed(1)}" cy="${x.y.toFixed(1)}" r="18" fill="${COLORS[0]}" fill-opacity=".12"/><circle class="dot" cx="${x.x.toFixed(1)}" cy="${x.y.toFixed(1)}" r="6" fill="${COLORS[0]}" stroke="#fff" stroke-width="1.5"/></g>`).join('')}</svg></div></section>` : ''}`}`;
    },
    'his/detail'() {
      const l = ui.log, d = info(l), [, heads, cols] = LIST[ui.tab], items = d[ui.tab], s = items[ui.mark];
      return `<div class="dm-head"><h4>측위 결과 상세</h4>${res(l.code)}<button class="dm-btn" data-go="his">목록</button></div>
        <dl class="dm-facts dm-facts4">${[['센터', CENTER[l.c]], ['요청 일시', stamp(l.at).slice(5)], ['서비스', l.s.name], ['대상자', l.tgt], ['요청자', l.req], ['단말 모델', l.model], ['측위 방식', QOS[l.q]], ['응답', `${l.sec.toFixed(1)}초`]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
        <div class="dm-grid dm-2 dm-trace"><div class="dm-box dm-map"><svg viewBox="${(l.x - 110).toFixed(1)} ${(l.y - 80).toFixed(1)} 220 160" preserveAspectRatio="xMidYMid slice" role="group" aria-label="선택한 목록의 위치">${ground}${d.cell.map((c, i) => ui.tab === 'cell' ? `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${c.r}" fill="${TINT.cell}" fill-opacity="${i === ui.mark ? .16 : .04}" stroke="${TINT.cell}" stroke-opacity="${i === ui.mark ? .7 : .25}"/>` : '').join('')}${items.map((m, i) => i === ui.mark ? '' : dot({ ...m, col: TINT[ui.tab] }, i)).join('')}${ui.tab !== 'pos' && d.pos[0] ? `<circle cx="${l.x.toFixed(1)}" cy="${l.y.toFixed(1)}" r="4.5" fill="${TINT.pos}" stroke="#fff" stroke-width="1.2"/>` : ''}${s ? dot({ ...s, col: TINT[ui.tab] }, ui.mark, true) : ''}</svg></div>
          <div>${tabs(Object.entries(LIST).map(([k, v]) => [k, v[0]]), ui.tab, 'data-lt', '상세 목록')}<table class="dm-t"><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${items.map((m, i) => { const [a, b] = cols(m); return `<tr data-row data-mark="${i}" class="${i === ui.mark ? 'cur' : ''}"><td><button class="lk">${a}</button></td><td>${b}</td></tr>`; }).join('') || `<tr><td colspan="2" class="dm-none">측위에 실패해 위치가 없습니다.</td></tr>`}</tbody></table></div></div>
        <section class="dm-sec" style="margin-top:34px"><h5>하위 트랜잭션 목록</h5><table class="dm-t"><thead><tr><th>시스템</th><th class="dm-hide">측위 방식</th><th class="r">처리(초)</th><th>응답</th><th></th></tr></thead><tbody>${d.sub.map((t, i) => `<tr><td>${t.sys}</td><td class="dm-hide">${t.m}</td><td class="r">${t.sec.toFixed(2)}</td><td>${res(t.code)}</td><td class="r"><button class="dm-text" data-msg="${i}">메시지 보기</button></td></tr>`).join('')}</tbody></table></section>`;
    },
    stat() {
      const { rows, total } = stat(), cols = G.filter(([k]) => ft.g.has(k));
      return `<div class="dm-head"><h4>서비스 통계</h4><button class="dm-btn" data-csv="stat" ${rows.length ? '' : 'disabled'}>CSV 다운로드</button></div>${cTabs(ft.c, '전체')}
        <form data-f="stat"><div class="dm-filter" style="border:0;margin:0;padding-bottom:14px"><label class="dm-f">시간 구분<select name="by">${options([['H', '시간별'], ['D', '일별']], ft.by)}</select></label><label class="dm-f wide">조회 기간<span class="dm-range"><input type="date" name="from" value="${ft.from}" aria-label="시작일">~<input type="date" name="to" value="${ft.to}" aria-label="종료일"></span></label></div>
        <div class="dm-chips" role="group" aria-label="Group By"><span class="dm-sub">Group By</span>${G.map(([k, l]) => `<button type="button" class="dm-chip" data-g="${k}" aria-pressed="${ft.g.has(k)}">${l}</button>`).join('')}</div>
        <div class="dm-filter">${sel('서비스 코드', 'svc', svcOpt, ft.svc)}${sel('단말 모델', 'model', same(MODEL), ft.model)}${sel('OP Type', 'op', same(['SI', 'NI']), ft.op)}${sel('QOS', 'qos', same(QOS), ft.qos)}${sel('응답 코드', 'code', codeOpt, ft.code)}<button class="dm-btn on">검색</button></div></form>
        <div class="dm-bar"><p>총 <b>${num(rows.length)}</b>건 <span class="dm-sub">요청 ${num(total.n)}건, 성공률 ${rate(total.ok, total.n)}%</span></p>${sizes(ft.size)}</div>
        <div class="dm-scroll"><table class="dm-t"><thead><tr><th>통계일</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}<th class="r">전체</th><th class="r">성공</th><th class="r">성공률(%)</th><th class="r">평균 응답(초)</th></tr></thead><tbody>${page(rows, ft.page, ft.size).map(r => `<tr><td>${r.at}</td>${cols.map(([k]) => `<td>${k === 'code' ? `${r.code} ${codeName(r.code)}` : r[k]}</td>`).join('')}<td class="r">${num(r.n)}</td><td class="r">${num(r.ok)}</td><td class="r">${rate(r.ok, r.n)}</td><td class="r">${(r.sec / r.n).toFixed(2)}</td></tr>`).join('') || '<tr><td colspan="11" class="dm-none">조건에 맞는 통계가 없습니다.</td></tr>'}</tbody></table></div>${pager(rows.length, ft.page, ft.size)}`;
    },
    eng() {
      const c = ui.ec;
      return `<div class="dm-head"><h4>엔진 설정 관리</h4><button class="dm-btn" data-addrow>설정 추가</button></div>${tabs([[0, CENTER[0]], [1, CENTER[1]]], c, 'data-ec', '센터')}
        <table class="dm-t dm-eng"><thead><tr><th class="dm-hide">번호</th><th>설정명</th><th>데이터 타입</th><th>값</th><th></th></tr></thead><tbody>${draft[c].map((r, i) => `<tr><td class="dm-hide">${i + 1}</td><td>${r.fresh ? `<input data-e="${r.id}" data-k="name" value="${esc(r.name)}" placeholder="NEW_SETTING" maxlength="30" aria-label="설정명">` : `<b>${r.name}</b>`}</td><td><select data-e="${r.id}" data-k="type" aria-label="${esc(r.name)} 데이터 타입">${options(Object.entries(DT), r.type)}</select></td><td>${r.type === 'B' ? `<label><input class="dm-sw" type="checkbox" role="switch" data-e="${r.id}" data-k="bool" aria-label="${esc(r.name)}"${r.value === 'true' ? ' checked' : ''}> <span>${r.value === 'true' ? '적용' : '미적용'}</span></label>` : `<input data-e="${r.id}" data-k="value" value="${esc(r.value)}" maxlength="80" aria-label="${esc(r.name)} 값">`}</td><td class="r"><button class="dm-text dm-del" data-rmrow="${r.id}">삭제</button></td></tr>`).join('') || '<tr><td colspan="5" class="dm-none">설정이 없습니다.</td></tr>'}</tbody></table><div class="dm-bar dm-save" data-save>${saveBar()}</div>`;
    },
  };
  const saveBar = () => { const n = changes(ui.ec).length; return `<p class="dm-sub">${n ? `저장하지 않은 변경 ${n}건` : '모두 저장했습니다.'}</p><button class="dm-btn" data-undo ${n ? '' : 'disabled'}>되돌리기</button><button class="dm-btn on" data-commit ${n ? '' : 'disabled'}>설정 저장</button>`; };

  const A = app(root, { name: 'LBS 백오피스', start: 'dash', views, menu: [['', 'dash', '대시보드'], ['서비스 현황', 'his', '서비스 이력'], ['', 'stat', '서비스 통계'], ['시스템 관리', 'eng', '엔진 설정']] });
  const $ = s => A.main.querySelector(s), draw = () => A.keep(A.draw), F = { dash: fd, his: fh, stat: ft }, cur = () => F[Object.keys(F).find(k => A.is(k))];
  const bar = () => { $('[data-save]').innerHTML = saveBar(); };

  /* ── 차트 읽기 ── */
  const tip = Object.assign(document.createElement('div'), { className: 'dm-tip' }); let read = null;
  const hide = () => { tip.remove(); read = null; A.main.querySelectorAll('.cross').forEach(c => { c.hidden = true; }); };
  function point(id, i) {
    const p = $(`[data-plot="${id}"]`), d = plots[id]; if (!p) return hide(); hide();
    const k = d.labels.length - 1, at = Math.max(0, Math.min(k, i)), x = k ? at / k : .5, c = p.querySelector('.cross'); read = [id, at]; c.hidden = false; c.style.left = `${x * 100}%`;
    tip.innerHTML = `<small>${d.labels[at]}</small>${[...d.series].sort((a, b) => b.data[at] - a.data[at]).map(s => `<span><i class="kd" style="background:${s.color}"></i><b>${num(s.data[at])}</b> ${s.name}</span>`).join('')}`;
    p.append(tip); tip.style.left = `${Math.max(0, Math.min(x * p.clientWidth + (x > .5 ? -tip.offsetWidth - 10 : 10), p.clientWidth - tip.offsetWidth))}px`; tip.style.top = '6px';
  }
  const hover = e => { const p = e.target.closest?.('[data-plot]'); if (p) { const r = p.getBoundingClientRect(); point(p.dataset.plot, Math.round((e.clientX - r.left) / r.width * (plots[p.dataset.plot].labels.length - 1))); } else if (read) hide(); };
  A.on('pointermove', hover); A.on('pointerdown', hover); A.on('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
  A.on('focusin', e => { if (e.target.matches('[data-plot]') && !read) point(e.target.dataset.plot, 0); }); A.on('focusout', e => { if (read && e.target.isConnected && e.target.dataset.plot === read[0]) hide(); });
  A.on('keydown', e => { if (e.target.matches('[data-plot]') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); point(e.target.dataset.plot, (read?.[1] ?? 0) + (e.key === 'ArrowLeft' ? -1 : 1)); } });
  function live() { fd.upd = Date.now(); const r = read; A.keep(() => { $('[data-live]').innerHTML = dashLive(); }); $('[data-upd]').textContent = clock(fd.upd); if (r && plots[r[0]]) point(...r); }

  /* ── 동작 ── */
  const open = l => { Object.assign(ui, { log: l, tab: 'pos', mark: 0 }); A.go('his/detail'); };
  const check = (k, f) => k === 'dash' ? (f.date ? '' : '날짜를 선택해 주세요.')
    : !f.from || !f.to || f.from > f.to ? '시작은 종료보다 늦을 수 없습니다.'
    : k === 'his' && f.from.slice(0, 7) !== f.to.slice(0, 7) ? '검색 범위의 연도와 월이 같아야 합니다.'
    : k === 'stat' && dayNo(f.to) - dayNo(f.from) > 30 ? '최대 31일까지 조회할 수 있습니다.' : '';
  // 검색을 누르기 전에 센터나 Group By를 바꿔도 고른 조건을 잃지 않게 합니다
  function adopt() { const el = $('[data-f]'), f = Object.fromEntries(new FormData(el)); if (!check(el.dataset.f, f)) Object.assign(F[el.dataset.f], f); }
  function commit() {
    const c = ui.ec, bad = draft[c].find(r => wrong(r, draft[c]));
    if (bad) { A.toast(wrong(bad, draft[c])); const name = !/^[A-Z][A-Z0-9_]*$/.test(bad.name) || draft[c].some(o => o !== bad && o.name === bad.name); return ($(`[data-e="${bad.id}"][data-k=${name ? 'name' : 'value'}]`) || $(`[data-e="${bad.id}"]`)).focus(); }
    const l = changes(c);
    A.sheet(`${CENTER[c]} 설정 저장`, `<p>수정한 정보로 저장하시겠습니까?</p><div class="dm-diff">${l.map(([k, n, o, r]) => `<div>${status({ 추가: 'ok', 변경: 'info', 삭제: 'bad' }[k], k)}<b>${esc(n)}</b><span>${k === '변경' ? `${esc(o)} → ${esc(r.value)}` : esc(r ? r.value : o)}</span></div>`).join('')}</div>`, '저장', () => {
      draft[c].forEach(r => { r.fresh = false; r.value = r.value.trim(); }); draft[c].sort((a, b) => a.name < b.name ? -1 : 1); saved[c] = draft[c].map(r => ({ ...r })); A.draw(); A.toast(`${CENTER[c]} 설정 ${l.length}건을 저장했습니다`);
    });
  }
  A.on('click', e => {
    const hit = s => e.target.closest(s); let b;
    if ((b = hit('[data-c]'))) { const f = cur(); adopt(); f.c = +b.dataset.c; f.page = 1; return draw(); }
    if ((b = hit('[data-ec]'))) { ui.ec = +b.dataset.ec; return draw(); }
    if ((b = hit('[data-log]'))) return open(logs.find(l => l.id === +b.dataset.log));
    if ((b = hit('[data-lt]'))) { Object.assign(ui, { tab: b.dataset.lt, mark: 0 }); return draw(); }
    if ((b = hit('[data-mark]'))) { ui.mark = +b.dataset.mark; return draw(); }
    if ((b = hit('[data-msg]'))) {
      const l = ui.log, t = info(l).sub[+b.dataset.msg];
      return A.sheet(`${t.sys} 메시지`, `<pre class="dm-log" tabindex="0">${esc(JSON.stringify({ header: { trId: l.tr, system: t.sys, time: `${day(l.at)} ${clock(l.at)}` }, body: { service: l.s.code, opType: l.op, target: l.tgt, method: t.m, resultCode: t.code, resultMessage: codeName(t.code), elapsed: +t.sec.toFixed(2) } }, null, 2))}</pre>`);
    }
    if ((b = hit('[data-g]'))) { const k = b.dataset.g; adopt(); ft.g.has(k) ? ft.g.delete(k) : ft.g.add(k); ft.page = 1; return draw(); }
    if ((b = hit('[data-page]'))) { cur().page = +b.dataset.page; return draw(); }
    if ((b = hit('[data-csv]'))) {
      if (b.dataset.csv === 'dash') csv(`대시보드_${fd.date}.csv`, [['통계 일시', '서비스 코드', '측위 방식', '전체', '성공', '성공률(%)', '평균 응답(초)'], ...dash().rows.map(r => [`${fd.date} ${r.h}시`, r.s.code, QOS[r.q], r.n, r.ok, rate(r.ok, r.n), r.n ? (r.sec / r.n).toFixed(2) : '-'])]);
      else { const cols = G.filter(([k]) => ft.g.has(k)); csv(`서비스통계_${ft.from}_${ft.to}.csv`, [['통계일', ...cols.map(c => c[1]), '전체', '성공', '성공률(%)', '평균 응답(초)'], ...stat().rows.map(r => [r.at, ...cols.map(([k]) => r[k]), r.n, r.ok, rate(r.ok, r.n), (r.sec / r.n).toFixed(2)])]); }
      return A.toast('통계를 저장했습니다');
    }
    if (hit('[data-addrow]')) { const r = row(['', 'S', ''], true); draft[ui.ec].push(r); A.draw(); return $(`[data-e="${r.id}"]`).focus(); }
    if ((b = hit('[data-rmrow]'))) { draft[ui.ec] = draft[ui.ec].filter(r => r.id !== +b.dataset.rmrow); return A.draw(); }
    if (hit('[data-undo]')) { draft[ui.ec] = saved[ui.ec].map(r => ({ ...r })); A.draw(); return A.toast('저장한 값으로 되돌렸습니다'); }
    if (hit('[data-commit]')) commit();
  });
  A.on('input', e => { const s = e.target.dataset; if (s.k === 'value' || s.k === 'name') { draft[ui.ec].find(r => r.id === +s.e)[s.k] = e.target.value; bar(); } });
  A.on('change', e => {
    const t = e.target, s = t.dataset, r = s.e && draft[ui.ec].find(x => x.id === +s.e);
    if ('size' in s) { Object.assign(cur(), { size: +t.value, page: 1 }); draw(); }
    else if ('every' in s) { fd.every = +t.value; A.toast(`${t.value}초마다 새로 고칩니다`); }
    else if (s.k === 'bool') { r.value = String(t.checked); draw(); }
    // 타입을 바꾸면 값을 그 타입의 기본값으로 되돌립니다
    else if (s.k === 'type') { r.type = t.value; r.value = { S: r.value, I: '1', D: '1.0', B: 'true', AS: r.value, AI: '1', AD: '0.1' }[r.type]; draw(); }
  });
  A.on('submit', e => {
    e.preventDefault(); const k = e.target.dataset.f, f = Object.fromEntries(new FormData(e.target));
    const msg = check(k, f); if (msg) return A.toast(msg);
    if (k === 'his' && fh.c === 2 && !f.tgt.replace(/\D/g, '')) { A.toast('통합 검색에는 대상자가 필요합니다.'); return $('[name=tgt]').focus(); }
    Object.assign(F[k], f, { page: 1 }); A.draw();
  });
  A.every(1000, () => { if (A.is('dash') && fd.date === today() && Date.now() - fd.upd >= fd.every * 1000) live(); });
  return A.destroy;
};
