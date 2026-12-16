/* 첨부파일 뷰어 — 받는 사람 화면 */
const $ = (s) => document.querySelector(s);
const icon = (id, cls = 'icon') => `<svg class="${cls}"><use href="#${id}"></use></svg>`;

const TYPE = {
  pdf:   { ic: 'file-pdf-outlined',   label: 'PDF' },
  excel: { ic: 'file-excel-outlined', label: '엑셀' },
  word:  { ic: 'file-word-outlined',  label: '워드' },
  image: { ic: 'file-image-outlined', label: '이미지' },
  text:  { ic: 'file-text-outlined',  label: '텍스트' },
  ppt:   { ic: 'file-ppt-outlined',   label: 'PPT' },
  hwp:   { ic: 'file-outlined',       label: '한글' },
};

const ALL = [
  { name: '급여명세서_2026-12_김민수.pdf', type: 'pdf',   size: '182 KB', pages: 2 },
  { name: '12월_근무시간.xlsx',            type: 'excel', size: '48 KB' },
  { name: '2026_연말정산_안내.docx',       type: 'word',  size: '96 KB' },
  { name: '송년회_안내.png',               type: 'image', size: '1.2 MB' },
  { name: '제출서류_체크리스트.txt',        type: 'text',  size: '2 KB' },
  { name: '2027_복지제도_소개.pptx',       type: 'ppt',   size: '3.4 MB', pages: 3 },
  { name: '근로계약서_김민수.hwp',          type: 'hwp',   size: '64 KB' },
];

let files = ALL;
let cur = 0;
let zoom = 1;
const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2];

/* ---------- 파일 종류별 미리보기 ---------- */
const won = (n) => n.toLocaleString('ko-KR');
function pdfPages() {
  const pay = [['기본급', 3200000], ['식대', 200000], ['연장근로수당', 186000]];
  const ded = [['국민연금', 144000], ['건강보험', 113440], ['고용보험', 28800], ['소득세', 98760]];
  const sum = (a) => a.reduce((t, [, v]) => t + v, 0);
  const rows = (a) => a.map(([k, v]) => `<tr><th>${k}</th><td class="num">${won(v)}</td></tr>`).join('');
  return `
    <div class="page">
      <h1>2026년 12월 급여명세서</h1>
      <table class="ptable">
        <tr><th>성명</th><td>김민수</td></tr>
        <tr><th>소속</th><td>운영팀</td></tr>
        <tr><th>지급일</th><td>2026.12.25</td></tr>
      </table>
      <h2>지급 내역</h2>
      <table class="ptable">${rows(pay)}<tr class="total"><th>지급 합계</th><td class="num">${won(sum(pay))}</td></tr></table>
      <h2>공제 내역</h2>
      <table class="ptable">${rows(ded)}<tr class="total"><th>공제 합계</th><td class="num">${won(sum(ded))}</td></tr></table>
      <table class="ptable"><tr class="total"><th>실수령액</th><td class="num">${won(sum(pay) - sum(ded))}</td></tr></table>
    </div>
    <div class="page-no">1 / 2</div>
    <div class="page">
      <h1>계산 방법</h1>
      <h2>연장근로수당</h2>
      <p>통상시급 × 1.5 × 연장근로시간으로 계산했습니다. 12월 연장근로는 8시간입니다.</p>
      <h2>4대 보험</h2>
      <p>국민연금 4.5%, 건강보험 3.545%, 고용보험 0.9%를 기본급과 수당 합계에서 공제했습니다.</p>
      <h2>문의</h2>
      <p>급여 내역에 대한 문의는 운영팀 급여 담당자에게 연락해 주세요.</p>
    </div>
    <div class="page-no">2 / 2</div>`;
}

const SHEETS = {
  '12월 근무시간': {
    cols: ['날짜', '출근', '퇴근', '근무시간', '연장'],
    rows: [['12/01 (월)', '09:00', '18:00', '8.0', '0.0'], ['12/02 (화)', '09:00', '20:00', '10.0', '2.0'],
      ['12/03 (수)', '08:55', '18:05', '8.0', '0.0'], ['12/04 (목)', '09:00', '21:00', '11.0', '3.0'],
      ['12/05 (금)', '09:10', '18:00', '8.0', '0.0'], ['12/08 (월)', '09:00', '18:00', '8.0', '0.0'],
      ['12/09 (화)', '09:00', '19:00', '9.0', '1.0'], ['12/10 (수)', '09:00', '18:00', '8.0', '0.0'],
      ['12/11 (목)', '09:00', '20:00', '10.0', '2.0'], ['12/12 (금)', '09:00', '18:00', '8.0', '0.0']],
  },
  '요약': {
    cols: ['구분', '시간'],
    rows: [['소정근로', '160.0'], ['연장근로', '8.0'], ['합계', '168.0']],
  },
};
function sheetTable(name) {
  const s = SHEETS[name];
  const letters = ['', ...Array.from({ length: s.cols.length + 2 }, (_, i) => String.fromCharCode(65 + i))];
  const pad = letters.length - 1 - s.cols.length;
  const blank = '<td></td>'.repeat(pad);
  const body = [s.cols, ...s.rows].map((r, i) =>
    `<tr class="${i === 0 ? 'hd' : ''}"><th>${i + 1}</th>${r.map((c, j) => `<td class="${j && i ? 'num' : ''}">${c}</td>`).join('')}${blank}</tr>`).join('');
  const empty = Array.from({ length: 4 }, (_, k) => `<tr><th>${s.rows.length + 2 + k}</th>${'<td></td>'.repeat(letters.length - 1)}</tr>`).join('');
  return `<table class="xls"><thead><tr>${letters.map((l) => `<th>${l}</th>`).join('')}</tr></thead><tbody>${body}${empty}</tbody></table>`;
}
function excelView() {
  const names = Object.keys(SHEETS);
  return `
    <div class="xls-wrap">
      <div class="xls-scroll">${sheetTable(names[0])}</div>
      <div class="xls-tabs">${names.map((n, i) => `<button class="xls-tab ${i ? '' : 'is-selected'}" data-sheet="${n}">${n}</button>`).join('')}</div>
    </div>`;
}

function wordView() {
  return `
    <div class="page">
      <h1>2026년 귀속 연말정산 안내</h1>
      <p>올해 연말정산 일정과 준비할 서류를 안내드립니다. 기한 안에 제출하지 않으면 공제를 받지 못할 수 있습니다.</p>
      <h2>일정</h2>
      <ul><li>간소화 자료 조회: 2027년 1월 15일부터</li><li>서류 제출 마감: 2027년 1월 31일</li><li>환급·추가 납부: 2027년 2월 급여에 반영</li></ul>
      <h2>제출 방법</h2>
      <p>홈택스에서 간소화 자료를 PDF로 내려받아 운영팀에 메일로 보내 주세요. 간소화 자료에 없는 의료비·기부금 영수증은 따로 첨부합니다.</p>
      <h2>올해 달라진 점</h2>
      <p>신용카드 소득공제 한도가 늘었고, 월세 세액공제 대상 소득 기준이 올라갔습니다.</p>
    </div>`;
}

function imageView() {
  return `
    <div class="img">
      <span class="img-kicker">운영팀 안내</span>
      <strong class="img-title">2026<br>자버 송년회</strong>
      <span class="img-sub">12월 26일 (금) 오후 6시 · 본사 3층 라운지</span>
    </div>`;
}

function textView() {
  return `<div class="page is-text">[연말정산 제출서류 체크리스트]

□ 간소화 자료 PDF (홈택스)
□ 의료비 영수증 (간소화 누락분)
□ 기부금 영수증
□ 월세 계약서 사본 · 이체 내역
□ 부양가족 가족관계증명서

제출: 운영팀 메일 · 2027.01.31 까지</div>`;
}

function pptView() {
  return `
    <div class="slide is-cover"><h3>2027 복지제도 소개</h3><p>운영팀 · 2026.12</p></div>
    <div class="page-no">1 / 3</div>
    <div class="slide">
      <h3>새로 생기는 제도</h3>
      <div class="slide-cols">
        <div class="slide-card"><strong>자기계발비</strong><span>연 120만 원 도서·강의</span></div>
        <div class="slide-card"><strong>리프레시 휴가</strong><span>3년 근속 시 5일</span></div>
        <div class="slide-card"><strong>건강검진</strong><span>가족 1인 포함</span></div>
      </div>
    </div>
    <div class="page-no">2 / 3</div>
    <div class="slide">
      <h3>신청 방법</h3>
      <ul><li>사내 메신저 복지 채널에서 신청서 작성</li><li>영수증은 사용 후 30일 안에 제출</li><li>1월 급여부터 적용</li></ul>
    </div>
    <div class="page-no">3 / 3</div>`;
}

function hwpView() {
  return `
    <div class="page is-hwp">
      <h1>근 로 계 약 서</h1>
      <p>주식회사 자버(이하 "회사")와 김민수(이하 "근로자")는 다음과 같이 근로계약을 맺는다.</p>
      <table class="ptable">
        <tr><th>계약 기간</th><td>2027.01.01 ~ 2027.12.31</td></tr>
        <tr><th>근무 장소</th><td>본사</td></tr>
        <tr><th>업무 내용</th><td>운영 지원</td></tr>
        <tr><th>근로 시간</th><td>09:00 ~ 18:00 (휴게 1시간)</td></tr>
        <tr><th>임금</th><td>월 3,200,000원 (매월 25일 지급)</td></tr>
      </table>
      <p>이 계약에 정하지 않은 사항은 근로기준법과 회사 취업규칙에 따른다.</p>
      <div class="sign"><span>회사 (인)</span><span>근로자 (인)</span></div>
    </div>`;
}

const VIEW = { pdf: pdfPages, excel: excelView, word: wordView, image: imageView, text: textView, ppt: pptView, hwp: hwpView };
const ZOOMABLE = new Set(['pdf', 'word', 'image', 'ppt', 'hwp', 'text']);

/* ---------- 그리기 ---------- */
const meta = (f) => `${TYPE[f.type].label} | ${f.size}${f.pages ? ` | ${f.pages}쪽` : ''}`;
function renderList() {
  $('#list').innerHTML = files.map((f, i) => `
    <button class="fv-item ${i === cur ? 'is-selected' : ''}" data-i="${i}">
      <span class="ftile is-${f.type}">${icon(TYPE[f.type].ic)}</span>
      <span class="fv-item-text"><span class="fv-item-name">${f.name}</span><span class="fv-item-meta">${meta(f)}</span></span>
      <span class="icon-btn icon-btn-sm" data-dl="${i}" role="button" aria-label="다운로드">${icon('download-outlined')}</span>
    </button>`).join('');
}
function renderSlides() {
  $('#track').innerHTML = files.map((f) =>
    `<section class="fv-slide"><div class="fv-zoomable">${VIEW[f.type]()}</div></section>`).join('');
  $('#track').scrollLeft = 0;
}
function syncBar() {
  const f = files[cur];
  $('#vName').textContent = f.name;
  $('#vSub').textContent = meta(f);
  $('#pagerText').textContent = `${cur + 1} / ${files.length}`;
  $('#prev').disabled = $('#pPrev').disabled = cur === 0;
  $('#next').disabled = $('#pNext').disabled = cur === files.length - 1;
  $('#zoomBox').classList.toggle('is-off', !ZOOMABLE.has(f.type));
  document.querySelectorAll('.fv-item').forEach((el, i) => el.classList.toggle('is-selected', i === cur));
  setZoom(1);
}
function setZoom(z) {
  zoom = z;
  const slide = $('#track').children[cur];
  document.querySelectorAll('.fv-zoomable').forEach((el) => el.style.removeProperty('--z'));
  if (slide) slide.firstElementChild.style.setProperty('--z', z);
  $('#zoomVal').textContent = `${Math.round(z * 100)}%`;
  $('#zoomOut').disabled = z === ZOOMS[0];
  $('#zoomIn').disabled = z === ZOOMS[ZOOMS.length - 1];
}

function go(i, smooth = true) {
  i = Math.max(0, Math.min(files.length - 1, i));
  const track = $('#track');
  track.scrollTo({ left: i * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
  if (i !== cur) { cur = i; syncBar(); }
}

/* ---------- 동작 ---------- */
// 옆으로 넘기기 — 손으로 밀거나 화살표로
let st;
$('#track').addEventListener('scroll', () => {
  clearTimeout(st);
  st = setTimeout(() => {
    const t = $('#track');
    const i = Math.round(t.scrollLeft / t.clientWidth);
    if (i !== cur) { cur = i; syncBar(); }
  }, 80);
});
$('#prev').addEventListener('click', () => go(cur - 1));
$('#next').addEventListener('click', () => go(cur + 1));
$('#pPrev').addEventListener('click', () => go(cur - 1));
$('#pNext').addEventListener('click', () => go(cur + 1));
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') go(cur - 1);
  if (e.key === 'ArrowRight') go(cur + 1);
});

// 목록 — PC는 옆 뷰어가 바뀌고, 모바일은 뷰어가 열린다
$('#list').addEventListener('click', (e) => {
  const dl = e.target.closest('[data-dl]');
  if (dl) { e.stopPropagation(); download(files[+dl.dataset.dl].name); return; }
  const item = e.target.closest('[data-i]');
  if (!item) return;
  $('#fv').classList.add('is-viewing');
  requestAnimationFrame(() => go(+item.dataset.i, false));
  cur = +item.dataset.i; syncBar();
});
$('#back').addEventListener('click', () => $('#fv').classList.remove('is-viewing'));

// 엑셀 시트 바꾸기
$('#track').addEventListener('click', (e) => {
  const tab = e.target.closest('[data-sheet]');
  if (!tab) return;
  const wrap = tab.closest('.xls-wrap');
  wrap.querySelector('.xls-scroll').innerHTML = sheetTable(tab.dataset.sheet);
  wrap.querySelectorAll('.xls-tab').forEach((b) => b.classList.toggle('is-selected', b === tab));
});

// 확대·축소
$('#zoomIn').addEventListener('click', () => setZoom(ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(zoom) + 1)]));
$('#zoomOut').addEventListener('click', () => setZoom(ZOOMS[Math.max(0, ZOOMS.indexOf(zoom) - 1)]));

// 다운로드 (시안이라 알림만)
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast toast-success';
  t.innerHTML = `${icon('check-circle-filled', 'toast-icon')}${msg}`;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 2400);
}
const download = (name) => toast(`${name} 다운로드를 시작했습니다.`);
$('#vDl').addEventListener('click', () => download(files[cur].name));
$('#dlAll').addEventListener('click', () => toast(`파일 ${files.length}개를 ZIP 파일 하나로 내려받습니다.`));

/* ---------- 시안 상태 ---------- */
function setCount(v) {
  files = v === 'one' ? ALL.slice(0, 1) : ALL;
  cur = 0;
  $('#fv').classList.toggle('is-one', v === 'one');
  $('#fv').classList.remove('is-viewing');
  $('#headMeta').textContent = `2026.12.15 오후 2:30 | 파일 ${files.length}개`;
  document.querySelectorAll('[data-count]').forEach((b) => b.classList.toggle('is-selected', b.dataset.count === v));
  renderList(); renderSlides(); syncBar();
}
function setDevice(v) {
  const mobile = v === 'mobile' || innerWidth < 768;
  $('#fv').classList.toggle('is-mobile', mobile);
  document.body.classList.toggle('is-mobile-frame', v === 'mobile');
  $('#fv').classList.remove('is-viewing');
  document.querySelectorAll('[data-device]').forEach((b) => b.classList.toggle('is-selected', b.dataset.device === v));
  requestAnimationFrame(() => go(cur, false));
}
document.querySelectorAll('[data-count]').forEach((b) => b.addEventListener('click', () => setCount(b.dataset.count)));
document.querySelectorAll('[data-device]').forEach((b) => b.addEventListener('click', () => setDevice(b.dataset.device)));
addEventListener('resize', () => $('#fv').classList.toggle('is-mobile', $('[data-device].is-selected').dataset.device === 'mobile' || innerWidth < 768));

setCount('many');
setDevice('pc');
