/**
 * XLSX → Supabase 유/반의어 데이터 마이그레이션 스크립트
 *
 * 실행 방법:
 *   yarn migrate
 *   (또는 npx tsx --env-file=.env.local scripts/migrate-vocabulary.ts)
 *
 * 사전 조건:
 *   1. .env.local 에 Supabase 환경변수 3개 설정
 *   2. Supabase 대시보드 SQL Editor에서 migration SQL 실행 완료
 */

import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";
import * as XLSX from "xlsx";

// ── 환경변수 확인 ──────────────────────────────────────────
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const publishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("❌  환경변수 미설정");
  console.error(
    "   NEXT_PUBLIC_SUPABASE_URL          :",
    url ? "✅" : "❌ 없음",
  );
  console.error(
    "   SUPABASE_SERVICE_ROLE_KEY         :",
    key ? "✅" : "❌ 없음",
  );
  console.error(
    "   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:",
    publishableKey ? "✅" : "⚠️  없음 (선택)",
  );
  console.error("\n   .env.local 파일에 값을 입력한 후 다시 실행하세요.");
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false } });

// ── XLSX 경로 ─────────────────────────────────────────────
const DATA_DIR = path.join(process.cwd(), "src", "data");
const FILE_SYNONYM = path.join(DATA_DIR, "data1.xlsx");
const FILE_ANTONYM = path.join(DATA_DIR, "data2.xlsx");

// ── 유의어 마이그레이션 (data1.xlsx) ──────────────────────
async function migrateSynonyms() {
  if (!fs.existsSync(FILE_SYNONYM)) {
    console.warn(
      "⚠️  data1.xlsx 를 찾을 수 없어 유의어 마이그레이션을 건너뜁니다.",
    );
    return;
  }

  const wb = XLSX.readFile(FILE_SYNONYM);
  const rows: Record<string, string>[] = XLSX.utils.sheet_to_json(
    wb.Sheets[wb.SheetNames[0]],
  );

  const records = rows
    .filter((r) => r["영단어"])
    .map((r) => ({
      words: r["영단어"]
        .split(",")
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean),
      meaning_ko: r["한글뜻"] ?? null,
    }))
    .filter((r) => r.words.length > 0);

  console.log(`📖  유의어 ${records.length}건 읽기 완료`);

  // 기존 데이터 삭제 여부 확인
  const { count } = await db
    .from("synonym_groups")
    .select("id", { count: "exact", head: true });

  if ((count ?? 0) > 0) {
    console.log(`   ℹ️  synonym_groups 에 기존 데이터 ${count}건이 있습니다.`);
    console.log(
      "   중복을 피하기 위해 기존 데이터를 삭제하고 다시 삽입합니다...",
    );
    await db
      .from("synonym_groups")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
  }

  // 500건씩 배치 삽입
  const BATCH = 500;
  let inserted = 0;
  for (let i = 0; i < records.length; i += BATCH) {
    const batch = records.slice(i, i + BATCH);
    const { error } = await db.from("synonym_groups").insert(batch);
    if (error) {
      console.error(
        `❌  유의어 삽입 실패 (batch ${i}~${i + BATCH}):`,
        error.message,
      );
      process.exit(1);
    }
    inserted += batch.length;
    process.stdout.write(`\r   삽입 중... ${inserted}/${records.length}`);
  }
  console.log(`\n✅  유의어 ${inserted}건 마이그레이션 완료`);
}

// ── 반의어 마이그레이션 (data2.xlsx) ──────────────────────
async function migrateAntonyms() {
  if (!fs.existsSync(FILE_ANTONYM)) {
    console.warn(
      "⚠️  data2.xlsx 를 찾을 수 없어 반의어 마이그레이션을 건너뜁니다.",
    );
    return;
  }

  const wb = XLSX.readFile(FILE_ANTONYM);
  const rows: Record<string, string>[] = XLSX.utils.sheet_to_json(
    wb.Sheets[wb.SheetNames[0]],
  );

  const records = rows
    .filter((r) => r["표제어"] && r["반의어"])
    .map((r) => ({
      headword: r["표제어"].trim().toLowerCase(),
      antonyms: r["반의어"]
        // ", " 뒤에 영문자가 오는 경우만 분리 (괄호 안 한글 쉼표 무시)
        .split(/,\s+(?=[a-zA-Z])/)
        // 괄호와 한글 뜻 제거 → 영문 단어/구만 남김
        .map((w) =>
          w
            .replace(/\s*\(.*\)$/, "")
            .trim()
            .toLowerCase(),
        )
        .filter(Boolean),
      meaning_ko: r["한글뜻"] ?? null,
    }))
    .filter((r) => r.headword && r.antonyms.length > 0);

  console.log(`📖  반의어 ${records.length}건 읽기 완료`);

  const { count } = await db
    .from("antonym_pairs")
    .select("id", { count: "exact", head: true });

  if ((count ?? 0) > 0) {
    console.log(`   ℹ️  antonym_pairs 에 기존 데이터 ${count}건이 있습니다.`);
    console.log(
      "   중복을 피하기 위해 기존 데이터를 삭제하고 다시 삽입합니다...",
    );
    await db
      .from("antonym_pairs")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
  }

  const BATCH = 500;
  let inserted = 0;
  for (let i = 0; i < records.length; i += BATCH) {
    const batch = records.slice(i, i + BATCH);
    const { error } = await db.from("antonym_pairs").insert(batch);
    if (error) {
      console.error(
        `❌  반의어 삽입 실패 (batch ${i}~${i + BATCH}):`,
        error.message,
      );
      process.exit(1);
    }
    inserted += batch.length;
    process.stdout.write(`\r   삽입 중... ${inserted}/${records.length}`);
  }
  console.log(`\n✅  반의어 ${inserted}건 마이그레이션 완료`);
}

// ── 연결 확인 후 실행 ─────────────────────────────────────
async function main() {
  console.log("🔌  Supabase 연결 확인 중...");
  const { error } = await db.from("synonym_groups").select("id").limit(1);
  if (error) {
    console.error("❌  Supabase 연결 실패:", error.message);
    console.error("\n   다음을 확인하세요:");
    console.error("   1. .env.local 의 URL / KEY 가 올바른지");
    console.error("   2. Supabase 대시보드에서 테이블이 생성되었는지");
    process.exit(1);
  }
  console.log("✅  Supabase 연결 성공\n");

  await migrateSynonyms();
  console.log("");
  await migrateAntonyms();

  console.log("\n🎉  마이그레이션 완료!");
  console.log("   http://localhost:4000/api/health 에서 결과를 확인하세요.");
}

main();
