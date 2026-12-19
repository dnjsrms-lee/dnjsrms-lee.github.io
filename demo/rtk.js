/* RTK 운영 관제 시스템 체험 화면. 국사, 담당자, 수치는 모두 지어낸 더미 데이터입니다. */
Demos.rtk = root => {
  const { esc, day, time, stamp, num, options, status, sizes, page, pager, csv, app } = DemoKit;
  let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const MIN = 6e4, HOUR = 36e5, DAY = 864e5, now = Date.now();

  /* ── 더미 데이터 ── */
  const PEOPLE = [['김예시', '운영 1팀'], ['박가상', '운영 1팀'], ['이샘플', '운영 2팀'], ['최더미', '운영 2팀']].map(([name, team], i) => ({ name, team, tel: `010-0000-000${i + 1}`, mail: `user${i + 1}@example.com` }));
  const POS = [[70, 84], [172, 52], [284, 88], [402, 46], [512, 92], [618, 56], [112, 168], [226, 160], [340, 178], [452, 160], [566, 180], [664, 150], [62, 258], [168, 264], [284, 262], [398, 270], [508, 258], [620, 262], [112, 350], [226, 360], [342, 346], [456, 362], [566, 346], [662, 352]];
  const stations = '가람 나래 다온 라온 마루 바다 새벽 아라 윤슬 하늘 한빛 별빛 가온 누리 달빛 도담 미르 보람 산들 솔빛 여울 은하 초롱 푸른'.split(' ').map((n, i) => ({
    id: i, name: n + '국사', dev: `DEMO-${101 + i}`, x: POS[i][0], y: POS[i][1], who: PEOPLE[i % 4],
    eth: true, mdm: true, power: true, conn: true, msg: true, last: now - (2 + rnd() * 60) * HOUR, lan: 2 + rnd() * 6, wan: rnd() * .9,
    sig: Array.from({ length: 12 }, () => 34 + Math.round(rnd() * 16)),
  }));
  const TYPES = { conn: ['보정정보 수신 이상', 'Critical', '보정정보 연결이 끊어졌습니다.'], power: ['전원 이상', 'Critical', '장비 전원 이상이 감지되었습니다.'], eth: ['유선NW 단절', 'Major', '유선 네트워크 연결이 끊어졌습니다.'], mdm: ['무선NW 단절', 'Minor', '무선 네트워크 연결이 끊어졌습니다.'] };
  const GRADES = ['Critical', 'Major', 'Minor'], gradeCls = { Critical: 'bad', Major: 'warn', Minor: 'mute' };
  const STEP = { 0: ['미조치', 'bad'], 10: ['조치대기', 'warn'], 20: ['조치중', 'info'], 30: ['조치완료', 'ok'] };
  let seq = 1000; const tickets = [];
  const issue = (st, type, at, step = 0, extra = {}) => {
    const t = { id: ++seq, st, type, grade: TYPES[type][1], text: TYPES[type][2], at, upd: at, step, act: '', actAt: 0, ...extra };
    tickets.unshift(t); st.last = Math.max(st.last, at); if (step < 30) { st[type] = false; if (type === 'conn') st.msg = false; } return t;
  };
  for (let i = 0; i < 22; i++) { const at = now - (26 - i) * .9 * DAY, done = at + (20 + rnd() * 90) * MIN; issue(stations[Math.floor(rnd() * 24)], ['eth', 'mdm', 'conn', 'power'][Math.floor(rnd() * 4)], at, 30, { act: ['회선 점검 후 정상 확인', '장비 재기동 후 복구', '현장 점검 완료'][i % 3], actAt: done, upd: done }); }
  issue(stations[18], 'mdm', now - 5 * HOUR, 10, { act: '담당자 확인 예정', actAt: now - 4 * HOUR, upd: now - 4 * HOUR });
  issue(stations[9], 'eth', now - 2 * HOUR, 20, { act: '회선 점검 중', actAt: now - 80 * MIN, upd: now - 80 * MIN });
  issue(stations[14], 'conn', now - 6 * MIN);

  const SVC = ['SVC-A', 'SVC-B', 'SVC-C'], logs = [];
  for (let d = 0; d < 150; d++) SVC.forEach((svc, s) => { for (let k = 1; k <= 4; k++) logs.push({ day: day(now - d * DAY), svc, dev: `UE-${s + 1}0${k}`, n: Math.round((90 - s * 22) * (.7 + rnd() * .6) * ([0, 6].includes(new Date(now - d * DAY).getDay()) ? .55 : 1)) }); });
  const today = SVC.map((svc, i) => ({ svc, dev: 128 - i * 37, avg: 46 - i * 9 }));
  const errors = [['SVC-A', 'E-401', 7], ['SVC-B', 'E-503', 4], ['SVC-C', 'E-408', 2]];

  /* ── 상태 계산 ── */
  const open = () => tickets.filter(t => t.step < 30);
  const bad = s => !(s.eth && s.mdm && s.power && s.conn && s.msg);
  const look = s => !bad(s) ? ['ok', '정상', 'var(--accent-fill)'] : open().some(t => t.st === s && t.step === 0) ? ['bad', '장애', 'var(--bad)'] : ['warn', '조치 중', 'var(--warn)'];
  const net = v => status(v ? 'ok' : 'bad off', v ? '정상' : '이상');
  function act(t, step, memo) {
    Object.assign(t, { step, act: memo, actAt: Date.now(), upd: Date.now() });
    if (step === 30 && !open().some(o => o.st === t.st && o.type === t.type)) { t.st[t.type] = true; if (t.type === 'conn') t.st.msg = true; }
    else if (step < 30) { t.st[t.type] = false; if (t.type === 'conn') t.st.msg = false; }
  }

  /* ── 화면 상태 ── */
  const ui = { sel: stations[14], alarm: false, upd: Date.now(), st: stations[14], ev: '' };
  const F0 = { page: 1, size: 10 };
  const fs = { ...F0, loc: '', who: '', state: '' };
  const ft = { ...F0, from: day(now - 30 * DAY), to: day(now), grade: '', type: '', step: '', loc: '' };
  const fc = { ...F0, from: day(now - 13 * DAY), to: day(now), svc: '', dev: '', by: 'day' };
  const picked = new Set();
  const locs = stations.map(s => [s.id, s.name]);
  const edges = stations.flatMap((a, i) => stations.slice(i + 1).filter(b => Math.hypot(a.x - b.x, a.y - b.y) < 128).map(b => `M${a.x} ${a.y}L${b.x} ${b.y}`)).join('');

  const views = {
    dash() {
      const kpi = [['eth', '유선NW'], ['mdm', '무선NW'], ['power', '전원'], ['conn', '보정정보']], s = ui.sel, o = open();
      return `<div class="dm-head"><h4>대시보드</h4><span class="dm-sub">업데이트 <span data-upd>${clock(ui.upd)}</span></span>
          <button class="dm-btn" data-alarm aria-pressed="${ui.alarm}">알림 ${ui.alarm ? 'ON' : 'OFF'}</button><button class="dm-btn" data-fault>장애 발생시키기</button></div>
        <div class="dm-grid dm-kpi">${kpi.map(([k, l]) => { const n = stations.filter(x => !x[k]).length; return `<button data-bad><span>${l} 장애 / 전체</span><strong class="${n ? 'hot' : ''}">${n}</strong> <small>/ ${stations.length}</small></button>`; }).join('')}</div>
        <div class="dm-grid dm-2"><div class="dm-box dm-map"><svg viewBox="0 0 730 ${s ? 470 : 410}" role="group" aria-label="기준국 위치"><path d="${edges}" stroke="var(--surface-2)" stroke-width="1.5"/>
          ${stations.map(x => { const [, l, c] = look(x), b = bad(x); return `<g class="mk${x === s ? ' sel' : ''}" data-mk="${x.id}" tabindex="0" role="button" aria-label="${x.name} ${l}"><circle class="hit" cx="${x.x}" cy="${x.y}" r="20" fill="${b ? c : '#fff'}" fill-opacity="${b ? .14 : 0}"/><circle class="dot" cx="${x.x}" cy="${x.y}" r="${b ? 8 : 5.5}" fill="${c}"/>${b ? `<text x="${x.x}" y="${x.y - 27}" text-anchor="middle" font-size="13" font-weight="600" fill="var(--text)">${x.name}</text>` : ''}</g>`; }).join('')}</svg>
          ${s ? `<div class="dm-pop"><b>${s.name}</b>${status(look(s)[0], look(s)[1])}<span class="dm-sub dm-hide">${s.dev}, ${s.who.name}</span><button class="dm-text" data-detail="${s.id}">기준국 상세</button></div>` : ''}</div>
          <div class="dm-box"><h5>Trouble Ticket</h5>${o.length ? o.slice(0, 5).map(t => `<button class="dm-tt" data-act="${t.id}">${status(STEP[t.step][1], STEP[t.step][0])}<b>${t.st.name}</b><span>${esc(TYPES[t.type][0])}, ${time(t.at)}</span></button>`).join('') : '<p class="dm-none">처리할 티켓이 없습니다.</p>'}${o.length > 5 ? `<button class="dm-tt" data-go="tt"><span>전체 ${o.length}건 보기</span></button>` : ''}</div></div>
        <div class="dm-grid dm-11"><section class="dm-sec"><h5>금일 접속 통계 현황</h5><table class="dm-t"><thead><tr><th>서비스 코드</th><th class="r">단말 대수</th><th class="r">평균 접속 시간</th></tr></thead><tbody data-today>${todayRows()}</tbody></table></section>
          <section class="dm-sec"><h5>금일 에러 수집 현황</h5><table class="dm-t"><thead><tr><th>서비스 코드</th><th>에러 코드</th><th class="r">집계</th></tr></thead><tbody>${errors.map(e => `<tr><td>${e[0]}</td><td>${e[1]}</td><td class="r">${e[2]}</td></tr>`).join('')}</tbody></table></section></div>`;
    },
    st() {
      const list = stations.filter(s => (fs.loc === '' || s.id === +fs.loc) && s.who.name.includes(fs.who) && (!fs.state || bad(s)));
      return `<div class="dm-head"><h4>기준국 관리</h4></div>
        <form class="dm-filter" data-f="st"><label class="dm-f">국사<select name="loc">${options(locs, fs.loc, '전체')}</select></label><label class="dm-f">담당자<input name="who" value="${esc(fs.who)}" placeholder="이름"></label><label class="dm-f">상태<select name="state">${options([['bad', '비정상']], fs.state, '전체')}</select></label><button class="dm-btn on">검색</button></form>
        <div class="dm-bar"><p>총 <b>${list.length}</b>건</p>${sizes(fs.size)}</div>
        <div class="dm-scroll"><table class="dm-t"><thead><tr><th>국사</th><th class="dm-hide">장비 ID</th><th class="dm-hide">담당자</th><th>유선NW</th><th>무선NW</th><th class="dm-hide">전원</th><th>보정정보</th><th class="dm-hide">최근 이벤트</th></tr></thead><tbody>
        ${page(list, fs.page, fs.size).map(s => `<tr data-row data-detail="${s.id}"><td><button class="lk">${s.name}</button></td><td class="dm-hide">${s.dev}</td><td class="dm-hide">${s.who.name}</td><td>${net(s.eth)}</td><td>${net(s.mdm)}</td><td class="dm-hide">${net(s.power)}</td><td>${net(s.conn)}</td><td class="dm-hide">${stamp(s.last)}</td></tr>`).join('') || '<tr><td colspan="8" class="dm-none">조건에 맞는 기준국이 없습니다.</td></tr>'}</tbody></table></div>${pager(list.length, fs.page, fs.size)}`;
    },
    'st/detail'() {
      const s = ui.st, ts = tickets.filter(t => t.st === s);
      const ev = [...ts.map(t => ({ at: t.at, kind: 'tt', t })), { at: s.last - 3 * DAY, kind: 'alert', text: '정기 상태 점검 정상' }, { at: s.last - 9 * DAY, kind: 'alert', text: '네트워크 연결 복구' }].filter(e => !ui.ev || e.kind === ui.ev).sort((a, b) => b.at - a.at);
      return `<div class="dm-head"><h4>${s.name}</h4>${status(look(s)[0], look(s)[1])}<button class="dm-btn" data-go="st">목록</button></div>
        <div class="dm-grid dm-11" style="margin:0 0 32px"><section class="dm-sec"><h5>기준국 정보</h5><dl class="dm-kv"><dt>장비 ID</dt><dd>${s.dev}</dd><dt>인터페이스</dt><dd><span>유선 ${net(s.eth)}</span><span>무선 ${net(s.mdm)}</span></dd><dt>전원</dt><dd>${net(s.power)}</dd><dt>보정정보</dt><dd><span>연결 ${net(s.conn)}</span><span>메시지 ${net(s.msg)}</span></dd><dt>데이터 사용량</dt><dd><span>유선 ${s.lan.toFixed(1)}GB</span><span>무선 ${s.wan.toFixed(1)}GB</span></dd></dl></section>
        <section class="dm-sec"><h5>담당자 정보</h5><dl class="dm-kv"><dt>이름</dt><dd>${s.who.name}<button class="dm-text" style="min-height:0" data-who>담당자 변경</button></dd><dt>소속 부서</dt><dd>${s.who.team}</dd><dt>전화번호</dt><dd>${s.who.tel}</dd><dt>이메일</dt><dd>${s.who.mail}</dd></dl></section></div>
        <section class="dm-sec" style="margin-bottom:32px"><h5>수신 위성 신호 세기 (dB-Hz)</h5>${s.conn ? `<div class="sig">${s.sig.map((v, i) => `<div class="${v < 38 ? 'low' : ''}">${v}<i style="--h:${(v - 24) * 3.2}%"></i>${'GRE'[Math.floor(i / 4)]}${pad2(i * 2 + 3)}</div>`).join('')}</div>` : '<p class="dm-none">보정정보 연결이 끊겨 위성 정보를 받을 수 없습니다.</p>'}</section>
        <section><div class="dm-bar"><p><b style="font-size:16px">이벤트 발생 이력</b></p><select class="dm-in-s" data-ev aria-label="이력 구분">${options([['alert', '이벤트'], ['tt', 'Trouble Ticket']], ui.ev, '전체')}</select></div>
        <div class="dm-scroll"><table class="dm-t"><thead><tr><th>발생 시각</th><th>내용</th><th class="dm-hide">등급</th><th>상태</th><th class="dm-hide dm-mid">조치 내용</th><th></th></tr></thead><tbody>${ev.map(e => e.t ? `<tr><td>${short(e.at)}</td><td class="cut">${esc(e.t.text)}</td><td class="dm-hide">${status(gradeCls[e.t.grade], e.t.grade)}</td><td>${status(STEP[e.t.step][1], STEP[e.t.step][0])}</td><td class="cut dm-hide dm-mid">${esc(e.t.act) || '없음'}</td><td><button class="dm-text" data-act="${e.t.id}">조치</button></td></tr>` : `<tr><td>${short(e.at)}</td><td>${e.text}</td><td class="dm-hide"></td><td></td><td class="dm-hide"></td><td></td></tr>`).join('') || '<tr><td colspan="6" class="dm-none">이력이 없습니다.</td></tr>'}</tbody></table></div></section>`;
    },
    tt() {
      const list = ttList(), rows = page(list, ft.page, ft.size), all = rows.length && rows.every(t => picked.has(t.id));
      return `<div class="dm-head"><h4>TT 발행 관리</h4><button class="dm-btn on" data-new>TT 발행</button></div>
        <form class="dm-filter" data-f="tt"><label class="dm-f wide">발생 기간<span class="dm-range"><input type="date" name="from" value="${ft.from}" aria-label="시작일">~<input type="date" name="to" value="${ft.to}" aria-label="종료일"></span></label>
          <label class="dm-f">등급<select name="grade">${options(GRADES.map(g => [g, g]), ft.grade, '전체')}</select></label><label class="dm-f">타입<input name="type" value="${esc(ft.type)}" placeholder="예: 유선NW" size="11"></label><label class="dm-f">조치 상태<select name="step">${options(Object.entries(STEP).map(([k, v]) => [k, v[0]]), ft.step, '전체')}</select></label><label class="dm-f">국사<select name="loc">${options(locs, ft.loc, '전체')}</select></label><button class="dm-btn on">조회</button></form>
        <div class="dm-bar"><p>총 <b>${list.length}</b>건</p><button class="dm-btn" data-bulk ${picked.size ? '' : 'disabled'}>일괄 조치${picked.size ? ` ${picked.size}건` : ''}</button>${sizes(ft.size)}</div>
        <div class="dm-scroll"><table class="dm-t"><thead><tr><th><input type="checkbox" data-all aria-label="모두 선택"${all ? ' checked' : ''}></th><th class="dm-hide">발생 시각</th><th>국사</th><th>이벤트 타입</th><th class="dm-hide">등급</th><th>상태</th><th class="dm-hide dm-mid">조치 내용</th><th></th></tr></thead><tbody>
        ${rows.map(t => `<tr data-row data-sms="${t.id}"><td><input type="checkbox" data-pick="${t.id}" aria-label="${t.st.name} 티켓 선택"${picked.has(t.id) ? ' checked' : ''}></td><td class="dm-hide">${stamp(t.at)}</td><td><button class="lk">${t.st.name}</button></td><td class="cut">${esc(TYPES[t.type][0])}</td><td class="dm-hide">${status(gradeCls[t.grade], t.grade)}</td><td>${status(STEP[t.step][1], STEP[t.step][0])}</td><td class="cut dm-hide dm-mid">${esc(t.act) || '없음'}</td><td><button class="dm-text" data-act="${t.id}">조치</button></td></tr>`).join('') || '<tr><td colspan="8" class="dm-none">조건에 맞는 티켓이 없습니다.</td></tr>'}</tbody></table></div>${pager(list.length, ft.page, ft.size)}`;
    },
    stat() {
      const { rows, bars } = statData(), max = Math.max(1, ...bars.map(b => b[1])), w = 800 / Math.max(1, bars.length), total = bars.reduce((a, b) => a + b[1], 0);
      const bw = Math.min(w * .62, 44);
      return `<div class="dm-head"><h4>접속 통계</h4><button class="dm-btn" data-csv ${rows.length ? '' : 'disabled'}>CSV 다운로드</button></div>
        <form class="dm-filter" data-f="stat"><label class="dm-f wide">조회 기간<span class="dm-range"><input type="date" name="from" value="${fc.from}" aria-label="시작일">~<input type="date" name="to" value="${fc.to}" aria-label="종료일"></span></label><label class="dm-f">집계 단위<select name="by">${options([['day', '일별'], ['month', '월별']], fc.by)}</select></label><label class="dm-f">서비스 코드<select name="svc">${options(SVC.map(s => [s, s]), fc.svc, '전체')}</select></label><label class="dm-f">단말 ID<input name="dev" value="${esc(fc.dev)}" placeholder="예: UE-101" size="11"></label><button class="dm-btn on">검색</button></form>
        ${rows.length ? `<div class="dm-chart"><p data-tip data-def="${num(total)}|조회 기간 전체 접속"><b>${num(total)}</b><span class="dm-sub">조회 기간 전체 접속</span></p><svg viewBox="0 0 800 190" preserveAspectRatio="none" role="img" aria-label="기간별 접속 수 막대 차트. 자세한 값은 아래 표에 있습니다."><path d="M0 .5H800M0 63H800M0 126H800M0 189.5H800" stroke="var(--line)" vector-effect="non-scaling-stroke"/>${bars.map((b, i) => { const h = b[1] / max * 176; return `<g><rect class="b" x="${(i * w + (w - bw) / 2).toFixed(1)}" y="${(189 - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"/><rect class="h" data-bar="${num(b[1])}|${b[0]}" x="${(i * w).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="190" fill="transparent"/></g>`; }).join('')}</svg><div class="dm-x"><span>${bars[0][0]}</span><span>${bars[bars.length - 1][0]}</span></div></div>` : ''}
        <div class="dm-bar"><p>총 <b>${num(rows.length)}</b>건</p>${sizes(fc.size)}</div>
        <div class="dm-scroll"><table class="dm-t"><thead><tr><th>집계 시각</th><th>서비스 코드</th><th>단말 ID</th><th class="r">접속 수</th></tr></thead><tbody>${page(rows, fc.page, fc.size).map(r => `<tr><td>${r.day}</td><td>${r.svc}</td><td>${r.dev}</td><td class="r">${num(r.n)}</td></tr>`).join('') || '<tr><td colspan="4" class="dm-none">조건에 맞는 통계가 없습니다.</td></tr>'}</tbody></table></div>${pager(rows.length, fc.page, fc.size)}`;
    },
  };
  function clock(t) { return `${time(t)}:${pad2(new Date(t).getSeconds())}`; }
  function short(t) { return `<span class="dm-hide">${day(t).slice(0, 5)}</span>${stamp(t).slice(5)}`; }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function todayRows() { return today.map(t => `<tr><td>${t.svc}</td><td class="r">${t.dev}</td><td class="r">${t.avg}분</td></tr>`).join(''); }
  function ttList() { return tickets.filter(t => day(t.at) >= ft.from && day(t.at) <= ft.to && (!ft.grade || t.grade === ft.grade) && TYPES[t.type][0].includes(ft.type) && (ft.step === '' || t.step === +ft.step) && (ft.loc === '' || t.st.id === +ft.loc)).sort((a, b) => b.at - a.at); }
  function statData() {
    const hit = logs.filter(r => r.day >= fc.from && r.day <= fc.to && (!fc.svc || r.svc === fc.svc) && r.dev.toLowerCase().includes(fc.dev.toLowerCase()));
    const rows = new Map(), bars = new Map();
    for (const r of hit) {
      const d = fc.by === 'month' ? r.day.slice(0, 7) : r.day, k = d + r.svc + r.dev;
      rows.has(k) ? rows.get(k).n += r.n : rows.set(k, { ...r, day: d }); bars.set(d, (bars.get(d) || 0) + r.n);
    }
    return { rows: [...rows.values()], bars: [...bars].reverse() };
  }

  const A = app(root, { name: 'RTK 운영 관제', start: 'dash', views, menu: [['', 'dash', '대시보드'], ['기준국 관제', 'st', '기준국 관리'], ['Trouble Ticket 관리', 'tt', 'TT 발행 관리'], ['서비스 운영', 'stat', '접속 통계']] });

  /* ── 작은 창 ── */
  const stepRadio = cur => `<fieldset class="dm-radio"><legend>조치 상태</legend>${[10, 20, 30].map(k => `<label><input type="radio" name="step" value="${k}"${k === cur ? ' checked' : ''}>${STEP[k][0]}</label>`).join('')}</fieldset>`;
  function actSheet(ids) {
    const one = ids.length === 1 && tickets.find(t => t.id === ids[0]);
    A.sheet(one ? '이벤트 조치 등록' : `이벤트 조치 일괄 등록`, `${one ? `<p>${one.st.name}에서 ${stamp(one.at)}에 발생했습니다.<br>${esc(one.text)} ${status(gradeCls[one.grade], one.grade)}</p>` : `<p>선택한 티켓 ${ids.length}건에 같은 조치를 등록합니다.</p>`}${stepRadio(one ? one.step || 10 : 30)}<label class="dm-f">조치 내용<textarea name="memo" maxlength="200" placeholder="조치 내용을 입력하세요.">${one ? esc(one.act) : ''}</textarea></label>`, '등록', d => {
      const step = +d.get('step'), memo = d.get('memo').trim();
      if (step === 30 && !memo) return '조치 완료로 바꾸려면 조치 내용을 입력해 주세요.';
      ids.forEach(id => act(tickets.find(t => t.id === id), step, memo)); picked.clear(); A.draw();
      A.toast(step === 30 ? (one ? `${one.st.name} 장애를 조치 완료했습니다` : `${ids.length}건을 조치 완료했습니다`) : `${STEP[step][0]} 상태로 등록했습니다`);
    });
  }
  function newSheet() {
    const s = A.sheet('TT 수동 발행', `<div class="dm-pair"><label class="dm-f">국사<select name="loc">${options(locs, '', '선택')}</select></label><label class="dm-f">타입<select name="type">${options(Object.entries(TYPES).map(([k, v]) => [k, v[0]]), '', '선택')}</select></label></div><label class="dm-f">등급<select name="grade">${options(GRADES.map(g => [g, g]), '', '선택')}</select></label><label class="dm-f">내용<textarea name="text" maxlength="200" placeholder="이벤트 내용을 입력하세요."></textarea></label>`, '발행', d => {
      if (!d.get('loc') || !d.get('type') || !d.get('grade')) return '국사, 타입, 등급을 모두 선택해 주세요.';
      const t = issue(stations[+d.get('loc')], d.get('type'), Date.now(), 0, { grade: d.get('grade') }); t.text = d.get('text').trim() || t.text;
      Object.assign(ft, { ...F0, from: day(now - 30 * DAY), to: day(Date.now()), grade: '', type: '', step: '', loc: '' }); ui.sel = t.st; A.draw(); A.toast(`${t.st.name}에 티켓을 발행했습니다`);
    });
    // 타입을 고르면 등급과 내용을 채웁니다
    s.querySelector('[name=type]').addEventListener('change', e => { const v = TYPES[e.target.value]; if (v) { s.querySelector('[name=grade]').value = v[1]; s.querySelector('[name=text]').value = v[2]; } });
  }
  function smsSheet(t) {
    A.sheet('수동 알람 발송', `<p>${t.st.name} (${t.st.dev})<br>${esc(TYPES[t.type][0])}, ${stamp(t.at)}</p><label class="dm-f">메시지<textarea name="text" maxlength="200">[${t.grade}] ${t.st.name} ${esc(t.text)}</textarea></label><fieldset class="dm-check"><legend>수신인</legend>${PEOPLE.map((p, i) => `<label><input type="checkbox" name="to" value="${i}"${p === t.st.who ? ' checked' : ''}>${p.name}<span>${p.team}</span></label>`).join('')}</fieldset>`, '알람 발송', d => {
      const n = d.getAll('to').length; if (!n) return '수신인을 한 명 이상 선택해 주세요.'; if (!d.get('text').trim()) return '메시지를 입력해 주세요.';
      A.toast(`${n}명에게 알람을 보냈습니다 (체험용이라 실제로 발송되지 않습니다)`);
    });
  }
  function fault() {
    const free = stations.filter(s => !bad(s)); if (!free.length) return A.toast('모든 기준국에 이미 장애가 있습니다');
    const s = free[Math.floor(Math.random() * free.length)], t = issue(s, Object.keys(TYPES)[Math.floor(Math.random() * 4)], Date.now());
    ui.sel = s; ui.upd = Date.now(); A.draw(); A.toast(`${s.name} ${TYPES[t.type][0]} 감지, 티켓을 자동 발행했습니다`); if (ui.alarm) beep();
  }
  function beep() { try { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(); g.gain.setValueAtTime(.08, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .5); o.frequency.value = 880; o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + .5); o.onended = () => c.close(); } catch {} }
  const detail = id => { ui.st = stations[id]; ui.ev = ''; A.go('st/detail'); };
  const cur = () => A.is('st') ? fs : A.is('tt') ? ft : fc;

  /* ── 이벤트 ── */
  const select = id => { ui.sel = stations[id]; A.draw(); A.main.querySelector(`[data-mk="${id}"]`).focus({ preventScroll: true }); };
  A.on('click', e => {
    const q = s => e.target.closest(s); let b;
    if (e.target.matches('input[type=checkbox]')) return;
    if (b = q('[data-act]')) actSheet([+b.dataset.act]);
    else if (b = q('[data-mk]')) select(+b.dataset.mk);
    else if (b = q('[data-detail]')) detail(+b.dataset.detail);
    else if (b = q('[data-sms]')) smsSheet(tickets.find(t => t.id === +b.dataset.sms));
    else if (b = q('[data-page]')) { cur().page = +b.dataset.page; picked.clear(); A.draw(); }
    else if (q('[data-bad]')) { Object.assign(fs, { ...F0, loc: '', who: '', state: 'bad' }); A.go('st'); }
    else if (q('[data-fault]')) fault();
    else if (q('[data-alarm]')) { ui.alarm = !ui.alarm; if (ui.alarm) beep(); A.draw(); A.main.querySelector('[data-alarm]').focus(); }
    else if (q('[data-new]')) newSheet();
    else if (q('[data-bulk]')) actSheet([...picked]);
    else if (q('[data-who]')) A.sheet('담당자 변경', `<label class="dm-f">담당자<select name="who">${options(PEOPLE.map((p, i) => [i, `${p.name} (${p.team})`]), PEOPLE.indexOf(ui.st.who))}</select></label>`, '변경', d => { ui.st.who = PEOPLE[+d.get('who')]; A.draw(); A.toast('담당자를 변경했습니다'); });
    else if (q('[data-csv]')) { const { rows } = statData(); csv('접속통계_예시.csv', [['집계 시각', '서비스 코드', '단말 ID', '접속 수'], ...rows.map(r => [r.day, r.svc, r.dev, r.n])]); A.toast(`${num(rows.length)}건을 내려받았습니다`); }
  });
  A.on('keydown', e => { const m = e.target.closest('[data-mk]'); if (m && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(+m.dataset.mk); } });
  A.on('change', e => {
    const t = e.target;
    if (t.dataset.pick) t.checked ? picked.add(+t.dataset.pick) : picked.delete(+t.dataset.pick);
    else if ('all' in t.dataset) page(ttList(), ft.page, ft.size).forEach(x => t.checked ? picked.add(x.id) : picked.delete(x.id));
    else if ('size' in t.dataset) { cur().size = +t.value; cur().page = 1; picked.clear(); }
    else if ('ev' in t.dataset) ui.ev = t.value;
    else return;
    A.draw();
  });
  A.on('submit', e => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)), f = cur();
    for (const k in v) v[k] = v[k].trim();
    if ('from' in v && (!v.from || !v.to || v.from > v.to)) return A.toast('시작일과 종료일을 확인해 주세요');
    Object.assign(f, v, { page: 1 }); picked.clear(); A.draw();
  });
  const tip = v => { const p = A.main.querySelector('[data-tip]'); if (p) { const [n, l] = (v || p.dataset.def).split('|'); p.firstChild.textContent = n; p.lastChild.textContent = l; } };
  A.on('pointerover', e => { if (A.is('stat')) tip(e.target.dataset?.bar); });

  // 실제 시스템처럼 10초마다 갱신합니다 (입력 중인 화면은 건드리지 않습니다)
  A.every(10000, () => {
    ui.upd = Date.now(); today.forEach(t => { t.dev += Math.floor(Math.random() * 5) - 1; });
    if (!A.is('dash')) return;
    A.main.querySelector('[data-upd]').textContent = clock(ui.upd); A.main.querySelector('[data-today]').innerHTML = todayRows();
  });
  return A.destroy;
};
