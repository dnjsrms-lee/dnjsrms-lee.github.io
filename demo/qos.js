/* 품질측정 모니터링 체험 화면. 지점, 번호, 좌표, 측위 결과는 모두 지어낸 더미 데이터입니다. */
Demos.qos = root => {
  const { esc, day, time, stamp, num, options, status, page, pager, csv, save, app } = DemoKit;
  let seed = 4021; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = r => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  const MIN = 6e4, DAY = 864e5, start = Math.floor(Date.now() / MIN) * MIN, TICK = 3000;

  /* ── 기준 정보 ── */
  // sim: 실외/실내에서 축별 오차(m), fail: 실패 확률, limit: 충족 기준(m)
  const M = {
    F: { name: '복합 측위', color: '#0071e3', limit: 50, sim: [3.6, 6], fail: [0, .01], dur: [1.9, 2.4] },
    G: { name: 'GNSS 측위', color: '#0b7d77', limit: 50, sim: [4.5, 17], fail: [.02, .34], dur: [2.6, 4.6] },
    W: { name: 'WiFi 측위', color: '#b8560b', limit: 50, sim: [12, 6.5], fail: [.07, .02], dur: [1.4, 1.2] },
    C: { name: '기지국 측위', color: '#7a55c7', limit: 100, sim: [33, 38], fail: [.01, .01], dur: [.7, .8] },
  }, KEYS = Object.keys(M);
  const MODES = { std: ['표준', {}], sat: ['위성 우선', { G: .55, F: .8 }], indoor: ['실내 우선', { W: .55, F: .7 }] };
  const ENV = ['도심', '주거지', '공원', '상가'], INOUT = ['실내', '실외', '미확인'];
  const SITES = [['가온역 광장', 300, 300, '도심', '실외'], ['누리 도서관', 760, 240, '주거지', '실내'], ['다솜 상가', 1180, 420, '상가', '실내'], ['라온 공원', 520, 700, '공원', '실외'], ['마루 주차장', 980, 760, '도심', '미확인']];
  let seq = 0;
  const devs = [['1001', '예시폰 A', 'SVC-A', '1호 차량', true], ['1002', '예시폰 A', 'SVC-A', '2호 차량', true], ['1003', '예시폰 B', 'SVC-B', '도보 측정', true], ['1004', '예시폰 B', 'SVC-B', '예비 단말', false], ['1005', '예시폰 C', 'SVC-A', '실내 전용', false]]
    .map(([n, model, svc, memo, on], i) => ({ id: ++seq, tel: `010-0000-${n}`, model, svc, memo, on, baro: i % 2 === 0, by: 'demo01', at: start - (40 - i * 6) * DAY }));
  const tps = [], fixes = [];
  const addTp = (i, from, to) => { const [name, x, y, env, io] = SITES[i]; tps.push({ id: ++seq, name, x, y, env, io, from, to, manual: i === 4 }); return tps[tps.length - 1]; };
  const yday = new Date(start - DAY).setHours(10, 0, 0, 0);

  /* ── 측위 결과 만들기 ── */
  function measure(site, dev, m, at, scale = 1) {
    const i = site.io === '실외' ? 0 : 1, s = M[m].sim[i] * scale * (rnd() < .06 ? 4.5 : 1);
    const ok = rnd() >= M[m].fail[i];
    fixes.push({ id: ++seq, dev, m, at, ok, sx: site.x, sy: site.y, i, x: site.x + gauss(rnd) * s, y: site.y + gauss(rnd) * s, dur: M[m].dur[i] * (.7 + rnd() * .6) * (ok ? 1 : 2.4), alt: 34 + rnd() * 9 });
  }
  const session = (tp, n, step) => { for (let k = 0; k < n; k++) devs.slice(0, 3).forEach((d, j) => KEYS.forEach((m, q) => measure(tp, d, m, tp.from + (k * step + j * .5 + q * .1 + .5) * MIN))); };
  SITES.forEach((_, i) => session(addTp(i, yday + i * 50 * MIN, yday + (i * 50 + 40) * MIN), 12, 3));
  [[0, -90, -61], [1, -60, -31]].forEach(([i, a, b]) => session(addTp(i, start + a * MIN, start + b * MIN), 6, 4));
  session(addTp(2, start - 30 * MIN, start + 180 * MIN), 7, 4);
  fixes.sort((a, b) => a.at - b.at);

  /* ── 계산 ── */
  const tpOf = f => tps.findLast(t => f.at >= t.from && f.at < t.to + MIN);
  const errOf = f => { const t = f.ok && tpOf(f); return t ? Math.hypot(f.x - t.x, f.y - t.y) : null; };
  const meters = e => e === null ? '-' : e.toFixed(1);
  const level = f => { const e = errOf(f); return !f.ok ? ['C', 'bad', '위험', `${M[f.m].name}에 실패했습니다.`] : e > M[f.m].limit ? ['W', 'warn', '주의', `${M[f.m].name} 오차가 ${M[f.m].limit}m를 넘었습니다.`] : ['I', 'ok', '정상', '정상 수신 중입니다.']; };
  const quant = (a, p) => { const k = (a.length - 1) * p, i = Math.floor(k); return a[i] + ((a[i + 1] ?? a[i]) - a[i]) * (k - i); };
  // IQR 방식: 사분위 범위의 1.5배를 벗어난 오차를 이상치로 봅니다
  function trim(a) { if (a.length < 4) return a; const q1 = quant(a, .25), q3 = quant(a, .75), w = (q3 - q1) * 1.5; return a.filter(v => v >= q1 - w && v <= q3 + w); }
  function calc(list, m) {
    const l = list.filter(f => f.m === m), good = l.filter(f => f.ok), all = good.map(errOf).filter(e => e !== null).sort((a, b) => a - b), used = q.iqr ? trim(all) : all;
    return {
      req: l.length, ok: good.length, cut: all.length - used.length,
      rate: all.length ? all.filter(e => e <= M[m].limit).length / all.length * 100 : null,
      acc: used.length ? (q.by === 'avg' ? used.reduce((a, b) => a + b, 0) / used.length : quant(used, q.by === 'p90' ? .9 : .5)) : null,
      sec: good.length ? good.reduce((a, f) => a + f.dur, 0) / good.length : null,
    };
  }

  /* ── 화면 상태 ── */
  const today = () => day(Date.now());
  const ui = { run: true, alarm: true, mode: 'std', upd: Date.now(), m: new Set(KEYS), off: new Set(), sel: null, tab: 'list', page: 1, from: day(start - 90 * MIN), to: today(), c: { x: SITES[2][1], y: SITES[2][2], z: 1.6 } };
  const q = { date: day(yday), t0: '00:00', t1: '23:59', pick: new Set(), res: [], m: 'F', by: 'p50', iqr: true, live: false };
  const pt = { date: day(tps[tps.length - 1].from), sel: null, pin: null };
  const nb = { tel: '', page: 1 };
  const qTps = () => tps.filter(t => day(t.from) === q.date && time(t.from) >= q.t0 && time(t.from) <= q.t1).sort((a, b) => a.from - b.from);
  qTps().forEach(t => { q.pick.add(t.id); q.res.push(t.id); });
  const inRange = f => { const d = day(f.at); return d >= ui.from && d <= ui.to && f.dev.on; };
  const shown = () => fixes.filter(f => inRange(f) && ui.m.has(f.m) && !ui.off.has(f.dev.id)).reverse();
  const current = list => (ui.sel && list.find(f => f.id === ui.sel)) || list.find(f => f.m === 'F' && f.ok) || list[0];

  /* ── 지도 ── */
  const road = d => `<path d="${d}" stroke="#fff" fill="none"/>`;
  const blocks = (() => { let s = ''; for (let x = -680; x < 2300; x += 160) for (let y = -620; y < 1700; y += 140) { const w = 46 + rnd() * 34; if (rnd() > .12) s += `<rect x="${x + 22}" y="${y + 20}" width="${w | 0}" height="${42 + rnd() * 50 | 0}" rx="5"/>`; if (rnd() > .3) s += `<rect x="${x + w + 34 | 0}" y="${y + 24}" width="${104 - w | 0}" height="${36 + rnd() * 48 | 0}" rx="5"/>`; } return s; })();
  const lines = (a, b, step, f) => { let s = ''; for (let v = a; v <= b; v += step) s += f(v); return s; };
  const ground = `<rect x="-700" y="-640" width="3000" height="2340" fill="#f1f1f4"/><g fill="#e6e6ea">${blocks}</g><path d="M-700 960C-100 820 300 1120 900 930S1700 840 2300 960V1060C1700 940 1500 1030 900 1030S-100 920-700 1060Z" fill="#d9e8f5"/><rect x="420" y="610" width="200" height="190" rx="26" fill="#dcebdc"/><g stroke-width="9">${road(lines(-680, 2280, 160, x => `M${x + 8} -640V1700`) + lines(-620, 1680, 140, y => `M-700 ${y + 6}H2300`))}</g><g stroke-width="20">${road('M-700 360H2300M888 -640V1700M-700 650H2300')}</g>`;
  const shape = (m, x, y, s, extra = '') => m === 'F' ? `<circle class="dot" cx="${x}" cy="${y}" r="${s}" ${extra}/>` : `<path class="dot" d="${m === 'G' ? `M${x - s} ${y - s}h${2 * s}v${2 * s}h${-2 * s}z` : m === 'W' ? `M${x} ${y - s * 1.25}l${s * 1.2} ${s * 2.1}h${-2.4 * s}z` : `M${x} ${y - s * 1.35}l${s * 1.35} ${s * 1.35}l${-s * 1.35} ${s * 1.35}l${-s * 1.35} ${-s * 1.35}z`}" ${extra}/>`;
  const key = m => `<svg class="key" viewBox="0 0 14 14" aria-hidden="true">${shape(m, 7, 7, 4.6, `fill="${M[m].color}"`)}</svg>`;
  const move = c => `translate(${(350 - c.x * c.z).toFixed(1)}px,${(220 - c.y * c.z).toFixed(1)}px)`;
  const svg = (c, inner, label) => `<svg viewBox="0 0 700 440" preserveAspectRatio="xMidYMid slice" role="group" aria-label="${label}"><g class="w" style="transform:${move(c)}"><g transform="scale(${c.z})">${ground}</g>${inner}</g></svg>`;
  const rings = (t, z) => [100, 75, 50, 25].map(r => `<circle cx="${t.x * z}" cy="${t.y * z}" r="${r * z}" fill="#0071e3" fill-opacity=".035" stroke="#0071e3" stroke-opacity=".28"/><text class="ring" x="${t.x * z}" y="${(t.y - r) * z + 13}">${r}m</text>`).join('');
  const tpMark = (t, z, on) => `<g class="mk${on ? ' sel' : ''}" data-tp="${t.id}" tabindex="0" role="button" aria-label="측정 지점 ${esc(t.name)}"><circle class="hit" cx="${t.x * z}" cy="${t.y * z}" r="17" fill="#fff" fill-opacity=".85"/><path d="M${t.x * z - 8} ${t.y * z}h16M${t.x * z} ${t.y * z - 8}v16" stroke="var(--text)" stroke-width="2.5"/><text x="${t.x * z}" y="${t.y * z + 33}" class="tpn">${esc(t.name)}</text></g>`;
  const zoom = '<div class="dm-zoom"><button data-z="1.35" aria-label="지도 확대">+</button><button data-z=".74" aria-label="지도 축소">−</button></div>';
  function monMap(list, s) {
    const z = ui.c.z, t = s && tpOf(s), e = s && errOf(s), ts = [...new Map(tps.filter(x => day(x.from) >= ui.from && day(x.from) <= ui.to).map(x => [x.name, x])).values()];
    const x = s && s.x * z, y = s && s.y * z, near = s && s.ok ? around(s) : null;
    return svg(ui.c, `${t ? rings(t, z) : ''}${near && s.m === 'W' ? near.aps.map(a => `<circle cx="${a.x * z}" cy="${a.y * z}" r="${a.r * z}" fill="${M.W.color}" fill-opacity=".07" stroke="${M.W.color}" stroke-opacity=".3"/>`).join('') : ''}${near && s.m === 'C' ? near.cells.slice(0, 1).map(a => `<circle cx="${a.x * z}" cy="${a.y * z}" r="${a.r * z}" fill="${M.C.color}" fill-opacity=".06" stroke="${M.C.color}" stroke-dasharray="5 5" stroke-opacity=".5"/>`).join('') : ''}
      ${ts.map(v => tpMark(v, z, v === t)).join('')}
      ${list.filter(f => f.ok).slice(0, 240).map(f => `<g class="mk" data-mk="${f.id}"><title>${M[f.m].name}, 오차 ${meters(errOf(f))}m</title><circle cx="${(f.x * z).toFixed(1)}" cy="${(f.y * z).toFixed(1)}" r="13" fill="transparent"/>${shape(f.m, +(f.x * z).toFixed(1), +(f.y * z).toFixed(1), 5, `fill="${M[f.m].color}" stroke="#fff" stroke-width="1.5"`)}</g>`).join('')}
      ${s?.ok ? `<g pointer-events="none">${t ? `<path d="M${t.x * z} ${t.y * z}L${x} ${y}" stroke="var(--text)" stroke-width="2"/>` : ''}<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="var(--text)" stroke-width="2"/>${shape(s.m, x, y, 6.5, `fill="${M[s.m].color}" stroke="#fff" stroke-width="1.5"`)}${e !== null ? `<text class="err" x="${x}" y="${y - 21}">${meters(e)}m</text>` : ''}</g>` : ''}`, '측정 지점과 측위 결과 지도');
  }

  /* ── 측위 한 건의 부가 정보 (건마다 같은 값이 나옵니다) ── */
  function around(f) {
    let s = f.id * 7919 + 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r(); r();
    const spot = d => { const a = r() * 6.283, k = d * (.5 + r()); return { x: f.sx + Math.cos(a) * k, y: f.sy + Math.sin(a) * k }; };
    const hi = 6 + Math.floor(r() * 5), base = f.alt - 2;
    return {
      aps: Array.from({ length: 5 }, (_, i) => ({ ...spot(28), ssid: `DEMO-AP-${10 + Math.floor(r() * 80)}`, mac: `02:00:00:00:0${i}:${(16 + Math.floor(r() * 200)).toString(16)}`, rssi: -44 - i * 7 - Math.floor(r() * 6), r: 18 + i * 4, use: i < 4 })),
      cells: Array.from({ length: 4 }, (_, i) => ({ ...spot(60 + i * 50), id: `CELL-${200 + Math.floor(r() * 700)}`, type: i ? '인접' : '서빙', r: 130 + i * 35 })),
      sats: Array.from({ length: f.i ? 7 : 14 }, (_, i) => ({ sys: 'GRE'[i % 3], no: 2 + i * 2, el: (f.i ? 45 : 12) + r() * (f.i ? 40 : 72), az: r() * 360, db: (f.i ? 17 : 32) + r() * 15 })),
      floor: { top: hi, now: f.i ? 1 + Math.floor(r() * 4) : 1, min: base - 1.8 - r(), mid: base, max: base + 2 + r(), v: .4 + r() },
      alts: f.m === 'F' ? ['G', 'W', 'C'].map(m => ({ m, x: f.sx + gauss(r) * M[m].sim[f.i], y: f.sy + gauss(r) * M[m].sim[f.i] })) : [],
      src: f.i ? 'W' : 'G',
    };
  }
  const table = (heads, rows) => `<div class="dm-scroll"><table class="dm-t"><thead><tr>${heads.map(h => `<th class="${h[0] === '>' ? 'r' : ''}">${h.replace('>', '')}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${heads[i][0] === '>' ? 'r' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const SYS = { G: ['GPS', '#0071e3'], R: ['GLONASS', '#b8560b'], E: ['Galileo', '#0b7d77'] };
  const INFO = {
    sat: ['위성정보', f => { const a = around(f).sats, p = s => [130 + Math.sin(s.az / 57.3) * (90 - s.el) / 90 * 108, 130 - Math.cos(s.az / 57.3) * (90 - s.el) / 90 * 108];
      return `<div class="dm-sky"><svg viewBox="0 0 260 260" role="img" aria-label="위성 배치도. 자세한 값은 표에 있습니다.">${[108, 72, 36].map(r => `<circle cx="130" cy="130" r="${r}" fill="none" stroke="var(--line)"/>`).join('')}<path d="M130 22V238M22 130H238" stroke="var(--line)"/>${['북', '동', '남', '서'].map((t, i) => `<text x="${[130, 250, 130, 10][i]}" y="${[15, 134, 254, 134][i]}" text-anchor="middle" font-size="11" fill="var(--dim)">${t}</text>`).join('')}${a.map(s => { const [x, y] = p(s); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="${SYS[s.sys][1]}" fill-opacity="${s.db < 30 ? .45 : 1}"/><text x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="600" fill="#fff">${s.sys}${s.no}</text>`; }).join('')}</svg>${table(['위성군', '>위성 수', '>평균 신호(dB-Hz)'], Object.entries(SYS).map(([k, [n]]) => { const l = a.filter(s => s.sys === k); return [n, l.length, (l.reduce((t, s) => t + s.db, 0) / l.length).toFixed(1)]; }))}</div>`; }],
    env: ['환경정보', f => { const v = around(f).floor; return `<dl class="dm-kv dm-kv2"><dt>측정 환경</dt><dd>${f.i ? '실내' : '실외'}</dd><dt>추정 층수</dt><dd>${f.i ? `${v.now}층 / ${v.top}층` : '지상'}</dd><dt>최저 고도</dt><dd>${v.min.toFixed(1)}m</dd><dt>중간 고도</dt><dd>${v.mid.toFixed(1)}m</dd><dt>최고 고도</dt><dd>${v.max.toFixed(1)}m</dd><dt>평균 고도</dt><dd>${((v.min + v.mid + v.max) / 3).toFixed(1)}m</dd><dt>분산</dt><dd>${v.v.toFixed(2)}</dd><dt>기압 보정</dt><dd>${f.dev.baro ? '적용' : '미적용'}</dd></dl>`; }],
    ap: ['WiFi AP', f => table(['SSID', 'MAC', '등급', '>RSSI', '상태'], around(f).aps.map((a, i) => [a.ssid, a.mac, 'AABBC'[i], a.rssi, status(a.use ? 'ok' : 'mute', a.use ? '사용' : '제외')]))],
    cell: ['기지국 정보', f => table(['CELL ID', '타입', '>X', '>Y', '>RANGE(m)'], around(f).cells.map(c => [c.id, c.type, c.x.toFixed(0), c.y.toFixed(0), c.r]))],
  };
  const tabs = (list, cur, attr) => `<div class="dm-tabs" role="tablist">${list.map(([k, l]) => `<button type="button" role="tab" ${attr}="${k}" aria-selected="${k === cur}">${l}</button>`).join('')}</div>`;
  const seg = (attr, list, cur, label) => `<div class="dm-seg" role="group" aria-label="${label}">${list.map(([k, l]) => `<button ${attr}="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;

  /* ── 화면 ── */
  const clock = t => `${time(t)}:${String(new Date(t).getSeconds()).padStart(2, '0')}`;
  const alive = () => devs.filter(d => d.on);
  function live() {
    const all = fixes.filter(inRange), list = shown(), s = current(list), t = s && tpOf(s), bad = ui.run && ui.alarm;
    const rows = page(list, ui.page, 10);
    return `<div class="dm-chips" role="group" aria-label="측위 방식">${KEYS.map(m => { const e = all.filter(f => f.m === m && !ui.off.has(f.dev.id)).map(errOf).filter(v => v !== null).sort((a, b) => a - b); return `<button class="dm-chip" data-m="${m}" aria-pressed="${ui.m.has(m)}">${key(m)}${M[m].name}<small>${e.length ? meters(quant(e, .5)) + 'm' : '-'}</small></button>`; }).join('')}<span class="dm-sub dm-hide">숫자는 오차 중앙값</span></div>
      <div class="dm-grid dm-2"><div class="dm-box dm-map" data-map>${monMap(list, s)}${zoom}${s ? `<div class="dm-pop">${key(s.m)}<b>${s.ok ? `오차 ${meters(errOf(s))}${errOf(s) === null ? '' : 'm'}` : '측위 실패'}</b><span class="dm-sub">${M[s.m].name}, ${t ? esc(t.name) : '지점 없음'}</span><button class="dm-text" data-log="${s.id}">측위 상세 로그</button></div>` : ''}</div>
        <div class="dm-box"><h5>단말 상태</h5>${alive().map(d => { const f = fixes.findLast(v => v.dev === d && inRange(v)), l = f ? level(f) : ['', 'mute', '대기', '수신한 결과가 없습니다.']; return `<button class="dm-tt${bad && l[0] === 'C' ? ' hot' : ''}" data-dev="${d.id}" aria-pressed="${!ui.off.has(d.id)}">${status(l[1], l[2])}<b>${esc(d.tel)}</b><span>${ui.off.has(d.id) ? '지도와 목록에서 숨겼습니다.' : esc(l[3])}</span></button>`; }).join('') || '<p class="dm-none">모니터링 중인 번호가 없습니다.</p>'}</div></div>
      ${tabs([['list', '리스트'], ...Object.entries(INFO).map(([k, v]) => [k, v[0]])], ui.tab, 'data-tab')}
      ${ui.tab !== 'list' ? (s ? `<p class="dm-sub" style="margin-bottom:10px">${clock(s.at)} ${M[s.m].name} 결과의 정보입니다.</p>${INFO[ui.tab][1](s)}` : '<p class="dm-none">표시할 측위 결과가 없습니다.</p>') : `<div class="dm-bar"><p>총 <b>${num(list.length)}</b>건</p>${ui.sel ? '<button class="dm-btn" data-follow>최신 결과 따라가기</button>' : ''}</div>
      <div class="dm-scroll"><table class="dm-t"><thead><tr><th>측위시간</th><th class="dm-hide">단말 번호</th><th>측위방식</th><th class="r">TP오차(m)</th><th class="r dm-hide">소요시간</th><th>성공여부</th><th class="r dm-hide dm-mid">고도(m)</th><th></th></tr></thead><tbody>${rows.map(f => `<tr data-row data-mk="${f.id}" class="${f === s ? 'cur' : ''}"><td><button class="lk">${clock(f.at)}</button></td><td class="dm-hide">${esc(f.dev.tel)}</td><td>${key(f.m)}${M[f.m].name.replace(' 측위', '')}</td><td class="r">${meters(errOf(f))}</td><td class="r dm-hide">${f.dur.toFixed(1)}초</td><td>${status(f.ok ? 'ok' : 'bad off', f.ok ? '성공' : '실패')}</td><td class="r dm-hide dm-mid">${f.ok ? f.alt.toFixed(1) : '-'}</td><td class="r"><button class="dm-text" data-log="${f.id}">상세</button></td></tr>`).join('') || '<tr><td colspan="8" class="dm-none">조건에 맞는 측위 결과가 없습니다.</td></tr>'}</tbody></table></div>${pager(list.length, ui.page, 10)}`}`;
  }
  const state = () => ui.run ? `${status('ok', '모니터링 중')} <span data-upd>${clock(ui.upd)}</span>` : status('mute', '모니터링 멈춤');
  const pct = v => v === null ? '-' : v.toFixed(1), tone = (v, w, b) => v === null ? '' : v < b ? 'bad' : v < w ? 'warn' : '';
  function result() {
    const ts = tps.filter(t => q.res.includes(t.id)).sort((a, b) => a.from - b.from); if (!ts.length) return '<p class="dm-none">측정 지점을 선택하고 계산을 눌러 주세요.</p>';
    const of = new Map(ts.map(t => [t, fixes.filter(f => tpOf(f) === t)])), all = [...of.values()].flat(), total = calc(all, q.m);
    const cells = c => `<td class="r">${c.ok}/${c.req}</td><td class="r"><span class="lv ${tone(c.rate, 90, 70)}">${pct(c.rate)}</span></td><td class="r">${meters(c.acc)}</td><td class="r dm-hide">${c.sec === null ? '-' : c.sec.toFixed(1)}</td>`;
    const block = (name, list) => {
      const ds = [...new Set(list.filter(f => f.m === q.m).map(f => f.dev))], models = [...new Set(ds.map(d => d.model))];
      return `<tr class="grp"><th colspan="7" scope="rowgroup">${esc(name)}</th></tr>${ds.map(d => `<tr><td>${esc(d.tel)}</td><td class="dm-hide">${esc(d.model)}</td><td class="dm-hide">${esc(d.svc)}</td>${cells(calc(list.filter(f => f.dev === d), q.m))}</tr>`).join('')}${models.length > 1 ? models.map(m => `<tr class="sum"><td>${esc(m)} 합계</td><td class="dm-hide"></td><td class="dm-hide"></td>${cells(calc(list.filter(f => f.dev.model === m), q.m))}</tr>`).join('') : ''}<tr class="sum"><td><b>전체</b></td><td class="dm-hide"></td><td class="dm-hide"></td>${cells(calc(list, q.m))}</tr>`;
    };
    return `<div class="dm-bar"><p><b style="font-size:16px">전체 합산</b> <span class="dm-sub">지점 ${ts.length}곳</span></p>${seg('data-by', [['p50', 'P50'], ['p90', 'P90'], ['avg', '평균']], q.by, '정확도 기준')}<button class="dm-btn" data-iqr aria-pressed="${q.iqr}">이상치 제거 ${q.iqr ? 'ON' : 'OFF'}</button></div>
      <div class="dm-grid dm-kpi">${KEYS.map(m => { const c = calc(all, m); return `<button data-qm="${m}" aria-pressed="${m === q.m}"><span>${key(m)}${M[m].name}</span><strong>${meters(c.acc)}</strong> <small>m</small><span>충족률 ${pct(c.rate)}%</span></button>`; }).join('')}</div>
      <p class="dm-sub" style="margin-bottom:18px">충족률은 성공한 ${M[q.m].name} 중 오차가 ${M[q.m].limit}m 이내인 비율입니다.${q.iqr ? ` 정확도에서 이상치 ${total.cut}건을 제외했습니다.` : ''}</p>
      <div class="dm-scroll"><table class="dm-t"><thead><tr><th>전화번호</th><th class="dm-hide">모델</th><th class="dm-hide">서비스</th><th class="r">성공/요청</th><th class="r">충족률(%)</th><th class="r">정확도(m)</th><th class="r dm-hide">응답 시간(초)</th></tr></thead><tbody>${ts.map(t => block(t.name, of.get(t))).join('')}</tbody></table></div>`;
  }
  const views = {
    qi() {
      const list = qTps(), isToday = q.date === today();
      return `<div class="dm-head"><h4>품질 지표 현황</h4><button class="dm-btn" data-down ${q.res.length ? '' : 'disabled'}>다운로드</button></div>
        <form class="dm-filter" data-f="qi"><label class="dm-f">측정일<input type="date" name="date" value="${q.date}"></label><label class="dm-f wide">측정 시간<span class="dm-range"><input type="time" name="t0" value="${q.t0}" aria-label="시작 시간">~<input type="time" name="t1" value="${q.t1}" aria-label="종료 시간"></span></label><button class="dm-btn on">지점 조회</button></form>
        <div class="dm-scroll"><table class="dm-t"><thead><tr><th><input type="checkbox" data-qall aria-label="지점 모두 선택"${list.length && list.every(t => q.pick.has(t.id)) ? ' checked' : ''}></th><th>지점 명</th><th>측정 시간</th><th class="dm-hide">환경</th><th class="dm-hide">실내/외</th></tr></thead><tbody>${list.map(t => `<tr><td><input type="checkbox" data-qp="${t.id}" aria-label="${esc(t.name)} 선택"${q.pick.has(t.id) ? ' checked' : ''}></td><td class="cut">${esc(t.name)}</td><td>${time(t.from)} ~ ${time(t.to)}</td><td class="dm-hide">${t.env}</td><td class="dm-hide">${t.io}</td></tr>`).join('') || '<tr><td colspan="5" class="dm-none">이 시간에 등록한 측정 지점이 없습니다.</td></tr>'}</tbody></table></div>
        <div class="dm-bar" style="margin:16px 0 30px"><p class="dm-sub">${isToday ? '오늘 측정한 지점은 새 결과가 들어올 때마다 다시 계산합니다.' : ''}</p>${isToday ? `<button class="dm-btn on" data-qlive>${q.live ? '모니터링 중지' : '모니터링 시작'}</button>` : `<button class="dm-btn on" data-qcalc>계산</button>`}</div>
        <div data-live>${result()}</div>`;
    },
    mon: () => `<div class="dm-head"><h4>모니터링</h4><span class="dm-sub" data-state aria-live="off">${state()}</span><button class="dm-btn" data-alarm aria-pressed="${ui.alarm}">알람 ${ui.alarm ? 'ON' : 'OFF'}</button><button class="dm-btn" data-events>이벤트 이력</button><button class="dm-btn on" data-run>${ui.run ? '모니터링 중지' : '모니터링 시작'}</button></div>
        <form class="dm-filter" data-f="mon"><label class="dm-f wide">조회 기간<span class="dm-range"><input type="date" name="from" value="${ui.from}" aria-label="시작일">~<input type="date" name="to" value="${ui.to}" aria-label="종료일"></span></label><button class="dm-btn">조회</button><label class="dm-f" style="margin-left:auto">엔진 모드<select data-mode>${options(Object.entries(MODES).map(([k, v]) => [k, v[0]]), ui.mode)}</select></label></form>
        <div data-live>${live()}</div>`,
    tp() {
      const list = tps.filter(t => day(t.from) === pt.date).sort((a, b) => a.from - b.from), z = ui.c.z, s = list.find(t => t.id === pt.sel), p = pt.pin;
      return `<div class="dm-head"><h4>측정 지점 관리</h4><button class="dm-btn on" data-tpnew>TP 추가</button></div>
        <div class="dm-bar"><p>총 <b>${list.length}</b>건</p><input class="dm-in-s" type="date" data-tpdate value="${pt.date}" aria-label="측정일"></div>
        <div class="dm-grid dm-2"><div class="dm-scroll"><table class="dm-t"><thead><tr><th>지점 명</th><th>시작</th><th>종료</th><th class="dm-mid">수동 계산</th><th></th></tr></thead><tbody>${list.map(t => `<tr data-row data-tprow="${t.id}" class="${t === s ? 'cur' : ''}"><td class="cut"><button class="lk">${esc(t.name)}</button></td><td>${time(t.from)}</td><td>${time(t.to)}</td><td class="dm-mid">${t.manual ? '사용' : '-'}</td><td class="r"><button class="dm-text" data-tpedit="${t.id}">수정</button></td></tr>`).join('') || '<tr><td colspan="5" class="dm-none">등록한 지점이 없습니다.<br>지도에서 위치를 눌러 추가해 보세요.</td></tr>'}</tbody></table></div>
        <div class="dm-box dm-map add" data-map>${svg(ui.c, `${s ? rings(s, z) : ''}${list.map(t => tpMark(t, z, t === s)).join('')}${p ? `<g pointer-events="none"><circle cx="${p.x * z}" cy="${p.y * z}" r="9" fill="var(--accent-fill)" stroke="#fff" stroke-width="3"/></g>` : ''}`, '측정 지점 지도')}${zoom}<div class="dm-pop">${p ? `<b>선택한 위치</b><span class="dm-sub">X ${p.x}, Y ${p.y}</span><button class="dm-text" data-tpnew>여기에 TP 추가</button>` : '<span class="dm-sub">지도의 빈 곳을 누르면 그 위치에 TP를 추가할 수 있습니다.</span>'}</div></div></div>`;
    },
    no() {
      const list = devs.filter(d => d.tel.replace(/-/g, '').includes(nb.tel.replace(/\D/g, ''))).sort((a, b) => b.at - a.at);
      return `<div class="dm-head"><h4>측정 번호 관리</h4><button class="dm-btn on" data-nonew>번호 등록</button></div>
        <form class="dm-filter" data-f="no"><label class="dm-f">전화번호<input name="tel" value="${esc(nb.tel)}" inputmode="tel" placeholder="예: 1001"></label><button class="dm-btn on">검색</button></form>
        <div class="dm-bar"><p>총 <b>${list.length}</b>건</p></div>
        <div class="dm-scroll"><table class="dm-t"><thead><tr><th>전화번호</th><th class="dm-hide">모델</th><th class="dm-hide dm-mid">설명</th><th class="dm-hide">기압보정</th><th class="dm-hide dm-mid">등록자 ID</th><th class="dm-hide dm-mid">등록일</th><th>모니터링</th><th></th></tr></thead><tbody>${page(list, nb.page, 20).map(d => `<tr><td>${esc(d.tel)}</td><td class="dm-hide cut">${esc(d.model)}</td><td class="dm-hide dm-mid cut">${esc(d.memo) || '-'}</td><td class="dm-hide">${d.baro ? '사용' : '-'}</td><td class="dm-hide dm-mid">${d.by}</td><td class="dm-hide dm-mid">${day(d.at)}</td><td><input class="dm-sw" type="checkbox" role="switch" data-on="${d.id}" aria-label="${esc(d.tel)} 모니터링"${d.on ? ' checked' : ''}></td><td class="r"><button class="dm-text" data-noedit="${d.id}">수정</button></td></tr>`).join('') || '<tr><td colspan="8" class="dm-none">검색한 번호가 없습니다.</td></tr>'}</tbody></table></div>${pager(list.length, nb.page, 20)}`;
    },
  };
  const A = app(root, { name: '품질측정 모니터링', start: 'mon', views, menu: [['', 'qi', '품질 지표'], ['', 'mon', '모니터링'], ['기준 정보', 'tp', '측정 지점'], ['', 'no', '측정 번호']] });
  const swap = () => A.keep(() => { const el = A.main.querySelector('[data-live]'); if (el) el.innerHTML = A.is('mon') ? live() : result(); });

  /* 지도 중심을 부드럽게 옮깁니다 */
  function pan(x, y) {
    const from = A.main.querySelector('.w')?.style.transform; ui.c = { ...ui.c, x, y }; A.is('mon') ? swap() : A.draw();
    const g = A.main.querySelector('.w');
    if (from && g && from !== g.style.transform && !matchMedia('(prefers-reduced-motion:reduce)').matches) g.animate([{ transform: from }, { transform: g.style.transform }], { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  const pick = f => { ui.sel = f.id; const t = tpOf(f); t ? pan(t.x, t.y) : pan(f.x, f.y); };

  /* ── 작은 창 ── */
  function logSheet(f) {
    const t = tpOf(f), a = around(f), z = 1.15, e = errOf(f), c = t || { x: f.sx, y: f.sy };
    const json = { requestTime: `${day(f.at)} ${clock(f.at)}`, method: M[f.m].name, result: f.ok ? 'SUCCESS' : 'FAIL', position: f.ok ? { x: +f.x.toFixed(1), y: +f.y.toFixed(1), altitude: +f.alt.toFixed(1) } : null, ...(a.alts.length ? { selected: M[a.src].name, candidates: a.alts.map(v => ({ method: M[v.m].name, x: +v.x.toFixed(1), y: +v.y.toFixed(1) })) } : {}), apCount: a.aps.length, satelliteCount: a.sats.length, servingCell: a.cells[0].id };
    const body = k => k === 'log' ? `<pre class="dm-log" tabindex="0">${esc(JSON.stringify(json, null, 2))}</pre>` : INFO[k][1](f);
    const bar = k => tabs([['log', '로그'], ...Object.entries(INFO).map(([n, v]) => [n, v[0]])], k, 'data-lt') + body(k);
    const kv = [['요청 시간', clock(f.at)], ['응답 시간', clock(f.at + f.dur * 1000)], ['소요 시간', `${f.dur.toFixed(1)}초`], ['측정 번호', esc(f.dev.tel)], ['측위 지역', t ? esc(t.name) : '-'], ['측위 방식', f.m === 'F' ? `복합 (${M[a.src].name.replace(' 측위', '')})` : M[f.m].name], ['TP오차', e === null ? '-' : `${meters(e)}m`], ['성공 여부', status(f.ok ? 'ok' : 'bad off', f.ok ? '성공' : '실패')]];
    const s = A.sheet('측위 상세 로그', `<div class="dm-split"><dl class="dm-kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><div><div class="dm-box dm-map">${svg({ ...c, z }, `${t ? rings(t, z) : ''}${t ? `<path d="M${t.x * z - 8} ${t.y * z}h16M${t.x * z} ${t.y * z - 8}v16" stroke="var(--text)" stroke-width="2.5"/>` : ''}${a.alts.map(v => shape(v.m, v.x * z, v.y * z, 7, `fill="#fff" stroke="${M[v.m].color}" stroke-width="2.5"`)).join('')}${f.ok ? `${t ? `<path d="M${t.x * z} ${t.y * z}L${f.x * z} ${f.y * z}" stroke="var(--text)" stroke-width="2"/>` : ''}${shape(f.m, f.x * z, f.y * z, 8, `fill="${M[f.m].color}" stroke="#fff" stroke-width="2"`)}` : ''}`, '측위 결과와 측정 지점')}</div>${a.alts.length ? `<p class="dm-sub dm-legend">복합 측위에 쓴 후보 ${a.alts.map(v => `<span>${key(v.m)}${M[v.m].name.replace(' 측위', '')}</span>`).join('')}</p>` : ''}</div></div><div data-ltbox>${bar('log')}</div>`);
    s.classList.add('wide');
    s.addEventListener('click', ev => { const b = ev.target.closest('[data-lt]'); if (b) { const k = b.dataset.lt; s.querySelector('[data-ltbox]').innerHTML = bar(k); s.querySelector(`[data-lt="${k}"]`).focus({ preventScroll: true }); } });
  }
  /* 두 번 눌러야 지워집니다 */
  const delBtn = '<button type="button" class="dm-text dm-del" data-del>삭제</button>';
  const onDel = (s, fn) => s.querySelector('[data-del]')?.addEventListener('click', e => { const b = e.currentTarget; if (b.dataset.del) { fn(); s.close(); } else { b.dataset.del = '1'; b.textContent = '한 번 더 누르면 삭제합니다'; } });
  function tpSheet(t) {
    const p = t || { ...(pt.pin || { x: Math.round(ui.c.x), y: Math.round(ui.c.y) }), name: '', env: '도심', io: '실외', manual: false, from: new Date(`${pt.date}T09:00`).getTime(), to: new Date(`${pt.date}T10:00`).getTime() };
    const dt = v => `${day(v)}T${time(v)}`, radio = `<fieldset class="dm-radio"><legend>실내/외</legend>${INOUT.map(v => `<label><input type="radio" name="io" value="${v}"${v === p.io ? ' checked' : ''}>${v}</label>`).join('')}</fieldset>`;
    const s = A.sheet(t ? 'TP 수정' : 'TP 추가', `<label class="dm-f">지점 명<input name="name" maxlength="20" value="${esc(p.name)}" placeholder="예: 바다 광장"></label><div class="dm-pair dm-pair-m"><label class="dm-f">시작 시간<input type="datetime-local" name="from" value="${dt(p.from)}"></label><label class="dm-f">종료 시간<input type="datetime-local" name="to" value="${dt(p.to)}"></label></div><div class="dm-pair"><label class="dm-f">X 좌표(m)<input type="number" step="any" name="x" value="${p.x}"></label><label class="dm-f">Y 좌표(m)<input type="number" step="any" name="y" value="${p.y}"></label></div><label class="dm-f">환경<select name="env">${options(ENV.map(v => [v, v]), p.env)}</select></label>${radio}<fieldset class="dm-check"><label><input type="checkbox" name="manual"${p.manual ? ' checked' : ''}>수동 계산</label></fieldset>${t ? delBtn : ''}`, t ? '수정' : '추가', d => {
      const v = { name: d.get('name').trim(), from: new Date(d.get('from')).getTime(), to: new Date(d.get('to')).getTime(), x: parseFloat(d.get('x')), y: parseFloat(d.get('y')), env: d.get('env'), io: d.get('io'), manual: d.has('manual') };
      if (!v.name) return '지점 명을 입력해 주세요.';
      if (!(v.from < v.to)) return '종료 시간은 시작 시간보다 늦어야 합니다.';
      if (!(v.x >= 0 && v.x <= 1600 && v.y >= 0 && v.y <= 1000)) return '좌표는 X 0~1600, Y 0~1000 안에서 입력해 주세요.';
      const clash = tps.find(o => o !== t && v.from < o.to && v.to > o.from); if (clash) return `${clash.name} 측정 시간과 겹칩니다. 시간을 바꿔 주세요.`;
      const moved = t && (t.x !== v.x || t.y !== v.y || t.from !== v.from || t.to !== v.to), o = t ? Object.assign(t, v) : { id: ++seq, ...v }; if (!t) tps.push(o);
      Object.assign(pt, { date: day(o.from), sel: o.id, pin: null }); pan(o.x, o.y);
      A.toast(t ? (moved ? '지점을 수정하고 오차를 다시 계산했습니다' : '지점을 수정했습니다') : `${o.name} 지점을 추가했습니다`);
    });
    onDel(s, () => { tps.splice(tps.indexOf(t), 1); q.pick.delete(t.id); q.res = q.res.filter(i => i !== t.id); pt.sel = null; A.draw(); A.toast(`${t.name} 지점을 삭제했습니다`); });
  }
  function noSheet(d) {
    const v = d || { tel: '', model: '', svc: 'SVC-A', memo: '', baro: false };
    const s = A.sheet(d ? '번호 수정' : '번호 등록', `<label class="dm-f">전화번호<input name="tel" inputmode="tel" maxlength="13" value="${esc(v.tel)}" placeholder="010-0000-0000" autocomplete="off"${d ? ' readonly' : ''}></label><div class="dm-pair"><label class="dm-f">모델<input name="model" maxlength="20" value="${esc(v.model)}" placeholder="예: 예시폰 A"></label><label class="dm-f">서비스<select name="svc">${options([['SVC-A', 'SVC-A'], ['SVC-B', 'SVC-B']], v.svc)}</select></label></div><label class="dm-f">설명<input name="memo" maxlength="30" value="${esc(v.memo)}"></label><fieldset class="dm-check"><label><input type="checkbox" name="baro"${v.baro ? ' checked' : ''}>기압 보정 사용</label></fieldset>${d ? delBtn : '<p class="dm-sub">실제 번호 대신 예시 번호를 넣어 주세요. 입력한 값은 저장되거나 전송되지 않습니다.</p>'}`, d ? '수정' : '등록', f => {
      const n = f.get('tel').replace(/\D/g, ''), tel = n.replace(/^(\d{3})(\d{4})(\d{4})$/, '$1-$2-$3'), model = f.get('model').trim();
      if (!/^010\d{8}$/.test(n)) return '전화번호를 010-0000-0000 형식으로 입력해 주세요.';
      if (!d && devs.some(o => o.tel === tel)) return '이미 등록한 번호입니다.';
      if (!model) return '모델을 입력해 주세요.';
      const o = { model, svc: f.get('svc'), memo: f.get('memo').trim(), baro: f.has('baro') };
      d ? Object.assign(d, o) : devs.push({ id: ++seq, tel, on: true, by: 'demo01', at: Date.now(), ...o });
      if (!d) Object.assign(nb, { tel: '', page: 1 }); A.draw(); A.toast(d ? '번호 정보를 수정했습니다' : '번호를 등록하고 모니터링에 추가했습니다');
    });
    onDel(s, () => { devs.splice(devs.indexOf(d), 1); for (let i = fixes.length; i--;) if (fixes[i].dev === d) fixes.splice(i, 1); A.draw(); A.toast(`${d.tel} 번호를 삭제했습니다`); });
  }
  function eventSheet() {
    const l = fixes.filter(f => inRange(f) && level(f)[0] !== 'I').reverse();
    A.sheet('이벤트 이력', l.length ? `<p class="dm-sub">총 ${l.length}건${l.length > 50 ? ' 중 최근 50건' : ''}</p>${table(['발생 시각', '단말 번호', '상태', '이벤트 내용'], l.slice(0, 50).map(f => { const v = level(f); return [`${stamp(f.at).slice(5)}`, esc(f.dev.tel), status(v[1], v[2]), v[3]]; }))}` : '<p class="dm-none">발생한 이벤트가 없습니다.</p>').classList.add('wide');
  }
  function downSheet() {
    const s = A.sheet('다운로드', `<fieldset class="dm-radio"><legend>종류</legend>${[['report', '보고서'], ['log', '이력'], ['json', 'JSON']].map(([k, l], i) => `<label><input type="radio" name="kind" value="${k}"${i ? '' : ' checked'}>${l}</label>`).join('')}</fieldset><fieldset class="dm-check"><label data-for="log json" hidden><input type="checkbox" name="full">상세 정보 포함</label><label data-for="json" hidden><input type="checkbox" name="pretty" checked>JSON 줄바꿈해서 보기 좋게</label></fieldset>`, '다운로드', d => {
      const kind = d.get('kind'), full = d.has('full'), ts = tps.filter(t => q.res.includes(t.id)), name = `품질지표_${q.date}`;
      const rows = ts.flatMap(t => fixes.filter(f => tpOf(f) === t).map(f => ({ t, f })));
      if (kind === 'report') csv(`${name}_보고서.csv`, [['지점 명', '측위 방식', '성공', '요청', '충족률(%)', '정확도(m)', '응답 시간(초)'], ...ts.flatMap(t => KEYS.map(m => { const c = calc(rows.filter(r => r.t === t).map(r => r.f), m); return [t.name, M[m].name, c.ok, c.req, pct(c.rate), meters(c.acc), c.sec === null ? '-' : c.sec.toFixed(1)]; }))]);
      else {
        const out = rows.map(({ t, f }) => ({ time: `${day(f.at)} ${clock(f.at)}`, point: t.name, tel: f.dev.tel, method: M[f.m].name, success: f.ok, error: f.ok ? +errOf(f).toFixed(1) : null, seconds: +f.dur.toFixed(1), ...(full ? { x: f.ok ? +f.x.toFixed(1) : null, y: f.ok ? +f.y.toFixed(1) : null, model: f.dev.model, service: f.dev.svc } : {}) }));
        if (kind === 'json') save(`${name}.json`, JSON.stringify(out, null, d.has('pretty') ? 2 : 0), 'application/json');
        else csv(`${name}_이력.csv`, [['측위시간', '지점 명', '전화번호', '측위 방식', '성공', 'TP오차(m)', '소요시간(초)', ...(full ? ['X', 'Y', '모델', '서비스'] : [])], ...out.map(o => Object.values(o).map(v => v === true ? '성공' : v === false ? '실패' : v ?? '-'))]);
      }
      A.toast('파일을 만들었습니다');
    });
    s.addEventListener('change', () => { const k = s.querySelector('[name=kind]:checked').value; s.querySelectorAll('[data-for]').forEach(l => { l.hidden = !l.dataset.for.includes(k); }); });
  }

  /* ── 동작 ── */
  const byId = (l, v) => l.find(o => o.id === +v);
  const world = e => { const g = A.main.querySelector('.w'), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(g.getScreenCTM().inverse()); return { x: Math.round(p.x / ui.c.z), y: Math.round(p.y / ui.c.z) }; };
  const inMap = p => p.x >= 0 && p.x <= 1600 && p.y >= 0 && p.y <= 1000;
  let drag = null, dragged = false;
  A.on('pointerdown', e => { dragged = false; if (e.pointerType === 'mouse' && e.button === 0 && e.target.closest('[data-map] svg')) drag = { x: e.clientX, y: e.clientY, c: { ...ui.c }, k: A.main.querySelector('.w').getScreenCTM().a }; });
  A.on('pointermove', e => {
    if (!drag) return; if (!e.buttons) { drag = null; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!dragged && Math.hypot(dx, dy) < 5) return; dragged = true;
    const k = drag.k * ui.c.z; ui.c.x = Math.min(1700, Math.max(-100, drag.c.x - dx / k)); ui.c.y = Math.min(1100, Math.max(-100, drag.c.y - dy / k)); A.main.querySelector('.w').style.transform = move(ui.c);
  });
  A.on('pointerup', () => { drag = null; });
  A.on('contextmenu', e => { if (A.is('tp') && e.target.closest('[data-map] svg')) { e.preventDefault(); const p = world(e); if (inMap(p)) { pt.pin = p; A.draw(); tpSheet(); } } });
  A.on('keydown', e => { const g = e.target.closest('g[data-tp]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tapTp(byId(tps, g.dataset.tp)); } });
  function tapTp(t) { if (A.is('tp')) { if (pt.sel === t.id) return tpSheet(t); pt.sel = t.id; pt.pin = null; } pan(t.x, t.y); }
  const toggle = (set, k) => set.has(k) ? set.delete(k) : set.add(k);

  A.on('click', e => {
    if (dragged) { dragged = false; return; }
    const hit = s => e.target.closest(s); let b;
    if ((b = hit('[data-z]'))) { ui.c.z = Math.min(3, Math.max(.6, ui.c.z * b.dataset.z)); A.is('mon') ? swap() : A.keep(A.draw); return; }
    if ((b = hit('[data-log]'))) return logSheet(byId(fixes, b.dataset.log));
    if ((b = hit('[data-mk]'))) return pick(byId(fixes, b.dataset.mk));
    if ((b = hit('g[data-tp]'))) return tapTp(byId(tps, b.dataset.tp));
    if ((b = hit('[data-m]'))) { toggle(ui.m, b.dataset.m); ui.page = 1; return swap(); }
    if ((b = hit('[data-dev]'))) { toggle(ui.off, +b.dataset.dev); ui.page = 1; return swap(); }
    if ((b = hit('[data-tab]'))) { ui.tab = b.dataset.tab; return swap(); }
    if (hit('[data-follow]')) { ui.sel = null; ui.page = 1; const s = current(shown()), t = s && tpOf(s); return t ? pan(t.x, t.y) : swap(); }
    if (hit('[data-alarm]')) { ui.alarm = !ui.alarm; return A.keep(A.draw); }
    if (hit('[data-events]')) return eventSheet();
    if (hit('[data-run]')) { if (!ui.run && ui.to < today()) return A.toast('지난 날짜는 조회만 할 수 있습니다. 종료일을 오늘로 바꿔 주세요.'); ui.run = !ui.run; return A.keep(A.draw); }
    if ((b = hit('[data-page]'))) { (A.is('mon') ? ui : nb).page = +b.dataset.page; return A.is('mon') ? swap() : A.keep(A.draw); }
    if ((b = hit('[data-qm]'))) { q.m = b.dataset.qm; return swap(); }
    if ((b = hit('[data-by]'))) { q.by = b.dataset.by; return swap(); }
    if (hit('[data-iqr]')) { q.iqr = !q.iqr; return swap(); }
    if (hit('[data-qcalc]') || hit('[data-qlive]')) {
      const ids = qTps().filter(t => q.pick.has(t.id)).map(t => t.id);
      if (!q.live && !ids.length) return A.toast('측정 지점을 한 곳 이상 선택해 주세요.');
      if (hit('[data-qlive]')) q.live = !q.live; q.res = ids.length ? ids : q.res; return A.keep(A.draw);
    }
    if (hit('[data-down]')) return downSheet();
    if (hit('[data-tpnew]')) return tpSheet();
    if ((b = hit('[data-tpedit]'))) return tpSheet(byId(tps, b.dataset.tpedit));
    if ((b = hit('[data-tprow]'))) { const t = byId(tps, b.dataset.tprow); pt.sel = t.id; pt.pin = null; return pan(t.x, t.y); }
    if (A.is('tp') && hit('[data-map] svg')) { const p = world(e); if (inMap(p)) { pt.pin = p; A.draw(); } return; }
    if (hit('[data-nonew]')) return noSheet();
    if ((b = hit('[data-noedit]'))) return noSheet(byId(devs, b.dataset.noedit));
  });
  A.on('change', e => {
    const t = e.target, d = t.dataset;
    if (d.qp) { toggle(q.pick, +d.qp); A.keep(A.draw); }
    else if ('qall' in d) { qTps().forEach(p => t.checked ? q.pick.add(p.id) : q.pick.delete(p.id)); A.keep(A.draw); }
    else if ('tpdate' in d) { if (!t.value) return; Object.assign(pt, { date: t.value, sel: null, pin: null }); A.keep(A.draw); }
    else if (d.on) { const v = byId(devs, d.on); v.on = t.checked; A.toast(`${v.tel} 모니터링을 ${v.on ? '켰습니다' : '껐습니다'}`); }
    else if ('mode' in d) {
      const k = t.value; t.value = ui.mode;
      A.sheet('엔진 모드 변경', `<p><b>${MODES[k][0]}</b> 모드로 변경하시겠습니까?<br><span class="dm-sub">이후 들어오는 측위 결과부터 적용됩니다.</span></p>`, '변경하기', () => { ui.mode = k; A.draw(); A.toast(`${MODES[k][0]} 모드로 변경했습니다`); });
    }
  });
  A.on('submit', e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), k = e.target.dataset.f;
    if (k === 'mon') { if (!f.from || !f.to || f.from > f.to) return A.toast('시작일은 종료일보다 늦을 수 없습니다.'); Object.assign(ui, f, { page: 1, sel: null }); if (ui.to < today()) ui.run = false; const s = current(shown()), t = s && tpOf(s); if (t) Object.assign(ui.c, { x: t.x, y: t.y }); A.draw(); }
    if (k === 'qi') { if (!f.date || !f.t0 || !f.t1 || f.t0 > f.t1) return A.toast('시작 시간은 종료 시간보다 늦을 수 없습니다.'); Object.assign(q, f, { live: false, res: [] }); q.pick.clear(); qTps().forEach(t => q.pick.add(t.id)); A.draw(); }
    if (k === 'no') { Object.assign(nb, f, { page: 1 }); A.draw(); }
  });

  /* 새 측위 결과 수신: 실제 시스템의 실시간 수신을 짧은 주기로 흉내 냅니다 */
  let turn = 0;
  A.every(TICK, () => {
    if (!ui.run && !q.live) return; const ds = alive(); if (!ds.length) return;
    const at = Date.now(), tp = tpOf({ at }); if (!tp) return;
    const m = KEYS[turn % 4], d = ds[Math.floor(turn++ / 4) % ds.length];
    measure(tp, d, m, at, MODES[ui.mode][1][m] ?? 1); ui.upd = at;
    if (A.is('mon') && ui.run) {
      const l = level(fixes[fixes.length - 1]); if (ui.alarm && l[0] === 'C') A.toast(`${d.tel} ${l[3]}`);
      if (!drag) swap(); A.main.querySelector('[data-state]').innerHTML = state();
    } else if (A.is('qi') && q.live) swap();
  });
  return A.destroy;
};
