// 상황(최근 로그인 수단)마다 PC·모바일 로그인 화면을 같은 마크업으로 그린다
const STATES = [
  { id: 'none',    label: '기록 없음' },
  { id: 'kakao',   label: '카카오' },
  { id: 'google',  label: '구글' },
  { id: 'naver',   label: '네이버' },
  { id: 'email-a', label: '이메일·휴대전화 A — 입력칸 위 말풍선' },
  { id: 'email-b', label: '이메일·휴대전화 B — 입력칸 안 배지' },
];

const SOCIAL = [
  { id: 'kakao',  name: '카카오', icon: 'kakao-bubble' },
  { id: 'google', name: '구글',   icon: 'google-color' },
  { id: 'naver',  name: '네이버', icon: 'naver-logo' },
];

const icon = (id, cls = 'icon') => `<svg class="${cls}"><use href="#${id}"></use></svg>`;
const tip = '<span class="recent-tip">최근 로그인</span>';

function login(state) {
  const idTip   = state === 'email-a' ? tip : '';
  const idBadge = state === 'email-b';
  const idField = idBadge
    ? `<div class="input-affix has-end">
         <input class="input input-lg" placeholder="이메일 / 휴대전화">
         <span class="input-affix-end"><span class="badge badge-sm badge-weak-primary">최근 로그인</span></span>
       </div>`
    : `<input class="input input-lg" placeholder="이메일 / 휴대전화">`;

  return `
  <div class="login">
    <svg class="login-logo" viewBox="0 0 764 250"><use href="#jober-wordmark"></use></svg>
    <form onsubmit="return false">
      <div class="login-field">${idTip}${idField}</div>
      <div class="login-field input-affix has-end">
        <input class="input input-lg" type="password" placeholder="비밀번호">
        <span class="input-affix-end">${icon('eye-invisible-outlined')}</span>
      </div>
      <button class="btn btn-lg btn-block" disabled>로그인</button>
    </form>
    <div class="login-divider">또는</div>
    <div class="social">
      ${SOCIAL.map(s => `
        <div class="social-item">
          <span class="social-btn-wrap">
            ${state === s.id ? tip : ''}
            <button type="button" class="social-btn is-${s.id}" aria-label="${s.name} 로그인">${icon(s.icon)}</button>
          </span>
          <span class="social-label">${s.name}</span>
        </div>`).join('')}
    </div>
    <div class="login-links">
      <button type="button" class="btn btn-lg btn-default btn-block"><span>혹시 계정이 없으신가요?</span><span>회원가입</span></button>
      <button type="button" class="btn btn-lg btn-default btn-block"><span>비밀번호를 잊으셨나요?</span><span>비밀번호 재설정</span></button>
    </div>
  </div>
  <button type="button" class="chat-btn">${icon('question-circle-filled')}문의</button>`;
}

function render(state) {
  document.getElementById('pc').innerHTML = login(state);
  document.getElementById('mobile').innerHTML = login(state);
  document.querySelectorAll('#states .segmented-item').forEach(b =>
    b.classList.toggle('is-selected', b.dataset.state === state));
  history.replaceState(null, '', '#' + state);
}

const seg = document.getElementById('states');
seg.innerHTML = STATES.map(s =>
  `<button type="button" class="segmented-item" data-state="${s.id}">${s.label}</button>`).join('');
seg.addEventListener('click', e => {
  const b = e.target.closest('.segmented-item');
  if (b) render(b.dataset.state);
});

const fromHash = () => {
  const h = location.hash.slice(1);
  render(STATES.some(s => s.id === h) ? h : 'kakao');
};
addEventListener('hashchange', fromHash);
fromHash();
