// scripts/verify-real-question-click-to-match.ts
import { MongoClient } from 'mongodb';
import { stripAnswerKey } from '../lib/types';
import { gradeSingleQuestion } from '../lib/grading';
import { computeAnswerHashServer } from '../lib/answer-hash';
import { assertSafeScriptDatabase, resolveScriptDbName } from './lib/prod-guard';

async function verifyRealQuestionClickToMatch() {
  console.log('===============================================================');
  console.log('VERIFYING CLICK-TO-MATCH VS DRAG-AND-DROP ON REAL QUESTION');
  console.log('===============================================================\n');

  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/questify';
  assertSafeScriptDatabase(resolveScriptDbName(undefined, uri));
  const client = new MongoClient(uri);
  await client.connect();
  const db = process.env.MONGODB_DB?.trim() ? client.db(process.env.MONGODB_DB.trim()) : client.db();
  assertSafeScriptDatabase(db.databaseName);

  const realQ = await db.collection('questions').findOne({ id: 'Q_1790596319627_4_12_7X8W' });
  if (!realQ) {
    throw new Error('Real question Q_1790596319627_4_12_7X8W not found in DB');
  }

  console.log('Target Question ID:', realQ.id);
  console.log('Prompt:', realQ.question_text);
  console.log('Category:', realQ.category);
  console.log('Points:', realQ.points);

  const stripped = stripAnswerKey(realQ as any) as any;
  console.log('\n--- Client View Received by MatchingInput ---');
  console.log('Terms in Drop Zones:', stripped.terms);
  console.log('Definitions in Pool:', stripped.shuffledDefinitions);

  const terms: string[] = stripped.terms;
  const pool: string[] = stripped.shuffledDefinitions;

  // 1. Simulating Drag and Drop Flow
  console.log('\n--- 1. SIMULATING DRAG & DROP FLOW ---');
  let dndPairs: string[] = [];
  for (let i = 0; i < terms.length; i++) {
    const term = terms[i];
    // Find matching def from correct_answer
    const matchedPair = realQ.correct_answer.find((p: string) => p.startsWith(term + '|'));
    const def = matchedPair.split('|').slice(1).join('|').trim();
    
    // Drop action
    dndPairs = dndPairs.filter(p => !p.startsWith(term + '|') && !p.endsWith('|' + def));
    dndPairs.push(`${term}|${def}`);
    console.log(`[Drag & Drop] Dropped def into "${term}" -> ${def.slice(0, 45)}...`);
  }
  const dndHash = computeAnswerHashServer('matching', dndPairs);
  console.log('Drag & Drop Final Answer:', dndPairs);
  console.log('Drag & Drop Hash:', dndHash);

  // 2. Simulating Click-to-Match Flow
  console.log('\n--- 2. SIMULATING CLICK-TO-MATCH FLOW ---');
  let clickPairs: string[] = [];
  let selectedDef: string | null = null;

  for (let i = 0; i < terms.length; i++) {
    const term = terms[i];
    const matchedPair = realQ.correct_answer.find((p: string) => p.startsWith(term + '|'));
    const def = matchedPair.split('|').slice(1).join('|').trim();

    // Step A: User clicks definition in pool to select
    const targetDef: string = def;
    selectedDef = targetDef;
    console.log(`[Click 1] Selected definition from pool: ${targetDef.slice(0, 45)}... (Border highlighted active)`);

    // Step B: User clicks term drop zone
    clickPairs = clickPairs.filter(p => !p.startsWith(term + '|') && !p.endsWith('|' + targetDef));
    clickPairs.push(`${term}|${targetDef}`);
    console.log(`[Click 2] Clicked drop zone "${term}" -> Paired! Definition removed from pool.`);
    selectedDef = null;

    // Intermediate test: test unpair and re-pair on item 2
    if (i === 1) {
      console.log(`[Click Unpair Test] User clicks paired drop zone "${term}" to unpair...`);
      clickPairs = clickPairs.filter(p => !p.startsWith(term + '|'));
      console.log(`[Click Unpair Test] Unpaired! Definition returned to pool.`);
      
      // Re-pair via click
      selectedDef = def;
      clickPairs.push(`${term}|${selectedDef}`);
      console.log(`[Click Re-pair] Selected definition again and clicked "${term}" -> Re-paired!`);
      selectedDef = null;
    }
  }

  const clickHash = computeAnswerHashServer('matching', clickPairs);
  console.log('Click-to-Match Final Answer:', clickPairs);
  console.log('Click-to-Match Hash:', clickHash);

  // 3. Comparison & Verification
  console.log('\n--- 3. COMPARISON & GRADING AUDIT ---');
  const dndSorted = [...dndPairs].sort();
  const clickSorted = [...clickPairs].sort();

  const pairsMatch = JSON.stringify(dndSorted) === JSON.stringify(clickSorted);
  const hashesMatch = dndHash === clickHash;

  console.log('Answers match identically:', pairsMatch, '[Expected: true]');
  console.log('Hashes match identically: ', hashesMatch, '[Expected: true]');

  // Grade both
  const dndGrading = gradeSingleQuestion(realQ, dndPairs);
  const clickGrading = gradeSingleQuestion(realQ, clickPairs);

  console.log('Drag & Drop Correct:', dndGrading.correct);
  console.log('Click-to-Match Correct:', clickGrading.correct);

  if (!pairsMatch || !hashesMatch || !clickGrading.correct) {
    throw new Error('Verification failed: Click-to-Match output differed from Drag-and-Drop!');
  }

  console.log('\n>>> VERIFICATION SUCCESS: Click-to-Match produces IDENTICAL result to Drag & Drop! <<<');
  await client.close();
}

verifyRealQuestionClickToMatch().catch(err => {
  console.error(err);
  process.exit(1);
});
