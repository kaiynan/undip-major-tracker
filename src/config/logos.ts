/**
 * Single Source of Truth for Official Logos
 * Round 12 — Seek The Unseen
 *
 * Defines the 4 official visual identities:
 * 1. Roadshow 2027 — Primary app and event identity
 * 2. SERADIP — Organizer (Sedulur Serang Diponegoro)
 * 3. Gema Saujana — Cabinet identity (Kabinet Sedulur Serang Diponegoro)
 * 4. UNDIP — Academic institution (Universitas Diponegoro)
 */

export interface BrandLogo {
  id: 'roadshow' | 'seradip' | 'gema-saujana' | 'undip';
  name: string;
  shortName?: string;
  role: 'primary' | 'organizer' | 'cabinet' | 'partner' | 'institution';
  description: string;
  src: string;
  width: number;
  height: number;
  alt: string;
}

export const LOGO_ROADSHOW: BrandLogo = {
  id: 'roadshow',
  name: 'Roadshow 2027',
  shortName: 'Roadshow',
  role: 'primary',
  description: 'Identitas Utama Aplikasi & Acara Roadshow 2027',
  src: '/logos/roadshow.png',
  width: 841,
  height: 841,
  alt: 'Logo Roadshow 2027 — Seek The Unseen',
};

export const LOGO_SERADIP: BrandLogo = {
  id: 'seradip',
  name: 'Sedulur Serang Diponegoro',
  shortName: 'SERADIP',
  role: 'organizer',
  description: 'Penyelenggara Roadshow',
  src: '/logos/seradip.png',
  width: 500,
  height: 500,
  alt: 'Logo Sedulur Serang Diponegoro (SERADIP)',
};

export const LOGO_GEMA_SAUJANA: BrandLogo = {
  id: 'gema-saujana',
  name: 'Gema Saujana',
  role: 'cabinet',
  description: 'Kabinet Sedulur Serang Diponegoro',
  src: '/logos/gema-saujana.png',
  width: 635,
  height: 633,
  alt: 'Logo Gema Saujana — Kabinet Sedulur Serang Diponegoro',
};

export const LOGO_UNDIP: BrandLogo = {
  id: 'undip',
  name: 'Universitas Diponegoro',
  shortName: 'UNDIP',
  role: 'institution',
  description: 'Institusi Pendidikan Tinggi',
  src: '/logos/undip.png',
  width: 224,
  height: 224,
  alt: 'Logo Universitas Diponegoro (UNDIP)',
};

export const OFFICIAL_LOGOS = [
  LOGO_ROADSHOW,
  LOGO_SERADIP,
  LOGO_GEMA_SAUJANA,
  LOGO_UNDIP,
] as const;
