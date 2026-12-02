// 듣고 쓰기 — 그림이 있는 단어 목록 (그림 파일: memory/images/영어단어.png, Canva로 만든 그림)
// - 이 목록에 있는 단어만 '그림 뭉치'를 만든다. 목록에 있어도 파일이 없으면(404) 조용히 건너뛰고
//   그 단어는 영어·한글 뭉치로만 나온다. 이모지로 대신하지 않는다.
// - 그림으로 나타내기 어려운 단어(read write draw sit open cook wash wear buy make)는 넣지 않는다.
// - 그림을 새로 넣었으면: memory/images 폴더에 "영어단어.png"를 넣고, 아래 목록에 그 단어를 더하세요.
//   (따옴표 안 소문자 영어, 쉼표로 구분)
window.LISTEN_IMAGES = [
  // 3-1 (17개)
  'book', 'pencil', 'eraser', 'ruler', 'bag', 'desk', 'chair', 'classroom', 'teacher', 'student',
  'apple', 'banana', 'cat', 'dog', 'ball', 'run', 'jump',
  // 3-2 (18개)
  'mother', 'father', 'sister', 'brother', 'house', 'bedroom', 'kitchen', 'bed', 'table', 'door',
  'window', 'clock', 'milk', 'bread', 'cake', 'sleep', 'eat', 'drink',
  // 4-1 (20개)
  'bird', 'fish', 'rabbit', 'duck', 'turtle', 'tree', 'flower', 'leaf', 'sun', 'cloud',
  'rain', 'snow', 'park', 'bike', 'kite', 'fly', 'swim', 'climb', 'ride', 'sing',
  // 4-2 (지금 4개)
  'shirt', 'shoes', 'hat', 'coat'
  // 4-2 그림을 만들면 위 줄 끝에 쉼표를 붙이고 아래 단어를 옮겨 적으세요(11개 예정):
  // 'socks', 'pants', 'pizza', 'rice', 'egg', 'carrot', 'tomato', 'bus', 'car', 'train', 'boat'
];
