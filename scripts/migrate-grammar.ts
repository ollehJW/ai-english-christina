/**
 * grammarFormulas.ts → Supabase grammar_formulas 테이블 마이그레이션 스크립트
 *
 * 실행 방법:
 *   yarn migrate:grammar
 *   (또는 npx tsx --env-file=.env.local scripts/migrate-grammar.ts)
 *
 * 사전 조건:
 *   1. .env.local 에 Supabase 환경변수 설정
 *   2. Supabase 대시보드 SQL Editor에서
 *      supabase/migrations/20260304000001_grammar_schema.sql 실행 완료
 */

import { createClient } from "@supabase/supabase-js";
import { grammarFormulas } from "../src/constants/grammarFormulas";

// ── 환경변수 확인 ──────────────────────────────────────────
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("❌  환경변수 미설정");
  console.error("   NEXT_PUBLIC_SUPABASE_URL    :", url ? "✅" : "❌ 없음");
  console.error("   SUPABASE_SERVICE_ROLE_KEY   :", key ? "✅" : "❌ 없음");
  console.error("\n   .env.local 파일에 값을 입력한 후 다시 실행하세요.");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });

async function migrateGrammar() {
  console.log("🔌  Supabase 연결 확인 중...");
  const { error: pingError } = await db
    .from("grammar_formulas")
    .select("id")
    .limit(1);

  if (pingError) {
    console.error("❌  Supabase 연결 실패:", pingError.message);
    console.error("\n   다음을 확인하세요:");
    console.error("   1. .env.local 의 URL / KEY 가 올바른지");
    console.error(
      "   2. Supabase SQL Editor에서 20260304000001_grammar_schema.sql 실행 여부",
    );
    process.exit(1);
  }
  console.log("✅  Supabase 연결 성공\n");

  // 기존 데이터 확인
  const { count } = await db
    .from("grammar_formulas")
    .select("id", { count: "exact", head: true });

  if ((count ?? 0) > 0) {
    console.log(
      `   ℹ️  grammar_formulas 에 기존 데이터 ${count}건이 있습니다.`,
    );
    console.log(
      "   중복을 피하기 위해 기존 데이터를 삭제하고 다시 삽입합니다...",
    );
    await db
      .from("grammar_formulas")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
  }

  const records = grammarFormulas.map((formula) => ({ formula }));
  console.log(`📖  문법 공식 ${records.length}건 준비 완료`);

  // 200건씩 배치 삽입
  const BATCH = 200;
  let inserted = 0;
  for (let i = 0; i < records.length; i += BATCH) {
    const batch = records.slice(i, i + BATCH);
    const { error } = await db.from("grammar_formulas").insert(batch);
    if (error) {
      console.error(`❌  삽입 실패 (batch ${i}~${i + BATCH}):`, error.message);
      process.exit(1);
    }
    inserted += batch.length;
    process.stdout.write(`\r   삽입 중... ${inserted}/${records.length}`);
  }

  console.log(`\n✅  문법 공식 ${inserted}건 마이그레이션 완료`);
  console.log("\n🎉  완료! 이제 앱에서 DB에서 문법 공식을 불러옵니다.");
}

migrateGrammar();
