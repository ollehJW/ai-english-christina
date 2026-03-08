# 유/반의어 XLSX 파일 CRUD — Vercel(Serverless) 가능성 분석

> 작성일: 2026-03-04  
> 참고: Vercel 공식 문서, GitHub 커뮤니티 이슈 조사 기반

---

## 핵심 결론 먼저

> **Vercel에서 XLSX 파일을 직접 수정하는 것은 불가능하다.**  
> 단, "XLSX 파일을 외부 스토리지에 두고 읽고 덮어쓰는" 방식으로 우회할 수 있다.

---

## 1. Vercel Serverless 파일시스템의 제약

### 1-1. 런타임 파일시스템은 읽기 전용

Vercel 공식 문서 및 커뮤니티 확인 사항:

- 배포된 함수의 파일시스템은 **빌드 타임에 번들링된 스냅샷**이다
- 런타임에서 `fs.writeFile()` 등으로 파일을 쓰려 하면 **`EROFS: read-only file system`** 에러 발생
- `/tmp` 디렉토리만 쓰기 가능하지만, **invocation 간 초기화됨** (요청 처리 후 사라짐)

```
현재 코드 (읽기) → ✅ 작동함
fs.readFileSync(path.join(process.cwd(), 'src/data/data1.xlsx'))

현재 코드에 쓰기 추가 → ❌ 불가
fs.writeFileSync(path.join(process.cwd(), 'src/data/data1.xlsx'), newBuffer)
// → EROFS: read-only file system
```

### 1-2. 현재 읽기는 왜 작동하나

빌드 시 Vercel의 **Node File Trace**가 `fs` 사용을 정적 분석해서 `data1.xlsx`, `data2.xlsx`를 함수 번들에 포함시킴. 런타임에는 이 번들에서 읽기만 가능.

---

## 2. 우회 전략 3가지

### 전략 A: Vercel Blob에 XLSX 저장 (가장 현실적)

```
[읽기]  GET /api/vocabulary
         → Vercel Blob에서 data1.xlsx 다운로드
         → XLSX 파싱 → 검색 → 결과 반환

[쓰기]  POST /api/vocabulary
         → Vercel Blob에서 data1.xlsx 다운로드
         → 메모리에서 행 추가/수정
         → 수정된 XLSX → Vercel Blob에 덮어쓰기 업로드
```

**Vercel Blob이란?**  
Vercel이 제공하는 객체 스토리지 서비스 (AWS S3와 유사).  
패키지: `@vercel/blob`

```ts
import { put, get } from "@vercel/blob";

// 쓰기
await put("data/data1.xlsx", xlsxBuffer, { access: "public" });

// 읽기 (URL로 fetch)
const res = await fetch(blobUrl);
const buffer = await res.arrayBuffer();
```

| 항목           | 내용                                                               |
| -------------- | ------------------------------------------------------------------ |
| 무료 티어      | 1GB 스토리지, 1GB 전송/월                                          |
| 읽기 속도      | CDN 캐싱 가능 (빠름)                                               |
| 쓰기 속도      | 업로드 시 100~300ms 추가 지연                                      |
| 동시성 위험    | ⚠️ 동시 쓰기 시 race condition 발생 가능 (소규모 사용엔 무시 가능) |
| XLSX 형식 유지 | ✅                                                                 |

---

### 전략 B: XLSX → JSON 변환 후 Vercel Blob 저장

XLSX 포맷을 버리고, JSON 배열로 변환하여 Blob에 저장.

```ts
// 데이터 구조
// data1.json
[
  { words: ["abandon", "forsake"], meaning_ko: "버리다" },
  { words: ["brave", "bold"], meaning_ko: "용감한" },
][
  // data2.json
  ({ headword: "love", antonyms: ["hate"], meaning_ko: "사랑하다" },
  { headword: "brave", antonyms: ["cowardly"], meaning_ko: "용감한" })
];
```

```
[읽기]  GET /api/vocabulary
         → Blob에서 data1.json fetch
         → JSON.parse → 검색 → 결과 반환

[쓰기]  POST /api/vocabulary
         → Blob에서 data1.json fetch + parse
         → 배열에 항목 추가
         → JSON.stringify → Blob 덮어쓰기
```

| 항목         | 내용                                                |
| ------------ | --------------------------------------------------- |
| 장점         | XLSX 패키지 불필요, 코드 간단, 빠름                 |
| 단점         | 엑셀 파일로 관리 불가 (Excel 편집 필요 시 번거로움) |
| 마이그레이션 | 1회 XLSX → JSON 변환 스크립트 필요                  |

---

### 전략 C: GitHub API를 스토리지로 사용

XLSX 파일을 GitHub 저장소에 그대로 유지하고, **GitHub Contents API**로 파일을 읽고 커밋.

```
[읽기]  현재와 동일 (빌드 번들 파일 사용) ← 빠름

[쓰기]  POST /api/vocabulary
         → GitHub API로 현재 data1.xlsx SHA 조회
         → XLSX 파싱 → 행 추가 → 새 버전 XLSX 생성
         → GitHub API PUT /contents/src/data/data1.xlsx (커밋)
         → Vercel 자동 재배포 트리거 (~1~2분 후 반영)
```

| 항목        | 내용                                                |
| ----------- | --------------------------------------------------- |
| 장점        | 별도 스토리지 불필요, 변경 이력 자동 기록 (git log) |
| 단점        | 쓰기 후 반영까지 **재배포 시간 1~2분 소요**         |
| 적합한 경우 | 단어 추가가 매우 드물고 즉시 반영 불필요한 경우     |
| 필요        | GitHub Personal Access Token (환경변수 저장)        |

---

## 3. 전략 비교표

| 항목            | A. Vercel Blob + XLSX | B. Vercel Blob + JSON | C. GitHub API    |
| --------------- | --------------------- | --------------------- | ---------------- |
| 읽기 속도       | 보통 (Blob fetch)     | 빠름 (Blob + CDN)     | 빠름 (번들)      |
| 쓰기 즉시 반영  | ✅                    | ✅                    | ❌ (재배포 필요) |
| 엑셀 형식 유지  | ✅                    | ❌                    | ✅               |
| 코드 복잡도     | 중간                  | 낮음                  | 높음             |
| 추가 비용       | Blob 무료 티어 내     | Blob 무료 티어 내     | 없음             |
| Supabase 불필요 | ✅                    | ✅                    | ✅               |
| 마이그레이션 양 | 적음                  | 중간 (JSON 변환)      | 적음             |

---

## 4. 권장 방향

### 상황별 추천

| 상황                                         | 추천                            |
| -------------------------------------------- | ------------------------------- |
| 엑셀 형식 유지가 중요하고, 빠른 반영 필요    | **전략 A** (Vercel Blob + XLSX) |
| 엑셀 형식 불필요, 심플하게                   | **전략 B** (Vercel Blob + JSON) |
| 쓰기 빈도가 매우 낮음 (월 1~2회)             | **전략 C** (GitHub API)         |
| 검색 성능이 중요하거나 데이터가 수만 건 이상 | **Supabase** (별도 기획서 참고) |

### 현재 프로젝트 맥락에서의 추천

현재 데이터 규모(수백~수천 행)와 사용 패턴(단어 검색 + 가끔 추가)을 고려하면:

> **전략 B (Vercel Blob + JSON)** 가 가장 현실적
>
> - 엑셀 파일을 JSON으로 1회 변환
> - 코드가 단순해지고 `xlsx` 패키지 의존성 제거 가능
> - 읽기: Blob URL → `fetch` → `JSON.parse` (한 줄)
> - 쓰기: 배열 push → `JSON.stringify` → `put()`

단, **엑셀 파일로 직접 내보내기(다운로드)** 기능이 필요하다면 **전략 A** 선택.

---

## 5. 전략 B 구현 개요 (참고)

### 5-1. 마이그레이션 (1회)

```ts
// scripts/convert-xlsx-to-json.ts
import * as XLSX from "xlsx";
import fs from "fs";

const wb1 = XLSX.readFile("src/data/data1.xlsx");
const rows1: any[] = XLSX.utils.sheet_to_json(wb1.Sheets[wb1.SheetNames[0]]);
const synonyms = rows1
  .filter((r) => r.영단어)
  .map((r) => ({
    words: r.영단어.split(",").map((w: string) => w.trim().toLowerCase()),
    meaning_ko: r.한글뜻 || "",
  }));
fs.writeFileSync("src/data/synonyms.json", JSON.stringify(synonyms, null, 2));

const wb2 = XLSX.readFile("src/data/data2.xlsx");
const rows2: any[] = XLSX.utils.sheet_to_json(wb2.Sheets[wb2.SheetNames[0]]);
const antonyms = rows2
  .filter((r) => r.표제어 && r.반의어)
  .map((r) => ({
    headword: r.표제어.trim().toLowerCase(),
    antonyms: r.반의어.split(",").map((w: string) => w.trim().toLowerCase()),
    meaning_ko: r.한글뜻 || "",
  }));
fs.writeFileSync("src/data/antonyms.json", JSON.stringify(antonyms, null, 2));
```

### 5-2. 초기 Blob 업로드 (1회)

```ts
// scripts/upload-to-blob.ts
import { put } from "@vercel/blob";
import fs from "fs";

await put(
  "vocabulary/synonyms.json",
  fs.readFileSync("src/data/synonyms.json"),
  {
    access: "public",
    contentType: "application/json",
  },
);
await put(
  "vocabulary/antonyms.json",
  fs.readFileSync("src/data/antonyms.json"),
  {
    access: "public",
    contentType: "application/json",
  },
);
```

### 5-3. API 읽기 (`/api/vocabulary`)

```ts
// 환경변수 BLOB_SYNONYMS_URL 에 Blob URL 저장
const res = await fetch(process.env.BLOB_SYNONYMS_URL!);
const synonyms = await res.json();
const results = synonyms.filter((entry: any) =>
  entry.words.some((w: string) => w.includes(query.toLowerCase())),
);
return NextResponse.json(results);
```

### 5-4. API 쓰기 (`POST /api/vocabulary`)

```ts
import { put } from "@vercel/blob";

// 1. 현재 데이터 읽기
const res = await fetch(process.env.BLOB_SYNONYMS_URL!);
const synonyms = await res.json();

// 2. 새 항목 추가
synonyms.push({ words: newWords, meaning_ko: newMeaning });

// 3. Blob 덮어쓰기
await put("vocabulary/synonyms.json", JSON.stringify(synonyms), {
  access: "public",
  contentType: "application/json",
  allowOverwrite: true,
});

// 4. 환경변수 URL은 동일하므로 CDN 캐시 무효화 필요 시 cache-control 설정
```

---

## 6. 최종 판단 요약

- Vercel Serverless에서 **프로젝트 내 XLSX 파일 직접 수정은 구조적으로 불가**
- **Vercel Blob을 스토리지로 활용**하면 별도 DB(Supabase 등) 없이 CRUD 구현 가능
- JSON 방식이 가장 심플하고 유지보수 용이
- 데이터 규모가 커지거나 다중 사용자 동시 편집이 필요해지면 그때 Supabase로 전환 고려
