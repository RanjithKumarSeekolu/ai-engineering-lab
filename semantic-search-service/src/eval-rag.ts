import "dotenv/config";
import { answerQuestion } from "./rag/answer";
import pool from "./db/pool";

async function main() {
  // source: the document that should be cited, or null if the answer is not in your documents.
  const tests: { question: string; source: string | null }[] = [
    { question: "How to choose the right guitar??", source: "02-guitar.md" },
    { question: "Who approves work from home requests?", source: "01-gym.md" },
    { question: "What is the CEO's favourite cricket team?", source: null },
  ];

  let passed = 0;
  for (const test of tests) {
    const result = await answerQuestion(test.question);
    const ok =
      test.source === null
        ? !result.found
        : result.found && result.sources.some((s) => s.title+".md" === test.source);
    if (ok) passed++;
    console.log(ok ? "PASS" : "FAIL", "|", test.question, "|", result.answer.slice(0, 80));
  }
  console.log(`${passed} of ${tests.length} passed`);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
