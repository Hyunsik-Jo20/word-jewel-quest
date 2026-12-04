// 듣고 쓰기 — 그림이 있는 단어 목록 (그림 파일: memory/images/영어단어.png, Canva·ChatGPT로 만든 같은 화풍 그림)
// - 기본 게임 단어 150개(3·4학년 70개 + 5·6학년 80개) + 교육과정 권장 단어 204개(계획 배정 기준, 학기 배정은 원본 관리자가 바꿀 수 있음) = 354개. 스피드 퀴즈·카드 뒤집기도 이 목록(공통 단어 한 겹 hasImage)을 함께 쓴다.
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
  // 4-2 (15개 — shirt·shoes·hat·coat는 Canva, 나머지 11개는 ChatGPT로 같은 화풍)
  'shirt', 'shoes', 'hat', 'coat', 'socks', 'pants', 'pizza', 'rice', 'egg', 'carrot',
  'tomato', 'bus', 'car', 'train', 'boat',
  // 5-1 (20개 — ChatGPT로 같은 화풍, 2026-12-04)
  'doctor', 'nurse', 'farmer', 'pilot', 'singer', 'dancer', 'artist', 'police', 'scientist', 'violin',
  'math', 'science', 'music', 'art', 'lunch', 'homework', 'piano', 'guitar', 'baseball', 'tennis',
  // 5-2 (20개 — ChatGPT로 같은 화풍, 2026-12-04)
  'hospital', 'library', 'restaurant', 'bank', 'church', 'city', 'store', 'town', 'zoo', 'market',
  'left', 'right', 'road', 'street', 'bridge', 'map', 'subway', 'taxi', 'airplane', 'walk',
  // 6-1 (20개 — ChatGPT로 같은 화풍, 2026-12-04)
  'sunny', 'rainy', 'snowy', 'cloudy', 'windy', 'hot', 'cold', 'spring', 'summer', 'fall',
  'winter', 'umbrella', 'sick', 'head', 'nose', 'tooth', 'ear', 'eye', 'exercise', 'water',
  // 6-2 (20개 — ChatGPT로 같은 화풍, 2026-12-04)
  'trip', 'beach', 'mountain', 'sea', 'camping', 'ticket', 'movie', 'festival', 'camera', 'present',
  'big', 'small', 'tall', 'long', 'fast', 'slow', 'heavy', 'light', 'old', 'young',
  // 계획 3-1 (24개 — 교육과정 권장 단어, ChatGPT 같은 화풍, 2026-12-04)
  'bell', 'board', 'boy', 'girl', 'card', 'circle', 'crayon', 'notebook', 'paper', 'pen',
  'scissors', 'tape', 'school', 'restroom', 'happy', 'sad', 'friend', 'morning', 'listen', 'quiet',
  'up', 'down', 'good', 'bad',
  // 계획 3-2 (39개 — 교육과정 권장 단어, ChatGPT 같은 화풍, 2026-12-04)
  'baby', 'family', 'grandfather', 'king', 'queen', 'prince', 'album', 'bath', 'bottle', 'box',
  'butter', 'candy', 'cheese', 'chocolate', 'cookie', 'cup', 'glass', 'curtain', 'doll', 'fork',
  'knife', 'spoon', 'jam', 'juice', 'key', 'radio', 'robot', 'salt', 'sugar', 'telephone',
  'television', 'watch', 'wall', 'wedding', 'party', 'picture', 'breakfast', 'dinner', 'night',
  // 계획 4-1 (47개 — 교육과정 권장 단어, ChatGPT 같은 화풍, 2026-12-04)
  'badminton', 'basket', 'basketball', 'bat', 'bear', 'bee', 'chicken', 'cow', 'drum', 'earth',
  'elephant', 'field', 'forest', 'fox', 'garden', 'grass', 'hill', 'hike', 'horse', 'ice',
  'lake', 'lion', 'monkey', 'moon', 'mouse', 'pick', 'pig', 'puppy', 'race', 'track',
  'river', 'rock', 'rose', 'sand', 'skate', 'ski', 'smell', 'space', 'star', 'tail',
  'tiger', 'win', 'wood', 'kick', 'catch', 'soccer', 'grow',
  // 계획 4-2 (35개 — 교육과정 권장 단어, ChatGPT 같은 화풍, 2026-12-04)
  'belt', 'button', 'cap', 'coffee', 'cut', 'doughnut', 'dress', 'drive', 'grape', 'gum',
  'hamburger', 'helmet', 'money', 'orange', 'potato', 'ribbon', 'ring', 'salad', 'sandwich', 'skirt',
  'soup', 'spaghetti', 'steak', 'truck', 'watermelon', 'color', 'red', 'yellow', 'blue', 'green',
  'pink', 'brown', 'black', 'white', 'gray',
  // 계획 5-1 (15개 — 교육과정 권장 단어, ChatGPT 같은 화풍, 2026-12-04)
  'farm', 'gold', 'medal', 'hero', 'marathon', 'note', 'paint', 'print', 'evening', 'college',
  'build', 'fix', 'point', 'type', 'dream',
  // 계획 5-2 (15개 — 교육과정 권장 단어, ChatGPT 같은 화풍, 2026-12-04)
  'apartment', 'call', 'carry', 'cross', 'letter', 'mail', 'newspaper', 'office', 'people', 'push',
  'stop', 'wait', 'find', 'line', 'top',
  // 계획 6-1 (25개 — 교육과정 권장 단어, ChatGPT 같은 화풍, 2026-12-04)
  'arm', 'back', 'bone', 'cry', 'face', 'fan', 'finger', 'fire', 'foot', 'hair',
  'hand', 'heart', 'leg', 'lip', 'mouth', 'neck', 'touch', 'strong', 'mad', 'afraid',
  'shy', 'weight', 'season', 'break', 'lazy',
  // 계획 6-2 (4개 — 교육과정 권장 단어, ChatGPT 같은 화풍, 2026-12-04)
  'laser', 'drop', 'idea', 'congratulate'
];
