/* 수사기관 요청 백오피스 체험 화면. 절차만 재현합니다. 기관, 문서, 번호, 이력은 모두 지어낸 더미 데이터이고 위치는 만들지도 보여 주지도 않습니다. */
Demos.police = root => {
  const { esc, day, time, stamp, num, options, status, sizes, page, pager, csv, charts, app } = DemoKit, C = charts();
  const MIN = 6e4, DAY = 864e5, now = Date.now(), D0 = { page: 1, size: 10 };
  let seed = 20241; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, pick = l => l[Math.floor(rnd() * l.length)];

  /* ── 기준 정보 ── */
  const ORG = ['기관 A', '기관 B', '기관 C', '기관 D'], HQ = ['1본부', '2본부', '3본부'], SEND = ['SMS', 'MMS'];
  const EVERY = [[5, '5분'], [10, '10분'], [15, '15분'], [30, '30분'], [60, '1시간'], [180, '3시간'], [360, '6시간']], every = m => EVERY.find(e => e[0] === +m)?.[1] || '';
  const ERR = [['E101', '단말 전원이 꺼져 있습니다.'], ['E102', '응답 시간이 지났습니다.'], ['E201', '서비스 지역을 벗어났습니다.']], MERR = ['M301', '수신 번호로 전달하지 못했습니다.'];
  const tel = n => `0100000${String(n).padStart(4, '0')}`, mask = n => `010-****-${n.slice(-4)}`, digits = s => s.replace(/\D/g, ''), same = l => l.map(v => [v, v]);
  const today = () => day(Date.now()), shift = (d, n) => { const t = new Date(d + 'T12:00'); t.setDate(t.getDate() + n); return day(t); }, end = d => new Date(shift(d, 1) + 'T00:00').getTime() - 1;

  /* ── 등록과 처리 이력. 등록 한 건이 주기마다 조회와 메시지 이력을 남기고, 통계는 그 이력을 그대로 셉니다 ── */
  const regs = [], logs = { loc: [], sms: [] }; let docNo = 0, trId = 700100;
  const base = new Date(new Date(now).getFullYear(), new Date(now).getMonth() - 3, 1).getTime(), doc = n => `DOC-${new Date(now).getFullYear()}-${String(n).padStart(4, '0')}`;
  const put = (k, o) => { if (o.at >= base) logs[k].push(o); };
  function lookup(r, at, kind) {
    const ok = rnd() < .93, from = { at, kind, reg: r.id, org: r.org, team: r.team, hq: r.hq };
    put('loc', { ...from, num: r.tgt, ok, err: ok ? null : pick(ERR), type: rnd() < .8 ? '현재' : '최근' });
    if (ok && (!r.chg || rnd() < .4)) notify(r, at, '결과 안내');
  }
  const notify = (r, at, kind) => r.offs.forEach(n => { const ok = rnd() < .975; put('sms', { at, kind, reg: r.id, org: r.org, team: r.team, hq: r.hq, num: n, ok, err: ok ? null : MERR }); });
  const note = (r, at, kind, text) => r.hist.unshift({ at, kind, text });
  // 다음 처리 시각이 지난 만큼 이력을 만듭니다
  function run(r, until) { let n = 0; if (r.st !== 'on') return n; const lim = Math.min(until, end(r.to)); while (r.next <= lim) { lookup(r, r.next, '예약'); r.next += r.iv * MIN; n++; } return n; }
  function create(o, at) {
    const r = { id: `TR${++trId}`, st: 'on', hist: [], at, ...o }; r.next = Math.max(at + 3000, new Date(r.from + 'T00:00').getTime());
    note(r, at, '등록', `${every(r.iv)}마다 ${r.chg ? '위치가 바뀌었을 때 ' : ''}${r.send}로 안내`); regs.push(r); return r;
  }
  for (let t = base - 5 * DAY; t < now - 40 * MIN; t += (9 + rnd() * 42) * 36e5) {
    const o = Math.floor(rnd() * rnd() * 4), n = rnd() < .25 ? 2 : 1, at = Math.floor(t), k = ++docNo;
    const set = { doc: doc(k), org: ORG[o], team: `${'ABCD'[o]}-${1 + Math.floor(rnd() * 3)}팀`, by: `요청자 ${1 + Math.floor(rnd() * 6)}`, rcv: `담당자 ${1 + Math.floor(rnd() * 4)}`, hq: pick(HQ), rec: day(at), from: day(at), to: shift(day(at), 5), iv: pick([30, 60, 60, 180, 180, 360]), chg: rnd() < .3, send: rnd() < .7 ? 'SMS' : 'MMS', offs: Array.from({ length: rnd() < .3 ? 2 : 1 }, () => tel(5001 + Math.floor(rnd() * 12))) };
    for (let j = 0; j < n; j++) {
      const r = create({ ...set, tgt: tel(1000 + k * 3 + j) }, at), x = rnd(), stop = at + (1 + rnd() * 3) * DAY; notify(r, at, '등록 안내');
      if (x < .05) { r.st = 'fail'; note(r, at + 2000, '예약 실패', '예약을 설정하지 못했습니다.'); }
      else if (x < .24 && stop < now) { run(r, stop); r.st = x < .16 ? 'stop' : 'del'; note(r, stop, r.st === 'stop' ? '정지' : '삭제', '요청에 따라 처리'); }
      else run(r, now);
    }
  }
  for (let t = base; t < now - MIN; t += (3 + rnd() * 12) * 36e5) { const o = Math.floor(rnd() * 4); lookup({ id: '', org: ORG[o], team: `${'ABCD'[o]}-1팀`, hq: pick(HQ), tgt: tel(2000 + Math.floor(rnd() * 90)), offs: [tel(5001 + o)] }, Math.floor(t), '단일'); }
  const order = () => Object.values(logs).forEach(l => l.sort((a, b) => a.at - b.at)); order();

  const STATE = { on: ['ok', '등록중'], wait: ['info', '시작 전'], end: ['mute', '기간 만료'], stop: ['warn', '추적 정지'], del: ['mute off', '삭제됨'], fail: ['bad off', '예약 실패'] };
  const state = r => r.st !== 'on' ? r.st : today() > r.to ? 'end' : today() < r.from ? 'wait' : 'on', live = r => ['on', 'wait'].includes(state(r)), badge = r => status(...STATE[state(r)]);

  /* ── 화면 상태 ── */
  const blank = () => ({ doc: '', by: '', team: '', org: '', rec: today(), term: 'auto', from: today(), to: shift(today(), 5), iv: '', chg: false, tgts: [''], send: '', offs: [''] });
  let d = blank();
  const H0 = () => ({ ...D0, from: shift(today(), -30), to: today(), hq: '', org: '', st: '', doc: '', team: '', num: '' });
  const fh = H0(), fu = { ...D0, k: 'loc', from: shift(today(), -2), to: today(), kind: '', hq: '', org: '', team: '', num: '', ok: '' };
  const fs = { ...D0, k: 'loc', from: shift(today(), -14), to: today(), by: 'D', res: 'ok', hq: '', org: '', team: '' };
  const ui = { step: 0, reg: null, fresh: new Set() }, KIND = [['loc', '위치 조회'], ['sms', '메시지 전송']];

  /* ── 공통 조각 ── */
  const tabs = cur => `<div class="dm-tabs" role="tablist" aria-label="이력 종류">${KIND.map(([k, l]) => `<button type="button" role="tab" data-k="${k}" aria-selected="${k === cur}">${l}</button>`).join('')}</div>`;
  const sel = (label, name, list, cur) => `<label class="dm-f">${label}<select name="${name}">${options(list, cur, '전체')}</select></label>`;
  const inp = (label, name, v, more = '') => `<label class="dm-f">${label}<input name="${name}" size="10" value="${esc(v)}" ${more}></label>`;
  const range = (label, f, min) => `<label class="dm-f wide">${label}<span class="dm-range"><input type="date" name="from" value="${f.from}" ${min ? `min="${day(base)}"` : ''} max="${today()}" aria-label="시작일">~<input type="date" name="to" value="${f.to}" max="${today()}" aria-label="종료일"></span></label>`;
  const rate = (ok, n) => n ? (ok / n * 100).toFixed(1) : '-', kv = l => l.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  const result = l => l.ok ? status('ok', '성공') : `<button class="st bad off" data-err="${logs[fu.k].indexOf(l)}">실패</button>`;

  /* ── 위치 등록 ── */
  const STEPS = ['요청 정보', '전송 설정', '내용 확인'];
  const numbers = (k, label, max) => `<fieldset class="dm-check dm-nums"><legend>${label}</legend>${d[k].map((v, i) => `<div><input data-n="${k}" data-i="${i}" inputmode="numeric" maxlength="13" value="${esc(v)}" placeholder="010-0000-0000" autocomplete="off" aria-label="${label} ${i + 1}">${d[k].length > 1 ? `<button type="button" class="dm-text dm-del" data-cut="${k}" data-i="${i}" aria-label="${label} ${i + 1} 삭제">삭제</button>` : ''}</div>`).join('')}${d[k].length < max ? `<button type="button" class="dm-text" data-more="${k}">번호 추가</button>` : ''}</fieldset>`;
  const field = (label, k, more = '') => `<label class="dm-f">${label}<input data-d="${k}" value="${esc(d[k])}" autocomplete="off" ${more}></label>`;
  const review = () => `<dl class="dm-kv">${kv([['문서 번호', esc(d.doc)], ['요청 기관', `${d.org} ${esc(d.team)}`], ['요청자', esc(d.by)], ['접수 일자', d.rec], ['제공 기간', `${d.from} ~ ${d.to}`], ['전송 주기', `${every(d.iv)}${d.chg ? ', 위치 변동 시' : ''}`], ['전송 타입', d.send], ['대상 번호', d.tgts.map(n => `<span>${mask(digits(n))}</span>`).join('')], ['담당자 번호', d.offs.map(n => `<span>${mask(digits(n))}</span>`).join('')]])}</dl>`;
  const FORM = [
    () => `<div class="dm-grid dm-two"><div class="dm-f">문서 번호<button type="button" class="dm-pick" data-doc>${d.doc ? `<b>${esc(d.doc)}</b><span>다시 확인</span>` : '<span>눌러서 중복 확인</span>'}</button></div>
      <label class="dm-f">요청 기관<select data-d="org">${options(same(ORG), d.org, '선택')}</select></label>${field('요청자', 'by', 'maxlength="20" placeholder="예: 요청자 1"')}${field('세부 기관', 'team', 'maxlength="15" placeholder="예: A-1팀"')}
      ${field('접수 일자', 'rec', `type="date" max="${today()}"`)}<label class="dm-f">전송 주기<select data-d="iv">${options(EVERY, d.iv, '선택')}</select></label>
      <fieldset class="dm-radio" style="grid-template-columns:1fr 1fr"><legend>제공 기간</legend>${[['auto', '5일'], ['direct', '직접 선택']].map(([k, l]) => `<label><input type="radio" name="term" data-d="term" value="${k}"${d.term === k ? ' checked' : ''}>${l}</label>`).join('')}</fieldset>
      <div class="dm-f">시작일과 종료일<span class="dm-range">${['from', 'to'].map((k, i) => `<input type="date" data-d="${k}" value="${d[k]}" min="${today()}" aria-label="${i ? '종료일' : '시작일'}"${d.term === 'auto' ? ' disabled' : ''}>`).join('~')}</span></div></div>
      <label class="dm-chg"><input type="checkbox" data-d="chg"${d.chg ? ' checked' : ''}> 위치가 바뀌었을 때만 메시지 전송</label>${numbers('tgts', '대상 번호', 5)}`,
    () => `<fieldset class="dm-radio" style="grid-template-columns:1fr 1fr"><legend>전송 타입</legend>${SEND.map(k => `<label><input type="radio" name="send" data-d="send" value="${k}"${d.send === k ? ' checked' : ''}>${k}</label>`).join('')}</fieldset>${numbers('offs', '담당자 번호', 10)}<p class="dm-sub">조회 결과를 안내할 번호입니다. 10개까지 넣을 수 있습니다.</p>`,
    review,
  ];
  // 잘못된 첫 항목의 [안내, 선택자]를 돌려줍니다
  function wrong(step) {
    const nums = (k, label) => { const l = d[k].map(digits), i = l.findIndex(n => !/^0100000\d{4}$/.test(n)), j = l.findIndex((n, x) => l.indexOf(n) !== x); return i >= 0 ? [`${label} ${i + 1}: 010-0000으로 시작하는 예시 번호 11자리를 입력해 주세요.`, `[data-n=${k}][data-i="${i}"]`] : j >= 0 ? [`${label} ${j + 1}: 같은 번호가 있습니다.`, `[data-n=${k}][data-i="${j}"]`] : null; };
    const need = (k, m) => !String(d[k]).trim() && [m, `[data-d=${k}]`];
    return step === 0 ? (!d.doc && ['문서 번호를 확인해 주세요.', '[data-doc]']) || need('org', '요청 기관을 선택해 주세요.') || need('by', '요청자를 입력해 주세요.') || need('team', '세부 기관을 입력해 주세요.') || need('rec', '접수 일자를 선택해 주세요.') || need('iv', '전송 주기를 선택해 주세요.') || need('from', '시작일을 선택해 주세요.') || need('to', '종료일을 선택해 주세요.') || ((d.from >= d.to || d.to < today()) && ['종료일은 시작일보다 나중이어야 합니다.', '[data-d=to]']) || nums('tgts', '대상 번호')
      : step === 1 ? need('send', '전송 타입을 선택해 주세요.') || nums('offs', '담당자 번호') : null;
  }

  /* ── 조회 ── */
  const hit = (l, f) => (!f.hq || l.hq === f.hq) && (!f.org || l.org === f.org) && l.team.toLowerCase().includes((f.team || '').trim().toLowerCase());
  const hisList = () => regs.filter(r => r.rec >= fh.from && r.rec <= fh.to && hit(r, fh) && (!fh.st || state(r) === fh.st) && r.doc.toLowerCase().includes(fh.doc.trim().toLowerCase()) && r.tgt.includes(digits(fh.num))).sort((a, b) => b.at - a.at || (b.id < a.id ? -1 : 1));
  const between = (f, l) => { const a = new Date(f.from + 'T00:00').getTime(), b = end(f.to); return l.filter(x => x.at >= a && x.at <= b && hit(x, f)); };
  const useList = () => between(fu, logs[fu.k]).filter(l => (fu.k === 'sms' || !fu.kind || l.kind === fu.kind) && (!fu.ok || l.ok === (fu.ok === 'ok')) && l.num.includes(digits(fu.num))).reverse();
  function stat() {
    const cut = fs.by === 'D' ? 10 : 7, rows = new Map(); for (let x = fs.from; x <= fs.to; x = shift(x, 1)) rows.set(x.slice(0, cut), { date: x.slice(0, cut), n: 0, ok: 0 });
    between(fs, logs[fs.k]).forEach(l => { const r = rows.get(day(l.at).slice(0, cut)); r.n++; r.ok += l.ok; });
    const asc = [...rows.values()], part = asc.length > 1 && asc[asc.length - 1].date === today().slice(0, cut), sum = k => asc.reduce((a, r) => a + r[k], 0);
    return { rows: [...asc].reverse(), chart: part ? asc.slice(0, -1) : asc, part, n: sum('n'), ok: sum('ok') };
  }
  const resName = () => fs.res === 'ok' ? '성공' : '실패', resN = r => fs.res === 'ok' ? r.ok : r.n - r.ok;

  /* ── 화면 ── */
  const kpis = l => `<div class="dm-grid dm-kpi dm-kpis">${l.map(([a, b, c]) => `<div><span>${a}</span><strong>${b}</strong> <small>${c}</small></div>`).join('')}</div>`;
  const table = (head, rows, none) => `<div class="dm-scroll"><table class="dm-t"><thead><tr>${head}</tr></thead><tbody>${rows || `<tr><td colspan="9" class="dm-none">${none}</td></tr>`}</tbody></table></div>`;
  function useLive() {
    const l = useList(), ok = l.filter(x => x.ok).length, loc = fu.k === 'loc';
    return `${kpis([[loc ? '총 조회' : '총 전송', num(l.length), '건'], ['성공', num(ok), '건'], ['실패', num(l.length - ok), '건'], ['성공률', rate(ok, l.length), '%']])}<div class="dm-bar"><p>총 <b>${num(l.length)}</b>건</p>${sizes(fu.size)}</div>
      ${table(`<th>${loc ? '조회' : '전송'} 일시</th><th class="dm-hide">구분</th><th class="dm-hide">세부 기관</th><th>${loc ? '대상자' : '수신자'}</th>${loc ? '<th class="dm-hide">타입</th>' : ''}<th class="dm-hide">본부</th><th>결과</th>`, page(l, fu.page, fu.size).map(x => `<tr><td><span class="dm-hide">${day(x.at).slice(0, 5)}</span>${stamp(x.at).slice(5)}</td><td class="dm-hide">${x.kind}${loc ? ' 조회' : ''}</td><td class="dm-hide">${x.org} ${esc(x.team)}</td><td>${mask(x.num)}</td>${loc ? `<td class="dm-hide">${x.ok ? x.type : '없음'}</td>` : ''}<td class="dm-hide">${x.hq}</td><td>${result(x)}</td></tr>`).join(''), '조건에 맞는 이력이 없습니다.')}${pager(l.length, fu.page, fu.size)}`;
  }
  function detLive() {
    const r = ui.reg, l = logs.loc.filter(x => x.reg === r.id), last = l.slice(-6).reverse(), s = state(r), at = { wait: 1, on: 2 }[s] ?? (s === 'fail' ? 1 : 3);
    return `<ol class="dm-flow">${['접수', '예약 설정', '조회와 전송', s === 'del' ? '삭제' : s === 'stop' ? '정지' : '종료'].map((x, i) => `<li class="${i <= at ? 'on' : ''}"${i === at ? ' aria-current="step"' : ''}>${x}</li>`).join('')}</ol>
      <div class="dm-grid dm-11"><section class="dm-sec"><h5>변경 이력</h5>${r.hist.map(h => `<div class="dm-hist"><b>${h.kind}</b><span>${stamp(h.at)}</span><p>${esc(h.text)}</p></div>`).join('')}</section>
      <section class="dm-sec"><h5>최근 처리 <span class="dm-sub">총 ${num(l.length)}건, 성공 ${num(l.filter(x => x.ok).length)}건</span></h5>${last.map(x => `<div class="dm-hist"><b>${x.ok ? '조회 성공' : '조회 실패'}</b><span>${stamp(x.at)}</span><p>${x.ok ? `${x.type} 위치로 응답` : esc(x.err[1])}</p></div>`).join('') || `<p class="dm-none">${s === 'on' ? '첫 처리를 기다리고 있습니다.' : '처리한 이력이 없습니다.'}</p>`}</section></div>`;
  }
  const views = {
    reg: () => `<div class="dm-head"><h4 tabindex="-1">위치 등록</h4>${ui.step ? '' : '<button class="dm-btn" data-sample>예시 값 채우기</button>'}</div>
      <ol class="dm-flow dm-flow3">${STEPS.map((l, i) => `<li class="${i <= ui.step ? 'on' : ''}"${i === ui.step ? ' aria-current="step"' : ''}>${i + 1}단계 ${l}</li>`).join('')}</ol>
      <form class="dm-reg" data-f="reg" novalidate>${FORM[ui.step]()}<p class="dm-err" data-fail role="alert"></p><div class="dm-acts">${ui.step ? '<button type="button" class="dm-btn" data-back>이전</button>' : ''}<button class="dm-btn on">${ui.step < 2 ? '다음' : '등록'}</button></div></form>`,
    his() {
      const l = hisList();
      return `<div class="dm-head"><h4>등록 이력 조회</h4></div><form class="dm-filter" data-f="his" novalidate>${range('접수 기간', fh)}${sel('본부', 'hq', same(HQ), fh.hq)}${sel('요청 기관', 'org', same(ORG), fh.org)}${sel('상태', 'st', Object.entries(STATE).map(([k, v]) => [k, v[1]]), fh.st)}${inp('문서 번호', 'doc', fh.doc)}${inp('세부 기관', 'team', fh.team)}${inp('대상 번호', 'num', fh.num, 'inputmode="numeric"')}<button class="dm-btn on">검색</button></form>
        <div class="dm-bar"><p>총 <b>${num(l.length)}</b>건</p>${sizes(fh.size)}</div>${table('<th class="dm-hide">접수 일자</th><th>문서 번호</th><th class="dm-hide">세부 기관</th><th>대상자</th><th class="dm-hide dm-mid">담당자 번호</th><th class="dm-hide dm-mid">협조 기간</th><th class="dm-hide">접수자</th><th>상태</th>', page(l, fh.page, fh.size).map(r => `<tr data-row data-reg="${r.id}" class="${ui.fresh.has(r.id) ? 'cur' : ''}"><td class="dm-hide">${r.rec}</td><td class="cut dm-docno"><button class="lk">${esc(r.doc)}</button></td><td class="dm-hide">${r.org} ${esc(r.team)}</td><td>${mask(r.tgt)}</td><td class="dm-hide dm-mid">${mask(r.offs[0])}${r.offs.length > 1 ? ` 외 ${r.offs.length - 1}` : ''}</td><td class="dm-hide dm-mid">${r.from.slice(5)} ~ ${r.to.slice(5)}</td><td class="dm-hide">${r.rcv}</td><td>${badge(r)}</td></tr>`).join(''), '조건에 맞는 등록 이력이 없습니다.')}${pager(l.length, fh.page, fh.size)}`;
    },
    'his/detail'() {
      const r = ui.reg, on = live(r);
      return `<div class="dm-head"><h4>등록 이력 상세</h4>${badge(r)}<button class="dm-btn" data-go="his">목록</button></div>
        <dl class="dm-facts dm-facts4">${[['문서 번호', `<span class="dm-clip">${esc(r.doc)}</span>`], ['대상자', mask(r.tgt)], ['요청 기관', r.org], ['세부 기관', esc(r.team)], ['접수자', r.rcv], ['본부', r.hq], ['접수 일자', r.rec], ['트래킹 ID', r.id]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
        <dl class="dm-kv">${kv([['협조 기간', `${r.from} ~ ${r.to}`], ['전송 주기', `${every(r.iv)}${r.chg ? ', 위치 변동 시' : ''}`], ['전송 타입', r.send], ['담당자 번호', r.offs.map(n => `<span>${mask(n)}</span>`).join('')]])}</dl>
        ${on ? '<div class="dm-acts dm-do"><button class="dm-btn" data-del>등록 삭제</button><button class="dm-btn" data-stop>추적 정지</button><button class="dm-btn on" data-edit>변경</button></div>' : ''}
        <div data-live>${detLive()}</div><p class="dm-sub" style="margin-top:22px">체험 화면은 처리 절차만 보여 주며 위치 정보는 담지 않습니다.</p>`;
    },
    use: () => `<div class="dm-head"><h4>사용 이력</h4></div>${tabs(fu.k)}<form class="dm-filter" data-f="use" novalidate>${range('조회 기간', fu, true)}${fu.k === 'loc' ? sel('구분', 'kind', [['예약', '예약 조회'], ['단일', '단일 조회']], fu.kind) : ''}${sel('본부', 'hq', same(HQ), fu.hq)}${sel('요청 기관', 'org', same(ORG), fu.org)}${sel('결과', 'ok', [['ok', '성공'], ['no', '실패']], fu.ok)}${inp('세부 기관', 'team', fu.team)}${inp(fu.k === 'loc' ? '대상자' : '수신자', 'num', fu.num, 'inputmode="numeric"')}<button class="dm-btn on">검색</button></form><div data-live>${useLive()}</div>`,
    stat() {
      const s = stat(), name = KIND.find(k => k[0] === fs.k)[1], color = fs.res === 'ok' ? '#0a9468' : '#c9620c';
      return `<div class="dm-head"><h4>운영 통계</h4><button class="dm-btn" data-csv>CSV 다운로드</button></div>${tabs(fs.k)}
        <form class="dm-filter" data-f="stat" novalidate>${range('접수 일자', fs, true)}<label class="dm-f">시간 구분<select name="by">${options([['D', '일별'], ['M', '월별']], fs.by)}</select></label><label class="dm-f">분류<select name="res">${options([['ok', '성공'], ['no', '실패']], fs.res)}</select></label>${sel('본부', 'hq', same(HQ), fs.hq)}${sel('요청 기관', 'org', same(ORG), fs.org)}${inp('세부 기관', 'team', fs.team)}<button class="dm-btn on">검색</button></form>
        ${kpis([['총 요청', num(s.n), '건'], ['성공', num(s.ok), '건'], ['실패', num(s.n - s.ok), '건'], ['성공률', rate(s.ok, s.n), '%']])}
        <div class="dm-charts">${C.plot('st', `${name} 추이`, s.chart.map(r => r.date), [{ name: '총 요청', color: '#0071e3', data: s.chart.map(r => r.n) }, { name: resName(), color, data: s.chart.map(resN) }])}</div>
        <div class="dm-bar"><p>총 <b>${num(s.rows.length)}</b>건${s.part ? ` <span class="dm-sub">집계 중인 ${fs.by === 'D' ? '오늘' : '이번 달'}은 표에만 표시합니다.</span>` : ''}</p>${sizes(fs.size)}</div>
        ${table(`<th>날짜</th><th class="r">총 요청 수</th><th class="r">${resName()} 횟수</th><th class="r">비율(%)</th>`, page(s.rows, fs.page, fs.size).map(r => `<tr><td>${r.date}</td><td class="r">${num(r.n)}</td><td class="r">${num(resN(r))}</td><td class="r">${rate(resN(r), r.n)}</td></tr>`).join(''), '')}${pager(s.rows.length, fs.page, fs.size)}`;
    },
  };

  const A = app(root, { name: '수사기관 요청 관리', start: 'reg', views, menu: [['', 'reg', '위치 등록'], ['이력 관리', 'his', '등록 이력'], ['', 'use', '사용 이력'], ['통계 관리', 'stat', '운영 통계']] });
  const $ = s => A.main.querySelector(s), draw = () => A.keep(A.draw), F = { his: fh, use: fu, stat: fs }, cur = () => F[Object.keys(F).find(k => A.is(k))]; C.bind(A);

  /* ── 동작 ── */
  const step = n => { ui.step = n; A.draw(); $('h4').focus({ preventScroll: true }); root.scrollIntoView({ block: 'nearest' }); };
  const check = f => !f.from || !f.to || f.from > f.to ? '시작일은 종료일보다 늦을 수 없습니다.' : f.to > today() ? '오늘까지만 조회할 수 있습니다.' : !A.is('his') && f.from < day(base) ? `${day(base)} 이후로 조회해 주세요.` : '';
  const adopt = () => { const el = $('[data-f]'), f = Object.fromEntries(new FormData(el)); if (!check(f)) Object.assign(cur(), f); };
  function register() {
    const at = Date.now(), bad = [], ok = [], base = { doc: d.doc, org: d.org, team: d.team.trim(), by: d.by.trim(), rcv: '담당자 1', hq: HQ[0], rec: d.rec, from: d.from, to: d.to, iv: +d.iv, chg: d.chg, send: d.send, offs: d.offs.map(digits) };
    d.tgts.map(digits).forEach(tgt => regs.some(r => r.tgt === tgt && live(r)) ? bad.push(tgt) : ok.push(create({ ...base, tgt }, at)));
    if (ok[0]) { notify(ok[0], at, '등록 안내'); order(); d = blank(); ui.step = 0; ui.fresh = new Set(ok.map(r => r.id)); Object.assign(fh, H0(), { from: base.rec < H0().from ? base.rec : H0().from }); A.draw(); }
    const list = `<dl class="dm-kv">${kv([['요청', `${ok.length + bad.length}건`], ['등록', `${ok.length}건`], ['실패', bad.length ? bad.map(n => `<span>${mask(n)} 이미 등록 중인 번호</span>`).join('') : '0건']])}</dl>`;
    // 확인 창이 닫힌 다음에 결과 창을 엽니다
    queueMicrotask(() => ok[0] ? A.sheet('등록 결과', `${list}<p class="dm-sub">담당자 번호 ${base.offs.length}곳에 등록 안내를 보냈습니다.</p>`, '등록 이력 보기', () => A.go('his'), '닫기') : A.sheet('등록 결과', `<p>등록 요청이 모두 실패했습니다.</p>${list}`));
  }
  function edit() {
    const r = ui.reg;
    A.sheet('등록 이력 변경', `<p>${mask(r.tgt)}, ${esc(r.doc)}</p><div class="dm-pair dm-pair-m"><label class="dm-f">시작일<input type="date" name="from" value="${r.from}"></label><label class="dm-f">종료일<input type="date" name="to" value="${r.to}" min="${today()}"></label></div><div class="dm-pair"><label class="dm-f">전송 주기<select name="iv">${options(EVERY, r.iv)}</select></label><label class="dm-f">전송 타입<select name="send">${options(same(SEND), r.send)}</select></label></div><label class="dm-chg"><input type="checkbox" name="chg"${r.chg ? ' checked' : ''}> 위치가 바뀌었을 때만 메시지 전송</label>`, '변경', f => {
      const n = { from: f.get('from'), to: f.get('to'), iv: +f.get('iv'), send: f.get('send'), chg: !!f.get('chg') };
      if (!n.from || !n.to || n.from >= n.to) return '종료일은 시작일보다 나중이어야 합니다.';
      if (n.to < today()) return '종료일은 오늘이거나 그 뒤여야 합니다.';
      const yes = v => v ? '사용' : '사용 안 함', diff = [['협조 기간', `${r.from} ~ ${r.to}`, `${n.from} ~ ${n.to}`], ['전송 주기', every(r.iv), every(n.iv)], ['전송 타입', r.send, n.send], ['위치 변동 시', yes(r.chg), yes(n.chg)]].filter(x => x[1] !== x[2]);
      if (!diff.length) return '바꾼 내용이 없습니다.';
      queueMicrotask(() => A.sheet('변경하시겠습니까?', `<div class="dm-diff">${diff.map(x => `<div>${status('info', '변경')}<b>${x[0]}</b><span>${x[1]} → ${x[2]}</span></div>`).join('')}</div>`, '확인', () => {
        const at = Date.now(); if (n.iv !== r.iv || n.from !== r.from) r.next = Math.max(at + (n.iv === r.iv ? 3000 : n.iv * MIN), new Date(n.from + 'T00:00').getTime());
        Object.assign(r, n); note(r, at, '변경', diff.map(x => `${x[0]}: ${x[1]} → ${x[2]}`).join(', ')); A.draw(); A.toast('등록 이력을 변경했습니다');
      }));
    });
  }
  function close(kind) {
    const r = ui.reg, stop = kind === 'stop';
    A.sheet(stop ? '추적을 정지하시겠습니까?' : '등록 이력을 삭제하시겠습니까?', `<p>대상 번호 ${mask(r.tgt)}</p><p class="dm-sub">${stop ? '예약한 조회와 메시지 전송을 멈춥니다.' : '예약을 해제하고 삭제 이력을 남깁니다.'}</p>`, stop ? '정지' : '삭제', () => { r.st = kind; note(r, Date.now(), stop ? '정지' : '삭제', '화면에서 처리'); A.draw(); A.toast(stop ? '추적을 정지했습니다' : '등록 이력을 삭제했습니다'); });
  }
  A.on('click', e => {
    const on = s => e.target.closest(s); let b;
    if (on('[data-sample]')) { let n = 1001; const free = () => { while (regs.some(r => r.tgt === tel(n) && live(r))) n++; return tel(n++); }; d = { ...blank(), doc: doc(docNo + 1), org: ORG[0], by: '요청자 1', team: 'A-1팀', iv: '10', tgts: [free(), free()], send: 'SMS', offs: [tel(5001)] }; return draw(); }
    if (on('[data-doc]')) return A.sheet('문서 번호 중복 확인', `<label class="dm-f">문서 번호<input name="doc" maxlength="20" value="${esc(d.doc || doc(docNo + 1))}" autocomplete="off"></label><p class="dm-sub">${doc(1)}처럼 이미 쓴 번호는 사용할 수 없습니다.</p>`, '사용', f => { const v = f.get('doc').trim(); if (!v) return '문서 번호를 입력해 주세요.'; if (regs.some(r => r.doc.toLowerCase() === v.toLowerCase())) return `${v} 문서는 이미 등록되어 있습니다.`; d.doc = v; A.draw(); });
    if (on('[data-back]')) return step(ui.step - 1);
    if ((b = on('[data-more]'))) { const k = b.dataset.more; d[k].push(''); A.draw(); return $(`[data-n=${k}][data-i="${d[k].length - 1}"]`).focus(); }
    if ((b = on('[data-cut]'))) { const k = b.dataset.cut; d[k].splice(+b.dataset.i, 1); A.draw(); return $(`[data-n=${k}][data-i="${Math.min(+b.dataset.i, d[k].length - 1)}"]`).focus(); }
    if ((b = on('[data-reg]'))) { ui.reg = regs.find(r => r.id === b.dataset.reg); return A.go('his/detail'); }
    if (on('[data-edit]')) return edit(); if (on('[data-stop]')) return close('stop'); if (on('[data-del]')) return close('del');
    if ((b = on('[data-err]'))) { const l = logs[fu.k][+b.dataset.err]; return A.sheet(fu.k === 'loc' ? '조회 실패 상세' : '전송 실패 상세', `<dl class="dm-kv">${kv([[fu.k === 'loc' ? '대상 번호' : '수신 번호', mask(l.num)], ['일시', stamp(l.at)], ['에러 코드', l.err[0]], ['에러 메시지', l.err[1]]])}</dl>`); }
    if ((b = on('[data-k]'))) { adopt(); Object.assign(cur(), { k: b.dataset.k, page: 1 }); return draw(); }
    if ((b = on('[data-page]'))) { cur().page = +b.dataset.page; return draw(); }
    if (on('[data-csv]')) { csv(`운영통계_${KIND.find(k => k[0] === fs.k)[1]}_${fs.from}_${fs.to}.csv`, [['날짜', '총 요청 수', `${resName()} 횟수`, '비율(%)'], ...stat().rows.map(r => [r.date, r.n, resN(r), rate(resN(r), r.n)])]); A.toast('통계를 저장했습니다'); }
  });
  const read = e => { const t = e.target, s = t.dataset; if (s.n || s.d) $('[data-fail]').textContent = ''; if (s.n) d[s.n][+s.i] = t.value; else if (s.d) d[s.d] = t.type === 'checkbox' ? t.checked : t.value; };
  A.on('input', read);
  A.on('change', e => {
    read(e); const t = e.target;
    if (t.dataset.d === 'term') { if (d.term === 'auto') Object.assign(d, { from: today(), to: shift(today(), 5) }); A.draw(); $(`[data-d=term][value=${d.term}]`).focus(); }
    if ('size' in t.dataset) { Object.assign(cur(), { size: +t.value, page: 1 }); draw(); }
  });
  A.on('submit', e => {
    e.preventDefault();
    if (e.target.dataset.f === 'reg') {
      const w = wrong(ui.step); if (w) { $('[data-fail]').textContent = w[0]; return $(w[1])?.focus(); }
      return ui.step < 2 ? step(ui.step + 1) : A.sheet('아래 정보로 등록하시겠습니까?', review(), '확인', register);
    }
    const f = Object.fromEntries(new FormData(e.target)), m = check(f); if (m) return A.toast(m);
    Object.assign(cur(), f, { page: 1 }); A.draw();
  });
  A.every(1000, () => {
    if (!regs.reduce((n, r) => n + run(r, Date.now()), 0)) return; order();
    if (A.is('use') || A.is('his/detail')) A.keep(() => { $('[data-live]').innerHTML = A.is('use') ? useLive() : detLive(); });
  });
  return A.destroy;
};
