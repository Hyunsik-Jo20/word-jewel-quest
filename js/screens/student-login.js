// 학생 로그인 — #/login/student
// 학년·반·번호만 골라 들어간다(spec 14장). 이름·아이디·비밀번호·구글 로그인 없음.
import { html } from '../lib/html.js';
import { icon, logo, backButton, winBar } from '../ui/parts.js';
import { bindChoiceForm, createLock, guardSignIn } from '../ui/login-form.js';

const EMPTY_MESSAGE = '학년, 반, 번호를 모두 골라 주세요.';
const GROUPS = [
  { key: 'grade', label: '학년', unit: '학년' },
  { key: 'cls', label: '반', unit: '반' },
  { key: 'num', label: '번호', unit: '번' },
];

export const title = () => '학생 로그인';

export function load(ctx) {
  return ctx.services.auth.getLoginOptions();
}

const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

// 큰 고르기 단추 묶음 (진짜 라디오 단추: 화살표 키로 옮겨 다닐 수 있다)
function pickGroup({ key, label, unit }, values, selected, step, cols) {
  return html`
          <fieldset class="pick pick--${key}" data-group="${key}" style="--cols:${cols}">
            <legend class="pick__legend"><span class="pick__step" aria-hidden="true">${step}</span>${label} 고르기</legend>
            <div class="pick__grid">
              ${values.map((v) => html`<label class="pick__opt"><input type="radio" name="${key}" value="${v}"${v === selected ? html` checked` : ''}><span class="pick__face"><b class="num">${v}</b><small>${unit}</small>${icon('i-check', 'pick__check')}</span></label>`)}
            </div>
          </fieldset>`;
}

function summaryText({ grade, cls, num }) {
  if (grade && cls && num) return `${grade}학년 ${cls}반 ${num}번으로 들어가요.`;
  const missing = [!grade && '학년', !cls && '반', !num && '번호'].filter(Boolean);
  return `아직 고르지 않았어요: ${missing.join(', ')}`;
}

export function view(opts) {
  const last = opts.last || {};
  const picked = { grade: last.grade || null, cls: last.cls || null, num: last.num || null };
  return html`
<div class="screen" data-screen="student-login">
  <header class="subbar">
    ${backButton({ href: '#/', text: '처음으로' })}
    ${logo()}
    <a class="btn btn--sm" href="#/login/teacher" style="margin-left:auto">${icon('i-key')}<span>교사<span class="hide-sm"> 로그인</span></span></a>
  </header>

  <main class="login" id="main" tabindex="-1">
    <div class="halftone" aria-hidden="true"></div>
    <div class="login__grid">
      <div class="mascot">
        <p class="bubble"><span lang="en">Hello!</span>오늘도 같이 놀자!</p>
        <svg class="bit" viewBox="0 0 160 170" role="img" aria-label="마스코트 비트"><use href="#bit"/></svg>
      </div>

      <div class="win">
        ${winBar('LOGIN.EXE')}
        <form class="win__body form form--pick" id="form-student" novalidate>
          <h1 class="form__title" tabindex="-1">학생 로그인</h1>
          <p class="sub">학년, 반, 번호를 차례대로 눌러요.</p>
          <p class="privacy">${icon('i-check')}<span>이름은 적지 않아요. 학년·반·번호만 골라요.</span></p>

          <div class="alert" id="st-alert" role="alert">${icon('i-alert')}<span class="alert__text"></span></div>

          ${pickGroup(GROUPS[0], opts.grades, picked.grade, 1, Math.min(opts.grades.length, 6))}
          ${pickGroup(GROUPS[1], range(opts.maxClass), picked.cls, 2, 6)}
          ${pickGroup(GROUPS[2], range(opts.maxNumber), picked.num, 3, 8)}

          <p class="pick__summary" id="st-summary" aria-live="polite">${summaryText(picked)}</p>

          <button class="btn btn--primary btn--xl btn--block gloss sheen" type="submit"><span class="spin" aria-hidden="true"></span><span class="btn__text">시작하기!</span>${icon('i-arrow', 'i--lg')}</button>
          <p class="help">잘못 골랐으면 다른 칸을 다시 누르면 돼요.</p>
        </form>
      </div>
    </div>
  </main>
</div>`;
}

export function mount(root, _opts, ctx) {
  const { auth } = ctx.services;
  const form = root.querySelector('#form-student');
  const summary = root.querySelector('#st-summary');
  const lock = createLock();
  let alive = true;

  const current = () => Object.fromEntries(GROUPS.map(({ key }) => {
    const checked = form.querySelector(`input[name="${key}"]:checked`);
    return [key, checked ? Number(checked.value) : null];
  }));
  const onChange = () => { summary.textContent = summaryText(current()); };

  // 로그인한 뒤에는 원래 가려던 주소와 상관없이 게임 선택으로 (로그인 화면은 기록에서 바꿈).
  // 로딩 중에 화면을 떠났으면 이동하지 않고, 끝난 로그인은 조용히 되돌린다(토스트 없음).
  const run = guardSignIn({
    isAlive: () => alive,
    onSuccess: (result) => {
      ctx.toast(result.notice || `${result.user.name}, 반가워요!`);
      ctx.navigate('/select', { replace: true });
    },
    revert: () => auth.signOut(),
  });

  const off = bindChoiceForm(form, {
    emptyMessage: EMPTY_MESSAGE,
    lock,
    onSubmit: ({ grade, cls, num }) => run(() => auth.signInStudent({
      grade: Number(grade), cls: Number(cls), num: Number(num),
    })),
  });
  form.addEventListener('change', onChange);

  return () => {
    alive = false; // 로딩 중에 떠나면 로딩이 끝나도 이동하지 않는다
    off();
    form.removeEventListener('change', onChange);
  };
}
