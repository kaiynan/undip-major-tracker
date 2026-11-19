/**
 * Whimsical Brand Palette Design Tokens (Prompt K / Prompt L)
 *
 * Centralized color tokens for Seek The Unseen:
 * - Sunshine Gold (Primary Gold Accent / Rank 1)
 * - Cloud Mist / Misty Sage (Neutral Light / Silver Accent / Rank 2)
 * - Apricot (Warm Terracotta / Bronze Accent / Rank 3)
 * - Dark & Neutral surfaces
 * - Theme definitions: Golden Hour, Petal, Meadow
 */

export const PALETTE = {
  // Brand Key Accents
  sunshineGold: '#F59E0B',
  sunshineGoldHover: '#FBBF24',
  sunshineGoldLight: '#FEF3C7',
  sunshineGoldBorder: '#FDE68A',

  cloudMist: '#CBD5E1',
  mistySage: '#94A3B8',
  mistySageLight: '#F1F5F9',
  mistySageBorder: '#E2E8F0',

  apricot: '#FB923C',
  apricotDark: '#C2410C',
  apricotLight: '#FFEDD5',
  apricotBorder: '#FDBA74',

  // Rank Analogues (No blues allowed for rank accents)
  rank1Gold: '#F59E0B',
  rank2Silver: '#CBD5E1',
  rank3Bronze: '#FB923C',

  // Universal Light Plates (for institutional logos contrast)
  plateBg: '#FFFBEB',
  plateBorder: '#FDE68A',
  plateText: '#1C1917',

  // Common UI neutrals
  white: '#FFFFFF',
  black: '#000000',
  charcoal: '#0F0804',
  darkCardBg1: '#1F110B',
  darkCardBg2: '#160C07',
  cardBorderWarm: '#78350F',
  cardBorderGlow: '#F59E0B',
  textSecondaryWarm: '#FDE68A',
  textMutedWarm: '#FEF3C7',
  disclaimerYellow: '#FEF08A',
} as const;

export interface ThemeColors {
  id: 'golden-hour' | 'petal' | 'meadow';
  name: string;
  bgStops: [number, string][];
  outerBorder: string;
  innerBorder: string;
  cornerSquare: string;
  horizonColors: string[];
  ribbonBg: string;
  ribbonBorder: string;
  ribbonText: string;
  cardBg1: string;
  cardBg2: string;
  cardBorder1: string;
  cardBorder2: string;
  goldMedal: string;
  silverMedal: string;
  bronzeMedal: string;
  accentText: string;
  starColor: string;
  plateBg: string;
  plateBorder: string;
  taglineColor: string;
}

export const THEME_PALETTES: Record<string, ThemeColors> = {
  'golden-hour': {
    id: 'golden-hour',
    name: 'Golden Hour (Bawaan)',
    bgStops: [
      [0, '#100704'],
      [0.22, '#241007'],
      [0.48, '#451A08'],
      [0.72, '#7C2D12'],
      [0.86, '#9A3412'],
      [1, '#1A0E08'],
    ],
    outerBorder: '#78350F',
    innerBorder: '#F59E0B',
    cornerSquare: '#FDE68A',
    horizonColors: ['#5C2323', '#78350F', '#9A3412', '#B45309', '#D97706'],
    ribbonBg: '#F59E0B',
    ribbonBorder: '#FDE68A',
    ribbonText: '#1A0E08',
    cardBg1: '#26130B',
    cardBg2: '#1D0D07',
    cardBorder1: '#F59E0B',
    cardBorder2: '#78350F',
    goldMedal: PALETTE.rank1Gold,
    silverMedal: PALETTE.rank2Silver,
    bronzeMedal: PALETTE.rank3Bronze,
    accentText: '#FDE68A',
    starColor: '#FDE68A',
    plateBg: '#FFFBEB',
    plateBorder: '#FDE68A',
    taglineColor: '#FEF3C7',
  },
  petal: {
    id: 'petal',
    name: 'Petal (Blossom Rose)',
    bgStops: [
      [0, '#17060F'],
      [0.24, '#2B0D1C'],
      [0.52, '#501435'],
      [0.75, '#731C4C'],
      [0.88, '#8D245E'],
      [1, '#1B0813'],
    ],
    outerBorder: '#731C4C',
    innerBorder: '#F472B6',
    cornerSquare: '#FDF2F8',
    horizonColors: ['#3F0C2A', '#5E133F', '#7E1B54', '#A2286E', '#F472B6'],
    ribbonBg: '#F472B6',
    ribbonBorder: '#FDF2F8',
    ribbonText: '#17060F',
    cardBg1: '#260B1C',
    cardBg2: '#1A0613',
    cardBorder1: '#F472B6',
    cardBorder2: '#731C4C',
    goldMedal: PALETTE.rank1Gold,
    silverMedal: PALETTE.rank2Silver,
    bronzeMedal: PALETTE.rank3Bronze,
    accentText: '#FDF2F8',
    starColor: '#FDF2F8',
    plateBg: '#FFF5F8',
    plateBorder: '#FBCFE8',
    taglineColor: '#FCE7F3',
  },
  meadow: {
    id: 'meadow',
    name: 'Meadow (Misty Pine & Sage)',
    bgStops: [
      [0, '#04120D'],
      [0.24, '#0A241B'],
      [0.52, '#143D2F'],
      [0.75, '#1E5441'],
      [0.88, '#26664F'],
      [1, '#071812'],
    ],
    outerBorder: '#143D2F',
    innerBorder: '#34D399',
    cornerSquare: '#ECFDF5',
    horizonColors: ['#0A241B', '#143D2F', '#1E5441', '#287359', '#34D399'],
    ribbonBg: '#34D399',
    ribbonBorder: '#ECFDF5',
    ribbonText: '#04120D',
    cardBg1: '#0B2118',
    cardBg2: '#061610',
    cardBorder1: '#34D399',
    cardBorder2: '#143D2F',
    goldMedal: PALETTE.rank1Gold,
    silverMedal: PALETTE.rank2Silver,
    bronzeMedal: PALETTE.rank3Bronze,
    accentText: '#D1FAE5',
    starColor: '#ECFDF5',
    plateBg: '#F0FDF4',
    plateBorder: '#A7F3D0',
    taglineColor: '#D1FAE5',
  },
};
