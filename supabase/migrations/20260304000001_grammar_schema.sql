-- ============================================================
--  문법 공식 Grammar Formulas DB Schema
--  Supabase (PostgreSQL)
--  작성일: 2026-03-04
-- ============================================================

-- ============================================================
--  1. grammar_formulas 테이블
--
--  grammarFormulas.ts 구조 대응:
--    string[]  → formula TEXT
--
--  한 행 = 문법 공식 한 항목 (예: "to begin with 처음부터")
-- ============================================================

create table if not exists grammar_formulas (
  id          uuid        primary key default gen_random_uuid(),
  formula     text        not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table  grammar_formulas            is '문법 공식 목록 (grammarFormulas.ts 원본)';
comment on column grammar_formulas.id         is 'PK — UUID v4';
comment on column grammar_formulas.formula    is '문법 공식 문자열. 예: "to begin with 처음부터"';
comment on column grammar_formulas.created_at is '생성 시각';
comment on column grammar_formulas.updated_at is '마지막 수정 시각';


-- ============================================================
--  2. 인덱스
-- ============================================================

-- 퍼지(fuzzy) 검색을 위한 trigram 확장 (이미 활성화되어 있으면 무시)
create extension if not exists pg_trgm;

-- formula 전체 텍스트 검색용 GIN trigram 인덱스
create index if not exists idx_grammar_formulas_formula_trgm
  on grammar_formulas using gin (formula gin_trgm_ops);

-- created_at 정렬용 B-tree (전체 목록 조회 시 순서 보장)
create index if not exists idx_grammar_formulas_created_at
  on grammar_formulas (created_at);


-- ============================================================
--  3. updated_at 자동 갱신 트리거
-- ============================================================

-- set_updated_at 함수는 vocabulary_schema.sql 에서 이미 생성되어 있으므로
-- create or replace 로 멱등(idempotent) 처리
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger trg_grammar_formulas_updated_at
  before update on grammar_formulas
  for each row execute function set_updated_at();


-- ============================================================
--  4. Row Level Security (RLS)
-- ============================================================

alter table grammar_formulas enable row level security;

-- 읽기: 인증 없이 누구나 가능 (클라이언트에서 직접 조회)
create policy "anon_read_grammar_formulas"
  on grammar_formulas for select
  using (true);

-- 쓰기(insert/update/delete): service_role 키만 허용
create policy "auth_write_grammar_formulas"
  on grammar_formulas for all
  using     (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
