// 듣고 쓰기 — 영어 뭉치에 섞을 '비슷한 철자' 단어 (학기 단어 목록에 없는 단어 포함)
// - 초등 수준의 실제 영어 단어만 넣는다. 비속어·사람을 놀리는 말은 넣지 않는다.
// - 답과 소리가 똑같은 단어(동음이의어: sun-son, flower-flour, read-reed·red(과거형), wear-where, buy-by)는 넣지 않는다.
//   학생은 들은 대로 입력하므로, 소리가 같으면 어느 쪽이 답인지 알 수 없기 때문이다.
// - 게임은 같은 학기의 비슷한 단어(첫 글자·길이·편집 거리)를 먼저 고르고, 이 목록과 다른 학기 단어로 채운다.
// - 5·6학년(5-1 ~ 6-2) 80개 항목은 spec 17장 부록 A 초안을 교육과정 초등 권장 어휘 799개(2022 개정, 표제어와 괄호 안
//   관련형)와 대조해 고쳤다(2026-12-04). 함정 단어는 모두 799개 안의 단어다. 예외는 그 줄 끝 주석에 이유를 적었다.
// - 새 항목에는 과거형을 넣지 않는다. 스피드 퀴즈 5단계도 이 목록을 영어 함정 보기로 쓰므로, 그림·뜻만 보고 정답처럼
//   보일 단어(hot 그림의 모자 → hat, head 그림의 손 → hand, cold의 cool 등)는 넣지 않았다.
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
  make: ['take', 'lake', 'bake'],

  // 5-1
  doctor: ['color', 'door', 'doll'],
  nurse: ['horse', 'nose', 'nice'],
  farmer: ['farm', 'father', 'flower'],
  pilot: ['point', 'pink', 'paint'],
  singer: ['sing', 'finger', 'tiger'],
  dancer: ['dance', 'danger', 'dinner'],
  artist: ['art', 'arm', 'aunt'],
  police: ['please', 'place', 'pencil'],
  scientist: ['science', 'scissors', 'artist'], // artist는 799개 목록 밖이지만 5-1 게임 단어라 남김
  violin: ['video', 'visit', 'voice'],
  math: ['bath', 'map', 'mouth'],
  science: ['scissors', 'space', 'prince'],
  music: ['mouse', 'movie', 'much'],
  art: ['arm', 'part', 'aunt'],
  lunch: ['luck', 'much', 'church'],
  homework: ['home', 'holiday', 'hospital'],
  piano: ['potato', 'pizza', 'pink'],
  guitar: ['sugar', 'garden', 'guess'],
  baseball: ['basketball', 'football', 'basket'],
  tennis: ['tent', 'ten', 'twenty'],

  // 5-2
  hospital: ['house', 'festival', 'holiday'],
  library: ['lady', 'little', 'history'],
  restaurant: ['restroom', 'return', 'parent'],
  bank: ['back', 'bake', 'thank'],
  church: ['chicken', 'cheese', 'catch'],
  city: ['sit', 'party', 'pretty'],
  store: ['story', 'stone', 'score'],
  town: ['down', 'toy', 'brown'],
  zoo: ['too', 'shoe', 'moon'],
  market: ['jacket', 'monkey', 'ticket'],
  left: ['life', 'last', 'leg'],
  right: ['night', 'bright', 'fight'],
  road: ['rock', 'boat', 'room'],
  street: ['strong', 'sleep', 'start'],
  bridge: ['bread', 'bring', 'bright'],
  map: ['cap', 'man', 'mom'],
  subway: ['away', 'summer', 'sugar'],
  taxi: ['take', 'tape', 'test'],
  airplane: ['air', 'apple', 'alone'],
  walk: ['wake', 'talk', 'wall'],

  // 6-1
  sunny: ['sun', 'sorry', 'study'],
  rainy: ['rain', 'ready', 'many'],
  snowy: ['snow', 'show', 'slow'],
  cloudy: ['cloud', 'clock', 'candy'],
  windy: ['wind', 'window', 'candy'],
  hot: ['hit', 'not', 'how'],
  cold: ['gold', 'hold', 'old'],
  spring: ['strong', 'bring', 'spoon'],
  summer: ['sugar', 'number', 'soccer'],
  fall: ['ball', 'wall', 'fail'],
  winter: ['window', 'dinner', 'write'],
  umbrella: ['under', 'uncle', 'usual'],
  sick: ['sock', 'kick', 'pick'],
  head: ['heat', 'bed', 'help'],
  nose: ['rose', 'note', 'close'],
  tooth: ['too', 'touch', 'both'],
  ear: ['year', 'car', 'eat'],
  eye: ['bye', 'key', 'egg'],
  exercise: ['example', 'every', 'evening'],
  water: ['watch', 'wait', 'after'],

  // 6-2
  trip: ['try', 'drop', 'ship'],
  beach: ['teach', 'bear', 'back'],
  mountain: ['mouth', 'curtain', 'monkey'],
  sea: ['sad', 'say', 'eat'],
  camping: ['camp', 'company', 'morning'],
  ticket: ['jacket', 'basket', 'tiger'],
  movie: ['move', 'money', 'mommy'],
  festival: ['fresh', 'hospital', 'forest'],
  camera: ['cream', 'corner', 'camp'],
  present: ['pleasant', 'parent', 'print'],
  big: ['bag', 'pig', 'bed'],
  small: ['smell', 'smile', 'call'],
  tall: ['talk', 'tell', 'ball'],
  long: ['song', 'along', 'lion'],
  fast: ['last', 'east', 'fish'],
  slow: ['low', 'snow', 'show'],
  heavy: ['happy', 'have', 'heart'],
  light: ['night', 'fight', 'like'],
  old: ['gold', 'hold', 'oil'],
  young: ['yellow', 'you', 'year']
};

// 소리가 똑같은 단어 짝 (spec 17.4). 듣고 쓰기 영어 뭉치는 답과 짝인 단어를 오답으로 넣지 않는다(listen/pick.js).
// - 위 목록뿐 아니라 다른 학기 단어에서 오는 오답도 막는다. 예: 5-2 right 문제에 3-1 write가 나오지 않게.
// - 스피드 퀴즈도 이 짝을 한 문제의 보기(함정·같은 학기 오답)에 함께 넣지 않는다(speed/quiz.js가 ctx.soundalike로 받음).
// - 계획 단어까지 합친 학기 단어(js/lib/words.js, spec 18장)에서는 듣고 쓰기가 이 짝을 동시에 떨어지는 두 뭉치의 정답으로 함께 내지 않고,
//   카드 뒤집기는 한 판에 함께 뽑지 않는다(같은 소리의 소리 카드 두 장이 나오지 않게).
// - 짝을 더하려면 ['영어', '영어'] 한 줄을 더하세요(소문자 영어).
window.LISTEN_SOUNDALIKE = [
  ['right', 'write'],
  ['road', 'rode'],
  ['sea', 'see'],
  ['nose', 'knows'],
  ['eye', 'i'],
  // 계획 단어 합치기(spec 18장): 둘 다 학기 단어(게임 단어 + 계획 단어 805개) 안에 있는 짝
  ['two', 'too'], ['for', 'four'], ['by', 'buy'], ['no', 'know'], ['be', 'bee'],
  ['son', 'sun'], ['meet', 'meat'], ['wear', 'where'], ['red', 'read'], ['wait', 'weight'],
  ['close', 'clothes']  // Review 2026-12-04 추가: 3-1 close·4-2 clothes, 빨리 말하면 거의 같게 들림
];

// 한 문제에 함께 내지 않는 헷갈리는 짝 (spec 17.4·부록 D). 스피드 퀴즈만 쓴다(speed/speed.js가 ctx.confusable로 넘김).
// - 정답이 짝의 한쪽이면 다른 쪽은 그 문제의 오답 보기·함정 보기에 넣지 않는다. 함께 나오면 정답이 둘처럼 보이기 때문이다.
// - 듣고 쓰기는 쓰지 않는다(들은 단어를 쓰는 게임이라 함께 보여도 답은 하나다).
// - 앞부분이 겹치는 단어(art·artist, rain·rainy)는 이 목록에 없어도 스피드 퀴즈가 따로 막는다(speed/quiz.js).
// - 짝을 더하려면 ['영어', '영어'] 한 줄을 더하세요(소문자 영어).
window.WORD_CONFUSABLE = [
  // 3·4학년 (Review 2026-12-02, 전에는 speed/quiz.js에 고정): fly 그림 = 날고 있는 새, bedroom 그림 = 거의 침대 하나,
  // rain 그림 = 비 오는 구름, '뛰다'(jump)는 우리말에서 '달리다' 뜻으로도 씀
  ['bird', 'fly'], ['bed', 'bedroom'], ['cloud', 'rain'], ['run', 'jump'],
  // 5-1
  ['doctor', 'nurse'], ['science', 'scientist'], ['art', 'artist'], ['music', 'singer'],
  // 5-2
  ['road', 'street'], ['store', 'market'], ['city', 'town'],
  ['street', 'store'],  // Build 추가: street 그림에 가게가 줄지어 있음
  // 6-1
  ['rainy', 'umbrella'], ['cloudy', 'rainy'], ['snowy', 'winter'], ['snowy', 'cold'], ['winter', 'cold'],
  ['sunny', 'hot'], ['sunny', 'summer'], ['hot', 'summer'], ['sick', 'cold'], ['eye', 'snowy'],
  ['sunny', 'cloudy'],  // Build 추가: cloudy 그림(구름에 가린 해)에 해가 크게 보임
  ['windy', 'fall'],    // Build 추가: 두 그림 모두 바람에 날리는 나뭇잎
  // 6-2
  ['beach', 'sea'], ['trip', 'camping'], ['camping', 'mountain'], ['movie', 'ticket'], ['movie', 'camera'],
  ['big', 'tall'], ['big', 'long'], ['tall', 'long'], ['big', 'heavy'], ['small', 'light'],
  ['small', 'young'],   // Build 추가: young 그림(아기)이 '작은'으로도 보임
  // 계획 단어 합치기 (Review 2026-12-04, spec 18장): 같은 학기 안에서 뜻이 거의 같아 둘 다 정답처럼 보이는 짝.
  // 뜻 글자가 달라 sameMeaning으로는 걸리지 않는 것만 모았다(예: 바위·돌, 나라·국가).
  // 3-1
  ['book', 'textbook'], ['talk', 'speak'], ['talk', 'say'], ['okay', 'fine'], ['okay', 'good'], ['it', 'the'],
  // 3-2
  ['clock', 'watch'], ['he', 'man'], ['marry', 'wedding'], ['baby', 'child'], ['baby', 'kid'], ['room', 'bedroom'],
  ['lady', 'woman'], ['gentleman', 'man'],
  // 4-1
  ['rock', 'stone'], ['sing', 'song'], ['race', 'track'], ['earth', 'land'], ['earth', 'ground'],
  // 4-2
  ['hat', 'cap'], ['meat', 'beef'], ['money', 'cash'], ['coat', 'jacket'],
  // 5-1
  ['homework', 'project'], ['test', 'quiz'], ['job', 'work'], ['know', 'understand'],
  // 5-2
  ['country', 'nation'], ['center', 'middle'], ['above', 'over'], ['below', 'bottom'], ['inside', 'into'],
  ['ahead', 'front'], ['beside', 'side'], ['across', 'cross'], ['mail', 'letter'], ['people', 'human'],
  // 6-1
  ['head', 'hair'], ['hand', 'finger'], ['lip', 'mouth'], ['hot', 'heat'], ['cool', 'cold'], ['power', 'energy'],
  // 6-2
  ['trip', 'travel'], ['idea', 'think'], ['memory', 'remember'], ['fact', 'true'], ['double', 'twice'], ['just', 'only']
];
