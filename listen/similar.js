// 듣고 쓰기 — 영어 뭉치에 섞을 '비슷한 철자' 단어 (학기 단어 목록에 없는 단어 포함)
// - 초등 수준의 실제 영어 단어만 넣는다. 비속어·사람을 놀리는 말은 넣지 않는다.
// - 답과 소리가 똑같은 단어(동음이의어: sun-son, flower-flour, read-reed·red(과거형), wear-where, buy-by)는 넣지 않는다.
//   학생은 들은 대로 입력하므로, 소리가 같으면 어느 쪽이 답인지 알 수 없기 때문이다.
// - 게임은 같은 학기의 비슷한 단어(첫 글자·길이·편집 거리)를 먼저 고르고, 이 목록과 다른 학기 단어로 채운다.
// - 단어를 더 넣거나 빼려면 따옴표 안만 고치세요(소문자 영어).
window.LISTEN_SIMILAR = {
  // 3-1
  book: ['look', 'boot', 'hook'],
  pencil: ['pen', 'penguin', 'peanut'],
  eraser: ['erase', 'racer', 'eager'],
  ruler: ['rule', 'roller', 'rubber'],
  bag: ['big', 'bug', 'bat', 'rag'],
  desk: ['disk', 'dusk', 'deck'],
  chair: ['hair', 'chain', 'cheer'],
  classroom: ['class', 'classmate', 'bathroom'],
  teacher: ['teach', 'teapot', 'feather'],
  student: ['study', 'stadium', 'stand'],
  apple: ['apply', 'maple', 'angle'],
  banana: ['bandana', 'banner', 'bean'],
  cat: ['cap', 'cut', 'cot'],
  dog: ['dig', 'dot', 'log', 'fog'],
  ball: ['bell', 'bowl', 'tall', 'wall'],
  read: ['road', 'bead', 'ready'],
  write: ['white', 'wrote', 'bite'],
  draw: ['drew', 'straw', 'claw'],
  run: ['ran', 'bun', 'rug'],
  jump: ['bump', 'pump', 'jam'],

  // 3-2
  mother: ['other', 'moth', 'matter'],
  father: ['feather', 'rather'], // farther는 영국식 발음에서 father와 똑같이 들려 뺌 (Review 2026-12-02)
  sister: ['mister', 'sitter', 'twister'],
  brother: ['bother', 'other', 'mother'],
  house: ['mouse', 'horse', 'hose', 'blouse'],
  bedroom: ['bathroom', 'broom', 'bedtime'],
  kitchen: ['kitten', 'chicken', 'mitten'],
  bed: ['bad', 'red', 'bet', 'bud'],
  table: ['tablet', 'cable', 'stable'],
  door: ['floor', 'poor', 'deer'],
  window: ['wind', 'winter', 'shadow'],
  clock: ['block', 'click', 'sock'],
  milk: ['silk', 'mild', 'mile'],
  bread: ['break', 'bead', 'broad'],
  cake: ['lake', 'bake', 'cave', 'cape'],
  sit: ['sat', 'set', 'six', 'hit'],
  sleep: ['sheep', 'slip', 'steep', 'sweep'],
  eat: ['ear', 'east', 'seat', 'heat'],
  drink: ['drank', 'pink', 'think'],
  open: ['oven', 'pen', 'over'],

  // 4-1
  bird: ['third', 'board', 'beard'],
  fish: ['dish', 'wish', 'fist', 'fresh'],
  rabbit: ['robot', 'habit', 'ribbon', 'rapid'],
  duck: ['dock', 'luck', 'truck', 'deck'],
  turtle: ['purple', 'turkey', 'tunnel'],
  tree: ['three', 'free', 'true'],
  flower: ['power', 'tower', 'flow'],
  leaf: ['loaf', 'leap', 'lead'],
  sun: ['fun', 'sum', 'bun'],
  cloud: ['clown', 'loud', 'cloth', 'proud'],
  rain: ['brain', 'rail', 'main'],
  snow: ['show', 'slow', 'know'],
  park: ['dark', 'bark', 'pork', 'part'],
  bike: ['like', 'hike', 'bake'],
  kite: ['bite', 'kit', 'cute'],
  fly: ['fry', 'try', 'flag'],
  swim: ['swing', 'slim', 'swan', 'him'],
  climb: ['clip', 'clap', 'claim'],
  ride: ['side', 'hide', 'wide', 'rode'],
  sing: ['song', 'ring', 'sink', 'king'],

  // 4-2
  shirt: ['short', 'skirt', 'shift'],
  shoes: ['shows', 'shops', 'shores'],
  hat: ['hot', 'hit', 'had', 'hut'],
  coat: ['goat', 'cost', 'coast'],
  socks: ['rocks', 'locks', 'sacks', 'docks'],
  pants: ['ants', 'paints', 'plants'],
  pizza: ['puzzle', 'piece', 'pillow'],
  rice: ['nice', 'mice', 'race', 'rich'],
  egg: ['leg', 'beg', 'peg'],
  carrot: ['parrot', 'carry', 'cart', 'carpet'],
  tomato: ['potato', 'tornado', 'tomorrow'],
  bus: ['bug', 'but', 'bush', 'bun'],
  car: ['jar', 'far', 'cap'],
  train: ['brain', 'drain', 'trail'],
  boat: ['goat', 'boot', 'beat'],
  cook: ['look', 'cool', 'hook'],
  wash: ['wish', 'cash', 'dash', 'watch'],
  wear: ['bear', 'pear', 'year'],
  buy: ['boy', 'guy', 'bay'],
  make: ['take', 'lake', 'bake']
};

// 소리가 똑같은 단어 짝 (spec 17.4). 듣고 쓰기 영어 뭉치는 답과 짝인 단어를 오답으로 넣지 않는다(listen/pick.js).
// - 위 목록뿐 아니라 다른 학기 단어에서 오는 오답도 막는다. 예: 5-2 right 문제에 3-1 write가 나오지 않게.
// - 짝을 더하려면 ['영어', '영어'] 한 줄을 더하세요(소문자 영어).
window.LISTEN_SOUNDALIKE = [
  ['right', 'write'],
  ['road', 'rode'],
  ['sea', 'see'],
  ['nose', 'knows'],
  ['eye', 'i']
];
