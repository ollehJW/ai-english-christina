# 드래그로 형광펜/밑줄/박스 범위 지정 기능

**작업일**: 2026-02-19  
**상태**: 완료

---

## 배경

기존에는 단어에 형광펜, 밑줄, 박스 등의 마크업을 적용하려면 **더블클릭으로 한 단어씩** 스타일을 지정해야 했다.  
여러 단어에 걸친 형광펜을 칠 때 하나하나 더블클릭하는 방식은 시간이 너무 많이 소요되는 문제가 있었다.

## 해결 방법

**드래그 선택 방식** 도입:

1. 첫 번째 단어에서 **마우스를 누른 채(mouseDown)** 드래그 시작
2. 다른 단어 위로 마우스를 이동하면 **범위가 자동으로 확장**(mouseEnter)
3. 마우스를 놓으면(mouseUp) **선택 완료**, 2개 이상 단어가 선택된 경우 자동으로 **컬러피커가 표시**됨
4. 컬러피커에서 형광펜/밑줄/박스/Bold/Italic 등 **클릭 한 번으로 선택된 모든 단어에 일괄 적용**

> 기존 더블클릭 → 단일 단어 스타일 편집 기능은 그대로 유지됨.

## 변경 파일

### `src/components/JSONRenderer.tsx`

- **상태 추가**
  - `selectedWordKeys: string[]` — 다중 선택된 단어 키 배열
  - `isDraggingSelection: boolean` — 드래그 선택 진행 중 여부
  - `dragStartKeyRef: Ref<string | null>` — 드래그 시작 단어 키

- **함수 추가**
  - `getWordKeysInRange(keyA, keyB)` — 같은 문장 내 두 단어 사이의 모든 키를 반환
  - `handleWordMouseDown(key, e)` — 드래그 시작
  - `handleWordMouseEnter(key)` — 드래그 중 범위 확장
  - `handleWordMouseUp(key, e)` — 드래그 완료, 2개 이상 선택 시 피커 표시

- **컬러피커 수정**
  - 모든 스타일 버튼(Bold, Italic, Underline, Background Color, 밑줄, 박스, 형광펜)이 `selectedWordKeys` 전체에 일괄 적용되도록 변경
  - 선택된 단어 수 표시 (`N개 단어 선택됨`)

- **전역 mouseUp 리스너**
  - 단어 바깥에서 마우스를 놓아도 드래그 상태가 정상 종료되도록 처리

### `src/styles/JSONRenderer.css`

- `.word-text` — `user-select: none`, `cursor: default` 추가 (드래그 시 브라우저 텍스트 선택 방지)
- `.word-text[data-selected="true"]` — 선택된 단어에 파란색 아웃라인 표시
- `@media print` — 인쇄 시 선택 아웃라인 숨김

## 사용법 요약

| 동작                         | 결과                                |
| ---------------------------- | ----------------------------------- |
| 단어 **더블클릭**            | 단일 단어 스타일 편집 (기존과 동일) |
| 단어 위에서 **드래그**       | 여러 단어 범위 선택 → 컬러피커 표시 |
| 컬러피커에서 **스타일 클릭** | 선택된 모든 단어에 일괄 적용        |
