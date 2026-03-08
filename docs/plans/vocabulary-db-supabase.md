# 유/반의어 Supabase DB화 기획서

> 작성일: 2026-03-04

---

## 목차

1. [현재 상태 분석](#1-현재-상태-분석)
2. [목표](#2-목표)
3. [DB 스키마 설계](#3-db-스키마-설계)
4. [마이그레이션 계획](#4-마이그레이션-계획)
5. [API 변경 계획](#5-api-변경-계획)
6. [클라이언트 변경 계획](#6-클라이언트-변경-계획)
7. [작업 순서](#7-작업-순서)
8. [향후 확장 고려사항](#8-향후-확장-고려사항)

---

## 1. 현재 상태 분석

### 데이터 소스

| 구분   | 파일                  | 컬럼 구조                                     |
| ------ | --------------------- | --------------------------------------------- |
| 유의어 | `src/data/data1.xlsx` | `영단어` (쉼표 구분 복수 단어), `한글뜻`      |
| 반의어 | `src/data/data2.xlsx` | `표제어`, `반의어` (쉼표 구분 복수), `한글뜻` |

### 현재 API

| 경로                         | 방식           | 동작                                                 |
| ---------------------------- | -------------- | ---------------------------------------------------- |
| `GET /api/vocabulary?query=` | XLSX 파일 읽기 | `영단어` 컬럼에서 query 포함 여부로 유의어 그룹 반환 |
| `GET /api/antonym?query=`    | XLSX 파일 읽기 | `표제어` 완전 일치로 반의어 배열 반환                |

### 문제점

- **매 요청마다 XLSX 파일 전체 읽기** → 성능 비효율
- **서버 파일시스템 의존** → 배포 환경(Vercel 등)에서 파일 접근 불가
- **데이터 추가/수정 불가** → 엑셀 파일 직접 수정 후 재배포 필요
- **검색 기능 제한** → 부분 일치만 가능, 인덱싱 없음

---

## 2. 목표

- XLSX 파일 → **Supabase PostgreSQL DB**로 데이터 이전
- API 라우트를 Supabase 클라이언트 기반으로 교체
- 향후 단어 데이터 **CRUD (추가/수정/삭제)** 가능한 구조 확보
- 검색 성능 향상 (DB 인덱스 활용)

---

## 3. DB 스키마 설계

### 3-1. `synonym_groups` 테이블 (유의어)

현재 `data1.xlsx`의 한 행 = 하나의 유의어 그룹 (같은 의미의 단어 묶음)

```sql
create table synonym_groups (
  id          uuid primary key default gen_random_uuid(),
  words       text[] not null,        -- 예: ['abandon', 'forsake', 'desert']
  meaning_ko  text,                   -- 예: '버리다, 포기하다'
  created_at  timestamptz default now()
);

-- 검색용 GIN 인덱스 (배열 포함 검색)
create index idx_synonym_groups_words on synonym_groups using gin (words);
```

**예시 데이터:**

| id   | words                        | meaning_ko       |
| ---- | ---------------------------- | ---------------- |
| uuid | `{abandon, forsake, desert}` | 버리다, 포기하다 |
| uuid | `{brave, courageous, bold}`  | 용감한           |

---

### 3-2. `antonym_pairs` 테이블 (반의어)

현재 `data2.xlsx`의 한 행 = 표제어 ↔ 반의어 관계

```sql
create table antonym_pairs (
  id          uuid primary key default gen_random_uuid(),
  headword    text not null,          -- 예: 'love'
  antonyms    text[] not null,        -- 예: ['hate', 'loathe']
  meaning_ko  text,                   -- 예: '사랑하다'
  created_at  timestamptz default now()
);

-- 표제어 검색용 인덱스
create index idx_antonym_pairs_headword on antonym_pairs (lower(headword));
```

**예시 데이터:**

| id   | headword | antonyms            | meaning_ko |
| ---- | -------- | ------------------- | ---------- |
| uuid | `love`   | `{hate, loathe}`    | 사랑하다   |
| uuid | `brave`  | `{cowardly, timid}` | 용감한     |

---

### 3-3. Row Level Security (RLS)

```sql
-- 읽기는 누구나 가능 (검색 용도)
alter table synonym_groups enable row level security;
alter table antonym_pairs enable row level security;

create policy "public read" on synonym_groups for select using (true);
create policy "public read" on antonym_pairs for select using (true);

-- 추가/수정/삭제는 service_role 키로만 가능 (관리자 전용)
```

---

## 4. 마이그레이션 계획

### 4-1. 의존성 추가

```bash
npm install @supabase/supabase-js
```

### 4-2. 환경 변수 설정

`.env.local` 에 추가:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # 마이그레이션 스크립트 전용
```

### 4-3. Supabase 클라이언트 파일

`src/lib/supabase.ts` 생성:

```ts
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);
```

### 4-4. 마이그레이션 스크립트

`scripts/migrate-vocabulary.ts` 생성:

```ts
// XLSX → Supabase 일회성 마이그레이션 스크립트
// npx ts-node scripts/migrate-vocabulary.ts
import * as XLSX from "xlsx";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // 쓰기 권한 필요
);

async function migrateSynonyms() {
  const wb = XLSX.readFile("src/data/data1.xlsx");
  const rows: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);

  const records = rows
    .filter((r) => r.영단어)
    .map((r) => ({
      words: r.영단어.split(",").map((w: string) => w.trim().toLowerCase()),
      meaning_ko: r.한글뜻 || null,
    }));

  const { error } = await supabase.from("synonym_groups").insert(records);
  if (error) throw error;
  console.log(`✅ 유의어 ${records.length}건 마이그레이션 완료`);
}

async function migrateAntonyms() {
  const wb = XLSX.readFile("src/data/data2.xlsx");
  const rows: any[] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);

  const records = rows
    .filter((r) => r.표제어 && r.반의어)
    .map((r) => ({
      headword: r.표제어.trim().toLowerCase(),
      antonyms: r.반의어.split(",").map((w: string) => w.trim().toLowerCase()),
      meaning_ko: r.한글뜻 || null,
    }));

  const { error } = await supabase.from("antonym_pairs").insert(records);
  if (error) throw error;
  console.log(`✅ 반의어 ${records.length}건 마이그레이션 완료`);
}

migrateSynonyms().then(() => migrateAntonyms());
```

---

## 5. API 변경 계획

### 5-1. `GET /api/vocabulary` (유의어 검색)

**변경 전:** XLSX 파일 전체 읽기 → 배열 순회  
**변경 후:** Supabase `@>` 연산자(배열 포함) 또는 `ilike` any 쿼리

```ts
// src/app/api/vocabulary/route.ts (변경 후)
import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("query")?.toLowerCase();
  if (!query)
    return NextResponse.json({ error: "query required" }, { status: 400 });

  const { data, error } = await supabase
    .from("synonym_groups")
    .select("words, meaning_ko")
    .contains("words", [query]); // 정확히 일치하는 단어가 배열에 포함

  // 정확 일치 없으면 부분 일치 fallback
  if (!error && data?.length === 0) {
    const { data: fuzzy } = await supabase
      .from("synonym_groups")
      .select("words, meaning_ko")
      .filter("words::text", "ilike", `%${query}%`);
    return NextResponse.json(fuzzy ?? []);
  }

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
```

### 5-2. `GET /api/antonym` (반의어 검색)

```ts
// src/app/api/antonym/route.ts (변경 후)
import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("query")?.toLowerCase();
  if (!query)
    return NextResponse.json({ error: "query required" }, { status: 400 });

  const { data, error } = await supabase
    .from("antonym_pairs")
    .select("antonyms, meaning_ko")
    .eq("headword", query);

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(
    data?.map((r) => ({ words: r.antonyms, meaning: r.meaning_ko })) ?? [],
  );
}
```

---

## 6. 클라이언트 변경 계획

`src/hooks/useVocabulary.ts` 및 `src/types/vocabulary.ts`는 **변경 없음**.  
API 응답 형태(`VocabularyResult[]`)를 그대로 유지하므로 프론트엔드 코드 수정 불필요.

---

## 7. 작업 순서

| 순서 | 작업                                                      | 담당 |
| ---- | --------------------------------------------------------- | ---- |
| 1    | Supabase 프로젝트 생성 및 환경 변수 설정                  | -    |
| 2    | Supabase 대시보드에서 테이블 생성 (DDL 실행)              | -    |
| 3    | `npm install @supabase/supabase-js`                       | -    |
| 4    | `src/lib/supabase.ts` 생성                                | -    |
| 5    | `scripts/migrate-vocabulary.ts` 작성 및 마이그레이션 실행 | -    |
| 6    | `/api/vocabulary` 라우트 교체 및 테스트                   | -    |
| 7    | `/api/antonym` 라우트 교체 및 테스트                      | -    |
| 8    | 기존 XLSX 파일 및 `xlsx` 패키지 의존성 제거 여부 검토     | -    |

---

## 8. 향후 확장 고려사항

### 8-1. 관리자 CRUD UI

- 단어 추가 / 수정 / 삭제를 위한 별도 관리 페이지 (`/admin/vocabulary`)
- Supabase `service_role` 키 사용, 인증 필요

### 8-2. 사용자 정의 단어 영구 저장

- 현재: 사용자가 직접 입력한 유/반의어가 JSON 파일에만 저장됨
- 개선: 새로 입력한 단어를 Supabase에 즉시 저장 (`POST /api/vocabulary`)

### 8-3. 검색 품질 개선

- PostgreSQL `pg_trgm` 확장으로 퍼지(fuzzy) 검색 지원
- 동의어 역방향 검색 (A → B 뿐 아니라 B → A도 검색)

### 8-4. 캐싱

- Supabase 응답을 `unstable_cache` (Next.js) 또는 Redis로 캐싱
- 자주 검색되는 단어 결과 재사용
