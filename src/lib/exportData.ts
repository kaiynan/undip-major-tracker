/**
 * Single Source of Truth for Export Data (Canvas & PDF)
 * Round 12 — Seek The Unseen
 *
 * Normalizes questionnaire results, program rankings, faculty scores,
 * interest profile, and official brand metadata into a unified object.
 *
 * Architecture:
 * Questionnaire Answers -> HMIM Engine -> NormalizedResultData -> [Canvas Renderer | PDF Renderer]
 */

import { APP_NAME, APP_NAME_SHORT, TAGLINE, THEME, EVENT_NAME, SITE_URL, SHORT_URL } from '@/config/brand';
import { CONTACTS, INSTAGRAM } from '@/config/contact';
import { OFFICIAL_LOGOS, BrandLogo } from '@/config/logos';
import {
  ProgramScore,
  FacultyScore,
  StudyProgram,
  Faculty,
  DimensionScore,
  isPsdku,
} from '@/data/types';
import { faculties as allFacultiesDefault } from '@/data/faculties';
import { getTopProgramExplanation, getTopThreeComparison } from '@/lib/matchReasons';
import { getInterestTitle, InterestTitleResult } from '@/lib/interestTitle';
import { checkAnswerCompleteness, calculateDimensionScores } from '@/lib/engine';
import { questions } from '@/data/questions';

export const FACULTY_COLORS: Record<string, string> = {
  ft: '#1E3A8A',     // Teknik: Navy
  fsm: '#0284C7',    // Sains & Matematika: Sky Blue
  fk: '#15803D',     // Kedokteran: Emerald Green
  feb: '#D97706',    // Ekonomika & Bisnis: Amber Gold
  fh: '#B91C1C',     // Hukum: Crimson Red
  fisip: '#C2410C',  // ISIP: Terracotta Orange
  fib: '#7C3AED',    // Budaya: Violet Purple
  fkm: '#0D9488',    // Kesmas: Teal
  fpik: '#0369A1',   // Kelautan & Perikanan: Ocean Blue
  fpp: '#4D7C0F',    // Peternakan & Pertanian: Olive Green
  fpsi: '#BE185D',   // Psikologi: Rose Magenta
  sv: '#475569',     // Sekolah Vokasi: Slate Gray
};

export function getFacultyColor(facultyId: string): string {
  return FACULTY_COLORS[facultyId.toLowerCase()] || '#F59E0B';
}

export function formatScoreIndonesian(score: number): string {
  return `${score.toFixed(1).replace('.', ',')}%`;
}

export interface NormalizedProgramItem {
  rank: number;
  programId: string;
  name: string;
  facultyId: string;
  facultyName: string;
  facultyShortName: string;
  facultyColor: string;
  degreeLevel: string;
  score: number;
  formattedScore: string;
  tier: string;
  primaryReason: string;
  explorationTip?: string;
  interestAlignment?: string;
}

export interface NormalizedFacultyItem {
  rank: number;
  facultyId: string;
  name: string;
  shortName: string;
  color: string;
  score: number;
  formattedScore: string;
  tier: string;
}

export interface NormalizedResultData {
  candidate: {
    nickname: string;
    dateStr: string;
    documentId: string;
  };
  meta: {
    appName: string;
    appNameShort: string;
    tagline: string;
    theme: string;
    eventName: string;
    siteUrl: string;
    shortUrl: string;
    instagram: string;
    disclaimer: string;
  };
  completeness: {
    isComplete: boolean;
    answeredCount: number;
    totalQuestions: number;
    percentage: number;
    statusLabel: string;
  };
  interestProfile: {
    dominantTitle: string;
    dominantSubtitle: string;
    dominantNarrative: string;
    riasecCode: string;
    topRiasec: { code: string; label: string; score: number }[];
    topDomain?: { code: string; label: string; score: number };
    topLearning?: { code: string; label: string; score: number };
  };
  topPrograms: NormalizedProgramItem[]; // Exactly 3 items
  topThreeComparison: {
    gap1_2: number;
    gap2_3: number;
    comparisonSummary: string;
  };
  rankedPrograms: NormalizedProgramItem[]; // Exactly 65 Semarang programs (0 PSDKU)
  facultyScores: NormalizedFacultyItem[]; // 12 faculties
  contacts: typeof CONTACTS;
  logos: readonly BrandLogo[];
}

export interface BuildNormalizedDataInput {
  answers?: Record<string, number>;
  nickname?: string;
  programScores: ProgramScore[];
  facultyScores?: FacultyScore[];
  programs: StudyProgram[];
  faculties?: Faculty[];
  dimensionScores?: DimensionScore | null;
  userSummary?: {
    topRiasec: { code: string; label: string; score: number }[];
    topDomain?: { code: string; label: string; score: number };
    topLearning?: { code: string; label: string; score: number };
  } | null;
  date?: Date;
}

/**
 * Builds the canonical normalized result dataset for both Canvas and PDF renderers.
 */
export function buildNormalizedResultData(input: BuildNormalizedDataInput): NormalizedResultData {
  const {
    answers = {},
    nickname = '',
    programScores,
    facultyScores = [],
    programs,
    faculties = allFacultiesDefault,
    dimensionScores = null,
    userSummary = null,
    date = new Date(),
  } = input;

  // 1. Candidate metadata
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const dateStr = `${yyyy}-${mm}-${dd}`;
  const cleanNick = (nickname || '').trim() || 'Peserta Roadshow';
  const documentId = `STU-${yyyy}${mm}${dd}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

  // 2. Completeness check
  const totalQuestions = 36;
  const completenessState = checkAnswerCompleteness(answers, totalQuestions);
  const percentage = Math.round(completenessState.completionRatio * 100);
  const statusLabel = completenessState.isComplete
    ? 'Hasil Final Lengkap'
    : `Hasil Sementara (${completenessState.answeredCount}/${totalQuestions} Soal)`;

  // 3. Lookups
  const facultyMap = new Map<string, Faculty>();
  faculties.forEach((f) => facultyMap.set(f.id.toLowerCase(), f));

  const programMap = new Map<string, StudyProgram>();
  programs.forEach((p) => programMap.set(p.id, p));

  const facultyLookupObj: Record<string, string> = {};
  faculties.forEach((f) => {
    facultyLookupObj[f.id] = f.name;
    facultyLookupObj[f.id.toLowerCase()] = f.name;
  });

  // 4. Filter programs: Strictly exclude PSDKU (65 main campus programs)
  const nonPsdkuScores = programScores.filter((ps) => {
    const prog = programMap.get(ps.programId);
    if (!prog) return false;
    return !isPsdku(prog);
  });

  // 5. Interest Title & RIASEC
  const dominantInterest: InterestTitleResult = getInterestTitle(userSummary?.topRiasec);
  const riasecCode = userSummary?.topRiasec && userSummary.topRiasec.length > 0
    ? userSummary.topRiasec.map((r) => r.code).join(' / ')
    : 'R / I / A';

  // 6. Build default fallback dimension scores if null (safe for partial answers)
  const safeDimScores: DimensionScore = dimensionScores || (
    Object.keys(answers).length > 0
      ? calculateDimensionScores(answers, questions)
      : {
          riasec: new Array(6).fill(10),
          domain: new Array(12).fill(10),
          learning: new Array(8).fill(10),
          curriculum: new Array(8).fill(10),
        }
  );

  // 7. Top 3 distinct explanations and comparison
  const top3Slice = nonPsdkuScores.slice(0, 3);
  const comparison = getTopThreeComparison(
    safeDimScores,
    top3Slice.map((ps) => ({ programId: ps.programId, totalScore: ps.totalScore, tier: ps.tier })),
    programs,
    facultyLookupObj
  );

  const topPrograms: NormalizedProgramItem[] = top3Slice.map((ps, idx) => {
    const prog = programMap.get(ps.programId);
    const fac = prog ? facultyMap.get(prog.facultyId.toLowerCase()) : null;
    const facName = fac?.name || prog?.facultyId || 'Universitas Diponegoro';
    const facShort = fac?.shortName || '';
    const explanation = comparison.explanations[idx] || (prog
      ? getTopProgramExplanation(safeDimScores, prog, ps.totalScore, ps.tier, idx + 1, facName)
      : null);

    return {
      rank: idx + 1,
      programId: ps.programId,
      name: prog?.name || ps.programId,
      facultyId: prog?.facultyId || '',
      facultyName: facName,
      facultyShortName: facShort,
      facultyColor: getFacultyColor(prog?.facultyId || ''),
      degreeLevel: prog?.degreeLevel || 'S1',
      score: ps.totalScore,
      formattedScore: formatScoreIndonesian(ps.totalScore),
      tier: ps.tier,
      primaryReason: explanation?.primaryReason || 'Karakter minatmu mendukung eksplorasi akademik pada program studi ini.',
      explorationTip: explanation?.explorationTip,
      interestAlignment: explanation?.interestAlignment,
    };
  });

  // 8. Ranked 65 programs
  const rankedPrograms: NormalizedProgramItem[] = nonPsdkuScores.map((ps, idx) => {
    const prog = programMap.get(ps.programId);
    const fac = prog ? facultyMap.get(prog.facultyId.toLowerCase()) : null;
    const facName = fac?.name || prog?.facultyId || 'Universitas Diponegoro';
    const facShort = fac?.shortName || '';

    return {
      rank: idx + 1,
      programId: ps.programId,
      name: prog?.name || ps.programId,
      facultyId: prog?.facultyId || '',
      facultyName: facName,
      facultyShortName: facShort,
      facultyColor: getFacultyColor(prog?.facultyId || ''),
      degreeLevel: prog?.degreeLevel || 'S1',
      score: ps.totalScore,
      formattedScore: formatScoreIndonesian(ps.totalScore),
      tier: ps.tier,
      primaryReason: idx < 3 && topPrograms[idx]
        ? topPrograms[idx].primaryReason
        : 'Program studi pilihan di Universitas Diponegoro.',
    };
  });

  // 9. Faculty scores (12 faculties)
  const normalizedFaculties: NormalizedFacultyItem[] = (facultyScores || []).map((fs, idx) => {
    const fac = facultyMap.get(fs.facultyId.toLowerCase());
    return {
      rank: idx + 1,
      facultyId: fs.facultyId,
      name: fac?.name || fs.facultyId,
      shortName: fac?.shortName || fs.facultyId.toUpperCase(),
      color: getFacultyColor(fs.facultyId),
      score: fs.aggregateScore,
      formattedScore: formatScoreIndonesian(fs.aggregateScore),
      tier: fs.tier,
    };
  });

  return {
    candidate: {
      nickname: cleanNick,
      dateStr,
      documentId,
    },
    meta: {
      appName: APP_NAME,
      appNameShort: APP_NAME_SHORT,
      tagline: TAGLINE,
      theme: THEME,
      eventName: EVENT_NAME,
      siteUrl: SITE_URL,
      shortUrl: SHORT_URL,
      instagram: INSTAGRAM.handle,
      disclaimer: 'Hasil eksplorasi minat akademik — bukan tes psikologi resmi.',
    },
    completeness: {
      isComplete: completenessState.isComplete,
      answeredCount: completenessState.answeredCount,
      totalQuestions,
      percentage,
      statusLabel,
    },
    interestProfile: {
      dominantTitle: dominantInterest.title,
      dominantSubtitle: dominantInterest.subtitle,
      dominantNarrative: dominantInterest.narrative,
      riasecCode,
      topRiasec: userSummary?.topRiasec || [],
      topDomain: userSummary?.topDomain,
      topLearning: userSummary?.topLearning,
    },
    topPrograms,
    topThreeComparison: {
      gap1_2: comparison.gap1_2,
      gap2_3: comparison.gap2_3,
      comparisonSummary: comparison.comparisonSummary,
    },
    rankedPrograms,
    facultyScores: normalizedFaculties,
    contacts: CONTACTS,
    logos: OFFICIAL_LOGOS,
  };
}
