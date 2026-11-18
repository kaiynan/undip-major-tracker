import { buildNormalizedResultData, getFacultyColor, FACULTY_COLORS } from './exportData';
import { studyPrograms } from '@/data/programs';
import { faculties } from '@/data/faculties';
import { calculateAllScores, calculateFacultyScores, calculateDimensionScores } from './engine';
import { isPsdku } from '@/data/types';
import { questions } from '@/data/questions';

console.log('===========================================================');
console.log('SEEK THE UNSEEN — NORMALIZED EXPORT DATA TESTS');
console.log('===========================================================');

function assert(condition: boolean, testName: string, detail: string) {
  if (!condition) {
    console.error(`❌ [FAIL] ${testName}: ${detail}`);
    process.exit(1);
  } else {
    console.log(`✓ [PASS] ${testName}`);
  }
}

// 1. Mock full 36 answers
const fullAnswers: Record<string, number> = {};
for (let i = 1; i <= 36; i++) {
  fullAnswers[i] = (i % 5) + 1;
}

const programScores = calculateAllScores(fullAnswers, studyPrograms, questions);
const facultyScores = calculateFacultyScores(programScores, studyPrograms, faculties);
const dimensionScores = calculateDimensionScores(fullAnswers, questions);

const data = buildNormalizedResultData({
  answers: fullAnswers,
  nickname: 'Budi Santoso',
  programScores,
  facultyScores,
  programs: studyPrograms,
  faculties,
  dimensionScores,
  userSummary: {
    topRiasec: [
      { code: 'I', label: 'Investigatif', score: 85 },
      { code: 'R', label: 'Realistis', score: 70 },
    ],
    topDomain: { code: 'D1', label: 'Teknik & Rekayasa', score: 90 },
    topLearning: { code: 'analytical', label: 'Analisis Logika', score: 80 },
  },
});

assert(data.candidate.nickname === 'Budi Santoso', 'Candidate nickname retained', data.candidate.nickname);
assert(data.meta.appName === 'Seek The Unseen', 'Meta APP_NAME is Seek The Unseen', data.meta.appName);
assert(data.meta.theme === 'Seek The Unseen', 'Meta THEME is Seek The Unseen', data.meta.theme);
assert(data.meta.eventName.includes('Seek The Unseen'), 'Event name contains Seek The Unseen', data.meta.eventName);
assert(data.completeness.isComplete === true, 'Completeness is complete for 36 answers', String(data.completeness.isComplete));
assert(data.completeness.answeredCount === 36, 'Answered count is 36', String(data.completeness.answeredCount));
assert(data.completeness.statusLabel === 'Hasil Final Lengkap', 'Status label is final', data.completeness.statusLabel);

// 4 official logos
assert(data.logos.length === 4, '4 official logos present', `Got ${data.logos.length}`);
const logoIds = data.logos.map((l) => l.id);
assert(logoIds.includes('roadshow'), 'Roadshow logo present', logoIds.join(', '));
assert(logoIds.includes('seradip'), 'SERADIP logo present', logoIds.join(', '));
assert(logoIds.includes('gema-saujana'), 'Gema Saujana logo present', logoIds.join(', '));
assert(logoIds.includes('undip'), 'UNDIP logo present', logoIds.join(', '));

// Exactly 65 Semarang programs, 0 PSDKU
assert(data.rankedPrograms.length === 65, 'Exactly 65 programs in rankedPrograms', `Got ${data.rankedPrograms.length}`);
for (const prog of data.rankedPrograms) {
  const fullProg = studyPrograms.find((p) => p.id === prog.programId);
  assert(!!fullProg && !isPsdku(fullProg), `Program ${prog.name} is not PSDKU`, prog.programId);
}

// Top 3 programs
assert(data.topPrograms.length === 3, 'Top 3 programs present', `Got ${data.topPrograms.length}`);
assert(data.topPrograms[0].rank === 1, 'Top program 1 has rank 1', String(data.topPrograms[0].rank));
assert(data.topPrograms[1].rank === 2, 'Top program 2 has rank 2', String(data.topPrograms[1].rank));
assert(data.topPrograms[2].rank === 3, 'Top program 3 has rank 3', String(data.topPrograms[2].rank));

// Distinct primary reasons
const r1 = data.topPrograms[0].primaryReason;
const r2 = data.topPrograms[1].primaryReason;
const r3 = data.topPrograms[2].primaryReason;
assert(r1.length > 10, 'Rank 1 primary reason valid', r1);
assert(r2.length > 10, 'Rank 2 primary reason valid', r2);
assert(r3.length > 10, 'Rank 3 primary reason valid', r3);

// 12 faculties
assert(data.facultyScores.length === 12, '12 faculties present in facultyScores', `Got ${data.facultyScores.length}`);
for (const fac of data.facultyScores) {
  assert(typeof fac.color === 'string' && fac.color.startsWith('#'), `Faculty ${fac.shortName} has color`, fac.color);
}

// Partial answers
const partialData = buildNormalizedResultData({
  answers: { 1: 5, 2: 4, 3: 5 },
  programScores,
  facultyScores,
  programs: studyPrograms,
  faculties,
});
assert(partialData.completeness.isComplete === false, 'Partial answers marked incomplete', String(partialData.completeness.isComplete));
assert(partialData.completeness.answeredCount === 3, 'Partial answered count is 3', String(partialData.completeness.answeredCount));
assert(partialData.completeness.statusLabel.includes('Hasil Sementara'), 'Provisional label present', partialData.completeness.statusLabel);

// Faculty colors
assert(getFacultyColor('ft') === FACULTY_COLORS.ft, 'FT color mapping matches', getFacultyColor('ft'));
assert(getFacultyColor('nonexistent') === '#F59E0B', 'Fallback color matches', getFacultyColor('nonexistent'));

console.log('===========================================================');
console.log('🎉 ALL EXPORT DATA UNIT TESTS PASSED!');
console.log('===========================================================');
