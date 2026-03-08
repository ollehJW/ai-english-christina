-- ============================================================
--  유/반의어 Vocabulary DB Schema
--  Supabase (PostgreSQL)
--  작성일: 2026-03-04
-- ============================================================

-- ------------------------------------------------------------
--  0. 확장(Extension) 활성화
-- ------------------------------------------------------------

-- 퍼지(fuzzy) 검색을 위한 trigram 확장
create extension if not exists pg_trgm;

-- UUID 생성 (gen_random_uuid는 PostgreSQL 13+에서 기본 제공)
-- create extension if not exists "pgcrypto"; -- PostgreSQL 12 이하일 경우 필요


-- ============================================================
--  1. synonym_groups 테이블 (유의어 그룹)
--
--  data1.xlsx 구조 대응:
--    영단어  → words[]     예: {'abandon','forsake','desert'}
--    한글뜻  → meaning_ko  예: '버리다, 포기하다'
--
--  한 행 = 서로 유의어 관계인 영단어 묶음
-- ============================================================

create table if not exists synonym_groups (
  id          uuid        primary key default gen_random_uuid(),
  words       text[]      not null,     -- 유의어 배열 (소문자 정규화 권장)
  meaning_ko  text,                     -- 한글 뜻 (nullable)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table  synonym_groups            is '유의어 그룹 (data1.xlsx 원본)';
comment on column synonym_groups.id         is 'PK — UUID v4';
comment on column synonym_groups.words      is '유의어 배열. 예: {abandon,forsake,desert}';
comment on column synonym_groups.meaning_ko is '한글 뜻';
comment on column synonym_groups.created_at is '생성 시각';
comment on column synonym_groups.updated_at is '마지막 수정 시각';


-- ============================================================
--  2. antonym_pairs 테이블 (반의어 쌍)
--
--  data2.xlsx 구조 대응:
--    표제어  → headword   예: 'love'
--    반의어  → antonyms[] 예: {'hate','loathe'}
--    한글뜻  → meaning_ko 예: '사랑하다'
--
--  한 행 = 표제어 + 그 반의어들
-- ============================================================

create table if not exists antonym_pairs (
  id          uuid        primary key default gen_random_uuid(),
  headword    text        not null,     -- 표제어 (소문자 정규화 권장)
  antonyms    text[]      not null,     -- 반의어 배열
  meaning_ko  text,                     -- 표제어의 한글 뜻 (nullable)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table  antonym_pairs             is '반의어 쌍 (data2.xlsx 원본)';
comment on column antonym_pairs.id          is 'PK — UUID v4';
comment on column antonym_pairs.headword    is '표제어 (소문자). 예: love';
comment on column antonym_pairs.antonyms    is '반의어 배열. 예: {hate,loathe}';
comment on column antonym_pairs.meaning_ko  is '표제어의 한글 뜻';
comment on column antonym_pairs.created_at  is '생성 시각';
comment on column antonym_pairs.updated_at  is '마지막 수정 시각';


-- ============================================================
--  3. 인덱스
-- ============================================================

-- synonym_groups.words 배열 검색용 GIN 인덱스
--   사용 예: words @> ARRAY['abandon']   (배열 포함 검색)
--           words && ARRAY['abandon']    (배열 교집합 검색)
create index if not exists idx_synonym_groups_words
  on synonym_groups using gin (words);

-- antonym_pairs.headword 완전 일치 검색용 B-tree 인덱스
create index if not exists idx_antonym_pairs_headword
  on antonym_pairs (lower(headword));

-- antonym_pairs.headword 퍼지 검색용 GIN trigram 인덱스
create index if not exists idx_antonym_pairs_headword_trgm
  on antonym_pairs using gin (headword gin_trgm_ops);

-- antonym_pairs.antonyms 배열 검색용 GIN 인덱스
--   역방향 검색: "이 단어가 어떤 단어의 반의어인가?" 조회 시 사용
create index if not exists idx_antonym_pairs_antonyms
  on antonym_pairs using gin (antonyms);


-- ============================================================
--  4. updated_at 자동 갱신 트리거
-- ============================================================

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger trg_synonym_groups_updated_at
  before update on synonym_groups
  for each row execute function set_updated_at();

create or replace trigger trg_antonym_pairs_updated_at
  before update on antonym_pairs
  for each row execute function set_updated_at();


-- ============================================================
--  5. Row Level Security (RLS)
-- ============================================================

alter table synonym_groups enable row level security;
alter table antonym_pairs  enable row level security;

-- 읽기: 인증 없이 누구나 가능 (검색 API 용도)
create policy "anon_read_synonym_groups"
  on synonym_groups for select
  using (true);

create policy "anon_read_antonym_pairs"
  on antonym_pairs for select
  using (true);

-- 쓰기(insert/update/delete): service_role 키만 허용
--   → Next.js API Route에서 SUPABASE_SERVICE_ROLE_KEY 사용 시 자동 bypass
--   → 아래 정책은 authenticated 유저(관리자 UI)를 위한 추가 정책
create policy "auth_write_synonym_groups"
  on synonym_groups for all
  using     (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create policy "auth_write_antonym_pairs"
  on antonym_pairs for all
  using     (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');


-- ============================================================
--  6. 검색 헬퍼 함수
-- ============================================================

-- 6-1. 유의어 검색: 단어 포함 여부로 그룹 반환
--   정확 일치 우선 → 없으면 부분 일치(trigram) fallback
create or replace function search_synonyms(query text)
returns setof synonym_groups
language sql
stable
as $$
  select id, words, meaning_ko, created_at, updated_at
  from (
    -- 1순위: 배열에 정확히 포함
    select *, 1 as sort_order
    from synonym_groups
    where words @> array[lower(query)]

    union all

    -- 2순위: 부분 일치 (정확 일치 제외)
    select *, 2 as sort_order
    from synonym_groups
    where not (words @> array[lower(query)])
      and array_to_string(words, ' ') ilike ('%' || lower(query) || '%')
  ) sub
  order by sort_order;
$$;

comment on function search_synonyms(text) is
  '유의어 검색. 정확 일치 우선, 부분 일치 fallback.';


-- 6-2. 반의어 검색: headword 완전 일치
create or replace function search_antonyms(query text)
returns setof antonym_pairs
language sql
stable
as $$
  select * from antonym_pairs
  where lower(headword) = lower(query);
$$;

comment on function search_antonyms(text) is
  '반의어 검색. headword 완전 일치.';


-- 6-3. 역방향 반의어 검색: 이 단어가 반의어로 등록된 행 조회
create or replace function search_antonyms_reverse(query text)
returns setof antonym_pairs
language sql
stable
as $$
  select * from antonym_pairs
  where antonyms @> array[lower(query)];
$$;

comment on function search_antonyms_reverse(text) is
  '역방향 반의어 검색. 해당 단어가 antonyms 배열에 포함된 행 반환.';


-- ============================================================
--  7. 샘플 데이터 (테스트용, 마이그레이션 후 삭제 가능)
-- ============================================================

insert into synonym_groups (words, meaning_ko) values
  (array['abandon', 'forsake', 'desert'],        '버리다, 포기하다'),
  (array['brave', 'courageous', 'bold'],          '용감한'),
  (array['ancient', 'old', 'aged'],               '오래된, 고대의'),
  (array['expand', 'enlarge', 'extend', 'widen'], '확장하다, 넓히다')
on conflict do nothing;

insert into antonym_pairs (headword, antonyms, meaning_ko) values
  ('brave',   array['cowardly', 'timid'],    '용감한'),
  ('ancient', array['modern', 'new'],        '고대의'),
  ('expand',  array['shrink', 'contract'],   '확장하다'),
  ('abandon', array['keep', 'maintain'],     '버리다')
on conflict do nothing;
