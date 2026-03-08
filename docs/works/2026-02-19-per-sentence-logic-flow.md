# Logic Flow 문장별 분리

**작업일**: 2026-02-19  
**상태**: 완료

---

## 배경

기존에는 Logic Flow가 오른쪽에 **하나만** 존재하여, 모든 문장에 대해 하나의 textarea를 공유했다.  
문장마다 개별적인 Logic Flow를 기록할 수 있도록 변경이 필요했다.

## 변경 사항

### 1. `LogicFlow` 컴포넌트 추출 (`src/components/LogicFlow.tsx`)

- 기존 `JSONRenderer.tsx` 안에 인라인으로 작성되어 있던 Logic Flow UI를 독립된 컴포넌트로 분리
- Props: `data` (`LogicFlowData`), `onChange`, `sentenceIndex`
- `LogicFlowData` 인터페이스: `{ text: string; bold: boolean; underline: boolean }`
- Bold/Underline 토글 버튼 + textarea 포함

### 2. 상태 변경 (`JSONRenderer.tsx`)

**Before:**

```ts
const [logicFlowText, setLogicFlowText] = useState("");
const [logicFlowBold, setLogicFlowBold] = useState(false);
const [logicFlowUnderline, setLogicFlowUnderline] = useState(false);
```

**After:**

```ts
const [logicFlows, setLogicFlows] = useState<{
  [sentenceIndex: number]: LogicFlowData;
}>({});
```

### 3. UI 변경

- 기존 오른쪽 단일 Logic Flow 영역 **제거**
- 각 영어 문장 옆에 `<LogicFlow>` 컴포넌트를 **개별 배치** (flex row)

### 4. 저장/불러오기 호환

- 저장: `logicFlows` 객체로 저장
- 불러오기: `logicFlows` 키가 있으면 그대로 사용, 기존 `logicFlowText` 형식이면 `{ 0: { text, bold, underline } }`로 마이그레이션
- localStorage와 파일 저장/불러오기 모두 적용

## 변경 파일

| 파일                              | 내용                                   |
| --------------------------------- | -------------------------------------- |
| `src/components/LogicFlow.tsx`    | 새로 생성 (독립 컴포넌트)              |
| `src/components/JSONRenderer.tsx` | 상태 변경, UI 변경, 저장/불러오기 수정 |
