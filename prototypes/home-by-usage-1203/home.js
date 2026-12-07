/* 용도별 홈·메뉴 (C안 1차)
   레일 = 화면(지금 서비스와 같음). 문서 메뉴(서식·폴더·보낸문서…)는 용도와 상관없이 하나로 두고,
   인사만 요금제가 있으면 묶음으로 위에 붙는다. 없으면 인사 관련은 레일·홈 어디에도 보이지 않는다.
   용도별 차이는 홈의 섹션 순서로 낸다.
   사이드바는 화면마다 하나 — 지금 서비스의 화면별 사이드바 그대로. */

const ic = (id, cls = '') => `<svg class="icon ${cls}"><use href="#${id}"></use></svg>`;

/* 서브 사이드바는 인사 · 보낸문서 · 받은문서만. 보낸·받은문서는 실서비스 메뉴 그대로 (12/8 확인) */
const PAGES = {
  home:      { label: '홈',       icon: 'home-outlined' },
  contacts:  { label: '연락처',   icon: 'contacts-outlined' },
  /* 인사 — 레일에는 한 칸, 근태·연차·급여·조직은 서브 사이드바 소제목으로 (요금제에 있는 것만) */
  hr:        { label: '인사',     icon: 'team-outlined',
               sub: () => ({ title: '인사', items: HR_MENU.filter(g => hasHr(g.key)).flatMap(g => [{ h: g.h }, ...g.items]) }) },
  /* 문서 (공통) */
  ai:        { label: 'AI',       icon: 'ai-sparkle', wide: true },
  quick:     { label: '빠른발송', icon: 'thunderbolt-outlined' },
  kakao:     { label: '카톡',     icon: 'kakao-talk-outlined', wide: true },
  tpl:       { label: '서식',     icon: 'file-text-outlined' },
  folder:    { label: '폴더',     icon: 'folder-outlined' },
  sent:      { label: '보낸문서', icon: 'send-outlined',
               sub: { title: '보낸문서', items: [{ t: '최근 목록', i: 'history-outlined' }, { t: '대량/예약발송 목록', i: 'apartment-outlined' }] } },
  inbox:     { label: '받은문서', icon: 'inbox-outlined',
               sub: { title: '받은문서', items: [{ t: '최근 목록', i: 'history-outlined' }, { t: '저장한 문서', i: 'inbox-outlined' }] } },
  more:      { label: '더보기',   icon: 'ellipsis-outlined' },
  settings:  { label: '설정',     icon: 'setting-outlined' },
};

/* 레일 묶음 — 인사(요금제) · 보내기 · 모아보기, 구분선으로만 나눈다 */
const RAIL = {
  hr:    { label: '인사', pages: ['hr'] },
  send:  { label: '보내기', pages: ['ai', 'quick', 'kakao', 'tpl'] },
  store: { label: '모아보기', pages: ['folder', 'sent', 'inbox'] },
};
const railGroups = () => (state.hrPlan ? ['hr', 'send', 'store'] : ['send', 'store']);

/* 홈 섹션 */
const AREAS = {
  hr:  { label: '인사', name: '인사관리', icon: 'team-outlined', tone: 'cyan' },
  con: { label: '계약', name: '전자계약', icon: 'file-protect-outlined', tone: 'purple' },
  msg: { label: '메시지', name: '메시지', icon: 'message-outlined', tone: 'blue' },
};

/* 인사 요금제별 기능 — 라이트는 연차·급여가 없다. 베이직 이상은 인사 기능이 같다.
   조직도(직원 정보)는 모든 요금제에 있다. 요금제에 없는 기능은 홈·레일 모두에서 숨긴다 */
const HR_PLANS = { none: [], lite: ['attend', 'org'], basic: ['attend', 'leave', 'payroll', 'org'] };

/* 홈 섹션 순서는 자동: 인사 요금제가 있으면 인사가 맨 위, 그다음 주로 보내는 것.
   메시지·전자계약은 가입만 하면 누구나 쓰므로 항상 보인다.
   인사는 별도 요금제라 없으면 홈에서 통째로 빠진다. */
/* 기본은 베이직 + 주로 계약 + 카카오 미연동. 다른 경우는 주소로 본다:
   ?plan=lite  ?plan=none(또는 ?hr=no)  ?main=msg  ?kakao=yes
   ?use=  고객사 주 사용 기능(자버가 아는 정보)으로 홈 기본 배치를 정한다 — hr · con · msg 를 + 로 묶는다
          예) ?use=hr  ?use=hr+con  ?use=hr+msg  ?use=hr+con+msg  ?use=con  ?use=msg  ?use=con+msg
          hr 이 있으면 인사 요금제(베이직)가 있는 것으로, 없으면 인사 요금제 없음으로 본다 (?plan= 으로 덮어쓸 수 있다) */
const query = new URLSearchParams(location.search);
const USE = (query.get('use') || '').split(/[+ ,]/).filter(k => ['hr', 'con', 'msg'].includes(k));   /* 주소의 + 는 공백으로 읽힌다 */
const plan = query.get('hr') === 'no' ? 'none'
  : HR_PLANS[query.get('plan')] ? query.get('plan')
  : USE.length && !USE.includes('hr') ? 'none' : 'basic';
const state = { plan, hrPlan: plan !== 'none', kakao: query.get('kakao') === 'yes',   /* 기본은 미연동(배너 보임) — ?kakao=yes 면 연동됨 */
                main: query.get('main') === 'msg' ? 'msg' : 'con', page: 'home', item: null,
                tab: '전체 문서', kind: '전체' };   /* 보낸문서·받은문서 최근 목록의 상태 탭 · 문서 종류 필터 */
const hasHr = key => HR_PLANS[state.plan].includes(key);

/* 인사 서브 사이드바 — 근태의 세부 메뉴 이름은 실서비스 확인 전 임시 */
const HR_MENU = [
  { key: 'attend',  h: '근태', items: [{ t: '출퇴근 기록' }] },
  { key: 'leave',   h: '연차', items: [{ t: '휴가·재택 승인', n: 3 }, { t: '사용 현황' }, { t: '전체 일정' }, { t: '휴가·재택 신청' }] },
  { key: 'payroll', h: '급여', items: [{ t: '인건비 관리' }] },
  { key: 'org',     h: '조직', items: [{ t: '조직도' }] },
];
/* 화면의 서브 사이드바 — 인사처럼 요금제에 따라 달라지는 것은 함수로 둔다 */
const subOf = page => (page && typeof page.sub === 'function' ? page.sub() : page && page.sub);

/* ── 홈 편집 — 카드 보이기·순서를 사람마다 저장 (시안은 브라우저에 저장) ──
   AI 히어로와 카카오 연동 배너는 고정. 요금제에 없는 카드는 편집 목록에도 안 나온다 */
const HOME_CARDS = { hr: '인사관리', con: '전자계약', msg: '메시지' };   /* 사용 가이드는 늘 맨 아래라 편집 목록에 없다 */
const LAYOUT_KEY = 'jober-home-layout' + (USE.length ? ':' + USE.join('+') : '');   /* 주 사용 기능별로 따로 저장 (시안 비교용) */
/* 기본 배치 — 주 사용 기능을 앞에, 나머지는 인사·전자계약·메시지 순.
   카드 3개일 때: 주 사용 기능이 하나면 그 카드를 윗줄에 길게, 아니면 맨 뒤 카드를 아랫줄에 길게 */
const useOrder = () => USE.length
  ? [...['hr', 'con', 'msg'].filter(k => USE.includes(k)), ...['hr', 'con', 'msg'].filter(k => !USE.includes(k))]
  : state.main === 'msg' ? ['hr', 'msg', 'con'] : ['hr', 'con', 'msg'];
const defaultLayout = () => ({
  order: [...useOrder(), 'guide'],
  hidden: [],
  wide: USE.length === 1 ? 'top' : 'bottom',   /* 카드가 3개일 때 가로로 긴 줄 — top | bottom */
  wide2: 'side',    /* 카드가 2개일 때 — side(한 줄에 나란히) | stack(각각 길게) */
});
let layout = null;
const getLayout = () => {
  if (!layout) { try { layout = JSON.parse(localStorage.getItem(LAYOUT_KEY)); } catch (e) { layout = null; } }
  return layout || (layout = defaultLayout());
};
const cardAvailable = k => k !== 'hr' || state.hrPlan;
const shownCards = () => getLayout().order.filter(k => cardAvailable(k) && !getLayout().hidden.includes(k));

/* ── 레일 ─────────────────────────────── */
/* 아이콘은 실서비스와 같은 것 — AI·카톡만 24px 전용 아이콘, 나머지는 Ant 20px */
function railItem(key, label, icon, extra = '', wide = false) {
  const active = state.page === key ? ' is-active' : '';
  return `<button class="rail-item${active}${extra}" data-page="${key}">
    <span class="rail-icon">${ic(icon, wide ? 'is-wide' : '')}</span>${label}</button>`;
}
const railPage = key => railItem(key, PAGES[key].label, PAGES[key].icon, '', PAGES[key].wide);

function renderRail() {
  let html = railPage('home') + railPage('contacts');
  /* 묶음은 제목·접기 없이 구분선으로만 나눈다 */
  railGroups().forEach(k => {
    html += '<span class="rail-sep"></span>' + RAIL[k].pages.map(railPage).join('');
  });
  html += '<span class="rail-spacer"></span>';
  html += '<span class="rail-sep"></span>';
  html += railPage('more') + railPage('settings');
  /* 메뉴만 스크롤되고 스페이스(아바타)는 아래에 고정 — 실서비스와 같다 */
  /* 다시 그려도 보던 스크롤 위치를 유지한다 — 안 그러면 누를 때마다 맨 위로 튄다 */
  const rail = document.getElementById('rail');
  const prev = rail.querySelector('.rail-scroll');
  const top = prev ? prev.scrollTop : 0;
  rail.innerHTML = `<div class="rail-scroll">${html}</div><span class="rail-avatar">YU</span>`;
  rail.querySelector('.rail-scroll').scrollTop = top;
}

/* ── 사이드바 (화면마다 하나) ──────────── */
function renderSub() {
  const sub = subOf(PAGES[state.page]);
  document.getElementById('app').classList.toggle('has-sub', !!sub);
  if (!sub) { document.getElementById('sub').innerHTML = ''; return; }
  const items = sub.items.map(m => {
    if (m.h) return `<div class="menu-header">${m.h}</div>`;
    const sel = state.item === m.t ? ' is-selected' : '';
    const count = m.n ? `<span class="badge badge-sm badge-pill badge-weak-primary count">${m.n}</span>` : '';
    return `<button class="menu-item${sel}" data-item="${m.t}">${m.i ? ic(m.i) : ''}${m.t}${count}</button>`;
  }).join('');
  const cta = sub.cta
    ? `<button class="btn btn-md btn-primary btn-block sub-cta">${ic('plus-outlined')}${sub.cta}</button>` : '';
  document.getElementById('sub').innerHTML =
    `<div class="sub-inner"><div class="sub-title">${sub.title}</div>${cta}<div class="menu">${items}</div></div>`;
}

/* ── 상단바 ──────────────────────────── */
/* 실서비스 상단바 그대로 — 검색 범위 칩 · 알림 · 포인트 · 발송하기 */
function renderTopbar() {
  document.getElementById('topbar').innerHTML = `
    <button class="icon-btn icon-btn-lg tb-menu" aria-label="메뉴" data-nav-open>${ic('menu-outlined', 'icon-lg')}</button>
    <div class="tb-search">
      <span class="tb-scope">서식${ic('down-outlined')}</span>
      <span class="tb-scope">전체 검색</span>
      <input class="tb-input" placeholder="클릭하거나 Enter 를 눌러 검색어를 입력해주세요.">
      ${ic('search-outlined')}
    </div>
    <span class="spacer"></span>
    <button class="icon-btn icon-btn-lg tb-search-btn" aria-label="검색">${ic('search-outlined', 'icon-lg')}</button>
    <button class="icon-btn icon-btn-lg tb-bell" aria-label="알림">${ic('bell-outlined', 'icon-lg')}</button>
    <button class="btn btn-lg btn-default tb-point">${ic('point-coin')}<b>0P</b><span class="tb-charge">충전</span></button>
    <button class="btn btn-lg tb-send">${ic('send-outlined')}<span class="tb-send-label">발송하기</span></button>`;
}

/* ── 홈: 영역별 섹션 ─────────────────── */
/* 섹션마다 같은 틀 — 머리 · 그 영역 숫자 한 줄 · 목록 하나. 영역끼리 숫자를 섞지 않는다 */
/* 최근 목록으로 갈 때 탭·문서 종류를 걸어 둔다 → data-tab / data-kind */
const go = (page, item, tab, kind) => `data-page="${page}"${item ? ` data-item="${item}"` : ''}${tab ? ` data-tab="${tab}"` : ''}${kind ? ` data-kind="${kind}"` : ''}`;
/* 카드 머리 바로가기 — 원래 홈 "주요 기능" 메뉴. 실서비스에선 각각 팝업(카톡: 무엇을 보낼까요 /
   문서: 서식 선택 / 서식: 어떤 템플릿을 만들까요)이 열린다. 시안에선 아직 눌러도 아무 일도 없다 */
const QUICK = { kakao: ['kakao', '카톡 보내기'], doc: ['edit-filled', '문서 보내기'], tpl: ['file-add-filled', '서식 만들기'] };
const quickBtn = k => `<button class="btn btn-md btn-default quick-${k}" data-sign>${ic(QUICK[k][0])}${QUICK[k][1]}</button>`;
function areaHead(key, page, link, item, tab, kind, quick = []) {
  const a = AREAS[key];
  return `<header class="area-head">
    <span class="tile tone-${a.tone}">${ic(a.icon, 'icon-lg')}</span>
    <h2>${a.name}</h2>
    <div class="area-actions">${quick.map(quickBtn).join('')}
      ${link ? `<button class="btn btn-md btn-text" ${go(page, item, tab, kind)}>${link}${ic('right-outlined')}</button>` : ''}</div>
  </header>`;
}
/* 숫자 한 칸 — 누르면 그 목록으로 간다.
   item 은 실서비스 메뉴 이름 그대로 (12/8 확인): 보낸문서 = 최근 목록 · 대량/예약발송 목록,
   받은문서 = 최근 목록 · 저장한 문서, 최근 목록 안 탭 = 전체 문서 · 발송전 · 실패 · 진행중 · 완료.
   문서 종류(전자계약·일반 서식·쿠폰)는 실서비스에 없는 새 제안 필터 */
const stat = (label, num, unit, page, item, tab, kind) =>
  `<button class="stat" ${go(page, item, tab, kind)}>
    <b>${num}${unit ? `<small>${unit}</small>` : ''}</b><span>${label}</span></button>`;
const stats = list => `<div class="stats">${list.join('')}</div>`;

/* 목록 줄 */
const row = (lead, title, desc, end = '') => `<div class="row">${lead}
  <span class="grow">${title}<span class="sub-text">${desc}</span></span>${end}</div>`;
/* 직원 아바타 — 실서비스처럼 이니셜 없이 사람 아이콘 */
const person = `<span class="avatar avatar-lg avatar-person">${ic('user-outlined')}</span>`;
const doc = ic('file-text-outlined');
const btn = t => `<button class="btn btn-md btn-default">${t}</button>`;
const badge = (t, tone) => `<span class="badge badge-md badge-weak-${tone}">${t}</span>`;

/* 대량·예약발송 목록 — 실서비스 표 그대로, 5줄 */
const BULK = [
  ['예약',        '2026-12-20 10:00', '연말 감사 쿠폰 안내',           ['link', 'https://jober.io/coupon/x8k2'],   '단골 고객 목록',          '1,240 명', '-',       ['기타 폴더', '쿠폰'],        '카카오톡', '김하늘'],
  ['보내기 완료', '2026-12-07 10:21', '(공용) 문서 도착 알림_이미지형', ['link', 'https://guide.jober.io/ko'],      '2명',                     '2 명',     '-',       ['기타 폴더', '신규 유입 고객'], '카카오톡', '김하늘'],
  ['보내기 완료', '2026-12-04 16:29', '(공용) 설문조사 알림_이미지형',  ['doc', '2026 고객 만족도 설문'],          "'전체(163개)' 내 79명",   '76 명',    '-',       ['지원사업', 'HR바우처'],      '카카오톡', '이준호'],
  ['보내기 완료', '2026-12-03 17:20', '시험 결과 안내 1 (줄글형+버튼)', ['link', 'https://jober.io/result/a1'],   '수강생 목록',             '4 명',     '-',       ['기타 폴더', '시험 안내'],     '카카오톡', '박지민'],
  ['보내기 완료', '2026-12-02 09:00', '12월 세미나 초대',               ['doc', '세미나 참가 신청서'],             '세미나 관심 고객',        '820 명',   '120/120', ['기타 폴더', '세미나'],        '카카오톡', '이준호'],
];
/* 홈 표는 필수 4칸만 (반 칸에 다 들어오게). 발신 메시지를 누르면 실서비스처럼 오른쪽 패널에서 나머지 항목을 본다 */
const kindBadge = kind => `<span class="badge badge-md ${kind === '예약' ? 'badge-weak-primary' : 'badge-fill-neutral'}">${kind}</span>`;
function bulkTable() {
  const tr = ([kind, at, msg, , , n], i) => `<tr>
    <td>${kindBadge(kind)}</td>
    <td class="is-msg"><button class="bulk-msg" data-bulk="${i}">${ic('kakao')}<span>${msg}</span></button></td>
    <td>${at}</td>
    <td class="is-num">${n}</td></tr>`;
  return `<div class="bulk"><table class="bulk-table">
    <colgroup><col class="c-kind"><col><col class="c-at"><col class="c-num"></colgroup>
    <thead><tr><th>발송 구분</th><th>발신 메시지</th><th>시작 일시</th><th class="is-num">대상자 수</th></tr></thead>
    <tbody>${BULK.map(tr).join('')}</tbody></table></div>`;
}
/* 발송 상세 패널 — 실서비스 그대로: 왼쪽 위 닫기 · 아이콘+큰 제목 · 탭(발신 메시지 미리보기 / 발송 정보).
   버튼이 문서면 같은 패널 안에서 문서 미리보기로 넘어가고 ← 로 돌아온다 (패널을 겹쳐 열지 않는다) */
const BULK_MSG = [
  ['쿠폰이\n도착했습니다.', ['연말 감사 쿠폰이 도착했어요.', '#수신자명 님, 올 한 해 감사한 마음을 담아 쿠폰을 보내드려요.', '✅ 사용 기간: ~ 12.31(목)\n✅ 사용처: 전 매장']],
  ['문서가\n도착했습니다.', ['#수신자명 님, 요청하신 문서가 도착했어요.', '아래 버튼을 눌러 내용을 확인해 주세요.']],
  ['설문이\n도착했습니다.', ['■ 2026 고객 만족도 설문조사 안내드립니다.', '> #수신자명 님, 주식회사 자버에서 발송한 설문에 응답해 주세요.', '✅ 소요시간: 약 3분\n✅ 설문기간: ~ 12.18(금) 자정까지']],
  ['시험 결과\n안내', ['#수신자명 님의 시험 결과를 안내드립니다.', '아래 버튼을 눌러 결과를 확인해 주세요.']],
  ['초대장이\n도착했습니다.', ['#수신자명 님, 12월 세미나에 초대합니다.', '✅ 일시: 12.16(화) 14:00\n✅ 장소: 자버 세미나실', '아래 버튼을 눌러 참가 신청서를 작성해 주세요.']],
];
const DOC_PREVIEW = {
  '2026 고객 만족도 설문': ['안녕하십니까.', '서비스를 더 낫게 만들기 위해 간단한 만족도 조사를 하고 있습니다. 모든 응답은 통계 목적으로만 사용됩니다.', '1. 자버를 얼마나 자주 사용하시나요?'],
  '세미나 참가 신청서': ['12월 세미나 참가 신청서입니다.', '참석하실 분의 정보를 적어 주세요.', '1. 이름', '2. 소속'],
};
/* 전자계약 목록 — 줄을 누르면 같은 오른쪽 패널에서 미리보기·발송 정보.
   예약발송 계약서는 여기서만 보이고, 메시지 카드의 대량·예약발송 표에서는 빠진다 (중복 방지) */
const CONTRACTS = [
  { title: '근로계약서 (2027)', desc: '박서연 · 12월 2일 요청', badge: ['상대 서명 대기', 'primary'], remind: true,
    preview: ['근로계약서', '주식회사 자버(이하 "회사")와 박서연(이하 "근로자")은 다음과 같이 근로계약을 맺는다.', '1. 근로계약기간: 2027년 1월 1일부터', '2. 근무장소: 서울시 강남구'],
    info: [['받는 사람', '박서연'], ['요청 일시', '2026-12-02 14:30'], ['발송 채널', '카카오톡'], ['폴더명', ['계약서', '근로계약서']], ['보낸 사람', '김하늘']] },
  { title: '업무위탁계약서', desc: '(주)한빛상사 · 12월 1일 받음', badge: ['내 서명 필요', 'warning'], sign: true,
    preview: ['업무위탁계약서', '(주)한빛상사(이하 "위탁자")와 주식회사 자버(이하 "수탁자")는 다음과 같이 업무위탁계약을 맺는다.', '제1조 (목적)'],
    info: [['보낸 곳', '(주)한빛상사'], ['받은 일시', '2026-12-01 11:05'], ['발송 채널', '카카오톡']] },
  { title: '근로계약서 (2027 신규 입사)', desc: '이도윤 · 12월 20일(토) 10:00 발송 예정', badge: ['예약', 'primary'],
    preview: ['근로계약서', '주식회사 자버(이하 "회사")와 이도윤(이하 "근로자")은 다음과 같이 근로계약을 맺는다.', '1. 근로계약기간: 2027년 1월 2일부터'],
    info: [['받는 사람', '이도윤'], ['발송 예정 일시', '2026-12-20 10:00'], ['발송 채널', '카카오톡'], ['폴더명', ['계약서', '근로계약서']], ['보낸 사람', '김하늘']] },
];
/* 내 서명 필요 — 목록 줄과 패널 아래에 서명하러 가는 버튼 (HR 결재 버튼과 같은 크기).
   서명 화면·재알림 동작은 아직 정하지 않아서 눌러도 아무 일도 없다 (data-sign) */
const signBtn = size => `<button class="btn ${size} btn-primary" data-sign>${ic('edit-outlined')}서명하기</button>`;
/* 상대 서명 대기 — 받는 사람에게 서명 요청 알림을 다시 보내는 버튼 */
const remindBtn = size => `<button class="btn ${size} btn-default" data-sign>${ic('bell-outlined')}재알림</button>`;
const conAction = (c, size) => c.sign ? signBtn(size) : c.remind ? remindBtn(size) : '';
function contractDetail() {
  const { i, view } = drawerState;
  const c = CONTRACTS[i];
  const val = v => Array.isArray(v) ? `<span class="bd-path">${v.join(ic('right-outlined', 'sep'))}</span>` : v;
  const [h, ...paras] = c.preview;
  return `<header class="drawer-head">
      <button class="icon-btn" aria-label="닫기" data-drawer-close>${ic('close-outlined', 'icon-lg')}</button>
    </header>
    <div class="drawer-body">
      <h2 class="bd-title"><span class="tone-purple">${ic('file-text-filled', 'icon-xl')}</span>${c.title}</h2>
      <nav class="tabs">
        <button class="tab${view === 'preview' ? ' is-selected' : ''}" data-drawer-view="preview">미리보기</button>
        <button class="tab${view === 'info' ? ' is-selected' : ''}" data-drawer-view="info">발송 정보</button>
      </nav>
      ${view === 'preview'
        ? `<article class="doc-preview"><h3>${h}</h3>${paras.map(p => `<p>${p}</p>`).join('')}</article>`
        : `<dl class="bulk-detail">
            <div class="kv"><dt>서명 상태</dt><dd>${badge(...c.badge)}</dd></div>
            ${c.info.map(([k, v]) => `<div class="kv"><dt>${k}</dt><dd>${val(v)}</dd></div>`).join('')}
          </dl>`}
    </div>
    ${conAction(c, 'btn-lg') ? `<footer class="drawer-foot">${conAction(c, 'btn-lg')}</footer>` : ''}`;
}

const drawerState = { type: 'bulk', i: 0, view: 'msg' };
const varChip = t => t.replace(/#수신자명/g, '<span class="at-var">#수신자명</span>').replace(/\n/g, '<br>');
function bulkDetail() {
  const { i, view } = drawerState;
  const [kind, at, msg, [btype, btext], list, n, first, folder, ch, who] = BULK[i];
  if (view === 'doc') {
    const [lead, ...rest] = DOC_PREVIEW[btext] || ['문서 미리보기'];
    return `<header class="drawer-head">
        <button class="icon-btn" aria-label="발송 상세로" data-drawer-view="info">${ic('arrow-left-outlined', 'icon-lg')}</button>
        <span class="drawer-title"></span>
        <button class="icon-btn" aria-label="닫기" data-drawer-close>${ic('close-outlined', 'icon-lg')}</button>
      </header>
      <div class="drawer-body">
        <h2 class="bd-title"><span class="tone-purple">${ic('file-text-filled', 'icon-xl')}</span>${btext}</h2>
        <nav class="tabs"><button class="tab is-selected">미리보기</button></nav>
        <article class="doc-preview"><h3>${btext}</h3>${[lead, ...rest].map(p => `<p>${p}</p>`).join('')}</article>
      </div>`;
  }
  const [head, paras] = BULK_MSG[i];
  const row = (k, v) => `<div class="kv"><dt>${k}</dt><dd>${v}</dd></div>`;
  const irow = (k, v) => `<div class="iv"><dt>${k}</dt><dd>${v}</dd></div>`;   /* 입력한 정보 — 실서비스처럼 이름 폭은 글자만큼 */
  const btn = btype === 'doc'
    ? `<button class="bd-link" data-drawer-view="doc"><span class="tone-purple">${ic('file-text-filled')}</span>${btext}</button>`
    : `<a class="bd-link" href="${btext}" target="_blank" rel="noopener">${ic('link-outlined')}${btext}</a>`;
  return `<header class="drawer-head">
      <button class="icon-btn" aria-label="닫기" data-drawer-close>${ic('close-outlined', 'icon-lg')}</button>
    </header>
    <div class="drawer-body">
      <h2 class="bd-title"><span class="bd-kakao">${ic('kakao')}</span>${msg}</h2>
      <nav class="tabs">
        <button class="tab${view === 'msg' ? ' is-selected' : ''}" data-drawer-view="msg">발신 메시지</button>
        <button class="tab${view === 'input' ? ' is-selected' : ''}" data-drawer-view="input">입력한 정보</button>
        <button class="tab${view === 'info' ? ' is-selected' : ''}" data-drawer-view="info">발송 정보</button>
      </nav>
      ${view === 'msg' ? `
      <div class="at-stage"><div class="at">
        <div class="at-head">알림톡 도착</div>
        <div class="at-hero">${head.replace(/\n/g, '<br>')}</div>
        <div class="at-body">${paras.map(p => `<p>${varChip(p)}</p>`).join('')}</div>
        ${btype === 'doc'
          ? `<button class="at-btn" data-drawer-view="doc">${btext}</button>`
          : `<a class="at-btn" href="${btext}" target="_blank" rel="noopener">바로가기</a>`}
      </div></div>` : view === 'input' ? `
      <dl class="input-detail">
        ${irow('제목', varChip(paras[0]))}
        ${irow('수신자', varChip('#수신자명'))}
        ${irow('발신 스페이스', '<span class="at-var">#스페이스명</span>')}
        ${irow('추가 메시지', varChip(paras.slice(1).join(' ').replace(/\n/g, ' ')))}
        ${irow('수신거부', '')}
      </dl>` : `
      <dl class="bulk-detail">
        ${row('발송 구분', kindBadge(kind))}
        ${row('시작 일시', at)}
        ${row('발송 채널', ch)}
        ${row('대상자 수', n)}
        ${row('연락처 목록', list)}
        ${row('선착순 마감 현황', first)}
        ${row('버튼 (문서명)', btn)}
        ${row('폴더명', `<span class="bd-path">${folder.join(ic('right-outlined', 'sep'))}</span>`)}
        ${row('생성한 사람', who)}
      </dl>`}
    </div>`;
}

const SECTIONS = {
  /* 인사 — 근태는 직원이 GPS 출퇴근 문서를 내는 방식(지각·시간 집계 없음). 라이트는 근태만, 베이직 이상은 연차·급여까지 */
  hr: () => hasHr('leave') ? `
  <section class="card area">
    ${areaHead('hr', 'hr', '인사로 이동', '휴가·재택 승인')}
    ${stats([
      stat('결재 대기', 3, '건', 'hr', '휴가·재택 승인'),
      stat('오늘 휴가', 2, '명', 'hr', '전체 일정'),
      stat('급여일', 'D-7', '', 'hr', '인건비 관리'),
    ])}
    <div class="rows">
      ${row(person, '김민준', '연차 · 12월 8일(월) 종일', btn('결재'))}
      ${row(person, '박서연', '반차 · 12월 9일(화) 오후', btn('결재'))}
      ${row(person, '이도윤', '재택 · 12월 11일(목)', btn('결재'))}
    </div>
  </section>` : `
  <section class="card area">
    ${areaHead('hr', 'hr', '인사로 이동', '출퇴근 기록')}
    ${stats([
      stat('오늘 출퇴근 기록', 12, '건', 'hr', '출퇴근 기록'),
    ])}
    <div class="rows">
      ${row(person, '김민준', '출근 · 09:02 · 서울 강남구 테헤란로', '')}
      ${row(person, '박서연', '출근 · 08:55 · 서울 마포구 양화로', '')}
      ${row(person, '이도윤', '출근 · 08:47 · 경기 성남시 분당구', '')}
    </div>
  </section>`,

  con: () => `
  <section class="card area">
    ${areaHead('con', '', '', '', '', '', ['doc'])}
    ${stats([
      stat('내 서명 필요', 1, '건', 'inbox', '최근 목록', '진행중', '전자계약'),
      stat('상대 서명 대기', 2, '건', 'sent', '최근 목록', '진행중', '전자계약'),
      stat('이번 달 체결', 4, '건', 'sent', '최근 목록', '완료', '전자계약'),
    ])}
    <div class="rows">${CONTRACTS.map((c, i) =>
      row(doc, c.title, c.desc, conAction(c, 'btn-md') || badge(...c.badge)).replace('<div class="row">', `<div class="row is-action" data-contract="${i}">`)).join('')}
    </div>
  </section>`,

  /* 메시지 — AI 검색 · 카카오 미연동 안내 · 숫자 · 대량/예약발송 목록 */
  msg: () => `
  <section class="card area">
    ${areaHead('msg', '', '', '', '', '', ['kakao', 'tpl'])}
    ${kakaoBanner()}
    ${stats([
      stat('이번 달 발송', '1,240', '건', 'sent', '최근 목록'),
      stat('예약 발송', 2, '건', 'sent', '대량/예약발송 목록'),
      stat('발송 실패', 0, '건', 'sent', '최근 목록', '실패'),
    ])}
    <div class="area-sub">
      <h3>대량 · 예약발송</h3>
      <button class="btn btn-sm btn-text" data-page="sent" data-item="대량/예약발송 목록">전체보기${ic('right-outlined')}</button>
    </div>
    ${bulkTable()}
  </section>`,
};

/* 카카오 채널 미연동 안내 — 0903 시안의 큰 배너 그대로 (연보라 면 · 큰 제목 · 프로필 비교 이미지) */
/* 카카오 채널 미연동 안내 — 메시지 카드 안에 둔다 (알림톡 발신 프로필 얘기라서). 닫으면 사라진다 */
const kakaoBanner = () => state.kakao ? '' : `
  <div class="kakao-banner">
    <button class="icon-btn icon-btn-sm kakao-banner-close" aria-label="닫기" data-close-kakao>${ic('close-outlined', 'icon-lg')}</button>
    <h3>카카오 채널을 연동해<br>우리 회사 이름으로 알림톡을 발송하세요</h3>
    <div class="kakao-banner-foot">
      <button class="btn btn-lg btn-white" data-page="settings" data-item="카카오 채널 연동">연동하기</button>
      <img src="img/kakao-profile-compare.png" alt="기본 알림톡 발송 프로필과 카카오 프로필을 연동한 뒤의 비교">
    </div>
  </div>`;

/* 사용 가이드 — 홈에만 있으므로 닫기 없이 늘 맨 아래에 둔다 */
function renderGuide() {
  const items = [
    ['첫 이용 가이드', 'read-outlined', 'blue'],
    ['카톡 보내기', 'kakao-talk-outlined', 'orange'],
    ['전자서명', 'file-protect-outlined', 'purple'],
    ...(state.hrPlan ? [['인사관리', 'team-outlined', 'cyan']] : []),
  ];
  return `<section class="card area">
    <header class="area-head"><h2>사용 가이드</h2></header>
    <div class="guides${items.length === 3 ? ' is-3' : ''}">${items.map(([t, icon, tone]) =>
      `<button class="guide guide-${tone}"><span class="guide-tile">${ic(icon)}</span>${t}${ic('right-outlined', 'chev')}</button>`).join('')}
    </div>
  </section>`;
}

/* 카드 배치 — 모든 카드 반 칸, 홈 편집 순서대로 두 개씩 (메시지 표는 카드 안에서 가로 스크롤) */
function homeGrid() {
  /* 주요 카드(인사·전자계약·메시지)가 홀수면 한 장은 가로로 꽉 — 홈 편집에서 고른 대로 윗줄 또는 아랫줄 (기본 아랫줄).
     사용 가이드는 늘 맨 아래 가로 한 줄 */
  const keys = shownCards().filter(k => k !== 'guide');
  const wide = keys.length % 2 ? (getLayout().wide === 'top' ? 0 : keys.length - 1) : -1;
  const stack = keys.length === 2 && getLayout().wide2 === 'stack';   /* 2개일 때 각각 가로로 길게 */
  const cells = keys.map((k, i) => `<div class="cell${i === wide || stack ? ' is-wide' : ''}">${SECTIONS[k]()}</div>`);
  cells.push(`<div class="cell is-wide">${renderGuide()}</div>`);   /* 사용 가이드는 늘 보인다 (홈 편집 목록에 없음) */
  return `<div class="home-grid">${cells.join('')}</div>`;
}

function renderHome() {
  return `<div class="content-inner">
    <section class="hero">
      <h1>어떤 메시지를 보내고 싶으신가요?</h1>
      <p>보낼 내용만 알려주시면 알림톡으로 만들어드려요</p>
      <div class="hero-chips">
        <button class="chip">${ic('gift-outlined')}쿠폰 발송</button>
        <button class="chip">${ic('calendar-outlined')}만료 안내</button>
        <button class="chip">${ic('read-outlined')}휴강 안내</button>
        <button class="chip">${ic('carry-out-outlined')}참석 확인</button>
      </div>
      <form class="hero-search" onsubmit="return false">
        <input type="text" aria-label="발송할 내용">
        <button class="go" type="submit" aria-label="보내기" data-page="ai">${ic('arrow-right-outlined', 'icon-lg')}</button>
      </form>
    </section>
    ${homeGrid()}
    <div class="home-edit"><button class="btn btn-md btn-default" data-home-edit>${ic('layout-outlined')}홈 편집</button></div>
  </div>`;
}

/* ── 보낸문서·받은문서 › 최근 목록 ──
   탭·필터 줄은 실서비스 그대로 + 문서 종류 필터(새 제안). 표는 그리지 않고 실서비스 캡처를 얹는다
   (이름·연락처는 흐리게 처리). 홈에서 탭·필터가 걸린 채로 들어온다 */
const DOC_TABS = ['전체 문서', '발송전', '실패', '진행중', '완료'];
const DOC_KINDS = ['전체', '전자계약', '일반 서식', '쿠폰'];
/* 탭 옆 숫자 — 표 캡처(실서비스)와 같은 값 */
const DOC_COUNTS = { '전체 문서': 15, '실패': 4, '진행중': 4, '완료': 7 };
const DOC_PAGES = ['sent', 'inbox'];
function renderDocList() {
  const tab = t => `${t}${DOC_COUNTS[t] ? ` (${DOC_COUNTS[t]})` : ''}`;
  return `<div class="doc-list">
    <div class="dl-head">
      <div class="dl-left">
        ${DOC_TABS.map(t => `<button class="dl-tag${t === state.tab ? ' is-selected' : ''}" data-doc-tab="${t}">${tab(t)}</button>`).join('')}
        <button class="dl-pill">${ic('swap-outlined', 'dl-rot')}정렬${ic('down-outlined', 'dl-caret')}</button>
        <button class="dl-pill">${ic('mail-outlined')}버튼(문서) 확인 전체${ic('down-outlined', 'dl-caret')}</button>
        <label class="dl-pill">${ic('filter-outlined')}
          <select data-doc-kind>${DOC_KINDS.map(k =>
            `<option${k === state.kind ? ' selected' : ''}>${k === '전체' ? '문서 종류 전체' : k}</option>`).join('')}</select>${ic('down-outlined', 'dl-caret')}
        </label>
      </div>
      <div class="dl-right">
        <span class="dl-search">${ic('search-outlined')}검색</span>
        <select class="select"><option>100줄</option></select>
        <span class="dl-page">${ic('left-outlined')}<span class="dl-page-num">1</span>/ 1${ic('right-outlined')}</span>
      </div>
    </div>
    <div class="dl-shot-wrap"><img class="dl-shot" src="img/sent-table.webp" alt="기존 보낸문서 표 (실서비스 캡처)"></div>
  </div>`;
}
document.getElementById('content').addEventListener('click', e => {
  const t = e.target.closest('[data-doc-tab]');
  if (t) { state.tab = t.dataset.docTab; renderContent(); }
});
document.getElementById('content').addEventListener('change', e => {
  if (!e.target.matches('[data-doc-kind]')) return;
  state.kind = DOC_KINDS[e.target.selectedIndex];
  renderContent();
});

function renderPlaceholder() {
  const page = PAGES[state.page];
  const sub = subOf(page);
  const title = state.item || (sub ? sub.title : page.label);
  return `<div class="content-inner placeholder"><div>
    <h1>${title}</h1><div class="box">기존 화면</div></div></div>`;
}

function renderContent() {
  const el = document.getElementById('content');
  el.innerHTML = state.page === 'home' ? renderHome()
    : DOC_PAGES.includes(state.page) && state.item === '최근 목록' ? renderDocList() : renderPlaceholder();
  el.classList.toggle('is-home', state.page === 'home');
  el.classList.toggle('is-doclist', !!el.querySelector('.doc-list'));
  el.scrollTop = 0;
}

/* 히어로 검색창 — 0903 그대로, 칩과 짝지은 예시 문구를 타이핑한다.
   홈은 다시 그려지므로 입력창을 매번 새로 찾는다 */
(function heroTyping() {
  const PHRASES = ['리쥬란 시술 받으신 고객님께 20% 할인 쿠폰 보내줘', '이용권이 이번 달 말에 끝나는 회원님께 만료 안내 보내줘',
                   '이번 주 목요일 수업 휴강 안내 보내줘', '토요일 설명회 참석 여부 확인해줘'];
  const TYPE = 70, ERASE = 30, HOLD = 1800, GAP = 400, BLINK = 500;
  const input = () => document.querySelector('.hero-search input');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    new MutationObserver(() => { const i = input(); if (i) i.placeholder = PHRASES[0]; })
      .observe(document.getElementById('content'), { childList: true });
    return;
  }
  let text = '', caret = true;
  const paint = () => { const i = input(); if (i && document.activeElement !== i) i.placeholder = text + (caret ? '|' : '\u00a0'); };
  setInterval(() => { caret = !caret; paint(); }, BLINK);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  (async () => {
    for (let k = 0; ; k++) {
      const p = PHRASES[k % PHRASES.length];
      for (let n = 1; n <= p.length; n++) { text = p.slice(0, n); paint(); await sleep(TYPE); }
      await sleep(HOLD);
      for (let m = p.length; m >= 0; m--) { text = p.slice(0, m); paint(); await sleep(ERASE); }
      await sleep(GAP);
    }
  })();
  document.addEventListener('focusin', e => { if (e.target === input()) e.target.placeholder = PHRASES[0]; });
})();

function render() { renderRail(); renderSub(); renderTopbar(); renderContent(); }

/* ── 이벤트 ──────────────────────────── */
/* 모바일 — 레일은 상단바 메뉴 버튼으로 여닫는다. 메뉴를 고르면 닫힌다 */
const setNav = open => document.getElementById('app').classList.toggle('is-nav-open', open);
document.getElementById('app').addEventListener('click', e => {
  if (e.target.closest('[data-nav-open]')) { setNav(true); return; }
  if (e.target.closest('.nav-scrim')) { setNav(false); return; }
  if (e.target.closest('.rail [data-page]')) setNav(false);
  if (e.target.closest('[data-close-kakao]')) { state.kakao = true; renderContent(); return; }
  const target = e.target.closest('[data-page], [data-item]');
  if (!target) return;
  if (target.dataset.page) {
    state.page = target.dataset.page;
    const page = PAGES[state.page];
    const sub = subOf(page);
    const first = sub ? sub.items.find(m => m.t).t : null;
    state.item = target.dataset.item || first;
    state.tab = target.dataset.tab || '전체 문서';
    state.kind = target.dataset.kind || '전체';
    render();
  } else {
    state.item = target.dataset.item;
    state.tab = '전체 문서'; state.kind = '전체';
    renderSub(); renderContent();
  }
});

/* 홈 편집 창 — 끌어서 순서, 토글로 보이기. 저장해야 홈에 반영된다 */
const editEl = document.createElement('div');
editEl.className = 'dialog-overlay';
document.body.appendChild(editEl);
function openHomeEdit() {
  const { order, hidden } = getLayout();
  editEl.innerHTML = `<div class="dialog home-edit-dialog" role="dialog" aria-label="홈 편집">
    <p class="dialog-title">홈 편집</p>
    <ul class="edit-list">${order.filter(k => cardAvailable(k) && k !== 'guide').map(k => `
      <li draggable="true" data-key="${k}">
        <span class="grip">${ic('menu-outlined')}</span>
        <span class="name">${HOME_CARDS[k]}</span>
        <input type="checkbox" class="toggle" aria-label="${HOME_CARDS[k]} 보이기"${hidden.includes(k) ? '' : ' checked'}>
      </li>`).join('')}
    </ul>
    ${[['3', '카드 3개 배치', 'wide', [['top', '윗줄 길게'], ['bottom', '아랫줄 길게']], 'bottom'],
       ['2', '카드 2개 배치', 'wide2', [['side', '한 줄에 나란히'], ['stack', '각각 길게']], 'side']].map(([n, label, key, opts, def]) => `
    <div class="edit-wide" data-for="${n}" data-key="${key}">
      <span class="label">${label}</span>
      <div class="edit-wide-options">${opts.map(([v, t]) => `
        <button class="edit-wide-option${(getLayout()[key] || def) === v ? ' is-selected' : ''}" data-wide="${v}">
          <span class="mock mock-${v}">${'<i></i>'.repeat(+n)}</span>${t}</button>`).join('')}
      </div>
    </div>`).join('')}
    <div class="dialog-actions">
      <button class="btn btn-md btn-default" data-edit-close>취소</button>
      <button class="btn btn-md btn-primary" data-edit-save>저장</button>
    </div></div>`;
  syncWideOption();
  editEl.classList.add('is-open');
}
/* 켜진 주요 카드가 3개·2개일 때 그 개수에 맞는 배치 고르기를 보여 준다 */
const syncWideOption = () => {
  const on = editEl.querySelectorAll('.edit-list .toggle:checked').length;
  editEl.querySelectorAll('.edit-wide').forEach(w => { w.hidden = +w.dataset.for !== on; });
};
editEl.addEventListener('change', e => { if (e.target.matches('.toggle')) syncWideOption(); });
const closeHomeEdit = () => editEl.classList.remove('is-open');
let dragging = null;
editEl.addEventListener('dragstart', e => { dragging = e.target.closest('li'); dragging.classList.add('is-dragging'); });
editEl.addEventListener('dragend', () => { if (dragging) dragging.classList.remove('is-dragging'); dragging = null; });
editEl.addEventListener('dragover', e => {
  const li = e.target.closest('li');
  if (!dragging || !li || li === dragging) return;
  e.preventDefault();
  const r = li.getBoundingClientRect();
  li.parentNode.insertBefore(dragging, e.clientY > r.top + r.height / 2 ? li.nextSibling : li);
});
/* 모바일 — 손가락은 끌어 놓기 이벤트가 없어서, 손잡이를 잡고 움직이면 같은 방식으로 자리를 바꾼다 */
editEl.addEventListener('touchstart', e => {
  const grip = e.target.closest('.grip');
  if (grip) { dragging = grip.closest('li'); dragging.classList.add('is-dragging'); }
}, { passive: true });
editEl.addEventListener('touchmove', e => {
  if (!dragging) return;
  e.preventDefault();
  const y = e.touches[0].clientY;
  const li = [...dragging.parentNode.children].find(el => {
    const r = el.getBoundingClientRect();
    return el !== dragging && y > r.top && y < r.bottom;
  });
  if (!li) return;
  const r = li.getBoundingClientRect();
  li.parentNode.insertBefore(dragging, y > r.top + r.height / 2 ? li.nextSibling : li);
}, { passive: false });
editEl.addEventListener('touchend', () => { if (dragging) dragging.classList.remove('is-dragging'); dragging = null; });
editEl.addEventListener('click', e => {
  if (e.target === editEl || e.target.closest('[data-edit-close]')) { closeHomeEdit(); return; }
  const w = e.target.closest('[data-wide]');
  if (w) { w.closest('.edit-wide').querySelectorAll('[data-wide]').forEach(b => b.classList.toggle('is-selected', b === w)); return; }
  if (!e.target.closest('[data-edit-save]')) return;
  const rows = [...editEl.querySelectorAll('.edit-list li')];
  const prev = getLayout();
  const unavailable = prev.order.filter(k => !cardAvailable(k));   /* 요금제에 없는 카드는 자리만 유지 */
  layout = {
    order: [...rows.map(li => li.dataset.key), ...unavailable, 'guide'],
    hidden: [...rows.filter(li => !li.querySelector('.toggle').checked).map(li => li.dataset.key),
             ...prev.hidden.filter(k => !cardAvailable(k))],
    ...Object.fromEntries([...editEl.querySelectorAll('.edit-wide')].map(w => [w.dataset.key, w.querySelector('.is-selected').dataset.wide])),
  };
  localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
  closeHomeEdit();
  renderContent();
});
/* 대량·예약발송 상세 — 오른쪽 패널 */
const drawerEl = document.createElement('div');
drawerEl.className = 'drawer-overlay';
drawerEl.innerHTML = '<aside class="drawer drawer-lg" role="dialog" aria-label="발송 상세"></aside>';
document.body.appendChild(drawerEl);
const paintDrawer = () => { drawerEl.querySelector('.drawer').innerHTML = drawerState.type === 'con' ? contractDetail() : bulkDetail(); };
const closeDrawer = () => drawerEl.classList.remove('is-open');
drawerEl.addEventListener('click', e => {
  if (e.target === drawerEl || e.target.closest('[data-drawer-close]')) { closeDrawer(); return; }
  const go = e.target.closest('[data-page]');   /* 패널에서 다른 화면으로 — 패널을 닫고 이동 */
  if (go) { closeDrawer(); Object.assign(state, { page: go.dataset.page, item: go.dataset.item }); render(); return; }
  const v = e.target.closest('[data-drawer-view]');
  if (v) { drawerState.view = v.dataset.drawerView; paintDrawer(); }
});
document.getElementById('content').addEventListener('click', e => {
  const b = e.target.closest('[data-bulk], [data-contract]');
  if (!b || e.target.closest('[data-page], [data-sign]')) return;   /* 줄 안 버튼은 패널을 열지 않는다 */
  Object.assign(drawerState, b.dataset.contract != null
    ? { type: 'con', i: +b.dataset.contract, view: 'preview' }
    : { type: 'bulk', i: +b.dataset.bulk, view: 'msg' });
  paintDrawer();
  drawerEl.classList.add('is-open');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeHomeEdit(); closeDrawer(); } });
document.getElementById('content').addEventListener('click', e => { if (e.target.closest('[data-home-edit]')) openHomeEdit(); });

render();
