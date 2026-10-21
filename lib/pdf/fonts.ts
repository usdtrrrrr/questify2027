// lib/pdf/fonts.ts — Font registration for React-PDF using local static Roboto TTF fonts
import path from 'path';
import { Font } from '@react-pdf/renderer';

let fontsRegistered = false;

export function ensurePdfFontsRegistered(): void {
  if (fontsRegistered) return;

  const regularPath = path.join(process.cwd(), 'public/fonts/Roboto-Regular.ttf');
  const boldPath = path.join(process.cwd(), 'public/fonts/Roboto-Bold.ttf');

  Font.register({
    family: 'Roboto',
    fonts: [
      { src: regularPath, fontWeight: 'normal' },
      { src: boldPath, fontWeight: 'bold' }
    ]
  });

  // Preserve whole Vietnamese words without arbitrary hyphenation
  Font.registerHyphenationCallback((word: string) => [word]);

  fontsRegistered = true;
}
