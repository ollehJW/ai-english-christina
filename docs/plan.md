# AI English - 디자인 개선 계획서

> 작성일: 2026-02-08

---

## 목차

1. [제목 디자인 변경](#1-제목-디자인-변경)
2. [추가 필기 폰트, 색상 변경](#2-추가-필기-폰트-색상-변경)
3. [별표 디자인 변경](#3-별표-디자인-변경)
4. [본문 밑줄/박스/형광펜 기능 추가](#4-본문-밑줄박스형광펜-기능-추가)
5. [오른쪽 영역 → Logic flow 타이핑 영역](#5-오른쪽-영역--logic-flow-타이핑-영역)
6. [부분 해석 → 유반의어 영역으로 변경](#6-부분-해석--유반의어-영역으로-변경)
7. [문법/유반의어 Supabase DB CRUD](#7-문법유반의어-supabase-db-crud)

---

## 1. 제목 디자인 변경

### 현재

- 배경색: `#899289` (단일 회색)
- 폰트: Pretendard (1줄), SeoulNamsanEB (2,3줄)
- 파일: `src/components/JSONRenderer.tsx` (1350~1428줄)

### 변경 후

| 줄  | 폰트                        | 크기              | 배경색                         |
| --- | --------------------------- | ----------------- | ------------------------------ |
| 1줄 | 가나초콜릿 (Ghanachocolate) | 한글맞춤기준 20pt | `#FFD700` (RGB: 255, 215, 000) |
| 2줄 | 가나초콜릿 (Ghanachocolate) | 한글맞춤기준 15pt | `#BDEA90` (RGB: 189, 234, 144) |
| 3줄 | 강원교육모두bold            | 한글맞춤기준 11pt | 없음 (투명)                    |

### 제약사항

- 현재 회색 박스 영역(770px)을 벗어나지 않을 것
- 크기는 비율만 참고

### 작업 항목

- [x] `src/styles/fonts.css`에 가나초콜릿, 강원교육새음 오늘의여름 `@font-face` 등록 ✅
- [x] `JSONRenderer.tsx` 제목 영역 → `TitleHeader.tsx` 컴포넌트로 분리 ✅

---

## 2. 추가 필기 폰트, 색상 변경

### 현재

- 문법 주석(grammar-point-label, grammar-label)이 시스템 기본 폰트 사용
- 파일: `src/components/JSONRenderer.tsx` (1600~1656줄)

### 변경 후

- 폰트: **강원교육새음 오늘의여름** (`/public/fonts/강원교육새음 오늘의여름.ttf`)

### 작업 항목

- [x] `grammar-point-label` inline style에 `fontFamily: "GangwonEdu"` 추가 ✅
- [x] `grammar-label` inline style에 `fontFamily: "GangwonEdu"` 추가 ✅
- [x] `translation-label` inline style에 `fontFamily: "GangwonEdu"` 추가 ✅

---

## 3. 별표 디자인 변경

### 현재

- 텍스트 `★` 사용 (1개만 가능)
- 파일: `src/components/JSONRenderer.tsx` (401~413줄 `handleAddImportant`)

### 변경 후

- `★` 텍스트 → `/public/star.png` 이미지로 교체
- 별표 **1개 / 2개** 가능하도록 토글 로직 변경

### 작업 항목

- [x] `handleAddImportant` 함수 수정: 클릭 시 ★없음 → ★1개 → ★★2개 → ★없음 토글 ✅
- [x] 렌더링에서 `★` prefix 감지 시 `<img src="/star.png">` 로 교체 ✅
- [x] 별표 개수에 따라 이미지 1~2개 표시 ✅

---

## 4. 본문 밑줄/박스/형광펜 기능 추가

### 현재

- 기능 없음 (단어 스타일링은 bold/italic/underline + 배경색만 존재)

### 변경 후

단어별 3가지 마크업 타입, 각각 3가지 색상 옵션 제공

#### 색상 테이블

| 마크업        | 필요색1                      | 필요색2                      | 필요색3                      |
| ------------- | ---------------------------- | ---------------------------- | ---------------------------- |
| **밑줄**      | `#F6B553` (RGB: 246,181,083) | `#56B1FF` (RGB: 086,177,255) | 핑크                         |
| **박스 겉선** | `#F63F3F` (RGB: 246,063,063) | `#ECAAC1` (RGB: 236,170,193) | `#9B9B9B` (RGB: 155,155,155) |
| **박스 안쪽** | `#FEEDED` (RGB: 254,237,237) | `#FDF6F9` (RGB: 253,246,249) | `#F5F5F5` (RGB: 245,245,245) |
| **형광펜**    | `#FFECB9` (RGB: 255,236,185) | `#FFE0A2` (RGB: 255,224,162) | `#E2FDCE` (RGB: 226,253,206) |

#### 스타일 요구사항

- 밑줄/박스/형광펜 모두 **양끝 둥글게 + 모서리 둥글게** 동일 굵기
- 첨부파일2 참고하여 동일한 굵기 및 끝 처리

### 작업 항목

- [x] `selectedWordStyles` state에 `markupType` + `markupColorIndex` 추가 ✅
- [x] 마크업 스타일을 inline style로 적용 (border-radius 둥글게 처리) ✅
- [x] 더블클릭 팝업(Color Picker)에 밑줄/박스/형광펜 × 3색상 선택 UI 추가 ✅
- [x] 프린트 시 마크업 스타일 유지 (inline style이므로 자동 유지) ✅

### 피드백 (수정 필요)

#### 피드백1: 형광펜 노란색 색상 수정

- 형광펜 필요색1이 다름 → `#FFECB9` → **`#FFFAB9`** (RGB: 255,250,185) 로 수정

#### 피드백2: 밑줄 여백 제거

- 밑줄이 글자 바로 밑에 오도록 (아래 여백 없이 딱 붙게)

#### 피드백3: 박스 여백 제거

- 박스 영역이 글자 바로 위/아래에 오도록 (여백 없이 딱 붙게)

#### 피드백4: 형광펜 여백 제거

- 형광펜 영역이 글자 바로 위/아래에 오도록 (여백 없이 딱 붙게)

#### 피드백5: 중복 적용 지원

- 현재: 하나의 단어에 마크업 1종만 적용 가능
- 변경: **밑줄 + 형광펜** 등 **복수 마크업 중복 적용** 가능하도록 수정
- 예시: "share"에 형광펜 + 밑줄 2개 동시 적용

#### 색상 테이블 (수정본)

| 마크업        | 필요색1                      | 필요색2                      | 필요색3                      |
| ------------- | ---------------------------- | ---------------------------- | ---------------------------- |
| **밑줄**      | `#F65353` (RGB: 246,083,083) | `#58B1FF` (RGB: 088,177,255) | `#FF87AB` (핑크)             |
| **박스 겉선** | `#F63F3F` (RGB: 246,063,063) | `#ECAAC1` (RGB: 236,170,193) | `#9B9B9B` (RGB: 155,155,155) |
| **박스 안쪽** | `#FEEDED` (RGB: 254,237,237) | `#FDF6F9` (RGB: 253,246,249) | `#F5F5F5` (RGB: 245,245,245) |
| **형광펜**    | `#FFFAB9` (RGB: 255,250,185) | `#FFE0A2` (RGB: 255,224,162) | `#E4FDD0` (RGB: 228,253,208) |

> 주의: 밑줄/박스/형광펜 모두 첨부파일2 참고하여 **동일한 굵기 및 끝 처리(양끝 둥글게 + 모서리 둥글게)** 적용

#### 피드백 작업 항목

- [ ] 밑줄 색상 변경: `#F6B553` → `#F65353`, `#56B1FF` → `#58B1FF`
- [ ] 형광펜 색1 변경: `#FFECB9` → `#FFFAB9`
- [ ] 형광펜 색3 변경: `#E2FDCE` → `#E4FDD0`
- [ ] 밑줄 여백 제거 (글자 바로 밑에 붙게)
- [ ] 박스 여백 제거 (글자 위/아래 딱 붙게)
- [ ] 형광펜 여백 제거 (글자 위/아래 딱 붙게)
- [ ] 중복 마크업 지원 (밑줄+형광펜 등 동시 적용)

---

## 5. 오른쪽 영역 → Logic flow 타이핑 영역

### 현재

- 유반의어 자동 렌더링 영역 (wordReferences 기반)
- 파일: `src/components/JSONRenderer.tsx` (1721~1796줄)

### 변경 후

| 요구사항  | 내용                                                                |
| --------- | ------------------------------------------------------------------- |
| 요구사항1 | 제목 "유반의어" → **"Logic flow"**                                  |
| 요구사항2 | 기존 자동 렌더링 → **단순 텍스트 입력(textarea)** 영역              |
| 요구사항3 | 폰트: **강원교육새음 오늘의여름**                                   |
| 요구사항4 | 글자색: **`#008000`** (RGB: 000,128,000 / dark green)               |
| 요구사항5 | **굵은 글씨(bold)** + **밑줄(underline, 색상 `#008000`)** 토글 기능 |

### 작업 항목

- [x] 제목 텍스트 "유반의어" → "Logic flow" 변경 ✅
- [x] 기존 유반의어 렌더링 코드 → textarea로 교체 ✅
- [x] 폰트: GangwonEdu, 글자색 `#008000` 적용 ✅
- [x] bold/underline 토글 버튼 추가 ✅
- [x] textarea 내용 localStorage/state + JSON 파일 저장/로드 ✅

---

## 6. 부분 해석 → 유반의어 영역으로 변경

### 현재

- 문법 주석(grammar-point-label)이 단어 위에 텍스트로 표시
- 예: `수일치 "거의"`, `강조부사 "그 자체"`

### 변경 후

| 요구사항  | 내용                                         |
| --------- | -------------------------------------------- |
| 요구사항1 | 유의어: `= 단어, 단어, 단어` 형식 (= 접두사) |
|           | 반의어: `↔ 단어, 단어, 단어` 형식 (↔ 접두사) |
| 요구사항2 | 폰트: **강원교육새음 오늘의여름**            |

### 영역 이동 관계 (5번 ↔ 6번)

| 영역                    | 현재                      | 변경 후                                    |
| ----------------------- | ------------------------- | ------------------------------------------ |
| **오른쪽 패널** (159px) | 유반의어 자동 렌더링      | **5번**: "Logic flow" 단순 타이핑          |
| **본문 단어 위 라벨**   | 문법 주석 (grammar-point) | **6번**: 유반의어 표시 (`= ...` / `↔ ...`) |

### 작업 항목

- [x] `wordReferences` 데이터를 단어 아래 라벨 영역에 표시 ✅
- [x] 유의어: `= word1, word2` / 반의어: `↔ word1, word2` 포맷 ✅
- [x] 폰트: GangwonEdu 적용 ✅

---

## 7. 문법/유반의어 Supabase DB CRUD

### 현재

- 문법 리스트: `src/constants/grammarFormulas.ts`에 하드코딩 (약 18KB)
- 유반의어: 런타임에만 존재 (localStorage 저장)

### 변경 후

Supabase DB와 연동하여 영구 저장 + CRUD 기능 제공

### 7-A. Supabase 설정

```
@supabase/supabase-js 설치
.env.local → NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
src/lib/supabase.ts → createClient
```

### 7-B. 테이블 설계

```sql
-- grammar_formulas 테이블
CREATE TABLE grammar_formulas (
  id SERIAL PRIMARY KEY,
  formula TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- vocabulary 테이블
CREATE TABLE vocabulary (
  id SERIAL PRIMARY KEY,
  word TEXT NOT NULL,
  type TEXT NOT NULL, -- 'synonym' | 'antonym'
  related_words TEXT[] NOT NULL,
  meaning TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 7-C. Grammar 창 요구사항

| 요구사항  | 내용                                                          |
| --------- | ------------------------------------------------------------- |
| 요구사항1 | "문법 직접 입력" → "추가" 버튼 클릭 시 **DB에 자동 업데이트** |
| 요구사항2 | 각 DB열에 **수정 버튼, 삭제 버튼** 추가 (빨간색)              |

### 7-D. Vocabulary 창 요구사항

| 요구사항  | 내용                                                         |
| --------- | ------------------------------------------------------------ |
| 요구사항1 | 유의어/반의어 입력창 "추가" 버튼 → **DB 자동 업데이트**      |
| 요구사항2 | 검색된 유의어/반의어를 **쉼표(,) 단위로 개별 항목**으로 표시 |
| 요구사항3 | 각 DB열에 **수정, 삭제 버튼** 추가 (빨간색)                  |

### 세부 실행 계획

#### Phase 1: 인프라 (Supabase 연결)

- [ ] `@supabase/supabase-js` 패키지 설치
- [ ] `.env.local` 환경변수 설정 (사용자가 직접 입력)
  ```
  NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
  ```
- [ ] `src/lib/supabase.ts` 클라이언트 생성
- [ ] Supabase 대시보드에서 테이블 생성 (SQL 제공)

#### Phase 2: Grammar CRUD

현재: `src/constants/grammarFormulas.ts` 하드코딩 (455줄, ~450개 항목)
변경: Supabase `grammar_formulas` 테이블에서 로드 + CRUD

**신규 파일**: `src/hooks/useGrammarFormulas.ts`

- [ ] Supabase에서 grammar 목록 `SELECT` → state로 관리
- [ ] `addFormula(formula)` → `INSERT` + state 갱신
- [ ] `updateFormula(id, formula)` → `UPDATE` + state 갱신
- [ ] `deleteFormula(id)` → `DELETE` + state 갱신
- [ ] 로드 실패 시 fallback: 기존 하드코딩 상수 사용

**JSONRenderer.tsx 수정**:

- [ ] `import { grammarFormulas }` → `useGrammarFormulas()` 훅 사용
- [ ] 문법 드롭다운 리스트에서 각 항목 옆에 수정/삭제 버튼 (빨간색) 추가
- [ ] "문법 직접 입력" → "추가" 버튼 클릭 시 DB INSERT 연동
- [ ] 초기 마이그레이션: 기존 하드코딩 데이터를 Supabase에 bulk INSERT하는 스크립트

#### Phase 3: Vocabulary CRUD

현재: `src/data/data1.xlsx` (유의어), `src/data/data2.xlsx` (반의어) → API route에서 XLSX 읽기
변경: Supabase `vocabulary` 테이블에서 검색 + CRUD

**신규 파일**: `src/hooks/useVocabularyDB.ts`

- [ ] `searchVocabulary(query)` → Supabase `SELECT ... ILIKE`
- [ ] `searchAntonyms(query)` → Supabase `SELECT ... type='antonym'`
- [ ] `addVocabulary(word, type, relatedWords)` → `INSERT`
- [ ] `updateVocabulary(id, ...)` → `UPDATE`
- [ ] `deleteVocabulary(id)` → `DELETE`

**API route 수정 또는 교체**:

- [ ] `src/app/api/vocabulary/route.ts` → Supabase 쿼리로 교체 (XLSX 의존 제거)
- [ ] `src/app/api/antonym/route.ts` → Supabase 쿼리로 교체 (XLSX 의존 제거)
- [ ] 또는 API route 제거하고 클라이언트에서 직접 Supabase 호출

**JSONRenderer.tsx 수정**:

- [ ] 컨텍스트메뉴 유의어/반의어 목록: 쉼표 단위로 개별 항목 분리 렌더링
- [ ] 각 항목 옆에 수정/삭제 버튼 (빨간색) 추가
- [ ] "추가" 버튼 클릭 시 DB INSERT 연동

**초기 마이그레이션**:

- [ ] `data1.xlsx` (유의어) → Supabase bulk INSERT 스크립트
- [ ] `data2.xlsx` (반의어) → Supabase bulk INSERT 스크립트

#### Phase 4: 통합 테스트

- [ ] Grammar 추가/수정/삭제 동작 확인
- [ ] Vocabulary 검색/추가/수정/삭제 동작 확인
- [ ] 오프라인 fallback (Supabase 연결 실패 시) 확인
- [ ] 기존 기능 회귀 테스트

---

## 구현 순서 (권장)

```
1. 폰트 등록 (1-1) ← 다른 항목들의 공통 의존성
2. 제목 디자인 (1-2)
3. 필기 폰트 변경 (2)
4. 별표 디자인 (3)
5. 밑줄/박스/형광펜 (4)
6. Logic flow 영역 (5)
7. 유반의어 영역 이동 (6)
8. Supabase DB CRUD (7) ← 독립적으로 병렬 진행 가능
9. 전체 테스트 (8)
```

---

## 관련 파일 목록

| 파일                                       | 역할                 | 수정 예정  |
| ------------------------------------------ | -------------------- | ---------- |
| `src/components/JSONRenderer.tsx`          | 메인 렌더러 (1803줄) | 1~7번 전체 |
| `src/styles/fonts.css`                     | 폰트 등록            | 1번        |
| `src/styles/JSONRenderer.css`              | 컴포넌트 CSS         | 4번        |
| `src/styles/print.css`                     | 인쇄 CSS             | 4번        |
| `src/constants/grammarFormulas.ts`         | 문법 상수            | 7번        |
| `src/lib/supabase.ts`                      | Supabase 클라이언트  | 7번 (신규) |
| `public/fonts/Ghanachocolate.ttf`          | 가나초콜릿 폰트      | 이미 존재  |
| `public/fonts/강원교육새음 오늘의여름.ttf` | 강원교육새음 폰트    | 이미 존재  |
| `public/star.png`                          | 별표 이미지          | 이미 존재  |
