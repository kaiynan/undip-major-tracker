export interface Sponsor {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
  alt: string;
}

export const SPONSORS: Sponsor[] = [
  {
    id: 'student-center',
    name: 'Student Center',
    src: '/logos/sponsors/student-center.png',
    width: 512,
    height: 178,
    alt: 'Logo Sponsor Student Center',
  },
];
