/**
 * Client-Side PDF Report Generator — Round 12 Redesign
 *
 * Visual Style: 16-bit retro pixel aesthetic on clean, light cream background (#FFFDF7 / #FBF6EA).
 * Strict adherence to Round 12 specifications:
 * - Page 1: 4 Official Logos (Roadshow 2027, UNDIP, SERADIP, Gema Saujana),
 *           SEEK THE UNSEEN title, participant metadata, document ID,
 *           STAGE CLEAR Ribbon with dominant interest title (interestTitle.ts),
 *           Top 3 Podium Cards with distinct reasons (matchReasons.ts), Top 3 comparison & score gap,
 *           Clickable Langkah Selanjutnya strip (UKT, Beasiswa, Jadwal).
 * - Page 2+: Full 65-program ranking (strictly 0 PSDKU), alternating retro cream rows, repeatable headers.
 * - Faculty Ranking: 12 faculties rendered as a clean HORIZONTAL BAR CHART with faculty colors,
 *                    aggregate scores, and tier badges.
 * - Last Page: Dedicated SERADIP contact card with Kak Dian (+62 877-4109-7976), Kak Cindy (+62 822-1064-4934),
 *              Instagram (@sedulurdiponegoro), active clickable link annotations, and offline QR code.
 * - Text searchability: Vector text with embedded TrueType fonts (Geist Sans, Geist Mono, Silkscreen).
 * - 1-line footer disclaimer on each page.
 * - Filename: hasil-seek-<yyyy-mm-dd>.pdf.
 */

import { APP_NAME, EVENT_NAME, TAGLINE, SITE_URL, SHORT_URL } from '@/config/brand';
import { ProgramScore, FacultyScore, StudyProgram, Faculty, DimensionScore, isPsdku } from '@/data/types';
import { getTopProgramExplanation, getTopThreeComparison } from '@/lib/matchReasons';
import { getInterestTitle, InterestTitleResult } from '@/lib/interestTitle';
import { CONTACTS, INSTAGRAM, waLink } from '@/config/contact';
import { SPONSORS, Sponsor } from '@/config/sponsors';
import { getFacultyColor } from '@/lib/exportData';
import QRCode from 'qrcode';

export interface PdfExportData {
  nickname?: string;
  programScores: ProgramScore[];
  facultyScores: FacultyScore[];
  programs: StudyProgram[];
  faculties: Faculty[];
  dimensionScores?: DimensionScore | null;
  userSummary: {
    topRiasec: { code: string; label: string; score: number }[];
    topDomain: { code: string; label: string; score: number };
    topLearning: { code: string; label: string; score: number };
  } | null;
  answers?: Record<string, number>;
  sponsors?: Sponsor[];
}

/**
 * Formats current date as YYYY-MM-DD.
 */
export function getPdfDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats score value with Indonesian decimal comma (e.g. 89,4%).
 */
function formatScoreComma(val: number): string {
  return `${val.toFixed(1).replace('.', ',')}%`;
}

/**
 * Loads font binary data for embedding into jsPDF virtual filesystem.
 */
async function loadFontBinary(url: string): Promise<string | null> {
  try {
    if (typeof window === 'undefined') {
      const fs = await import('fs');
      const path = await import('path');
      const fullPath = path.resolve(process.cwd(), 'public', url.replace(/^\//, ''));
      if (!fs.existsSync(fullPath)) return null;
      return fs.readFileSync(fullPath, 'binary');
    }
    const res = await fetch(url);
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return binary;
  } catch (err) {
    console.warn(`[pdfGenerator] Could not load font from ${url}:`, err);
    return null;
  }
}

/**
 * Loads image Data URI for embedding into jsPDF.
 */
async function loadLogoDataUri(url: string): Promise<string | null> {
  try {
    if (typeof window === 'undefined') {
      const fs = await import('fs');
      const path = await import('path');
      const fullPath = path.resolve(process.cwd(), 'public', url.replace(/^\//, ''));
      if (!fs.existsSync(fullPath)) return null;
      const b64 = fs.readFileSync(fullPath).toString('base64');
      return `data:image/png;base64,${b64}`;
    }
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    console.warn(`[pdfGenerator] Could not load logo from ${url}:`, err);
    return null;
  }
}

/**
 * Generates the full multi-page PDF document and returns as Blob.
 */
export async function generateResultsPdf(data: PdfExportData): Promise<Blob> {
  // Lazy-load jsPDF and jspdf-autotable dynamically
  const { jsPDF } = await import('jspdf');
  const autoTableModule = await import('jspdf-autotable');
  const autoTable = (autoTableModule.default || autoTableModule) as typeof import('jspdf-autotable').default;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const todayStr = getPdfDateString();
  const documentId = `STU-${todayStr.replace(/-/g, '')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  const cleanNickname = data.nickname?.trim() ? data.nickname.trim().slice(0, 20) : null;

  // Background color constant: Cream / Ivory (#FFFDF7)
  const bgR = 255;
  const bgG = 253;
  const bgB = 247;

  const drawPageBg = () => {
    doc.setFillColor(bgR, bgG, bgB);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
  };

  // Draw Page 1 Background
  drawPageBg();

  // Try embedding local TrueType fonts
  let bodyFont = 'helvetica';
  let monoFont = 'courier';
  try {
    const [geistBinary, monoBinary] = await Promise.all([
      loadFontBinary('/fonts/geist-sans.ttf'),
      loadFontBinary('/fonts/geist-mono.ttf'),
    ]);

    if (geistBinary) {
      doc.addFileToVFS('Geist-Sans.ttf', geistBinary);
      doc.addFont('Geist-Sans.ttf', 'GeistSans', 'normal');
      doc.addFont('Geist-Sans.ttf', 'GeistSans', 'bold');
      bodyFont = 'GeistSans';
    }

    if (monoBinary) {
      doc.addFileToVFS('Geist-Mono.ttf', monoBinary);
      doc.addFont('Geist-Mono.ttf', 'GeistMono', 'normal');
      doc.addFont('Geist-Mono.ttf', 'GeistMono', 'bold');
      monoFont = 'GeistMono';
    }
  } catch (err) {
    console.warn('[pdfGenerator] Font embedding fallback to standard fonts:', err);
  }

  // Pre-load all 4 official logos and any sponsors
  const activeSponsors = data.sponsors ?? SPONSORS;
  const [roadshowLogo, undipLogo, seradipLogo, gemaLogo, ...sponsorDataUris] = await Promise.all([
    loadLogoDataUri('/logos/roadshow.png'),
    loadLogoDataUri('/logos/undip.png'),
    loadLogoDataUri('/logos/seradip.png'),
    loadLogoDataUri('/logos/gema-saujana.png'),
    ...activeSponsors.map((s) => loadLogoDataUri(s.src)),
  ]);

  // Build lookups
  const programMap = new Map<string, StudyProgram>();
  data.programs.forEach((p) => programMap.set(p.id, p));

  const facultyMap = new Map<string, Faculty>();
  data.faculties.forEach((f) => facultyMap.set(f.id, f));

  // Filter out PSDKU from ranked programs (strictly 0 PSDKU, 65 Semarang programs)
  const rankedPrograms = (data.programScores || []).filter((ps) => {
    const prog = programMap.get(ps.programId);
    return !isPsdku(prog);
  });

  // Fallback safe dimension scores
  const safeDimScores: DimensionScore = data.dimensionScores || {
    riasec: [10, 10, 10, 10, 10, 10],
    domain: new Array(12).fill(10),
    learning: new Array(8).fill(10),
    curriculum: new Array(8).fill(10),
  };

  // ---------------------------------------------------------------------------
  // 1. PAGE 1: TITLE & HERO BANNER BLOCK (WITH 4 OFFICIAL LOGOS)
  // ---------------------------------------------------------------------------
  // Top decorative band
  doc.setFillColor(36, 19, 12); // #24130C
  doc.rect(0, 0, pageWidth, 11, 'F');
  doc.setFillColor(245, 158, 11); // #F59E0B
  doc.rect(0, 11, pageWidth, 1.2, 'F');

  // Top event title
  doc.setTextColor(253, 230, 138); // #FDE68A
  doc.setFontSize(7.5);
  doc.setFont(bodyFont, 'bold');
  doc.text(EVENT_NAME, pageWidth / 2, 7.5, { align: 'center' });

  let cursorY = 17;

  // Header Box containing 4 official logos and titles
  const headerBoxH = 22;
  doc.setFillColor(245, 235, 225); // #F5EBE1 (Soft cream card)
  doc.setDrawColor(212, 191, 166);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, cursorY, contentWidth, headerBoxH, 1, 1, 'FD');

  // Draw 4 official logos in header box
  let logoX = marginX + 3.5;
  const logoY = cursorY + 3.5;

  if (roadshowLogo) {
    doc.addImage(roadshowLogo, 'PNG', logoX, logoY, 15, 15);
  }
  logoX += 18;

  if (undipLogo) {
    doc.addImage(undipLogo, 'PNG', logoX, logoY + 1.5, 12, 12);
  }
  logoX += 15;

  if (seradipLogo) {
    doc.addImage(seradipLogo, 'PNG', logoX, logoY + 1.5, 12, 12);
  }
  logoX += 15;

  if (gemaLogo) {
    doc.addImage(gemaLogo, 'PNG', logoX, logoY + 1.5, 12, 12);
  }

  // Header Title & Tagline next to logos
  const textLeftX = marginX + 66;
  doc.setFontSize(7.5);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(120, 53, 15); // Amber-900
  doc.text('UNIVERSITAS DIPONEGORO • ROADSHOW SERADIP 2027', textLeftX, cursorY + 6);

  doc.setTextColor(28, 25, 23); // #1C1917
  doc.setFontSize(15);
  doc.setFont(bodyFont, 'bold');
  doc.text(APP_NAME.toUpperCase(), textLeftX, cursorY + 13);

  doc.setFontSize(7.5);
  doc.setFont(bodyFont, 'normal');
  doc.setTextColor(180, 83, 9); // Amber-700
  doc.text(`“${TAGLINE}”`, textLeftX, cursorY + 18);

  // Sponsor logo(s) in empty right side of Page 1 header box (70% of Roadshow 15mm height, PNG with alpha)
  if (activeSponsors.length > 0) {
    const sponsorH = 15 * 0.7; // 10.5mm
    const sponsorY = cursorY + (headerBoxH - sponsorH) / 2;
    let rightCursorX = marginX + contentWidth - 3.5;
    for (let i = activeSponsors.length - 1; i >= 0; i--) {
      const sp = activeSponsors[i];
      const spUri = sponsorDataUris[i];
      if (!spUri) continue;
      const aspect = sp.width > 0 && sp.height > 0 ? sp.width / sp.height : 1;
      const sponsorW = sponsorH * aspect;
      const sponsorX = rightCursorX - sponsorW;
      doc.addImage(spUri, 'PNG', sponsorX, sponsorY, sponsorW, sponsorH);
      rightCursorX = sponsorX - 3;
    }
  }

  cursorY += headerBoxH + 4;

  // ---------------------------------------------------------------------------
  // 2. METADATA & PARTICIPANT STRIP
  // ---------------------------------------------------------------------------
  const metaStripH = 10;
  doc.setFillColor(254, 252, 232); // #FEFCE8
  doc.setDrawColor(245, 158, 11);
  doc.setLineWidth(0.2);
  doc.roundedRect(marginX, cursorY, contentWidth, metaStripH, 1, 1, 'FD');

  doc.setFontSize(7.2);
  doc.setFont(bodyFont, 'normal');
  doc.setTextColor(120, 53, 15);
  doc.text('Peserta:', marginX + 3.5, cursorY + 6.5);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(28, 25, 23);
  doc.text(cleanNickname || 'Calon Mahasiswa UNDIP 2027', marginX + 17, cursorY + 6.5);

  doc.setFont(bodyFont, 'normal');
  doc.setTextColor(120, 53, 15);
  doc.text('Tanggal Terbit:', marginX + 78, cursorY + 6.5);
  doc.setFont(monoFont, 'bold');
  doc.setTextColor(28, 25, 23);
  doc.text(todayStr, marginX + 98, cursorY + 6.5);

  doc.setFont(bodyFont, 'normal');
  doc.setTextColor(120, 53, 15);
  doc.text('ID Dokumen:', marginX + 128, cursorY + 6.5);
  doc.setFont(monoFont, 'bold');
  doc.setTextColor(28, 25, 23);
  doc.text(documentId, marginX + 148, cursorY + 6.5);

  cursorY += metaStripH + 4;

  // ---------------------------------------------------------------------------
  // 3. STAGE CLEAR RIBBON & DOMINANT INTEREST TITLE
  // ---------------------------------------------------------------------------
  const dominantInterest: InterestTitleResult = getInterestTitle(data.userSummary?.topRiasec);

  const ribbonH = 22;
  doc.setFillColor(36, 19, 12); // #24130C
  doc.setDrawColor(245, 158, 11); // #F59E0B
  doc.setLineWidth(0.4);
  doc.roundedRect(marginX, cursorY, contentWidth, ribbonH, 1, 1, 'FD');

  // Ribbon Title Tag
  doc.setFontSize(8);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(245, 158, 11);
  doc.text(`★ STAGE CLEAR — PROFIL MINAT: ${dominantInterest.title.toUpperCase()} ★`, marginX + 3.5, cursorY + 5.5);

  // Subtitle / Trait pair
  doc.setFontSize(7.2);
  doc.setFont(bodyFont, 'normal');
  doc.setTextColor(253, 230, 138);
  const riasecStr = data.userSummary?.topRiasec && data.userSummary.topRiasec.length > 0
    ? data.userSummary.topRiasec.map((r) => r.code).join(' / ')
    : 'R / I / A';
  doc.text(`Karakter Dominan: ${dominantInterest.subtitle}   |   Kode RIASEC: ${riasecStr}   |   Bidang: ${data.userSummary?.topDomain?.label || 'Umum'}`, marginX + 3.5, cursorY + 10.5);

  // Interest Narrative text wrapped
  doc.setFontSize(6.8);
  doc.setTextColor(241, 245, 249);
  const narrativeLines = doc.splitTextToSize(dominantInterest.narrative, contentWidth - 7);
  doc.text(narrativeLines[0] || dominantInterest.narrative, marginX + 3.5, cursorY + 15.5);
  if (narrativeLines[1]) {
    doc.text(narrativeLines[1], marginX + 3.5, cursorY + 19.5);
  }

  cursorY += ribbonH + 4.5;

  // ---------------------------------------------------------------------------
  // 4. TOP 3 PODIUM CARDS (DISTINCT REASONS & FACULTY COLORS)
  // ---------------------------------------------------------------------------
  const facultyLookup: Record<string, string> = {};
  data.faculties.forEach((f) => {
    facultyLookup[f.id] = f.name;
    facultyLookup[f.id.toLowerCase()] = f.name;
  });

  const top3Slice = rankedPrograms.slice(0, 3);
  const top3Comparison = getTopThreeComparison(
    safeDimScores,
    top3Slice.map((ps) => ({ programId: ps.programId, totalScore: ps.totalScore, tier: ps.tier })),
    data.programs,
    facultyLookup
  );

  doc.setFontSize(9);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(28, 25, 23);
  doc.text('1. Tiga Program Studi Paling Selaras (Top 3 Podium):', marginX, cursorY);
  cursorY += 3.5;

  const podiumCardStyles = [
    {
      cardBg: [254, 243, 199],      // Amber-100
      cardBorder: [245, 158, 11],   // Amber-500
      badgeBg: [245, 158, 11],      // Gold
      badgeText: [28, 25, 23],
      medalLabel: 'JUARA 1',
      titleColor: [120, 53, 15],
    },
    {
      cardBg: [241, 245, 249],      // Slate-100
      cardBorder: [148, 163, 184],  // Slate-400
      badgeBg: [203, 213, 225],     // Silver
      badgeText: [15, 23, 42],
      medalLabel: 'JUARA 2',
      titleColor: [30, 41, 59],
    },
    {
      cardBg: [255, 237, 213],      // Orange-100
      cardBorder: [251, 146, 60],   // Orange-400
      badgeBg: [180, 83, 9],        // Bronze
      badgeText: [255, 255, 255],
      medalLabel: 'JUARA 3',
      titleColor: [124, 45, 18],
    },
  ];

  const cardH = 25.5;
  const cardGap = 2.5;

  for (let i = 0; i < top3Slice.length; i++) {
    const ps = top3Slice[i];
    const prog = programMap.get(ps.programId);
    const fac = prog ? facultyMap.get(prog.facultyId.toLowerCase()) : null;
    const facName = fac?.name || prog?.facultyId || 'Universitas Diponegoro';
    const explanation = top3Comparison.explanations[i] || (prog
      ? getTopProgramExplanation(safeDimScores, prog, ps.totalScore, ps.tier, i + 1, facName)
      : null);
    const style = podiumCardStyles[i] || podiumCardStyles[0];

    // Card background
    doc.setFillColor(style.cardBg[0], style.cardBg[1], style.cardBg[2]);
    doc.setDrawColor(style.cardBorder[0], style.cardBorder[1], style.cardBorder[2]);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, cursorY, contentWidth, cardH, 1, 1, 'FD');

    // Faculty color indicator bar on left
    const facHex = getFacultyColor(prog?.facultyId || '');
    // Convert hex to rgb
    const facR = parseInt(facHex.slice(1, 3), 16) || 245;
    const facG = parseInt(facHex.slice(3, 5), 16) || 158;
    const facB = parseInt(facHex.slice(5, 7), 16) || 11;
    doc.setFillColor(facR, facG, facB);
    doc.rect(marginX, cursorY, 2.5, cardH, 'F');

    // Medal badge box
    const badgeW = 19;
    const badgeH = 6;
    doc.setFillColor(style.badgeBg[0], style.badgeBg[1], style.badgeBg[2]);
    doc.roundedRect(marginX + 4.5, cursorY + 2.8, badgeW, badgeH, 0.8, 0.8, 'F');

    doc.setFontSize(6);
    doc.setFont(bodyFont, 'bold');
    doc.setTextColor(style.badgeText[0], style.badgeText[1], style.badgeText[2]);
    doc.text(style.medalLabel, marginX + 4.5 + badgeW / 2, cursorY + 7, { align: 'center' });

    // Program Title (wrap up to 2 lines)
    doc.setFontSize(9);
    doc.setFont(bodyFont, 'bold');
    doc.setTextColor(style.titleColor[0], style.titleColor[1], style.titleColor[2]);
    const progNameLines = doc.splitTextToSize(prog?.name || ps.programId, contentWidth - 62);
    doc.text(progNameLines[0] || (prog?.name || ps.programId), marginX + 26, cursorY + 6.5);
    if (progNameLines[1]) {
      doc.text(progNameLines[1], marginX + 26, cursorY + 10.2);
    }

    // Faculty & Degree Level
    doc.setFontSize(6.8);
    doc.setFont(bodyFont, 'normal');
    doc.setTextColor(100, 116, 139);
    const facultyY = progNameLines[1] ? cursorY + 13.8 : cursorY + 10.5;
    doc.text(`${facName}  •  Jenjang ${prog?.degreeLevel || 'S1'}`, marginX + 26, facultyY);

    // Score & Tier on Right
    doc.setFontSize(7.5);
    doc.setFont(bodyFont, 'bold');
    doc.setTextColor(120, 53, 15);
    doc.text(`Tier ${ps.tier}`, pageWidth - marginX - 4, cursorY + 6.5, { align: 'right' });

    doc.setFontSize(11);
    doc.setFont(monoFont, 'bold');
    doc.setTextColor(style.titleColor[0], style.titleColor[1], style.titleColor[2]);
    doc.text(formatScoreComma(ps.totalScore), pageWidth - marginX - 4, cursorY + 12.5, { align: 'right' });

    // Distinct Primary Reason text (wrapped)
    doc.setFontSize(6.5);
    doc.setFont(bodyFont, 'normal');
    doc.setTextColor(51, 65, 85);
    const reasonText = explanation?.primaryReason || 'Karakter minatmu mendukung eksplorasi metode studi di program ini.';
    const reasonLines = doc.splitTextToSize(`Alasan: ${reasonText}`, contentWidth - 10);
    doc.text(reasonLines[0] || reasonText, marginX + 4.5, cursorY + 18.5);
    if (reasonLines[1]) {
      doc.text(reasonLines[1], marginX + 4.5, cursorY + 21.8);
    }

    cursorY += cardH + cardGap;
  }

  cursorY += 1.5;

  // ---------------------------------------------------------------------------
  // 5. TOP 3 COMPARISON CONTRAST & SCORE GAP BOX
  // ---------------------------------------------------------------------------
  const gapBoxH = 15;
  doc.setFillColor(245, 243, 255); // #F5F3FF (Light lavender)
  doc.setDrawColor(192, 132, 252); // #C084FC
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, cursorY, contentWidth, gapBoxH, 1, 1, 'FD');

  doc.setFontSize(7.5);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(107, 33, 168); // Purple-800
  doc.text('Perbandingan Dinamika Top 3 & Selisih Skor:', marginX + 3.5, cursorY + 4.5);

  doc.setFont(bodyFont, 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(68, 64, 60);
  const gapLine1 = `Selisih Skor: Juara 1 ke Juara 2 (+${top3Comparison.gap1_2.toFixed(1).replace('.', ',')}%)   |   Juara 2 ke Juara 3 (+${top3Comparison.gap2_3.toFixed(1).replace('.', ',')}%)`;
  doc.text(gapLine1, marginX + 3.5, cursorY + 8.2);

  const gapSummaryLines = doc.splitTextToSize(top3Comparison.comparisonSummary, contentWidth - 7);
  doc.text(gapSummaryLines[0] || top3Comparison.comparisonSummary, marginX + 3.5, cursorY + 12);

  cursorY += gapBoxH + 3.5;

  // ---------------------------------------------------------------------------
  // 6. CLICKABLE "LANGKAH SELANJUTNYA" STRIP
  // ---------------------------------------------------------------------------
  const nextStripH = 11.5;
  const nextStepsUrl = `${SITE_URL}/langkah-selanjutnya`;
  doc.setFillColor(254, 243, 199); // #FEF3C7
  doc.setDrawColor(245, 158, 11); // #F59E0B
  doc.roundedRect(marginX, cursorY, contentWidth, nextStripH, 1, 1, 'FD');

  doc.setFontSize(7.5);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(120, 53, 15);
  doc.text('Langkah Selanjutnya: Informasi UKT, Beasiswa & Kalender Seleksi Masuk UNDIP', marginX + 3.5, cursorY + 4.5);

  doc.setFont(bodyFont, 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(68, 64, 60);
  const infoText = 'Pelajari tarif UKT Gol. 1–8, beasiswa KIP-K & mitra, serta timeline resmi PMB UNDIP di: ';
  doc.text(infoText, marginX + 3.5, cursorY + 8.5);

  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(37, 99, 235); // Blue-600
  const urlDisplay = `${SHORT_URL}/langkah-selanjutnya`;
  doc.text(urlDisplay, marginX + 3.5 + doc.getTextWidth(infoText), cursorY + 8.5);

  // Clickable link annotation for next steps
  doc.link(marginX, cursorY, contentWidth, nextStripH, { url: nextStepsUrl });

  // ---------------------------------------------------------------------------
  // 7. PAGE 2+: FULL 65-PROGRAM RANKING TABLE (STRICTLY 0 PSDKU)
  // ---------------------------------------------------------------------------
  doc.addPage();
  drawPageBg();

  cursorY = 16;
  doc.setFontSize(10.5);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(28, 25, 23);
  doc.text(`2. Peringkat Program Studi (65 Jurusan Kampus Utama Semarang)`, marginX, cursorY);
  cursorY += 4;

  const prodiTableBody = rankedPrograms.map((ps, idx) => {
    const prog = programMap.get(ps.programId);
    const fac = prog ? facultyMap.get(prog.facultyId.toLowerCase()) : null;
    return [
      String(idx + 1),
      prog?.name || ps.programId,
      prog?.degreeLevel || 'S1',
      fac?.name || prog?.facultyId || '-',
      formatScoreComma(ps.totalScore),
      `Tier ${ps.tier}`,
    ];
  });

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX, top: 18, bottom: 16 },
    head: [['No', 'Program Studi', 'Jenjang', 'Fakultas / Sekolah', 'Skor', 'Tier']],
    body: prodiTableBody,
    theme: 'grid',
    showHead: 'everyPage',
    willDrawPage: () => {
      drawPageBg();
    },
    styles: {
      font: bodyFont,
      fontSize: 7.5,
      cellPadding: 1.6,
      textColor: [28, 25, 23],
      lineColor: [226, 217, 204],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [36, 19, 12], // #24130C
      textColor: [253, 230, 138], // #FDE68A
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'left',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 70 },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 50 },
      4: { cellWidth: 18, halign: 'right', fontStyle: 'bold' },
      5: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [245, 235, 225], // Soft cream zebra
    },
  });

  // ---------------------------------------------------------------------------
  // 8. FACULTY RANKINGS: HORIZONTAL BAR CHART VISUALIZATION (12 FAKULTAS)
  // ---------------------------------------------------------------------------
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let currentY = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 8 : cursorY + 10;

  // The bar chart needs ~110mm vertical height. If remaining page space < 110mm, create a fresh page.
  if (currentY > pageHeight - 110) {
    doc.addPage();
    drawPageBg();
    currentY = 16;
  }

  doc.setFontSize(10.5);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(28, 25, 23);
  doc.text('3. Peringkat Fakultas & Sekolah Vokasi (12 Fakultas — Visualisasi Skor Agregat Top 3 Jurusan)', marginX, currentY);
  currentY += 4;

  doc.setFontSize(7.2);
  doc.setFont(bodyFont, 'normal');
  doc.setTextColor(120, 113, 108);
  doc.text('Skor agregat dihitung dari rata-rata persentase keselarasan minat pada 3 program studi teratas di setiap fakultas.', marginX, currentY);
  currentY += 5;

  // Sort faculties by aggregateScore descending
  const sortedFaculties = [...(data.facultyScores || [])].sort((a, b) => b.aggregateScore - a.aggregateScore);

  const barChartBoxW = contentWidth;
  const barChartBoxH = sortedFaculties.length * 8.5 + 8;
  doc.setFillColor(254, 252, 248);
  doc.setDrawColor(212, 191, 166);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, currentY, barChartBoxW, barChartBoxH, 1.5, 1.5, 'FD');

  let barRowY = currentY + 6;
  const labelX = marginX + 4;
  const labelW = 48;
  const barStartX = labelX + labelW + 4;
  const maxBarW = 86; // Max horizontal length for 100%

  for (let idx = 0; idx < sortedFaculties.length; idx++) {
    const fs = sortedFaculties[idx];
    const fac = facultyMap.get(fs.facultyId.toLowerCase());
    const facName = fac?.name || fs.facultyId;
    const facShort = fac?.shortName || fs.facultyId.toUpperCase();
    const facHex = getFacultyColor(fs.facultyId);
    const fR = parseInt(facHex.slice(1, 3), 16) || 245;
    const fG = parseInt(facHex.slice(3, 5), 16) || 158;
    const fB = parseInt(facHex.slice(5, 7), 16) || 11;

    // Rank & Name Label
    doc.setFontSize(7);
    doc.setFont(bodyFont, 'bold');
    doc.setTextColor(28, 25, 23);
    const truncatedName = facName.length > 25 ? `${facName.slice(0, 24)}…` : facName;
    doc.text(`${idx + 1}. [${facShort}] ${truncatedName}`, labelX, barRowY + 4);

    // Bar background track
    doc.setFillColor(235, 225, 215);
    doc.rect(barStartX, barRowY + 1, maxBarW, 4.5, 'F');

    // Colored horizontal bar
    const barW = Math.max(2, (Math.min(100, fs.aggregateScore) / 100) * maxBarW);
    doc.setFillColor(fR, fG, fB);
    doc.rect(barStartX, barRowY + 1, barW, 4.5, 'F');

    // Tier badge box
    const tierX = barStartX + maxBarW + 4;
    doc.setFillColor(36, 19, 12);
    doc.roundedRect(tierX, barRowY + 1, 14, 4.5, 0.5, 0.5, 'F');
    doc.setFontSize(5.8);
    doc.setFont(bodyFont, 'bold');
    doc.setTextColor(253, 230, 138);
    doc.text(`Tier ${fs.tier}`, tierX + 7, barRowY + 4.2, { align: 'center' });

    // Score text
    const scoreX = tierX + 17;
    doc.setFontSize(7.2);
    doc.setFont(monoFont, 'bold');
    doc.setTextColor(28, 25, 23);
    doc.text(formatScoreComma(fs.aggregateScore), scoreX, barRowY + 4.2);

    barRowY += 8.5;
  }

  currentY += barChartBoxH + 8;

  // ---------------------------------------------------------------------------
  // 9. DEDICATED SERADIP CONTACT CARD ON FINAL PAGE (CLICKABLE ANNOTATIONS + OFFLINE QR)
  // ---------------------------------------------------------------------------
  if (currentY > pageHeight - 55) {
    doc.addPage();
    drawPageBg();
    currentY = 16;
  }

  doc.setFontSize(10.5);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(28, 25, 23);
  doc.text('4. Ngobrol Bareng Mahasiswa Aktif UNDIP (Tim SERADIP)', marginX, currentY);
  currentY += 4;

  const contactCardH = 44;
  doc.setFillColor(240, 253, 244); // #F0FDF4 (Light emerald)
  doc.setDrawColor(16, 185, 129); // #10B981
  doc.setLineWidth(0.4);
  doc.roundedRect(marginX, currentY, contentWidth, contactCardH, 1.5, 1.5, 'FD');

  // Subtitle
  doc.setFontSize(7.5);
  doc.setFont(bodyFont, 'normal');
  doc.setTextColor(6, 95, 70); // Emerald-800
  doc.text(
    'Punya pertanyaan tentang jurusan, kehidupan kampus Tembalang, atau tips seleksi masuk? Hubungi kakak-kakak mahasiswa SERADIP:',
    marginX + 4,
    currentY + 6
  );

  // Contact Persons from config/contact.ts
  const dian = CONTACTS.find((c) => c.id === 'dian') || CONTACTS[0];
  const cindy = CONTACTS.find((c) => c.id === 'cindy') || CONTACTS[1] || CONTACTS[0];

  const waMsg = `Halo Kak SERADIP, saya ingin konsultasi mengenai hasil rekomendasi jurusan UNDIP (${APP_NAME}) saya.`;
  const dianUrl = waLink('dian', waMsg);
  const cindyUrl = waLink('cindy', waMsg);

  // Mentor 1 (Kak Dian)
  const col1X = marginX + 4;
  const col1Y = currentY + 12;
  const mentorBoxW = 56;
  const mentorBoxH = 18;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(16, 185, 129);
  doc.setLineWidth(0.2);
  doc.roundedRect(col1X, col1Y, mentorBoxW, mentorBoxH, 1, 1, 'FD');

  doc.setFontSize(7.5);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(6, 95, 70);
  doc.text(`Kak ${dian.name} (SERADIP)`, col1X + 3.5, col1Y + 5.5);

  doc.setFontSize(6.8);
  doc.setFont(monoFont, 'normal');
  doc.setTextColor(4, 120, 87);
  doc.text(dian.display, col1X + 3.5, col1Y + 10.5);

  doc.setFillColor(37, 211, 102); // WhatsApp green
  doc.roundedRect(col1X + 3.5, col1Y + 12.2, 28, 4.2, 0.5, 0.5, 'F');
  doc.setFontSize(5.8);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Chat WhatsApp', col1X + 17.5, col1Y + 15.2, { align: 'center' });
  doc.link(col1X, col1Y, mentorBoxW, mentorBoxH, { url: dianUrl });

  // Mentor 2 (Kak Cindy)
  const col2X = col1X + mentorBoxW + 4;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(col2X, col1Y, mentorBoxW, mentorBoxH, 1, 1, 'FD');

  doc.setFontSize(7.5);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(6, 95, 70);
  doc.text(`Kak ${cindy.name} (SERADIP)`, col2X + 3.5, col1Y + 5.5);

  doc.setFontSize(6.8);
  doc.setFont(monoFont, 'normal');
  doc.setTextColor(4, 120, 87);
  doc.text(cindy.display, col2X + 3.5, col1Y + 10.5);

  doc.setFillColor(37, 211, 102);
  doc.roundedRect(col2X + 3.5, col1Y + 12.2, 28, 4.2, 0.5, 0.5, 'F');
  doc.setFontSize(5.8);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Chat WhatsApp', col2X + 17.5, col1Y + 15.2, { align: 'center' });
  doc.link(col2X, col1Y, mentorBoxW, mentorBoxH, { url: cindyUrl });

  // Instagram Card
  const igX = col2X + mentorBoxW + 4;
  const igBoxW = contentWidth - (igX - marginX) - 26;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(16, 185, 129);
  doc.roundedRect(igX, col1Y, igBoxW, mentorBoxH, 1, 1, 'FD');

  doc.setFontSize(7.2);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(6, 95, 70);
  doc.text('Instagram Resmi:', igX + 3.5, col1Y + 5.5);

  doc.setFontSize(6.8);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(225, 48, 108); // Instagram pink
  doc.text(INSTAGRAM.handle, igX + 3.5, col1Y + 10.5);

  doc.setFillColor(225, 48, 108);
  doc.roundedRect(igX + 3.5, col1Y + 12.2, 24, 4.2, 0.5, 0.5, 'F');
  doc.setFontSize(5.8);
  doc.setFont(bodyFont, 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('Buka IG', igX + 15.5, col1Y + 15.2, { align: 'center' });
  doc.link(igX, col1Y, igBoxW, mentorBoxH, { url: INSTAGRAM.url });

  // Offline QR Code (Zero network required)
  const qrX = marginX + contentWidth - 22;
  const qrY = col1Y;
  const qrSize = 18;

  try {
    const qrDataUrl = await QRCode.toDataURL(SITE_URL, {
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#065F46', light: '#FFFFFF' },
    });
    doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
  } catch (err) {
    console.warn('[pdfGenerator] QR code rendering failed:', err);
    doc.setFillColor(255, 255, 255);
    doc.rect(qrX, qrY, qrSize, qrSize, 'F');
  }

  // Bottom note inside contact card
  doc.setFontSize(6.2);
  doc.setFont(bodyFont, 'normal');
  doc.setTextColor(6, 95, 70);
  doc.text(
    `Konsultasi gratis tanpa pungutan biaya. Sedulur Serang Diponegoro (SERADIP) siap membimbing adik-adik calon mahasiswa.`,
    marginX + 4,
    currentY + contactCardH - 4.5
  );

  // ---------------------------------------------------------------------------
  // 10. RUNNING HEADERS, FOOTERS & PAGE NUMBERS (ACROSS ALL PAGES)
  // ---------------------------------------------------------------------------
  const totalPages = doc.getNumberOfPages();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Running Header (pages 2+)
    if (i > 1) {
      doc.setFillColor(36, 19, 12);
      doc.rect(0, 0, pageWidth, 7.5, 'F');
      doc.setTextColor(253, 230, 138);
      doc.setFontSize(6.8);
      doc.setFont(bodyFont, 'bold');
      doc.text(`${APP_NAME} — ${EVENT_NAME}`, marginX, 5.2);
      doc.text(todayStr, pageWidth - marginX, 5.2, { align: 'right' });
    }

    // Running 1-Line Footer on EVERY page
    doc.setDrawColor(212, 191, 166);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 8, pageWidth - marginX, pageHeight - 8);

    doc.setFontSize(6.5);
    doc.setFont(bodyFont, 'normal');
    doc.setTextColor(120, 113, 108);

    const footerDisclaimer = `Hasil eksplorasi minat akademik — bukan tes psikologi resmi. Dicetak otomatis via ${SHORT_URL}.`;
    doc.text(footerDisclaimer, marginX, pageHeight - 4.2);

    const pageNumText = `Halaman ${i} dari ${totalPages}`;
    doc.text(pageNumText, pageWidth - marginX, pageHeight - 4.2, { align: 'right' });
  }

  // Return generated PDF as Blob
  return doc.output('blob');
}

/**
 * Initiates download of the generated PDF Blob or Web Share fallback.
 */
export async function downloadOrSharePdf(
  blob: Blob,
  fileName: string = `hasil-seek-${getPdfDateString()}.pdf`
): Promise<'downloaded'> {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 400);

  return 'downloaded';
}
