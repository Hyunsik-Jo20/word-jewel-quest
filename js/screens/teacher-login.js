// 교사 로그인 — #/login/teacher
// 교사 코드 1개로 들어간다(spec 14장). 기록 서버가 없으면 체험 모드(아무 코드나 → 예시 데이터).
// 서버 주소가 있어도 사이트 주소가 RECORD_SITE와 다르면 체험 모드이고, 그 이유를 한 줄 알린다(spec-share A).
import { html } from '../lib/html.js';
import { icon, logo, backButton, winBar } from '../ui/parts.js';
import { bindLoginForm, bindPasswordToggles, createLock, guardSignIn } from '../ui/login-form.js';

const EMPTY_MESSAGE = '교사 코드를 입력해 주세요.';

// 기록 서버 주소는 있지만 이 사이트 주소가 config.js의 RECORD_SITE와 달라 체험 모드인지 (js/lib/records.js)
const siteLocked = () => Boolean(window.FunEngRecords?.locked?.());

export const title = () => '선생님 로그인';

export function load(ctx) {
  return ctx.services.auth.getLoginOptions();
}

export function view(opts) {
  return html`
<div class="screen" data-screen="teacher-login">
  <header class="subbar">
    ${backButton({ href: '#/', text: '처음으로' })}
    ${logo({ teacher: true })}
  </header>

  <main class="login login--teacher" id="main" tabindex="-1">
    <div class="halftone" aria-hidden="true"></div>
    <div class="login__grid">
      <div class="win win--cobalt">
        ${winBar('TEACHER.EXE')}
        <div class="win__body tl">
          <form class="form" id="form-teacher" novalidate>
            <h1 class="form__title" tabindex="-1">선생님 로그인</h1>
            <p class="sub">교사 코드를 넣으면 학생들의 학습 기록을 볼 수 있어요.</p>
            ${opts.demo ? (siteLocked()
              ? html`<p class="demo-note" data-lock="site">${icon('i-alert')}<span><b>지금은 체험 모드예요.</b> 이 사이트 주소가 config.js의 RECORD_SITE와 달라서 기록을 보내지 않아요. 고치는 방법은 SHARE.md를 보세요. 지금은 아무 코드나 넣으면 예시 데이터로 들어가요.</span></p>`
              : html`<p class="demo-note">${icon('i-alert')}<span><b>지금은 체험 모드예요.</b> 기록 서버가 아직 연결되지 않아 아무 코드나 넣으면 예시 데이터로 들어가요.</span></p>`) : ''}

            <div class="alert" id="tc-alert" role="alert">${icon('i-alert')}<span class="alert__text"></span></div>

            <div class="field">
              <label for="tc-code">교사 코드</label>
              <div class="pw">
                <input class="input" id="tc-code" name="code" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required>
                <button type="button" class="pw__toggle" aria-controls="tc-code" aria-pressed="false">보기</button>
              </div>
            </div>

            <button class="btn btn--cobalt btn--xl btn--block gloss" type="submit"><span class="spin" aria-hidden="true"></span><span class="btn__text">대시보드로</span>${icon('i-arrow', 'i--lg')}</button>
            <p class="help">교사 코드는 기록 서버를 만들 때 정한 비밀 코드(TEACHER_CODE)예요.</p>
          </form>

          <aside class="notes" aria-labelledby="notes-title">
            <h2 class="notes__title" id="notes-title">대시보드에서 할 수 있어요</h2>
            <p class="note"><b>01</b>학생별 판 수·성공률·최고 점수를 차트와 목록으로 봐요.</p>
            <p class="note"><b>02</b>학생을 누르면 점수 추이와 최근 기록이 보여요. 기록은 CSV로 내려받아요.</p>
          </aside>
        </div>
      </div>
    </div>
  </main>
</div>`;
}

export function mount(root, _opts, ctx) {
  const { auth } = ctx.services;
  const form = root.querySelector('#form-teacher');
  const lock = createLock();
  let alive = true;

  // 로딩 중에 화면을 떠났으면 이동하지 않고, 끝난 로그인은 조용히 되돌린다(토스트 없음).
  const run = guardSignIn({
    isAlive: () => alive,
    onSuccess: (result) => {
      if (result.notice) ctx.toast(result.notice);
      ctx.navigate('/dashboard', { replace: true });
    },
    revert: () => auth.signOut(),
  });

  const offs = [
    bindPasswordToggles(root),
    bindLoginForm(form, {
      emptyMessage: EMPTY_MESSAGE,
      lock,
      onSubmit: ({ code }) => run(() => auth.signInTeacher({ code })),
    }),
  ];

  return () => {
    alive = false; // 로딩 중에 떠나면 로딩이 끝나도 이동하지 않는다
    offs.forEach((off) => off());
  };
}
