// 설정(루트 config.js의 window.FUNENG_CONFIG)과 사용자 모양.
// - 기록 보내기·읽기는 js/lib/records.js(window.FunEngRecords)를 쓴다. index.html이 모듈보다 먼저 불러온다.
// - 학생 정보는 학년·반·번호뿐이다. 이름은 어디에도 없다. 화면 이름은 '4학년 2반 7번'.

const DEFAULT_GRADES = [3, 4, 5, 6];

// records.js를 못 불러왔을 때도 화면이 멈추지 않게 하는 최소 대신값 (항상 체험 모드)
const ID_RE = /^([1-6])-(\d{1,2})-(\d{2})$/;
const FALLBACK = Object.freeze({
  url: () => '',
  enabled: () => false,
  parseStudent(id) {
    const m = ID_RE.exec(String(id ?? '').trim());
    if (!m || Number(m[2]) < 1 || Number(m[3]) < 1) return null;
    const grade = Number(m[1]);
    const cls = Number(m[2]);
    const num = Number(m[3]);
    return { student: `${grade}-${cls}-${String(num).padStart(2, '0')}`, grade, cls, num };
  },
  makeStudentId(grade, cls, num) {
    const s = FALLBACK.parseStudent(`${Number(grade)}-${Number(cls)}-${String(Number(num)).padStart(2, '0')}`);
    return s ? s.student : '';
  },
  isStudentId: (id) => FALLBACK.parseStudent(id) !== null,
  label(id) {
    const s = FALLBACK.parseStudent(id);
    return s ? `${s.grade}학년 ${s.cls}반 ${s.num}번` : String(id ?? '');
  },
  history: () => [],
  get: () => Promise.reject(Object.assign(new Error('DISABLED'), { code: 'DISABLED' })),
});

export function rec() {
  return window.FunEngRecords || FALLBACK;
}

function intIn(value, min, max, fallback) {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
}

export function getSettings() {
  const c = (typeof window !== 'undefined' && window.FUNENG_CONFIG) || {};
  const grades = Array.isArray(c.GRADES)
    ? [...new Set(c.GRADES.map(Number).filter((g) => Number.isInteger(g) && g >= 1 && g <= 6))].sort((a, b) => a - b)
    : [];
  return {
    recordUrl: rec().url(),
    schoolName: String(c.SCHOOL_NAME ?? '').trim().slice(0, 40),
    grades: grades.length ? grades : DEFAULT_GRADES,
    maxClass: intIn(c.MAX_CLASS, 1, 30, 12),
    maxNumber: intIn(c.MAX_NUMBER, 1, 60, 40),
  };
}

export const isDemo = () => !rec().url();

const AVATAR_COLORS = ['yellow', 'cobalt', 'red'];

// 학생 ID('4-2-07') → 화면이 쓰는 학생 모양 | null
export function studentUser(id) {
  const s = rec().parseStudent(id);
  if (!s) return null;
  return {
    role: 'student',
    id: s.student,
    grade: s.grade,
    cls: s.cls,
    num: s.num,
    name: `${s.grade}학년 ${s.cls}반 ${s.num}번`,
    classLabel: `${s.grade}학년 ${s.cls}반`,
    school: getSettings().schoolName,
    avatar: { label: String(s.num), color: AVATAR_COLORS[s.num % AVATAR_COLORS.length] },
  };
}

export function teacherUser() {
  return {
    role: 'teacher',
    id: 'teacher',
    name: '선생님',
    school: getSettings().schoolName,
    demo: isDemo(),
    avatar: { label: 'T', color: 'cobalt' },
  };
}
