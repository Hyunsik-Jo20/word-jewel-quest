# 33. Review 지침 — 7단계: 카드 뒤집기 소리 카드

> 단계: Review (7단계). Build와 다른 에이전트가 한다.
> 근거: `spec.md` 17.11과 **17.11-1(새 규칙, 앞섬)**, `instructions/32-build-sound-card.md`, `instructions/34-fix-sound-card.md`
> 담당: Review 서브에이전트 (opus, 추론 강도 엑스트라)

## 1. 대상

main 위의 커밋 안 된 변경: `memory/index.html`, `memory/README.md`, `memory/images/그림_넣는_방법.txt`, `memory/words.js`(머리 주석만). `spec.md` 17.11-1과 `instructions/`는 대상 아님.

## 2. 검증 목록

1. **범위**: 바뀐 파일이 위 2개뿐인지. 기록(`sendRecord`) 값이 HEAD와 같은지.
2. **그림 있음 판단**: `FunEngWords.hasImage` 하나로, 그림 없는 단어로 이미지 요청 0, 한 겹이 없을 때 예전 동작.
3. **소리 카드 수(17.11-1)**: 그 판의 그림 없는 단어 전부 + 그림 있는 단어 레벨 4는 2개, 5는 3개(`PIC_SOUND`). 실제 그림 목록(그림 없는 단어 3-1 read·write·draw, 3-2 sit·open, 4-2 cook·wash·wear·buy·make — 직접 확인)과 그림 0장·전부인 경우. 단어 고르기가 HEAD처럼 무작위인지, 음성 없음·끄기면 판 구성이 HEAD와 같은지.
4. **소리 재생**: 뒤집기·다시 누르기·짝 맞춘 뒤·시간 끝 공개 때 말하고, 미리 보기 중엔 안 말함. 빈 음성 깨우기가 사용자 동작 안(첫 await 전)에 있는지. 같은 단어 이중 재생 없음.
5. **음성 없음**: `speechSynthesis` 없음, 영어 음성 0개, 늦게 오는 음성 → 이모지, 시작 막힘 없음, 경쟁 상태(`startSeq`).
6. **켜기/끄기·이어폰 안내**: 저장, 학생별 하루 한 번, localStorage 실패에도 동작.
7. **모양·접근성**: Clay 파스텔, 아이콘 크기, 360·430·768·1024px, 색만으로 구별 안 함, aria 이름(Build 판단: 덮였을 때 '분홍 그림 카드', 열렸을 때 '소리 카드') 타당성.
8. **Build 판단** 의견: 짝 구성(영어+뜻+소리 3장), START 단추가 없어 startGame 클릭마다 빈 음성 깨우기, 열린 소리 카드 다시 누르면 다시 듣기(내려놓지 않음), 이어폰 안내를 게임 창 제목줄에 겹침, 켜기/끄기를 학기 선택 화면에, 덮였을 때 aria '분홍 그림 카드'.
9. **회귀**: 그림 있는 학기(4-1, 5·6학년)는 HEAD와 같은지, 8학기 × 1~5단계 JS 오류 0.
10. **문서**: `memory/README.md`(레벨 표가 `LEVELS`와 같은지 포함), `그림_넣는_방법.txt`, `memory/words.js` 머리 주석이 정확한지.
11. **안전**: 실제 기록 서버 요청 0, 비밀값 없음.

Playwright: `NODE_PATH=/opt/node22/lib/node_modules`. 음성은 가짜 `speechSynthesis`로 기록. Build 스크립트(`/tmp/claude-0/-home-user/b1c67476-4585-5e79-a0d1-0a45a1d84d20/scratchpad/sound/`)는 참고만 하고 직접 확인한다. 임시 파일은 `.../scratchpad/review7/`.

## 3. 범위와 금지

- 수정 가능: `review.md`(끝에 "7단계(소리 카드) Review" 절)만. 코드 수정·커밋·푸시 금지.

## 4. 보고

- 항목별 통과/문제 표, 문제마다 파일:줄·재현·고칠 방법·심각도(꼭 고침/권장/참고). 한국어 개조식, 짧게.
