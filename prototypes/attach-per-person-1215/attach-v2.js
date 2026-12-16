/* 카톡 보내기 — 파일 첨부 · 받는 사람별 파일 (12/15 시안)
   업로드·발송은 흉내만 낸다 */

const $ = (s) => document.querySelector(s);
const icon = (id, cls = '') => `<svg class="icon ${cls}"><use href="#${id}"></use></svg>`;
const digits = (s) => s.replace(/\D/g, '');

/* 받는 사람 12명 — 김민수가 두 명 (이름으로 맞추면 헷갈리는 경우) */
const people = [
  ['김민수', '010-2341-0001'], ['이영희', '010-5512-0002'], ['박지훈', '010-3398-0003'],
  ['최유진', '010-8812-0004'], ['정수현', '010-4420-0005'], ['강서준', '010-9031-0006'],
  ['윤하은', '010-2276-0007'], ['임도윤', '010-6654-0008'], ['한서연', '010-7718-0009'],
  ['오지호', '010-3305-0010'], ['신예린', '010-5590-0011'], ['김민수', '010-7782-0012'],
].map(([name, phone], i) => ({ id: i, name, phone }));

/* 올린 ZIP 안의 파일 — 정수현 파일이 빠졌고, 명단에 없는 한지민 파일이 섞여 있다 */
const zipFiles = people
  .filter((p) => p.name !== '정수현')
  .map((p) => `급여명세서_${p.name}_${digits(p.phone)}.pdf`)
  .concat(['급여명세서_한지민_01044180013.pdf']);

/* 엑셀 첨부파일명 열 — 정수현은 ZIP 에 없는 파일명, 오지호는 칸을 비워 뒀다 */
people.forEach((p) => {
  p.colFile = p.name === '오지호' ? ''
    : p.name === '정수현' ? `급여명세서_정수현_${digits(p.phone)}.pdf`
    : `급여명세서_${p.name}_${digits(p.phone)}.pdf`;
});

let scn = 'col';       // 시안 상태: empty(받는 사람 추가 전) · col(파일명 열 있음) · nocol(없음)
const hasCol = () => scn === 'col';
let rule = 'col';
let filter = 'all';
let uploaded = false;
let manual = {};       // 사람 id → 직접 고른 파일명
let extraFiles = [];   // '내 컴퓨터에서 선택'으로 더 올린 파일
let committed = null;  // 완료 누른 뒤의 결과

/* ---------- 자동 연결 ---------- */
function autoMatch() {
  const files = zipFiles.concat(extraFiles);
  const result = {};
  people.forEach((p) => {
    if (rule === 'col') {
      if (!p.colFile) result[p.id] = { reason: 'blank' };
      else result[p.id] = files.includes(p.colFile) ? { file: p.colFile } : { reason: 'missing' };
    } else if (rule === 'phone') {
      const hit = files.filter((f) => digits(f).includes(digits(p.phone)));
      result[p.id] = hit.length === 1 ? { file: hit[0] } : { reason: 'none' };
    } else {
      const same = people.filter((q) => q.name === p.name).length;
      const hit = files.filter((f) => f.includes(p.name));
      if (!hit.length) result[p.id] = { reason: 'none' };
      else if (same > 1 || hit.length > 1) result[p.id] = { reason: 'dup', cands: hit };
      else result[p.id] = { file: hit[0] };
    }
  });
  return result;
}

function current() {
  const auto = autoMatch();
  const rows = people.map((p) => {
    if (manual[p.id]) return { p, file: manual[p.id], how: 'manual' };
    const a = auto[p.id];
    return a.file ? { p, file: a.file, how: 'auto' } : { p, reason: a.reason, cands: a.cands };
  });
  const used = new Set(rows.filter((r) => r.file).map((r) => r.file));
  const orphans = zipFiles.concat(extraFiles).filter((f) => !used.has(f));
  return { rows, orphans };
}

/* ---------- 그리기 ---------- */
// 확장자별 아이콘 — 직접 고른 파일은 PDF가 아닐 수도 있다
const FILE_IC = { pdf: 'file-pdf-outlined', xls: 'file-excel-outlined', xlsx: 'file-excel-outlined', csv: 'file-excel-outlined',
  doc: 'file-word-outlined', docx: 'file-word-outlined', ppt: 'file-ppt-outlined', pptx: 'file-ppt-outlined',
  png: 'file-image-outlined', jpg: 'file-image-outlined', jpeg: 'file-image-outlined', gif: 'file-image-outlined', zip: 'file-zip-outlined' };
const fileName = (f) => {
  const ext = (f.split('.').pop() || '').toLowerCase();
  const ic = FILE_IC[ext] || 'file-outlined';
  return `<span class="file-ic is-${ic.split('-')[1]}">${icon(ic)}</span><span class="name">${f}</span>`;
};

function render() {
  const { rows, orphans } = current();
  const need = rows.filter((r) => !r.file).length;

  $('#sAll').textContent = rows.length;
  $('#sOk').textContent = rows.length - need;
  $('#sNeed').textContent = need;
  $('#sNeed').classList.toggle('is-zero', need === 0);
  $('#fNeed').textContent = need;
  $('#mFileCount').textContent = `파일 ${zipFiles.length + extraFiles.length}개`;
  $('#mDone').disabled = need > 0;

  const list = rows.filter((r) => filter === 'all' || !r.file);
  $('#mRows').innerHTML = list.length ? list.map((r) => {
    const who = `<div class="m-who">${r.p.name}<small>${r.p.phone}</small></div>`;
    if (r.file) {
      return `<div class="m-tr">${who}
        <div class="m-file">${fileName(r.file)}<button class="btn btn-sm btn-link" data-pick="${r.p.id}">변경</button></div>
        <span><span class="badge badge-sm badge-pill badge-weak-success">${r.how === 'manual' ? '직접 연결' : '연결됨'}</span></span></div>`;
    }
    const reason = {
      dup: '같은 이름이 2명입니다',
      blank: '엑셀에 파일명이 비어 있습니다',
      missing: '엑셀에 적힌 파일이 없습니다',
    }[r.reason] || '맞는 파일이 없습니다';
    return `<div class="m-tr is-need">${who}
      <div class="m-file"><button class="btn btn-sm btn-default" data-pick="${r.p.id}">${icon('paper-clip-outlined')}파일 연결</button><span class="m-reason">${reason}</span></div>
      <span><span class="badge badge-sm badge-pill badge-weak-error">확인 필요</span></span></div>`;
  }).join('') : `<div class="m-empty">확인이 필요한 사람이 없습니다.</div>`;

  $('#mOrphan').hidden = !orphans.length;
  $('#mOrphanCount').textContent = orphans.length;
  $('#mOrphanList').innerHTML = orphans.map((f) => `<div class="file-item">${fileName(f)}</div>`).join('');
}

/* ---------- 파일 고르기 메뉴 ---------- */
const menu = $('#pickMenu');
function openPick(btn) {
  const pid = +btn.dataset.pick;
  const { rows, orphans } = current();
  const row = rows.find((r) => r.p.id === pid);
  const used = new Set(rows.filter((r) => r.file).map((r) => r.file));
  const cands = [...new Set([...(row.cands || []), ...orphans])].filter((f) => !used.has(f));
  menu.innerHTML =
    `<div class="menu-header">${row.p.name}님에게 연결할 파일</div>` +
    cands.map((f) => `<button class="menu-item" data-file="${f}">${fileName(f)}</button>`).join('') +
    `<button class="menu-item" data-file="__local">${icon('folder-open-outlined')}내 컴퓨터에서 선택</button>`;
  menu.dataset.pid = pid;
  menu.hidden = false;
  const r = btn.getBoundingClientRect();
  const h = menu.offsetHeight;
  menu.style.left = `${r.left}px`;
  menu.style.top = `${r.bottom + h + 8 > innerHeight ? r.top - h - 4 : r.bottom + 4}px`;
}
menu.addEventListener('click', (e) => {
  const item = e.target.closest('[data-file]');
  if (!item) return;
  const p = people[+menu.dataset.pid];
  let f = item.dataset.file;
  if (f === '__local') {
    f = `급여명세서_${p.name}_12월.pdf`;
    if (!extraFiles.includes(f)) extraFiles.push(f);
  }
  manual[p.id] = f;
  menu.hidden = true;
  render();
});
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-pick]');
  if (btn) { e.stopPropagation(); openPick(btn); return; }
  if (!menu.contains(e.target)) menu.hidden = true;
});

/* ---------- 창 열고 닫기 ---------- */
const open = (id) => $(id).classList.add('is-open');
const close = (id) => { $(id).classList.remove('is-open'); menu.hidden = true; };
document.querySelectorAll('[data-close]').forEach((b) =>
  b.addEventListener('click', () => close(b.dataset.close === 'match' ? '#matchOverlay' : '#sendOverlay')));

function showUploaded(on) {
  uploaded = on;
  $('#mUpload').hidden = on;
  $('#mResult').hidden = !on;
  if (on) render(); else $('#mDone').disabled = true;
}

$('#eachOpen').addEventListener('click', () => {
  if (scn === 'empty') { toast('받는 사람을 먼저 추가해 주세요.', 'warning'); return; }
  showUploaded(uploaded);
  open('#matchOverlay');
});
$('#eachEdit').addEventListener('click', () => { showUploaded(true); open('#matchOverlay'); });
// v2: 기준을 미리 고르지 않는다 — 올리면 세 기준으로 모두 맞춰 보고 가장 많이 연결되는 기준을 쓴다
function bestRule() {
  const opts = hasCol() ? ['col', 'phone', 'name'] : ['phone', 'name'];
  let best = opts[0], max = -1;
  opts.forEach((v) => {
    rule = v;
    const ok = Object.values(autoMatch()).filter((r) => r.file).length;
    if (ok > max) { max = ok; best = v; }
  });
  return best;
}
$('#mPick').addEventListener('click', () => {
  $('#mUpload').hidden = true;
  $('#mResult').hidden = false;
  ['#sOk', '#sNeed', '#fNeed'].forEach((id) => { $(id).textContent = '-'; });
  $('#mOrphan').hidden = true;
  $('#mRuleText').textContent = '-';
  $('#mRuleEdit').disabled = true;
  $('#mRows').innerHTML = `<div class="m-loading">${icon('loading-outlined')}파일을 받는 사람과 맞추는 중입니다.</div>`;
  setTimeout(() => {
    $('#mRuleEdit').disabled = false;
    setRule(bestRule());
    showUploaded(true);
  }, 1200);
});
$('#mRepick').addEventListener('click', () => { manual = {}; extraFiles = []; showUploaded(false); });
/* 매칭 기준 — 올린 뒤에만 보이고, '변경' 창에서 바꾼다 */
const RULE_NAME = { col: '엑셀의 첨부파일명 열', phone: '휴대전화 번호', name: '이름' };

function setRule(v) {
  rule = v;
  manual = {};
  $('#mRuleText').textContent = RULE_NAME[v];
  if (uploaded) render();
}

/* 변경 창 */
$('#mRuleEdit').addEventListener('click', () => {
  document.querySelectorAll('[name="rule2"]').forEach((r) => { r.checked = r.value === rule; });
  const colOpt = $('[name="rule2"][value="col"]');
  colOpt.disabled = !hasCol();
  $('[data-rule-opt="col"]').classList.toggle('is-disabled', !hasCol());
  $('[data-rule-opt="col"] code').textContent = hasCol() ? '엑셀에 적은 파일명 그대로' : '받는 사람 명단에 첨부파일명 열이 없음';
  const n = Object.keys(manual).length;
  $('#ruleDlgDesc').textContent = n
    ? `바꾸면 올린 파일을 처음부터 다시 맞춥니다. 직접 연결한 ${n}명도 다시 맞춥니다.`
    : '바꾸면 올린 파일을 처음부터 다시 맞춥니다.';
  $('#ruleApply').disabled = true;
  open('#ruleOverlay');
});
document.querySelectorAll('[name="rule2"]').forEach((r) => r.addEventListener('change', () => {
  $('#ruleApply').disabled = r.value === rule;
}));
$('#ruleCancel').addEventListener('click', () => close('#ruleOverlay'));
$('#ruleApply').addEventListener('click', () => {
  const v = $('[name="rule2"]:checked').value;
  close('#ruleOverlay');
  // 다시 맞추는 동안 결과 자리를 비운다
  ['#sOk', '#sNeed', '#fNeed'].forEach((id) => { $(id).textContent = '-'; });
  $('#mDone').disabled = true;
  $('#mOrphan').hidden = true;
  $('#mRows').innerHTML = `<div class="m-loading">${icon('loading-outlined')}${RULE_NAME[v]} 기준으로 다시 맞추는 중입니다.</div>`;
  $('#mRuleEdit').disabled = true;
  setTimeout(() => {
    $('#mRuleEdit').disabled = false;
    setRule(v);
    const need = current().rows.filter((r) => !r.file).length;
    toast(need ? `다시 맞췄습니다. 확인 필요 ${need}명` : '다시 맞췄습니다. 모두 연결됐습니다.', need ? 'warning' : 'success');
  }, 1200);
});
document.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => {
  filter = b.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach((x) => x.classList.toggle('is-selected', x === b));
  render();
}));

$('#mDone').addEventListener('click', () => {
  const { rows } = current();
  committed = rows.length;
  $('#eachEmpty').hidden = true;
  $('#eachDone').hidden = false;
  $('#eachDoneTitle').textContent = `${rows.length}명 모두 파일 연결`;
  $('#eachDoneSub').textContent = `급여명세서_2026-12.zip · 직접 연결 ${Object.keys(manual).length}명`;
  close('#matchOverlay');
  syncState();
  toast(`${rows.length}명에게 각자 다른 파일을 연결했습니다.`);
});

/* ---------- 링크 입력 / 파일 첨부 ---------- */
let mode = 'file';
let kind = 'same';
let sameFiles = [];

document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
  mode = b.dataset.mode;
  document.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('is-selected', x === b));
  $('#modeLink').hidden = mode !== 'link';
  $('#modeFile').hidden = mode !== 'file';
  applyMode();
  syncState();
}));
document.querySelectorAll('[name="kind"]').forEach((r) => r.addEventListener('change', () => {
  kind = r.value;
  $('#kindSame').hidden = kind !== 'same';
  $('#kindEach').hidden = kind !== 'each';
  syncState();
}));

function applyMode() {
  document.querySelectorAll('.js-file-only').forEach((el) => el.classList.toggle('is-off', mode !== 'file'));
  document.querySelectorAll('.js-file-off').forEach((el) => el.classList.toggle('is-off', mode === 'file'));
}

// 모두 같은 파일 — 이메일처럼 여러 개. 클릭해서 고르거나 끌어다 놓는다
const fmtSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
function addSame(files) {
  [...files].forEach((f) => {
    if (!sameFiles.some(([n]) => n === f.name)) sameFiles.push([f.name, fmtSize(f.size)]);
  });
  renderSame();
}
$('#sameAdd').addEventListener('click', () => $('#sameInput').click());
$('#sameInput').addEventListener('change', (e) => { addSame(e.target.files); e.target.value = ''; });
const drop = $('#sameAdd');
['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('is-over')));
drop.addEventListener('drop', (e) => { e.preventDefault(); addSame(e.dataTransfer.files); });

function renderSame() {
  $('#sameList').innerHTML = sameFiles.map(([n, s], i) =>
    `<div class="file-item">${fileName(n)}<span class="size">${s}</span>
      <button class="icon-btn icon-btn-sm" data-rm="${i}">${icon('close-outlined')}</button></div>`).join('');
  syncState();
}
$('#sameList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rm]');
  if (!b) return;
  sameFiles.splice(+b.dataset.rm, 1);
  renderSame();
});
$('.url-input').addEventListener('input', syncState);

function isDone() {
  if (mode === 'link') return $('.url-input').value.trim() !== '';
  return kind === 'same' ? sameFiles.length > 0 : committed !== null;
}
function syncState() {
  const done = isDone();
  const st = $(mode === 'link' ? '#modeLink .js-state' : '#modeFile .js-state');
  st.classList.toggle('is-done', done);
  st.firstChild.textContent = done ? '완료' : '미완료';
}

/* ---------- 다음 단계 → 메시지 보내기 ---------- */
$('#nextBtn').addEventListener('click', () => {
  if (scn === 'empty') { toast('받는 사람을 추가해 주세요.', 'warning'); return; }
  if (!isDone()) { toast(mode === 'link' ? '링크 설정을 완료해 주세요.' : '파일 첨부를 완료해 주세요.', 'warning'); return; }
  const f = mode === 'link' ? null
    : kind === 'same' ? (sameFiles.length > 1 ? `모두 같은 파일 ${sameFiles.length}개` : `모두 같은 파일 · ${sameFiles[0][0]}`)
    : `받는 사람마다 다른 파일 ${committed}개`;
  $('#sendFile').textContent = f || '';
  $('#sendFile').parentElement.hidden = !f;
  open('#sendOverlay');
});

/* ---------- 토스트 ---------- */
function toast(msg, type = 'success') {
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `${icon(type === 'success' ? 'check-circle-filled' : 'exclamation-circle-filled', 'toast-icon')}${msg}`;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 2400);
}

/* ---------- 시안 상태: 받는 사람 ---------- */
// 받는 사람이 있으면 머리를 눌러 펼친다 (실서비스: 'n명 ✕' 상자)
$('#recvHead').addEventListener('click', () => {
  if (scn === 'empty') return;
  const opened = $('#recvFilled').hidden;
  $('#recvFilled').hidden = !opened;
  $('#recvAcc').classList.toggle('is-open', opened);
  $('.js-recv-state use').setAttribute('href', opened ? '#caret-down-filled' : '#caret-right-filled');
});
$('#recvClear').addEventListener('click', () => setScn('empty'));
function setScn(v) {
  scn = v;
  document.querySelectorAll('[data-scn]').forEach((b) => b.classList.toggle('is-selected', b.dataset.scn === v));
  const empty = v === 'empty';

  // 받는 사람 아코디언
  $('#recvAcc').classList.toggle('is-open', empty);
  $('#recvEmpty').hidden = !empty;
  $('#recvFilled').hidden = true;
  $('#recvChipCount').textContent = `${people.length}명`;
  $('#recvColBadge').hidden = !hasCol();
  $('#recvCount').textContent = empty ? '' : `(${people.length}명)`;
  const st = $('.js-recv-state');
  st.classList.toggle('is-done', !empty);
  st.firstChild.textContent = empty ? '미완료' : '완료';
  st.querySelector('use').setAttribute('href', empty ? '#caret-down-filled' : '#caret-right-filled');

  // 파일 연결은 처음부터 — 기준은 올린 뒤 자동으로 정한다
  manual = {}; extraFiles = []; committed = null; filter = 'all';
  document.querySelectorAll('[data-filter]').forEach((x) => x.classList.toggle('is-selected', x.dataset.filter === 'all'));
  showUploaded(false);
  setRule(hasCol() ? 'col' : 'phone');
  $('#eachEmpty').hidden = false;
  $('#eachDone').hidden = true;
  syncState();
}
document.querySelectorAll('[data-scn]').forEach((b) => b.addEventListener('click', () => setScn(b.dataset.scn)));
/* 연락처 추가하기 — 엑셀 파일 업로드 → 추가 설정 → 완료 */
let cmStep = 1;
let cmTab = 'excel';
function cmShow(step) {
  cmStep = step;
  document.querySelectorAll('[data-cm-tab]').forEach((t) => t.classList.toggle('is-selected', t.dataset.cmTab === cmTab));
  const simple = cmTab === 'simple';
  $('#cmSimple').hidden = !simple;
  $('#cmStep1').hidden = simple || step !== 1;
  $('#cmStep2').hidden = simple || step !== 2;
  $('#cmLeft').textContent = simple || step === 1 ? '취소' : '이전';
  $('#cmRight').textContent = simple || step === 2 ? '완료' : '다음';
  $('#cmRight').disabled = !simple && step === 1 && $('#cmFile').hidden;
}
document.querySelectorAll('[data-cm-tab]').forEach((t) => t.addEventListener('click', () => { cmTab = t.dataset.cmTab; cmShow(1); }));
$('#recvExcel').addEventListener('click', () => {
  $('#cmFile').hidden = true;
  cmTab = 'excel';
  cmShow(1);
  open('#contactOverlay');
});
$('#recvPaste').addEventListener('click', () => {
  cmTab = 'simple';
  cmShow(1);
  open('#contactOverlay');
});
$('#cmDrop').addEventListener('click', () => { $('#cmFile').hidden = false; cmShow(1); });
$('#cmLeft').addEventListener('click', () => (cmTab === 'simple' || cmStep === 1 ? close('#contactOverlay') : cmShow(1)));
$('[data-cm-cancel]').addEventListener('click', () => close('#contactOverlay'));
$('#cmRight').addEventListener('click', () => {
  if (cmTab === 'excel' && cmStep === 1) { cmShow(2); return; }
  close('#contactOverlay');
  setScn(mode === 'file' ? 'col' : 'nocol');
  toast(`받는 사람 ${people.length}명을 추가했습니다.`);
});

/* ⓘ 파일 연결 방법 */
const pop = $('#guidePop');
$('#guideBtn').addEventListener('click', (e) => {
  e.stopPropagation();
  if (!pop.hidden) { pop.hidden = true; return; }
  pop.hidden = false;
  const r = e.currentTarget.getBoundingClientRect();
  pop.style.left = `${r.right + 8}px`;
  pop.style.top = `${Math.max(16, Math.min(r.top - 16, innerHeight - pop.offsetHeight - 16))}px`;
});
document.addEventListener('click', (e) => { if (!pop.contains(e.target)) pop.hidden = true; });

applyMode();
setScn('col');
