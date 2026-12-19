/* 쿠폰 백오피스 체험 화면. 판매처, 거래처, 상품, 금액, 번호는 모두 지어낸 더미 데이터입니다. */
Demos.coupon = root => {
  const { esc, day, time, stamp, num, options, status, sizes, page, pager, csv, app } = DemoKit;
  let seed = 909; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pickOne = a => a[Math.floor(rnd() * a.length)];
  const MIN = 6e4, DAY = 864e5, now = Date.now(), won = n => num(Math.round(n)) + '원', D0 = { page: 1, size: 10 };

  /* ── 기준 정보 ── */
  const CH = ['예시몰', '샘플마켓', '데모채널'], CU = [['예시상사', 0], ['샘플통신', 0], ['가상생명', 1], ['더미교육', 1], ['테스트식품', 2]];
  const CATE = ['커피', '편의점', '외식', '상품권'], PRV = ['공급사 A', '공급사 B', '공급사 C'], BRAND = ['브랜드 가', '브랜드 나', '브랜드 다', '브랜드 라'];
  const TYPE = { C: '금액 고정', M: '금액 입력' }, USE = { B: '교환권', A: '금액권' }, SET = { G: '발행분', U: '사용분', R: '실사용분' };
  const products = [['아메리카노', 4500, 0, 8], ['카페라테 세트', 9800, 0, 7], ['디저트 케이크', 6500, 0, 9], ['편의점 5천원권', 5000, 1, 3], ['편의점 1만원권', 10000, 1, 3], ['컵라면 교환권', 1500, 1, 5], ['치킨 세트', 23000, 2, 6], ['버거 세트', 8900, 2, 8], ['피자 라지', 29900, 2, 10], ['모바일 상품권 1만원', 10000, 3, 2], ['모바일 상품권 5만원', 50000, 3, 2], ['자유금액 상품권', 0, 3, 1.5]]
    .map(([name, face, c, fee], i) => ({ id: i + 1, code: `P-${1001 + i}`, ext: `EX-${7300 + i * 7}`, name, send: name, face, fee, buy: Math.round(face * (1 - fee / 100)), type: face ? 'C' : 'M', use: c === 3 || i === 3 || i === 4 ? 'A' : 'B', set: 'GUR'[i % 3], days: [30, 90, 180, 365][i % 4], cate: CATE[c], brand: BRAND[c], prv: PRV[i % 3], stat: i === 5 ? 'F' : 'R', pin: 120 + Math.floor(rnd() * 900) }));
  const MSG = '상품명 : [상품명]\n유효기간 : [유효기간]\n쿠폰번호 : [쿠폰번호]\n매장에서 쿠폰번호를 보여 주세요.';
  const promos = [['신규 가입 감사 쿠폰', 0, [1, 4, 10], 3e6], ['여름 커피 이벤트', 0, [1, 2, 3], 85e4], ['통신 멤버십 혜택', 1, [4, 5, 8], 52e5], ['상담 완료 답례', 2, [10, 11, 12], 42e5], ['만기 고객 감사', 2, [2, 7], 12e4], ['수강 완료 선물', 3, [1, 8], 16e5], ['사내 복지 포인트', 4, [7, 9, 12], 64e5]]
    .map(([name, cu, ids, limit], i) => ({ id: i + 1, code: `PM-${201 + i}`, name, cu, limit, from: day(now - 90 * DAY), to: day(now + (60 + i * 20) * DAY), stat: 'R', send: i === 6 ? '발송 안 함' : 'MMS', cs: '02-000-0000', title: `${name}이 도착했습니다`, msg: MSG, items: ids.map(p => ({ p, margin: 2 })) }));
  promos.push({ id: 8, code: 'PM-208', name: '지난 시즌 이벤트', cu: 1, limit: 0, from: day(now - 200 * DAY), to: day(now - 100 * DAY), stat: 'F', send: 'MMS', cs: '02-000-0000', title: '지난 시즌 이벤트', msg: MSG, items: [{ p: 4, margin: 2 }] });
  const prod = id => products.find(p => p.id === +id), promo = id => promos.find(p => p.id === +id);
  const cuName = i => CU[i][0], chName = i => CH[CU[i][1]], sale = (p, m) => Math.round(p.buy * (1 + m / 100));

  /* ── 주문 ── */
  const ST = { W: ['승인대기', 'warn'], O: ['승인완료', 'info'], R: ['발행중', 'info'], F: ['발행완료', 'ok'], P: ['일시중지', 'bad'], OC: ['발행취소', 'mute'], AC: ['승인취소', 'mute'] };
  const US = { N: ['미사용', 'info'], U: ['사용', 'ok'], C: ['취소', 'warn'], J: ['만료', 'mute'] };
  let seq = 0; const orders = [];
  const phone = () => `0100000${String(1000 + Math.floor(rnd() * 9000))}`, mask = t => { const n = t.replace(/\D/g, ''); return `${n.slice(0, 3)}-****-${n.slice(-4)}`; };
  function order(pm, pd, rows, at, o = {}) {
    const p = prod(pd), v = { id: `OD-${++seq + 3000}`, pm, pd, rows, at, stat: 'W', reserve: 0, go: 0, title: `${pm.name} ${new Date(at).getMonth() + 1}월`, msgTitle: '', add: '', memo: '', by: 'demo01', his: [], ...o };
    v.cnt = rows.reduce((a, r) => a + r.qty, 0); v.am = rows.reduce((a, r) => a + r.qty * r.price, 0); v.name = p.name; orders.push(v); return v;
  }
  const people = (n, price) => Array.from({ length: n }, () => ({ tel: phone(), qty: rnd() < .85 ? 1 : 2, price, use: 'N' }));
  for (let i = 0; i < 84; i++) {
    const pm = promos[Math.floor(rnd() * 7)], it = pickOne(pm.items), p = prod(it.p), at = new Date(now - (59 - i * .7) * DAY).setHours(9 + Math.floor(rnd() * 8), Math.floor(rnd() * 60), 0, 0), age = (now - at) / DAY;
    const o = order(pm, p.id, people(4 + Math.floor(rnd() * 26), p.face || pickOne([5000, 10000, 30000])), at, { stat: 'F', go: at + 12 * MIN, his: [['승인', '', 'demo02', at + 7 * MIN]] });
    o.rows.forEach(r => { const x = rnd(); r.use = x < .05 ? 'C' : x < .05 + Math.min(.72, age / 45) ? 'U' : age > 32 && x > .86 ? 'J' : 'N'; });
  }
  const tomorrow = new Date(now + DAY).setHours(10, 0, 0, 0);
  order(promos[2], 5, people(18, 10000), now - 26 * 60 * MIN, { stat: 'C', kind: 'OC', memo: '명단 오류로 다시 등록' });
  order(promos[5], 8, people(12, 8900), now - 5 * 60 * MIN, { stat: 'O', reserve: tomorrow, go: tomorrow, his: [['승인', '', 'demo02', now - 4 * 60 * MIN]] });
  order(promos[3], 10, people(9, 10000), now - 3 * 60 * MIN, { stat: 'P', memo: '공급사 응답 지연으로 멈춤', his: [['승인', '', 'demo02', now - 170 * MIN]] });
  order(promos[4], 7, people(8, 23000), now - 80 * MIN, { memo: '한도보다 큰 주문' });
  order(promos[0], 1, people(14, 4500), now - 25 * MIN, { title: '신규 가입 2차' });

  const key = o => o.stat === 'C' ? o.kind : o.stat, badge = o => status(ST[key(o)][1], ST[key(o)][0]);
  const open = p => p.stat === 'R' && p.to >= day(Date.now());

  /* ── 화면 상태 ── */
  const blank = () => ({ ch: '', cu: '', pm: '', pd: '', title: '', msgTitle: '', add: '', memo: '', when: 'now', date: day(Date.now() + DAY), h: '10', mi: '00', mode: 'manual', rows: [{ tel: '', qty: 1, price: '' }], file: [] });
  let d = blank();
  const fs = { ...D0, ch: '', cu: '', pm: '', by: '', from: day(now - 30 * DAY), to: day(now + 30 * DAY), stat: '' };
  const fp = { ...D0, name: '', prv: '', cate: '', stat: '', use: '' };
  const fm = { ...D0, ch: '', cu: '', stat: '' };
  const fx = { ...D0, ch: '', cu: '', pm: '', from: day(now - 59 * DAY), to: day(now), view: 'list', unit: 'cnt', sum: false };
  const ui = { o: null, pm: null, fresh: '', pick: new Set(), add: new Set(), del: new Set(), cate: '', name: '' };

  /* ── 공통 조각 ── */
  const chOpt = cur => options(CH.map((c, i) => [i, c]), cur, '전체'), cuOpt = (ch, cur, all) => options(CU.map((c, i) => [i, c[0], c[1]]).filter(c => ch === '' || c[2] === +ch), cur, all);
  const pmOpt = (ch, cu, cur, all, only) => options(promos.filter(p => (ch === '' || CU[p.cu][1] === +ch) && (cu === '' || p.cu === +cu) && (!only || only(p))).map(p => [p.id, p.name]), cur, all);
  const sel = (label, name, opts, attr = '') => `<label class="dm-f">${label}<select name="${name}" ${attr}>${opts}</select></label>`;
  const range = (f, label) => `<label class="dm-f wide">${label}<span class="dm-range"><input type="date" name="from" value="${f.from}" aria-label="시작일">~<input type="date" name="to" value="${f.to}" aria-label="종료일"></span></label>`;
  const radio = (legend, name, map, cur, off) => `<fieldset class="dm-radio" style="grid-template-columns:repeat(${Object.keys(map).length},1fr)"${off ? ' disabled' : ''}><legend>${legend}</legend>${Object.entries(map).map(([k, l]) => `<label><input type="radio" name="${name}" value="${k}"${k === cur ? ' checked' : ''}>${l}</label>`).join('')}</fieldset>`;
  const seg = (attr, list, cur, label) => `<div class="dm-seg" role="group" aria-label="${label}">${list.map(([k, l]) => `<button type="button" ${attr}="${k}" aria-pressed="${k === cur}">${l}</button>`).join('')}</div>`;
  const onoff = s => status(s === 'R' ? 'ok' : 'mute', s === 'R' ? '정상' : '중지');

  /* ── 발송 등록 ── */
  const targets = () => d.mode === 'file' ? d.file : d.rows;
  const priceOf = r => prod(d.pd).type === 'C' ? prod(d.pd).face : parseInt(r.price, 10) || 0;
  const sums = () => targets().reduce((a, r) => { const q = parseInt(r.qty, 10) || 0; return [a[0] + q, a[1] + q * priceOf(r)]; }, [0, 0]);
  function bill() {
    const [c, a] = sums(), p = promo(d.pm), left = p.limit - a, pin = prod(d.pd).pin;
    return `<dl class="dm-kv"><dt>총 건수</dt><dd><b>${num(c)}건</b></dd><dt>총 금액</dt><dd><b class="big">${won(a)}</b></dd><dt>발송 후 한도</dt><dd class="lv ${left < 0 ? 'bad' : ''}">${won(left)}</dd></dl>${left < 0 ? '<p class="dm-err">잔여한도보다 큽니다. 등록은 할 수 있지만 승인할 수 없습니다.</p>' : ''}${c > pin ? '<p class="dm-err">남은 핀보다 많습니다.</p>' : ''}`;
  }
  const fill = (p, g) => p.msg.replace('[상품명]', g.send).replace('[유효기간]', day(Date.now() + g.days * DAY)).replace('[쿠폰번호]', '0000-0000-0000');
  const bubble = () => { const p = promo(d.pm), g = prod(d.pd); return `<b>${esc(d.msgTitle || p.title)}</b>${d.add ? `<p>${esc(d.add)}</p>` : ''}<p>${esc(fill(p, g))}</p><i aria-hidden="true"></i>`; };
  function rowsHtml() {
    const fixed = prod(d.pd).type === 'C';
    if (d.mode === 'file') return `<div class="dm-drop">${d.file.length ? `<p><b>예시_명단.xlsx</b><br><span class="dm-sub">대상자 ${d.file.length}명을 읽었습니다.</span></p><button type="button" class="dm-btn" data-unload>지우기</button>` : '<p>명단 파일로 한 번에 등록합니다.<br><span class="dm-sub">체험 화면에서는 준비된 예시 명단을 사용합니다.</span></p><button type="button" class="dm-btn" data-load>예시 명단 불러오기</button>'}</div>`;
    return d.rows.map((r, i) => `<div class="dm-line"><input data-r="${i}" data-k="tel" inputmode="tel" maxlength="13" value="${esc(r.tel)}" placeholder="전화번호" aria-label="${i + 1}번 전화번호"><input data-r="${i}" data-k="qty" type="number" min="1" value="${esc(r.qty)}" aria-label="${i + 1}번 수량"><input data-r="${i}" data-k="price" type="number" min="1" value="${fixed ? prod(d.pd).face : esc(r.price)}" placeholder="금액" aria-label="${i + 1}번 금액"${fixed ? ' readonly' : ''}><button type="button" class="dm-btn" data-rm="${i}" aria-label="${i + 1}번 대상자 빼기"${d.rows.length < 2 ? ' disabled' : ''}>−</button></div>`).join('') + '<button type="button" class="dm-text" data-plus>대상자 추가</button>';
  }

  /* ── 통계 ── */
  const S = { U: ['사용', '#0071e3'], C: ['취소', '#b8560b'], J: ['만료', '#7a55c7'] }, SK = Object.keys(S);
  function stat() {
    const hit = orders.filter(o => o.stat === 'F' && day(o.go) >= fx.from && day(o.go) <= fx.to && (fx.ch === '' || CU[o.pm.cu][1] === +fx.ch) && (fx.cu === '' || o.pm.cu === +fx.cu) && (fx.pm === '' || o.pm.id === +fx.pm));
    const zero = () => ({ T: 0, N: 0, U: 0, C: 0, J: 0 }), rows = new Map(), days = new Map(), cus = new Map(), total = zero();
    for (let t = new Date(fx.from + 'T12:00'); day(t) <= fx.to; t.setDate(t.getDate() + 1)) days.set(day(t), zero());
    for (const o of hit) {
      const k = [day(o.go), o.pm.id, o.pd].join(), r = rows.get(k) || rows.set(k, { o, day: day(o.go), ...zero() }).get(k), c = cus.get(o.pm.cu) || cus.set(o.pm.cu, zero()).get(o.pm.cu);
      for (const x of o.rows) { const v = fx.unit === 'cnt' ? x.qty : x.qty * x.price; for (const b of [r, c, days.get(r.day), total]) { b.T += v; b[x.use] += v; } }
    }
    return { rows: [...rows.values()].sort((a, b) => b.day.localeCompare(a.day)), days: [...days], cus: [...cus].sort((a, b) => b[1].T - a[1].T), total };
  }
  const unit = () => fx.unit === 'cnt' ? '건' : '원', short = v => v >= 1e8 ? `${+(v / 1e8).toFixed(1)}억` : v >= 1e4 ? `${num(+(v / 1e4).toFixed(1))}만` : num(v);
  const keyDot = k => `<i class="kd" style="background:${S[k][1]}"></i>`;
  const tipRows = v => SK.map(k => `<span>${keyDot(k)}<b>${num(v[k])}${unit()}</b> ${S[k][0]}</span>`).join('');
  let series = [];
  function charts(s) {
    const top = Math.max(1, ...s.cus.map(c => c[1].U + c[1].C + c[1].J)), run = { U: 0, C: 0, J: 0 };
    series = s.days.map(([k, v]) => [k, fx.sum ? { U: run.U += v.U, C: run.C += v.C, J: run.J += v.J } : v]);
    const raw = Math.max(1, ...series.flatMap(([, v]) => SK.map(k => v[k]))), p10 = 10 ** Math.floor(Math.log10(raw)), max = [1, 2, 4, 5, 10].map(n => n * p10).find(n => n >= raw), n = Math.max(1, series.length - 1);
    const x = i => series.length > 1 ? i / n * 100 : 50, y = v => 100 - v / max * 100, ticks = max % 4 ? [0, max / 2, max].filter(Number.isInteger) : [0, max / 4, max / 2, max * .75, max];
    const legend = `<div class="dm-legend dm-sub">${SK.map(k => `<span>${keyDot(k)}${S[k][0]}</span>`).join('')}</div>`;
    return `<section class="dm-sec dm-fig"><h5>거래처별 사용 현황</h5>${legend}<div class="dm-bars">${s.cus.map(([c, v]) => { const t = v.U + v.C + v.J; return `<div class="bar" tabindex="0" data-tipk="${c}" aria-label="${cuName(c)}, 사용 ${num(v.U)}, 취소 ${num(v.C)}, 만료 ${num(v.J)}${unit()}"><span>${cuName(c)}</span><div><u style="width:${t / top * 82}%">${SK.filter(k => v[k]).map(k => `<i style="flex:${v[k]};background:${S[k][1]}"></i>`).join('')}</u><em>${short(t)}</em></div></div>`; }).join('')}</div></section>
      <section class="dm-sec dm-fig"><h5>날짜별 추이</h5><div class="dm-bar" style="margin:12px 0">${legend}<span style="margin-left:auto">${seg('data-sum', [['', '일별'], ['1', '누적']], fx.sum ? '1' : '', '추이 방식')}</span></div>
        <div class="dm-plot" data-plot tabindex="0" role="img" aria-label="날짜별 추이 선 차트. 화살표 키로 날짜를 옮길 수 있고, 같은 값을 리스트에서 볼 수 있습니다.">${ticks.map(t => `<span class="gl" style="top:${y(t)}%"><small>${short(t)}</small></span>`).join('')}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[...SK].reverse().map(k => `<polyline points="${series.map(([, v], i) => `${x(i).toFixed(2)},${y(v[k]).toFixed(2)}`).join(' ')}" fill="none" stroke="${S[k][1]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`).join('')}</svg><div class="cross" hidden></div></div>
        <div class="dm-x dm-px"><span>${fx.from}</span><span>${fx.to}</span></div></section>`;
  }
  const views = {
    reg() {
      const p = d.pm && promo(d.pm), g = d.pd && prod(d.pd), pick = (l, n, o, dis) => sel(l, n, o, `data-c${dis ? ' disabled' : ''}`);
      return `<div class="dm-head"><h4>발송 등록</h4>${d.ch !== '' ? '<button class="dm-btn" data-reset>처음부터</button>' : '<button class="dm-btn" data-sample>예시로 채우기</button>'}</div>
        <div class="dm-filter dm-steps">${pick('판매처', 'ch', options(CH.map((c, i) => [i, c]), d.ch, '선택'))}${pick('거래처', 'cu', d.ch === '' ? '<option value="">선택</option>' : cuOpt(d.ch, d.cu, '선택'), d.ch === '')}${pick('프로모션', 'pm', d.cu === '' ? '<option value="">선택</option>' : pmOpt(d.ch, d.cu, d.pm, '선택', open), d.cu === '')}${pick('상품', 'pd', p ? options(p.items.map(i => prod(i.p)).filter(x => x.stat === 'R').map(x => [x.id, x.name]), d.pd, '선택') : '<option value="">선택</option>', !p)}</div>
        ${!g ? `<p class="dm-none">${p && !p.items.length ? '이 프로모션에 등록한 상품이 없습니다. 프로모션 관리에서 상품을 추가해 주세요.' : '판매처부터 차례로 고르면 발송 정보를 입력할 수 있습니다.'}</p>` : `
        <dl class="dm-facts">${[['발송방법', p.send], ['유효기간', `${g.days}일`], ['액면가', g.face ? won(g.face) : '직접 입력'], ['상품타입', TYPE[g.type]], ['사용유형', USE[g.use]], ['잔여한도', won(p.limit)], ['잔여핀', `${num(g.pin)}개`]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
        <form class="dm-grid dm-2 dm-form" data-f="reg" novalidate><div>
          <label class="dm-f">발송이름<input data-d="title" maxlength="40" value="${esc(d.title)}" placeholder="관리용 이름입니다."></label>
          <label class="dm-f">메시지 제목<input data-d="msgTitle" maxlength="40" value="${esc(d.msgTitle)}" placeholder="비워 두면 프로모션 제목으로 보냅니다."></label>
          <label class="dm-f">추가 메시지<textarea data-d="add" maxlength="200" placeholder="기본 메시지 앞에 들어갑니다.">${esc(d.add)}</textarea></label>
          <label class="dm-f">발송 메모<input data-d="memo" maxlength="80" value="${esc(d.memo)}" placeholder="사용 목적을 적어 주세요."></label>
          ${radio('발송 시간', 'when', { now: '즉시 발송', later: '예약 발송' }, d.when)}
          ${d.when === 'later' ? `<div class="dm-when"><label class="dm-f">예약일<input type="date" data-d="date" min="${day(Date.now())}" value="${d.date}"></label><label class="dm-f">시<select data-d="h">${options(Array.from({ length: 12 }, (_, i) => [String(i + 9).padStart(2, '0'), `${i + 9}시`]), d.h)}</select></label><label class="dm-f">분<select data-d="mi">${options(['00', '10', '20', '30', '40', '50'].map(m => [m, `${m}분`]), d.mi)}</select></label></div>` : ''}
          ${radio('대상자 등록', 'mode', { manual: '건별 발행', file: '업로드 발행' }, d.mode)}<div data-rows>${rowsHtml()}</div></div>
          <aside><div class="dm-msg"><span class="dm-sub">받는 사람에게 보이는 메시지</span><div data-bubble>${bubble()}</div></div><div data-bill aria-live="polite">${bill()}</div><p class="dm-err" data-err role="alert"></p><button class="dm-btn on dm-full">발송 등록</button><p class="dm-sub">실제 번호 대신 예시 번호를 넣어 주세요. 입력한 값은 저장되거나 전송되지 않습니다.</p></aside></form>`}`;
    },
    send() {
      return `<div class="dm-head"><h4>발송 관리</h4><button class="dm-btn on" data-go="reg">발송 등록</button></div>
        <form class="dm-filter" data-f="send">${sel('판매처', 'ch', chOpt(fs.ch), 'data-link')}${sel('거래처', 'cu', cuOpt(fs.ch, fs.cu, '전체'), 'data-link')}${sel('프로모션', 'pm', pmOpt(fs.ch, fs.cu, fs.pm, '전체'))}${sel('상태', 'stat', options(Object.entries(ST).map(([k, v]) => [k, v[0]]), fs.stat, '전체'))}${sel('날짜 기준', 'by', options([['RES', '예약일시']], fs.by, '등록일시'))}${range(fs, '기간')}<button class="dm-btn on">조회</button></form><div data-live>${sendList()}</div>`;
    },
    'send/detail'() {
      const o = ui.o, p = o.pm, k = key(o), go = o.reserve ? stamp(o.reserve) : '즉시 발송';
      const act = { W: '<button class="dm-btn" data-cancel>발행 취소</button><button class="dm-btn on" data-approve>승인</button>', O: o.reserve ? '<button class="dm-btn" data-unapprove>승인 취소</button>' : '', F: '<button class="dm-btn" data-down1>상세 다운로드</button>', P: '<button class="dm-btn on" data-resume>재발송</button>' }[k] || '';
      const step = ['W', 'O', 'R', 'F'].indexOf(k), rows = page(o.rows, ui.more || 1, 1e9).slice(0, (ui.more || 1) * 10);
      return `<div class="dm-head"><h4>${esc(o.title)}</h4>${badge(o)}<button class="dm-btn" data-go="send">목록</button>${act}</div>
        ${step >= 0 ? `<ol class="dm-flow">${['승인대기', '승인완료', '발행중', '발행완료'].map((l, i) => `<li class="${i <= step ? 'on' : ''}"${i === step ? ' aria-current="step"' : ''}>${l}</li>`).join('')}</ol>` : ''}
        ${k === 'W' && o.am > p.limit ? '<p class="dm-note">프로모션 한도가 부족해 승인할 수 없습니다. 프로모션 관리에서 한도를 조정해 주세요.</p>' : ''}${k === 'P' ? `<p class="dm-note">${esc(o.memo)}. 확인 후 재발송할 수 있습니다.</p>` : ''}
        <div class="dm-grid dm-11" style="margin:0 0 32px"><section class="dm-sec"><h5>등록 정보</h5><dl class="dm-kv"><dt>주문ID</dt><dd>${o.id}</dd><dt>거래처</dt><dd>${chName(p.cu)}, ${cuName(p.cu)}</dd><dt>프로모션</dt><dd>${esc(p.name)}</dd><dt>상품</dt><dd>${esc(o.name)}</dd><dt>등록</dt><dd>${stamp(o.at)}, ${o.by}</dd><dt>발송 시간</dt><dd>${go}</dd><dt>메모</dt><dd>${esc(o.memo) || '-'}</dd></dl></section>
        <section class="dm-sec"><h5>금액과 한도</h5><dl class="dm-kv"><dt>총 건수</dt><dd>${num(o.cnt)}건</dd><dt>총 금액</dt><dd><b>${won(o.am)}</b></dd><dt>프로모션 한도</dt><dd>${won(p.limit)}</dd><dt>남은 핀</dt><dd>${num(prod(o.pd).pin)}개</dd></dl><h5 style="margin-top:26px">승인 이력</h5>${o.his.length ? `<table class="dm-t"><tbody>${o.his.map(h => `<tr><td>${h[0]}</td><td class="cut">${esc(h[1])}</td><td>${h[2]}</td><td class="r">${stamp(h[3]).slice(5)}</td></tr>`).join('')}</tbody></table>` : '<p class="dm-sub" style="padding:14px 0">아직 승인 이력이 없습니다.</p>'}</section></div>
        <section class="dm-sec"><h5>수신 목록 ${o.rows.length}명</h5><table class="dm-t"><thead><tr><th>수신자</th><th class="dm-hide">상품</th><th class="r">수량</th><th class="r">금액</th><th>상태</th></tr></thead><tbody>${rows.map(r => `<tr><td>${mask(r.tel)}</td><td class="dm-hide">${esc(o.name)}</td><td class="r">${r.qty}</td><td class="r">${won(r.price)}</td><td>${k === 'F' ? status(US[r.use][1], US[r.use][0]) : badge(o)}</td></tr>`).join('')}</tbody></table>${rows.length < o.rows.length ? '<div class="dm-page"><button class="dm-btn" style="border-radius:99px" data-more>더 보기</button></div>' : ''}</section>`;
    },
    pd() {
      const l = pdList();
      return `<div class="dm-head"><h4>상품 관리</h4><button class="dm-btn" data-pdcsv>상품정보 내려받기</button><button class="dm-btn on" data-pdnew>상품 등록</button></div>
        <form class="dm-filter" data-f="pd"><label class="dm-f">상품명 또는 코드<input name="name" value="${esc(fp.name)}" size="14"></label>${sel('공급사', 'prv', options(PRV.map(v => [v, v]), fp.prv, '전체'))}${sel('카테고리', 'cate', options(CATE.map(v => [v, v]), fp.cate, '전체'))}${sel('사용유형', 'use', options(Object.entries(USE), fp.use, '전체'))}${sel('상태', 'stat', options([['R', '정상'], ['F', '중지']], fp.stat, '전체'))}<button class="dm-btn on">조회</button></form>
        <div class="dm-bar"><p>총 <b>${l.length}</b>건</p>${sizes(fp.size)}</div>
        <div class="dm-scroll"><table class="dm-t"><thead><tr><th class="dm-hide">상품코드</th><th>상품명</th><th class="r">액면가</th><th class="r dm-hide">매입할인율</th><th class="r dm-hide">매입가</th><th class="dm-hide dm-mid">사용유형</th><th class="r dm-hide dm-mid">유효기간</th><th class="dm-hide dm-mid">공급사</th><th>상태</th><th></th></tr></thead><tbody>${page(l, fp.page, fp.size).map(p => `<tr><td class="dm-hide">${p.code}</td><td class="cut"><b>${esc(p.name)}</b></td><td class="r">${p.face ? won(p.face) : '직접 입력'}</td><td class="r dm-hide">${p.fee}%</td><td class="r dm-hide">${p.face ? won(p.buy) : '-'}</td><td class="dm-hide dm-mid">${USE[p.use]}</td><td class="r dm-hide dm-mid">${p.days}일</td><td class="dm-hide dm-mid">${p.prv}</td><td>${onoff(p.stat)}</td><td class="r"><button class="dm-text" data-pdedit="${p.id}">수정</button></td></tr>`).join('') || '<tr><td colspan="10" class="dm-none">조건에 맞는 상품이 없습니다.</td></tr>'}</tbody></table></div>${pager(l.length, fp.page, fp.size)}`;
    },
    pm() {
      const l = promos.filter(p => (fm.ch === '' || CU[p.cu][1] === +fm.ch) && (fm.cu === '' || p.cu === +fm.cu) && (!fm.stat || p.stat === fm.stat)).sort((a, b) => b.id - a.id);
      return `<div class="dm-head"><h4>프로모션 관리</h4><button class="dm-btn on" data-pmnew>프로모션 등록</button></div>
        <form class="dm-filter" data-f="pm">${sel('판매처', 'ch', chOpt(fm.ch), 'data-link')}${sel('거래처', 'cu', cuOpt(fm.ch, fm.cu, '전체'), 'data-link')}${sel('상태', 'stat', options([['R', '정상'], ['F', '중지']], fm.stat, '전체'))}<button class="dm-btn on">조회</button></form>
        <div class="dm-bar"><p>총 <b>${l.length}</b>건</p>${sizes(fm.size)}</div>
        <div class="dm-scroll"><table class="dm-t"><thead><tr><th class="dm-hide dm-mid">코드</th><th>이름</th><th class="dm-hide">거래처</th><th class="dm-hide dm-mid">종료일</th><th class="r">한도</th><th class="dm-hide">상태</th><th></th></tr></thead><tbody>${page(l, fm.page, fm.size).map(p => `<tr><td class="dm-hide dm-mid">${p.code}</td><td class="cut"><b>${esc(p.name)}</b></td><td class="dm-hide">${cuName(p.cu)}</td><td class="dm-hide dm-mid">${p.to}</td><td class="r">${won(p.limit)}</td><td class="dm-hide">${onoff(p.stat)}</td><td class="r"><button class="dm-text" data-pmedit="${p.id}">수정</button> <button class="dm-text" data-items="${p.id}" style="margin-left:8px">상품 ${p.items.length}</button></td></tr>`).join('') || '<tr><td colspan="7" class="dm-none">조건에 맞는 프로모션이 없습니다.</td></tr>'}</tbody></table></div>${pager(l.length, fm.page, fm.size)}`;
    },
    'pm/items'() {
      const p = ui.pm, free = products.filter(g => g.stat === 'R' && !p.items.some(i => i.p === g.id) && (!ui.cate || g.cate === ui.cate) && g.name.includes(ui.name));
      const tb = (rows, set, attr, none) => `<table class="dm-t"><thead><tr><th></th><th>상품명</th><th class="r">액면가</th><th class="r">${attr === 'data-del' ? '판매가' : '매입가'}</th></tr></thead><tbody>${rows.map(([g, v]) => `<tr><td><input type="checkbox" ${attr}="${g.id}" aria-label="${esc(g.name)} 선택"${set.has(g.id) ? ' checked' : ''}></td><td class="cut">${esc(g.name)}</td><td class="r">${g.face ? won(g.face) : '직접 입력'}</td><td class="r">${g.face ? won(v) : '-'}</td></tr>`).join('') || `<tr><td colspan="4" class="dm-none">${none}</td></tr>`}</tbody></table>`;
      return `<div class="dm-head"><h4>${esc(p.name)}</h4><span class="dm-sub">프로모션 상품 관리</span><button class="dm-btn" data-go="pm">목록</button></div>
        <div class="dm-grid dm-11" style="margin:0"><section class="dm-sec"><div class="dm-bar"><p><b style="font-size:16px">할당된 상품 ${p.items.length}</b></p><button class="dm-btn" data-drop ${ui.del.size ? '' : 'disabled'}>선택 항목 제거</button></div>${tb(p.items.map(i => [prod(i.p), sale(prod(i.p), i.margin)]), ui.del, 'data-del', '등록한 상품이 없습니다.')}</section>
        <section class="dm-sec"><div class="dm-bar"><p><b style="font-size:16px">미할당 상품 ${free.length}</b></p></div><form class="dm-filter" data-f="free" style="margin:0 0 6px;padding-bottom:14px">${sel('카테고리', 'cate', options(CATE.map(v => [v, v]), ui.cate, '전체'))}<label class="dm-f">상품명<input name="name" value="${esc(ui.name)}" size="9"></label><button class="dm-btn">조회</button></form>${tb(free.map(g => [g, g.buy]), ui.add, 'data-add', '추가할 수 있는 상품이 없습니다.')}<form class="dm-filter" data-f="margin" style="margin:16px 0 0;border:0;justify-content:flex-end"><label class="dm-f">마진율(%)<input name="margin" type="number" step="0.1" value="2" style="width:90px"></label><button class="dm-btn on" ${ui.add.size ? '' : 'disabled'}>마진 적용 후 등록</button></form></section></div>`;
    },
    stat() {
      const s = stat(), rs = page(s.rows, fx.page, fx.size), cols = v => ['T', 'U', 'C', 'J', 'N'].map(k => `<td class="r${'CJN'.includes(k) ? ' dm-hide' : ''}">${num(v[k])}</td>`).join('');
      return `<div class="dm-head"><h4>발송 통계</h4><button class="dm-btn" data-stcsv ${s.rows.length ? '' : 'disabled'}>CSV 다운로드</button></div>
        <form class="dm-filter" data-f="stat">${sel('판매처', 'ch', chOpt(fx.ch), 'data-link')}${sel('거래처', 'cu', cuOpt(fx.ch, fx.cu, '전체'), 'data-link')}${sel('프로모션', 'pm', pmOpt(fx.ch, fx.cu, fx.pm, '전체'))}${range(fx, '발행일')}<button class="dm-btn on">조회</button></form>
        <div class="dm-grid dm-kpi dm-kpis">${[['발행', 'T'], ['사용', 'U'], ['취소', 'C'], ['만료', 'J']].map(([l, k]) => `<div><span>${l}</span><strong>${short(s.total[k])}</strong> <small>${unit()}</small><span>${k === 'T' ? '조회 기간 합계' : s.total.T ? `발행의 ${(s.total[k] / s.total.T * 100).toFixed(1)}%` : '-'}</span></div>`).join('')}</div>
        <div class="dm-bar" style="margin-bottom:18px">${seg('data-view', [['list', '리스트'], ['chart', '차트']], fx.view, '출력 형식')}<span style="margin-left:auto">${seg('data-unit', [['cnt', '건수'], ['am', '금액']], fx.unit, '단위')}</span></div>
        ${!s.rows.length ? '<p class="dm-none">조건에 맞는 통계가 없습니다.</p>' : fx.view === 'chart' ? charts(s) : `<div class="dm-bar"><p>총 <b>${s.rows.length}</b>건</p>${sizes(fx.size)}</div><div class="dm-scroll"><table class="dm-t"><thead><tr><th>일자</th><th class="dm-hide dm-mid">거래처</th><th>프로모션</th><th class="dm-hide dm-mid">상품</th><th class="r">발행</th><th class="r">사용</th><th class="r dm-hide">취소</th><th class="r dm-hide">만료</th><th class="r dm-hide">미사용</th></tr></thead><tbody>${rs.map(r => `<tr><td><span class="dm-hide">${r.day.slice(0, 5)}</span>${r.day.slice(5)}</td><td class="dm-hide dm-mid">${cuName(r.o.pm.cu)}</td><td class="cut">${esc(r.o.pm.name)}</td><td class="cut dm-hide dm-mid">${esc(r.o.name)}</td>${cols(r)}</tr>`).join('')}<tr class="dm-sum"><td><b>합계</b></td><td class="dm-hide dm-mid"></td><td></td><td class="dm-hide dm-mid"></td>${cols(s.total)}</tr></tbody></table></div>${pager(s.rows.length, fx.page, fx.size)}`}`;
    },
  };
  function sendRows() {
    const at = o => day(fs.by === 'RES' ? o.reserve : o.at);
    return orders.filter(o => (fs.by !== 'RES' || o.reserve) && at(o) >= fs.from && at(o) <= fs.to && (fs.ch === '' || CU[o.pm.cu][1] === +fs.ch) && (fs.cu === '' || o.pm.cu === +fs.cu) && (fs.pm === '' || o.pm.id === +fs.pm) && (!fs.stat || key(o) === fs.stat)).sort((a, b) => b.at - a.at);
  }
  function sendList() {
    const l = sendRows();
    return `<div class="dm-bar"><p>총 <b>${l.length}</b>건</p><button class="dm-btn" data-multi ${ui.pick.size ? '' : 'disabled'}>선택항목 다운로드${ui.pick.size ? ` ${ui.pick.size}건` : ''}</button>${sizes(fs.size)}</div>
      <div class="dm-scroll"><table class="dm-t"><thead><tr><th></th><th class="dm-hide dm-mid">주문ID</th><th class="dm-hide">거래처</th><th>발송이름</th><th class="r dm-hide">총 건수</th><th class="r">총 금액</th><th class="dm-hide dm-mid">등록일시</th><th class="dm-hide dm-mid">예약일시</th><th>상태</th></tr></thead><tbody>${page(l, fs.page, fs.size).map(o => `<tr data-row data-o="${o.id}" class="${o.id === ui.fresh ? 'cur' : ''}"><td><input type="checkbox" data-pick="${o.id}" aria-label="${o.id} 선택"${ui.pick.has(o.id) ? ' checked' : ''}${o.stat === 'F' ? '' : ' disabled'}></td><td class="dm-hide dm-mid">${o.id}</td><td class="dm-hide">${cuName(o.pm.cu)}</td><td class="cut"><button class="lk">${esc(o.title)}</button></td><td class="r dm-hide">${num(o.cnt)}</td><td class="r">${won(o.am)}</td><td class="dm-hide dm-mid">${stamp(o.at).slice(5)}</td><td class="dm-hide dm-mid">${o.reserve ? stamp(o.reserve).slice(5) : '-'}</td><td>${badge(o)}</td></tr>`).join('') || '<tr><td colspan="9" class="dm-none">조건에 맞는 발송이 없습니다.</td></tr>'}</tbody></table></div>${pager(l.length, fs.page, fs.size)}`;
  }
  const pdList = () => products.filter(p => (p.name + p.code + p.ext).toLowerCase().includes(fp.name.trim().toLowerCase()) && (!fp.prv || p.prv === fp.prv) && (!fp.cate || p.cate === fp.cate) && (!fp.use || p.use === fp.use) && (!fp.stat || p.stat === fp.stat)).sort((a, b) => b.id - a.id);

  const A = app(root, { name: '쿠폰 백오피스', start: 'reg', views, menu: [['발송', 'reg', '발송 등록'], ['', 'send', '발송 관리'], ['기준 정보', 'pd', '상품 관리'], ['', 'pm', '프로모션 관리'], ['정산', 'stat', '발송 통계']] });
  const $ = s => A.main.querySelector(s), draw = () => A.keep(A.draw);
  const refresh = () => { $('[data-bill]').innerHTML = bill(); $('[data-bubble]').innerHTML = bubble(); };

  /* ── 작은 창 ── */
  const OTP = '<label class="dm-f">OTP 6자리<input name="otp" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="000000"></label><p class="dm-sub">체험 화면에서는 아무 숫자 6자리나 넣으면 됩니다.</p>';
  const badOtp = f => /^\d{6}$/.test(f.get('otp')) ? '' : 'OTP는 숫자 6자리여야 합니다.';
  function approve(o) {
    A.sheet('발송 승인', `<p>${esc(o.title)}<br><b>${num(o.cnt)}건, ${won(o.am)}</b></p>${OTP}`, '승인', f => {
      if (badOtp(f)) return badOtp(f);
      if (o.stat !== 'W') return '승인 대기 상태의 주문이 아닙니다.';
      if (o.am > o.pm.limit) return `한도가 부족합니다. 남은 한도는 ${won(o.pm.limit)}입니다.`;
      if (o.cnt > prod(o.pd).pin) return '남은 핀이 부족합니다.';
      if (o.reserve && o.reserve < Date.now() + 5 * MIN) return '예약 시간이 임박했거나 지났습니다. 발행을 취소하고 다시 등록해 주세요.';
      o.pm.limit -= o.am; Object.assign(o, { stat: 'O', go: o.reserve || Date.now() + 4000 }); o.his.unshift(['승인', '', 'demo02', Date.now()]); A.draw();
      A.toast(o.reserve ? `${stamp(o.reserve)}에 발송합니다` : '승인했습니다. 곧 발송을 시작합니다');
    });
  }
  function unapprove(o) {
    A.sheet('승인 취소', `<p>차감한 한도 ${won(o.am)}을 되돌립니다.</p><label class="dm-f">사유<textarea name="memo" maxlength="100"></textarea></label>${OTP}`, '승인 취소', f => {
      const memo = f.get('memo').trim(); if (!memo) return '취소 사유를 입력해 주세요.'; if (badOtp(f)) return badOtp(f);
      if (o.stat !== 'O' || o.go < Date.now() + 5 * MIN) return '발송이 임박한 주문은 취소할 수 없습니다.';
      o.pm.limit += o.am; Object.assign(o, { stat: 'C', kind: 'AC' }); o.his.unshift(['승인 취소', memo, 'demo02', Date.now()]); A.draw(); A.toast('승인을 취소하고 한도를 되돌렸습니다');
    });
  }
  const orderCsv = list => csv(`발송목록_${day(Date.now())}.csv`, [['주문ID', '거래처', '프로모션', '상품명', '수신자', '수량', '금액', '발행일시', '상태'], ...list.flatMap(o => o.rows.map(r => [o.id, cuName(o.pm.cu), o.pm.name, o.name, mask(r.tel), r.qty, r.price, stamp(o.go), US[r.use][0]]))]);
  const down = list => A.sheet('발송 목록 다운로드', `<p>발송 ${list.length}건의 수신 목록을 내려받습니다. 전화번호는 가려서 저장합니다.</p>${OTP}`, '다운로드', f => { if (badOtp(f)) return badOtp(f); orderCsv(list); ui.pick.clear(); draw(); A.toast('파일을 만들었습니다'); });
  const n = v => parseFloat(v) || 0;
  function pdSheet(p) {
    const v = p || { name: '', send: '', cate: CATE[0], brand: BRAND[0], prv: PRV[0], type: 'C', use: 'B', set: 'G', face: '', fee: 5, buy: '', days: 90, stat: 'R' }, ls = a => a.map(x => [x, x]);
    const s = A.sheet(p ? '상품 수정' : '상품 등록', `<label class="dm-f">상품명<input name="name" maxlength="30" value="${esc(v.name)}"></label><label class="dm-f">발송상품명<input name="send" maxlength="30" value="${esc(v.send)}" placeholder="비워 두면 상품명을 사용합니다."></label><div class="dm-pair">${sel('카테고리', 'cate', options(ls(CATE), v.cate))}${sel('공급사', 'prv', options(ls(PRV), v.prv))}</div>${radio('상품유형', 'type', TYPE, v.type, p)}${radio('사용유형', 'use', USE, v.use, p)}${radio('정산유형', 'set', SET, v.set, p)}${p ? '<p class="dm-sub">유형은 등록한 뒤에 바꿀 수 없습니다.</p>' : ''}<div class="dm-pair"><label class="dm-f">액면가(원)<input name="face" type="number" min="0" value="${v.face || ''}"></label><label class="dm-f">매입할인율(%)<input name="fee" type="number" step="0.1" value="${v.fee}"></label></div><div class="dm-pair"><label class="dm-f">매입가(원)<input name="buy" type="number" value="${v.buy || ''}"></label><label class="dm-f">유효기간(일)<input name="days" type="number" min="1" value="${v.days}"></label></div>${radio('상태', 'stat', { R: '정상', F: '중지' }, v.stat)}`, p ? '수정' : '등록', f => {
      const type = p ? p.type : f.get('type'), o = { name: f.get('name').trim(), cate: f.get('cate'), prv: f.get('prv'), face: type === 'M' ? 0 : Math.round(n(f.get('face'))), fee: n(f.get('fee')), buy: type === 'M' ? 0 : Math.round(n(f.get('buy'))), days: Math.round(n(f.get('days'))), stat: f.get('stat') };
      o.send = f.get('send').trim() || o.name; o.brand = BRAND[CATE.indexOf(o.cate)];
      if (!o.name) return '상품명을 입력해 주세요.'; if (type === 'C' && o.face < 1) return '액면가를 입력해 주세요.'; if (o.fee < 0 || o.fee >= 100) return '매입할인율은 0 이상 100 미만으로 입력해 주세요.'; if (type === 'C' && (o.buy < 1 || o.buy > o.face)) return '매입가는 액면가 이하로 입력해 주세요.'; if (o.days < 1) return '유효기간을 1일 이상으로 입력해 주세요.';
      if (p) Object.assign(p, o); else { const id = products.length + 1; products.push({ id, code: `P-${1000 + id}`, ext: '', pin: 300, type, use: f.get('use'), set: f.get('set'), ...o }); Object.assign(fp, D0, { name: '', prv: '', cate: '', stat: '', use: '' }); }
      if (d.pd && prod(d.pd).stat === 'F') d.pd = ''; A.draw(); A.toast(p ? '상품을 수정했습니다' : '상품을 등록했습니다. 프로모션에 추가하면 발송할 수 있습니다');
    });
    const el = k => s.querySelector(`[name=${k}]`), sync = e => { const m = (p ? p.type : s.querySelector('[name=type]:checked').value) === 'M'; el('face').disabled = el('buy').disabled = m; if (!m && e && ['face', 'fee'].includes(e.target.name)) el('buy').value = Math.round(n(el('face').value) * (1 - n(el('fee').value) / 100)) || ''; };
    s.addEventListener('input', sync); sync();
  }
  function pmSheet(p) {
    const v = p || { name: '', cu: fm.cu === '' ? '' : +fm.cu, from: day(Date.now()), to: day(Date.now() + 90 * DAY), stat: 'R', send: 'MMS', title: '', msg: MSG, limit: 1000000 };
    const s = A.sheet(p ? '프로모션 수정' : '프로모션 등록', `${p ? `<p>${chName(p.cu)}, ${cuName(p.cu)}</p>` : sel('거래처', 'cu', options(CU.map((c, i) => [i, `${c[0]} (${CH[c[1]]})`]), v.cu, '선택'))}<label class="dm-f">프로모션 이름<input name="name" maxlength="30" value="${esc(v.name)}"></label><div class="dm-pair dm-pair-m"><label class="dm-f">시작일<input type="date" name="from" value="${v.from}"></label><label class="dm-f">종료일<input type="date" name="to" value="${v.to}"></label></div><label class="dm-f">한도(원)<input type="number" name="limit" min="0" step="10000" value="${v.limit}"></label>${radio('보내기 방식', 'send', { 'MMS': 'MMS', '발송 안 함': '발송 안 함' }, v.send)}<label class="dm-f">메시지 제목<input name="title" maxlength="40" value="${esc(v.title)}"></label><label class="dm-f">메시지 <span data-len>${v.msg.length}/600</span><textarea name="msg" maxlength="600" style="height:130px">${esc(v.msg)}</textarea></label>${radio('상태', 'stat', { R: '정상', F: '중지' }, v.stat)}`, p ? '수정' : '등록', f => {
      const o = Object.fromEntries(['name', 'from', 'to', 'send', 'title', 'msg', 'stat'].map(k => [k, f.get(k).trim()])); o.limit = Math.round(n(f.get('limit')));
      if (!p && !f.get('cu')) return '거래처를 선택해 주세요.'; if (!o.name) return '프로모션 이름을 입력해 주세요.'; if (!o.from || !o.to || o.from > o.to) return '종료일은 시작일보다 빠를 수 없습니다.'; if (o.limit < 0) return '한도는 0원 이상으로 입력해 주세요.'; if (!o.msg) return '메시지를 입력해 주세요.';
      o.title = o.title || o.name;
      if (p) { Object.assign(p, o); if (+d.pm === p.id && !open(p)) d.pm = d.pd = ''; A.draw(); A.toast('프로모션을 수정했습니다'); }
      else { const id = promos.length + 1, x = { id, code: `PM-${200 + id}`, cu: +f.get('cu'), cs: '02-000-0000', items: [], ...o }; promos.push(x); items(x); A.toast('프로모션을 등록했습니다. 상품을 추가해 주세요'); }
    });
    s.querySelector('[name=msg]').addEventListener('input', e => { s.querySelector('[data-len]').textContent = `${e.target.value.length}/600`; });
  }
  function items(p) { Object.assign(ui, { pm: p, cate: '', name: '' }); ui.add.clear(); ui.del.clear(); A.go('pm/items'); }
  const detail = o => { Object.assign(ui, { o, more: 1 }); A.go('send/detail'); };

  /* ── 동작 ── */
  const toggle = (set, k, on) => on ? set.add(k) : set.delete(k), filters = { send: fs, pd: fp, pm: fm, stat: fx };
  const choose = (k, v) => { const ks = ['ch', 'cu', 'pm', 'pd'], i = ks.indexOf(k); d[k] = v; ks.slice(i + 1).forEach(x => { d[x] = ''; }); };
  A.on('click', e => {
    const hit = s => e.target.closest(s); let b;
    if (hit('[data-sample]')) { d = { ...blank(), ch: '0', cu: '0', pm: '1', pd: '1', title: '신규 가입 감사 3차', add: '가입해 주셔서 감사합니다.', memo: '주간 가입자 대상', rows: [{ tel: '01000001234', qty: 2, price: '' }, { tel: '01000005678', qty: 1, price: '' }] }; return A.draw(); }
    if (hit('[data-reset]')) { d = blank(); return A.draw(); }
    if (hit('[data-plus]')) { d.rows.push({ tel: '', qty: 1, price: '' }); $('[data-rows]').innerHTML = rowsHtml(); refresh(); return $(`[data-r="${d.rows.length - 1}"]`).focus(); }
    if ((b = hit('[data-rm]'))) { d.rows.splice(+b.dataset.rm, 1); $('[data-rows]').innerHTML = rowsHtml(); refresh(); return $(`[data-r="${Math.min(+b.dataset.rm, d.rows.length - 1)}"]`).focus(); }
    if (hit('[data-load]') || hit('[data-unload]')) { d.file = hit('[data-load]') ? Array.from({ length: 25 }, () => ({ tel: phone(), qty: 1, price: pickOne([5000, 10000, 20000]) })) : []; $('[data-rows]').innerHTML = rowsHtml(); refresh(); return $('[data-rows] button').focus(); }
    if (hit('[data-pick]')) return;
    if ((b = hit('[data-o]'))) return detail(orders.find(o => o.id === b.dataset.o));
    if (hit('[data-approve]')) return approve(ui.o);
    if (hit('[data-unapprove]')) return unapprove(ui.o);
    if (hit('[data-cancel]')) return A.sheet('발행 취소', `<p>${esc(ui.o.title)} 발행을 취소하시겠습니까?<br><span class="dm-sub">취소한 발송은 되돌릴 수 없습니다.</span></p>`, '발행 취소', () => { Object.assign(ui.o, { stat: 'C', kind: 'OC' }); A.draw(); A.toast('발행을 취소했습니다'); });
    if (hit('[data-resume]')) return A.sheet('재발송', '<p>상태를 정상으로 바꾸고 다시 발송합니다.</p>', '재발송', () => { Object.assign(ui.o, { stat: 'O', go: Date.now() + 2000, reserve: 0, memo: '공급사 확인 후 재발송' }); A.draw(); A.toast('재발송을 시작합니다'); });
    if (hit('[data-down1]')) return down([ui.o]);
    if (hit('[data-multi]')) return down(orders.filter(o => ui.pick.has(o.id)));
    if (hit('[data-more]')) { ui.more++; return A.draw(); }
    if (hit('[data-pdnew]')) return pdSheet();
    if ((b = hit('[data-pdedit]'))) return pdSheet(prod(b.dataset.pdedit));
    if (hit('[data-pdcsv]')) { csv('상품정보.csv', [['상품코드', '외부코드', '상품명', '액면가', '매입할인율', '매입가', '정산유형', '사용유형', '유효기간', '카테고리', '공급사', '상태'], ...pdList().map(p => [p.code, p.ext, p.name, p.face, p.fee, p.buy, SET[p.set], USE[p.use], p.days, p.cate, p.prv, p.stat === 'R' ? '정상' : '중지'])]); return A.toast('조회한 상품을 저장했습니다'); }
    if (hit('[data-pmnew]')) return pmSheet();
    if ((b = hit('[data-pmedit]'))) return pmSheet(promo(b.dataset.pmedit));
    if ((b = hit('[data-items]'))) return items(promo(b.dataset.items));
    if (hit('[data-drop]')) { const k = ui.del.size; ui.pm.items = ui.pm.items.filter(i => !ui.del.has(i.p)); if (+d.pm === ui.pm.id && ui.del.has(+d.pd)) d.pd = ''; ui.del.clear(); A.draw(); return A.toast(`상품 ${k}개를 뺐습니다`); }
    if ((b = hit('[data-view]'))) { fx.view = b.dataset.view; return draw(); }
    if ((b = hit('[data-unit]'))) { fx.unit = b.dataset.unit; return draw(); }
    if ((b = hit('[data-sum]'))) { fx.sum = !!b.dataset.sum; return draw(); }
    if (hit('[data-stcsv]')) { csv(`발송통계_${fx.from}_${fx.to}.csv`, [['일자', '판매처', '거래처', '프로모션', '상품', ...['발행', '사용', '취소', '만료', '미사용'].map(c => `${c}(${unit()})`)], ...stat().rows.map(r => [r.day, chName(r.o.pm.cu), cuName(r.o.pm.cu), r.o.pm.name, r.o.name, r.T, r.U, r.C, r.J, r.N])]); return A.toast('통계를 저장했습니다'); }
    if ((b = hit('[data-page]'))) { const f = Object.entries(filters).find(([k]) => A.is(k)); f[1].page = +b.dataset.page; draw(); }
  });
  A.on('input', e => {
    const t = e.target, s = t.dataset; if (s.d) { d[s.d] = t.value; refresh(); } else if (s.r) { d.rows[+s.r][s.k] = t.value; refresh(); }
  });
  A.on('change', e => {
    const t = e.target, s = t.dataset;
    if ('c' in s) { choose(t.name, t.value); draw(); }
    else if (t.name === 'when' || t.name === 'mode') { d[t.name] = t.value; A.draw(); $(`[name=${t.name}]:checked`).focus({ preventScroll: true }); }
    else if ('link' in s) { const f = new FormData(t.form), ch = f.get('ch'), cu = t.form.cu; if (t.name === 'ch') cu.innerHTML = cuOpt(ch, '', '전체'); if (t.form.pm) t.form.pm.innerHTML = pmOpt(ch, cu.value, '', '전체'); }
    else if ('size' in s) { const f = Object.entries(filters).find(([k]) => A.is(k))[1]; f.size = +t.value; f.page = 1; draw(); }
    else if (s.pick) { toggle(ui.pick, s.pick, t.checked); draw(); }
    else if (s.add) { toggle(ui.add, +s.add, t.checked); const b = $('[data-f=margin] button'); b.disabled = !ui.add.size; }
    else if (s.del) { toggle(ui.del, +s.del, t.checked); $('[data-drop]').disabled = !ui.del.size; }
  });
  A.on('submit', e => {
    e.preventDefault(); const k = e.target.dataset.f, f = Object.fromEntries(new FormData(e.target));
    if (k === 'reg') return register();
    if (k === 'free') { Object.assign(ui, f); ui.add.clear(); return A.draw(); }
    if (k === 'margin') { const m = parseFloat(f.margin); if (!(m >= 0 && m <= 100)) return A.toast('마진율을 0에서 100 사이로 입력해 주세요.'); const c = ui.add.size; ui.pm.items.push(...[...ui.add].map(p => ({ p, margin: m }))); ui.add.clear(); A.draw(); return A.toast(`마진 ${m}%를 적용해 상품 ${c}개를 추가했습니다`); }
    if ('from' in f && (!f.from || !f.to || f.from > f.to)) return A.toast('시작일은 종료일보다 늦을 수 없습니다.');
    if (k === 'stat' && (new Date(f.to) - new Date(f.from)) / DAY > 186) return A.toast('최대 6개월까지 조회할 수 있습니다.');
    Object.assign(filters[k], f, { page: 1 }); if (k === 'send') { ui.pick.clear(); ui.fresh = ''; } A.draw();
  });
  function register() {
    const fail = (m, q) => { $('[data-err]').textContent = m; if (q) $(q)?.focus(); }, g = prod(d.pd), rows = targets();
    if (!d.title.trim()) return fail('발송이름을 입력해 주세요.', '[data-d=title]');
    let at = 0;
    if (d.when === 'later') { at = new Date(`${d.date}T${d.h}:${d.mi}`).getTime(); if (!at) return fail('예약일을 입력해 주세요.', '[data-d=date]'); if (at < Date.now() + 30 * MIN) return fail('예약 시간은 지금부터 30분 이후로만 가능합니다.', '[data-d=h]'); }
    if (!rows.length) return fail('명단을 먼저 불러와 주세요.', '[data-load]');
    if (d.mode === 'manual') for (const [i, r] of d.rows.entries()) {
      if (!/^\d{9,11}$/.test(r.tel.replace(/-/g, ''))) return fail(`${i + 1}번 전화번호를 확인해 주세요.`, `[data-r="${i}"][data-k=tel]`);
      if (!(Number.isInteger(+r.qty) && +r.qty > 0)) return fail(`${i + 1}번 수량은 1 이상이어야 합니다.`, `[data-r="${i}"][data-k=qty]`);
      if (g.type === 'M' && !(Number.isInteger(+r.price) && +r.price > 0)) return fail(`${i + 1}번 금액을 입력해 주세요.`, `[data-r="${i}"][data-k=price]`);
    }
    const o = order(promo(d.pm), g.id, rows.map(r => ({ tel: r.tel, qty: +r.qty, price: priceOf(r), use: 'N' })), Date.now(), { title: d.title.trim(), msgTitle: d.msgTitle.trim(), add: d.add.trim(), memo: d.memo.trim(), reserve: at });
    d = blank(); ui.fresh = o.id; ui.pick.clear(); Object.assign(fs, D0, { ch: '', cu: '', pm: '', by: '', stat: '', from: day(now - 30 * DAY), to: day(Date.now() + 30 * DAY) });
    A.go('send'); A.toast(`${o.cnt}건을 등록했습니다. 눌러서 승인하면 발송합니다`);
  }

  /* 차트 읽기: 마우스, 터치, 키보드가 같은 값을 보여 줍니다 */
  const tip = Object.assign(document.createElement('div'), { className: 'dm-tip' }); let at = 0;
  const hide = () => { tip.remove(); const c = $('.cross'); if (c) c.hidden = true; };
  function show(box, left, top, title, v) { tip.innerHTML = `<small>${esc(title)}</small>${tipRows(v)}`; box.append(tip); tip.style.left = `${Math.max(0, Math.min(left - tip.offsetWidth / 2, box.clientWidth - tip.offsetWidth))}px`; tip.style.top = `${top}px`; }
  function point(i) { const p = $('[data-plot]'), k = series.length - 1, c = $('.cross'); at = Math.max(0, Math.min(k, i)); const x = k ? at / k : .5; c.hidden = false; c.style.left = `${x * 100}%`; show(p, x * p.clientWidth, 8, series[at][0], series[at][1]); }
  const read = e => {
    const p = e.target.closest?.('[data-plot]'), b = e.target.closest?.('[data-tipk]');
    if (p) { const r = p.getBoundingClientRect(); point(e.clientX === undefined ? at : Math.round((e.clientX - r.left) / r.width * (series.length - 1))); }
    else if (b) show(b, b.clientWidth * .5, b.clientHeight, cuName(b.dataset.tipk), stat().cus.find(c => c[0] === +b.dataset.tipk)[1]);
    else if (tip.isConnected) hide();
  };
  A.on('pointermove', read); A.on('pointerdown', read); A.on('focusin', e => { if (e.target.matches('[data-plot],[data-tipk]')) read(e); }); A.on('focusout', hide); A.on('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
  A.on('keydown', e => { if (e.target.matches('[data-plot]') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); point(at + (e.key === 'ArrowLeft' ? -1 : 1)); } });

  /* 승인한 주문은 승인완료 → 발행중 → 발행완료로 넘어갑니다 */
  A.every(1000, () => {
    let moved = null; const t = Date.now();
    for (const o of orders) {
      if (o.stat === 'O' && o.go <= t) { Object.assign(o, { stat: 'R', go: t }); moved = o; }
      else if (o.stat === 'R' && t - o.go >= 3000) { o.stat = 'F'; const p = prod(o.pd); p.pin = Math.max(0, p.pin - o.cnt); moved = o; A.toast(`${o.title} ${o.cnt}건을 발송했습니다`); }
    }
    if (!moved) return;
    if (A.is('send')) A.keep(() => { $('[data-live]').innerHTML = sendList(); }); else if (A.is('send/detail') && moved === ui.o) draw();
  });
  return A.destroy;
};
