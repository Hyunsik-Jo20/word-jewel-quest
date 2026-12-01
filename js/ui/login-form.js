// 로그인 폼 공통 동작: 빈 칸·빈 선택 검사, 알림 흔들림, 코드 보기/숨기기,
// 제출 중 표시, 두 번 누르기 막기.
//
// 마크업 약속
//   form      : <form novalidate> 안에 .alert(role="alert", id), .alert__text,
//               제출 버튼 [type="submit"] 안에 .spin, .btn__text
//               글자 칸 폼(bindLoginForm): input[required]
//               고르기 폼(bindChoiceForm): fieldset[data-group="이름"] 안에 input[type="radio"][name="이름"]
//   onSubmit  : AuthResult({ ok, code?, ... })를 돌려주는 async 함수.
//               성공했을 때의 이동·토스트는 화면이 맡는다.

const ERROR_MESSAGES = {
  BAD_CODE: '교사 코드가 맞지 않아요. 다시 확인해 주세요.',
  NETWORK: '기록 서버에 연결할 수 없어요. 인터넷 연결과 config.js의 서버 주소를 확인해 주세요.',
  TOO_MANY: '코드를 여러 번 틀렸어요. 10분 뒤에 다시 해 주세요.',
  NOT_CONFIGURED: '기록 서버의 비밀값(SHEET_ID 등)이 아직 설정되지 않았어요.',
  SHEET_ERROR: '기록 서버가 구글 시트를 열지 못했어요. 시트 공유 설정을 확인해 주세요.',
};
const FALLBACK_ERROR = '지금은 들어갈 수 없어요. 잠시 뒤에 다시 해 봐요.';

// 한 화면에서 여러 제출 방법이 함께 쓰는 잠금 (하나가 진행 중이면 다른 것도 막는다)
export function createLock() {
  return { busy: false };
}

// 로그인 시도 번호 (학생·교사 로그인 화면이 함께 쓴다)
let attemptSeq = 0;

// 로그인 흐름 지킴이.
// - 화면에 그대로 있으면(isAlive) 성공했을 때 onSuccess(이동·토스트)를 부른다.
// - 로딩 중에 화면을 떠났는데 나중에 성공하면, 이동하지 않고 그 로그인을 조용히 되돌린다(revert).
//   단, 그 사이 새 로그인 시도가 시작됐으면 새 시도가 결과를 정하므로 되돌리지 않는다.
// 돌려주는 함수: run(signIn) → AuthResult (bindLoginForm·bindChoiceForm의 onSubmit에서 쓴다)
export function guardSignIn({ isAlive, onSuccess, revert }) {
  return async (signIn) => {
    attemptSeq += 1;
    const attempt = attemptSeq;
    const result = await signIn();
    if (result && result.ok) {
      if (isAlive()) {
        onSuccess(result);
      } else if (attempt === attemptSeq) {
        try {
          await revert();
        } catch {
          /* 되돌리기에 실패해도 화면은 그대로 둔다 */
        }
      }
    }
    return result;
  };
}

function findAlert(form) {
  return form ? form.querySelector('.alert') : null;
}

export function showFormError(form, message) {
  const box = findAlert(form);
  if (!box) return;
  const text = box.querySelector('.alert__text');
  box.classList.remove('is-on');
  if (text) text.textContent = '';
  void box.offsetWidth; // 흔들림을 다시 시작하려고 다시 그리게 한다
  if (text) text.textContent = message;
  box.classList.add('is-on');
}

export function clearFormError(form) {
  const box = findAlert(form);
  if (!box) return;
  box.classList.remove('is-on');
  const text = box.querySelector('.alert__text');
  if (text) text.textContent = '';
}

export function messageFor(code, emptyMessage) {
  if (code === 'EMPTY') return emptyMessage;
  return ERROR_MESSAGES[code] || FALLBACK_ERROR;
}

function markInvalid(input, invalid, alertId) {
  input.setAttribute('aria-invalid', invalid ? 'true' : 'false');
  if (invalid && alertId) input.setAttribute('aria-describedby', alertId);
  else input.removeAttribute('aria-describedby');
}

export function bindPasswordToggles(root) {
  const toggles = [...root.querySelectorAll('.pw__toggle')];
  const onClick = (event) => {
    const button = event.currentTarget;
    const input = document.getElementById(button.getAttribute('aria-controls'));
    if (!input) return;
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    button.textContent = reveal ? '숨기기' : '보기';
    button.setAttribute('aria-pressed', String(reveal));
  };
  toggles.forEach((b) => b.addEventListener('click', onClick));
  return () => toggles.forEach((b) => b.removeEventListener('click', onClick));
}

export function bindLoginForm(form, { emptyMessage, onSubmit, lock = createLock() }) {
  const fields = [...form.querySelectorAll('input[required]')];
  const alertBox = findAlert(form);
  const alertId = alertBox ? alertBox.id : '';
  const setBusy = busyButton(form);
  let done = false;

  const onInput = (event) => {
    if (event.target.matches('input[required]')) markInvalid(event.target, false);
  };

  const onFormSubmit = async (event) => {
    event.preventDefault();
    if (lock.busy || done) return;

    const empty = fields.filter((input) => !input.value.trim());
    fields.forEach((input) => markInvalid(input, empty.includes(input), alertId));
    if (empty.length) {
      showFormError(form, emptyMessage);
      empty[0].focus();
      return;
    }
    clearFormError(form);

    lock.busy = true;
    setBusy(true);
    let result;
    try {
      result = await onSubmit(Object.fromEntries(fields.map((input) => [input.name, input.value])));
    } catch {
      result = { ok: false, code: 'UNKNOWN' };
    }
    setBusy(false);
    if (result && result.ok) {
      done = true; // 이동하는 동안 다시 눌러도 한 번만 이동
      return;
    }
    lock.busy = false;
    showFormError(form, messageFor(result && result.code, emptyMessage));
  };

  form.addEventListener('input', onInput);
  form.addEventListener('submit', onFormSubmit);
  return () => {
    form.removeEventListener('input', onInput);
    form.removeEventListener('submit', onFormSubmit);
  };
}

// 제출 버튼의 "들어가는 중…" 표시
function busyButton(form) {
  const submit = form.querySelector('[type="submit"]');
  const label = submit ? submit.querySelector('.btn__text') : null;
  const idleText = label ? label.textContent : '';
  return (on) => {
    if (!submit) return;
    if (on) submit.setAttribute('aria-busy', 'true');
    else submit.removeAttribute('aria-busy');
    if (label) label.textContent = on ? '들어가는 중…' : idleText;
  };
}

// 고르기 폼: 묶음(fieldset[data-group])마다 하나씩 골랐는지 확인한 뒤 onSubmit({ 묶음이름: 값 })
export function bindChoiceForm(form, { emptyMessage, onSubmit, lock = createLock() }) {
  const groups = [...form.querySelectorAll('fieldset[data-group]')];
  const alertBox = findAlert(form);
  const alertId = alertBox ? alertBox.id : '';
  const setBusy = busyButton(form);
  let done = false;

  const valueOf = (group) => {
    const checked = group.querySelector('input[type="radio"]:checked');
    return checked ? checked.value : '';
  };
  const markGroup = (group, invalid) => {
    group.classList.toggle('is-invalid', invalid);
    if (invalid && alertId) group.setAttribute('aria-describedby', alertId);
    else group.removeAttribute('aria-describedby');
  };

  const onChange = (event) => {
    const group = event.target.closest('fieldset[data-group]');
    if (group) markGroup(group, false);
    if (!groups.some((g) => g.classList.contains('is-invalid'))) clearFormError(form);
  };

  const onFormSubmit = async (event) => {
    event.preventDefault();
    if (lock.busy || done) return;

    const empty = groups.filter((g) => !valueOf(g));
    groups.forEach((g) => markGroup(g, empty.includes(g)));
    if (empty.length) {
      showFormError(form, emptyMessage);
      const first = empty[0].querySelector('input[type="radio"]');
      if (first) first.focus();
      return;
    }
    clearFormError(form);

    lock.busy = true;
    setBusy(true);
    let result;
    try {
      result = await onSubmit(Object.fromEntries(groups.map((g) => [g.dataset.group, valueOf(g)])));
    } catch {
      result = { ok: false, code: 'UNKNOWN' };
    }
    setBusy(false);
    if (result && result.ok) {
      done = true; // 이동하는 동안 다시 눌러도 한 번만 이동
      return;
    }
    lock.busy = false;
    showFormError(form, messageFor(result && result.code, emptyMessage));
  };

  form.addEventListener('change', onChange);
  form.addEventListener('submit', onFormSubmit);
  return () => {
    form.removeEventListener('change', onChange);
    form.removeEventListener('submit', onFormSubmit);
  };
}
