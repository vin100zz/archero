// Built-in vector placeholders, in the target palette.
// Each entry can be replaced by a ChatGPT sprite: drop a PNG with the same key
// in public/assets/sprites/ (see tools/sprites.mjs) and it wins at boot.

export interface SpriteDef {
  w: number;
  h: number;
  svg: string;
}

const OUT = '#1E1424';

const wrap = (vb: string, w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}">${body}</svg>`;

/* ---------------- Hero: Mèche, a young lamplighter ---------------- */
function hero(lit: boolean): string {
  const glass = lit ? '#FFE08A' : '#4A3B52';
  const eyes = lit
    ? `<ellipse cx="42" cy="32" rx="2.3" ry="3.1" fill="${OUT}"/><ellipse cx="55" cy="32" rx="2.3" ry="3.1" fill="${OUT}"/>
       <circle cx="42.8" cy="30.9" r=".85" fill="#fff"/><circle cx="55.8" cy="30.9" r=".85" fill="#fff"/>
       <path d="M46 39 Q48.5 40.6 51 39" stroke="${OUT}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
    : `<path d="M39.5 32.5 Q42 34 44.5 32.5 M52.5 32.5 Q55 34 57.5 32.5" stroke="${OUT}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
       <path d="M46 40 Q48.5 38.8 51 40" stroke="${OUT}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  const smoke = lit ? '' : `<path d="M84 42 C80 36 88 32 84 26 C81 22 85 19 86 16" fill="none" stroke="#8D8193" stroke-width="2.4" stroke-linecap="round"/>`;
  return `
    <ellipse cx="40" cy="88" rx="7" ry="4.5" fill="#2A1B22"/>
    <ellipse cx="56" cy="88" rx="7" ry="4.5" fill="#2A1B22"/>
    <path d="M30 52 Q32 46 40 45 H56 Q64 46 66 52 L70 84 Q48 90 26 84 Z" fill="#4A3358" stroke="${OUT}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M48 48 V86" stroke="${OUT}" stroke-width="2"/>
    <path d="M30 80 Q48 85 66 80" stroke="#5E4470" stroke-width="2.5" fill="none"/>
    <circle cx="44" cy="62" r="1.9" fill="#E8B04A"/><circle cx="44" cy="72" r="1.9" fill="#E8B04A"/>
    <path d="M34 50 L62 77" stroke="#8C5A2E" stroke-width="4" stroke-linecap="round"/>
    <rect x="57" y="72" width="11" height="9" rx="2" fill="#A86B36" stroke="${OUT}" stroke-width="2"/>
    <path d="M36 46 Q48 53 60 46 Q60 41 48 42 Q36 41 36 46 Z" fill="#D9573B" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M55 48 L60 61 L53 58 Z" fill="#D9573B" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="29" cy="63" rx="5" ry="8" fill="#4A3358" stroke="${OUT}" stroke-width="2.5"/>
    <circle cx="29" cy="71" r="3.6" fill="#F2C9A0" stroke="${OUT}" stroke-width="2"/>
    <ellipse cx="67" cy="60" rx="5" ry="8" fill="#4A3358" stroke="${OUT}" stroke-width="2.5"/>
    <path d="M70 67 L81 39" stroke="#6B4A2E" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="70" cy="66" r="3.6" fill="#F2C9A0" stroke="${OUT}" stroke-width="2"/>
    <path d="M81 39 Q85 39 85 44" stroke="#2A1B22" stroke-width="2" fill="none"/>
    <rect x="79" y="44" width="11" height="14" rx="2.2" fill="${glass}" stroke="#2A1B22" stroke-width="2.5"/>
    <path d="M77.5 44 H91.5 M77.5 58 H91.5" stroke="#2A1B22" stroke-width="3.2" stroke-linecap="round"/>
    ${smoke}
    <circle cx="48" cy="28" r="17" fill="#F2C9A0" stroke="${OUT}" stroke-width="3"/>
    <path d="M31 29 Q29 10 48 9 Q67 10 65 29 Q61 20 53 19 Q45 24 35 24 Z" fill="#3B2A2A" stroke="${OUT}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M47 15 Q39 22 41.5 33 Q45.5 26 53 21 Z" fill="#E07A2E" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    ${eyes}
    <ellipse cx="38" cy="37" rx="2.6" ry="1.4" fill="#F0A89A" opacity=".8"/>
    <ellipse cx="59" cy="37" rx="2.6" ry="1.4" fill="#F0A89A" opacity=".8"/>`;
}

/* ---------------- Enemies ---------------- */
const goutte = `
  <path d="M21 52 Q20 60 24 60 Q28 60 27 52 Z" fill="#2E2433" stroke="#120C14" stroke-width="2"/>
  <path d="M38 53 Q38 58 41 58 Q44 58 43 52 Z" fill="#2E2433" stroke="#120C14" stroke-width="2"/>
  <path d="M32 9 C38 19 50 27 50 41 C50 51 42 55.5 32 55.5 C22 55.5 14 51 14 41 C14 27 26 19 32 9 Z" fill="#2E2433" stroke="#120C14" stroke-width="2.5"/>
  <path d="M21 33 C22.5 28 25.5 24 28.5 20.5" fill="none" stroke="#6D5A78" stroke-width="2.6" stroke-linecap="round"/>
  <ellipse cx="32" cy="40" rx="8.5" ry="7.5" fill="#F2A93B" stroke="#120C14" stroke-width="2"/>
  <ellipse cx="32" cy="40.5" rx="2.4" ry="5.2" fill="#120C14"/>
  <path d="M22.5 30.5 Q31 29 41.5 33" fill="none" stroke="#120C14" stroke-width="3" stroke-linecap="round"/>`;

const mouchard = `
  <path d="M29 32 L6 20 L11 30 L3 36 L15 38 L13 47 L29 39 Z" fill="#3B2F44" stroke="#120C14" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M35 32 L58 20 L53 30 L61 36 L49 38 L51 47 L35 39 Z" fill="#3B2F44" stroke="#120C14" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M25 29 L23.5 19 L30 26 Z" fill="#2E2433" stroke="#120C14" stroke-width="2" stroke-linejoin="round"/>
  <path d="M39 29 L40.5 19 L34 26 Z" fill="#2E2433" stroke="#120C14" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="32" cy="35" r="10.5" fill="#2E2433" stroke="#120C14" stroke-width="2.5"/>
  <circle cx="28.3" cy="33.5" r="2.4" fill="#FF6B5A"/>
  <circle cx="35.7" cy="33.5" r="2.4" fill="#FF6B5A"/>
  <path d="M30.6 40 L32 43.6 L33.4 40 Z" fill="#F3E3C3"/>`;

const fumerolle = `
  <circle cx="29" cy="12" r="5.5" fill="#5A4A63" opacity=".85"/>
  <circle cx="37" cy="6.5" r="4" fill="#5A4A63" opacity=".6"/>
  <path d="M18 57 L22 26 H42 L46 57 Z" fill="#4A3B52" stroke="#120C14" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M21.2 36 H42.8 M19.9 47 H44.1 M30 26 V36 M27 47 V57 M38 47 V57" stroke="#2E2433" stroke-width="1.6"/>
  <rect x="17" y="19" width="30" height="8" rx="2" fill="#5E4C68" stroke="#120C14" stroke-width="2.5"/>
  <ellipse cx="32" cy="21.5" rx="10" ry="2.3" fill="#A35BD1"/>
  <path d="M24.5 40 L29.5 42.5 M39.5 40 L34.5 42.5" stroke="#D49BF2" stroke-width="2.6" stroke-linecap="round"/>`;

const belier = `
  <path d="M16 26 Q16 18 24 18 H40 Q48 18 48 26 V46 Q48 54 40 54 H24 Q16 54 16 46 Z" fill="#5A4A63" stroke="#120C14" stroke-width="2.5"/>
  <path d="M20 22 C10 18 8 32 16 32 M44 22 C54 18 56 32 48 32" fill="none" stroke="#120C14" stroke-width="8" stroke-linecap="round"/>
  <path d="M20 22 C10 18 8 32 16 32 M44 22 C54 18 56 32 48 32" fill="none" stroke="#C9B79C" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M21 25 H43" stroke="#7A6886" stroke-width="2" stroke-linecap="round"/>
  <path d="M22 37 L28 39.5 M42 37 L36 39.5" stroke="#FF6B5A" stroke-width="3" stroke-linecap="round"/>
  <path d="M26 47 H38" stroke="#120C14" stroke-width="2.5" stroke-linecap="round"/>`;

const scindeur = `
  <circle cx="25" cy="39" r="14" fill="#4B3A57" stroke="#120C14" stroke-width="2.5"/>
  <circle cx="40" cy="34" r="13" fill="#4B3A57" stroke="#120C14" stroke-width="2.5"/>
  <path d="M33 22 L31 30 L35 36 L31 44 L33 52" fill="none" stroke="#120C14" stroke-width="2"/>
  <circle cx="24" cy="39" r="3.4" fill="#F2A93B"/><circle cx="42" cy="33" r="3.4" fill="#F2A93B"/>
  <circle cx="24" cy="39" r="1.3" fill="#120C14"/><circle cx="42" cy="33" r="1.3" fill="#120C14"/>`;

const portecloche = `
  <path d="M32 12 C38 20 48 26 48 38 C48 48 41 52 32 52 C23 52 16 48 16 38 C16 26 26 20 32 12 Z" fill="#2E2433" stroke="#120C14" stroke-width="2.5"/>
  <circle cx="27" cy="35" r="2.6" fill="#F2A93B"/><circle cx="37" cy="35" r="2.6" fill="#F2A93B"/>
  <path d="M9 54 Q9 30 32 28 Q55 30 55 54 Z" fill="#BFE3F0" fill-opacity=".26" stroke="#CFE7F2" stroke-width="2.5"/>
  <path d="M15 47 Q17 37 25 33.5" fill="none" stroke="#FFFFFF" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>
  <path d="M7 54.5 H57" stroke="#8C6A3A" stroke-width="3.5" stroke-linecap="round"/>`;

const lustre = `
  <path d="M32 0 V16" stroke="#6E6878" stroke-width="2"/>
  <path d="M32 16 L13 33 M32 16 L51 33 M32 16 V40" stroke="#6E6878" stroke-width="1.6"/>
  <ellipse cx="32" cy="34" rx="22" ry="6.5" fill="none" stroke="#120C14" stroke-width="6"/>
  <ellipse cx="32" cy="34" rx="22" ry="6.5" fill="none" stroke="#B7793A" stroke-width="3"/>
  <rect x="10" y="22" width="6" height="11" rx="1.5" fill="#E6D4B0" stroke="#120C14" stroke-width="1.6"/>
  <rect x="29" y="25" width="6" height="11" rx="1.5" fill="#E6D4B0" stroke="#120C14" stroke-width="1.6"/>
  <rect x="48" y="22" width="6" height="11" rx="1.5" fill="#E6D4B0" stroke="#120C14" stroke-width="1.6"/>
  <path d="M13 12 C15.5 15.5 16.5 18 15.5 20 C15 21.4 11 21.4 10.5 20 C9.5 18 10.5 15.5 13 12 Z M32 15 C34.5 18.5 35.5 21 34.5 23 C34 24.4 30 24.4 29.5 23 C28.5 21 29.5 18.5 32 15 Z M51 12 C53.5 15.5 54.5 18 53.5 20 C53 21.4 49 21.4 48.5 20 C47.5 18 48.5 15.5 51 12 Z" fill="#C27FE3" stroke="#120C14" stroke-width="1.2"/>
  <path d="M25 41 Q32 58 39 41 Z" fill="#4C4655" stroke="#120C14" stroke-width="2"/>
  <circle cx="29.5" cy="45" r="1.6" fill="#CFE7F2"/><circle cx="34.5" cy="45" r="1.6" fill="#CFE7F2"/>`;

const eteignoir = `
  <path d="M44 30 C55 31 59 21 55 13" fill="none" stroke="#120C14" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M44 30 C55 31 59 21 55 13" fill="none" stroke="#6E6878" stroke-width="3" stroke-linecap="round"/>
  <path d="M24 53 Q21 58 25 62 M40 53 Q43 58 39 62" fill="none" stroke="#5A5464" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M32 6 L50 46 Q32 53 14 46 Z" fill="#4C4655" stroke="#120C14" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M29.5 13 L20 38" stroke="#7D7688" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="32" cy="47" rx="19.5" ry="5.5" fill="#2A2630" stroke="#120C14" stroke-width="2.5"/>
  <ellipse cx="32" cy="36" rx="9" ry="6.5" fill="#120C14"/>
  <circle cx="28.5" cy="35.5" r="2.1" fill="#CFE7F2"/>
  <circle cx="35.5" cy="35.5" r="2.1" fill="#CFE7F2"/>
  <circle cx="32" cy="6" r="3.2" fill="#6E6878" stroke="#120C14" stroke-width="2"/>`;

/* ---------------- Props ---------------- */
const crate = `
  <rect x="3" y="14" width="42" height="42" rx="3" fill="#6B4A2E" stroke="#1E1424" stroke-width="2.5"/>
  <rect x="3" y="4" width="42" height="24" rx="3" fill="#8C643E" stroke="#1E1424" stroke-width="2.5"/>
  <path d="M8 8 L40 24 M40 8 L8 24" stroke="#5A3D24" stroke-width="3"/>
  <path d="M3 28 H45" stroke="#1E1424" stroke-width="2"/>
  <path d="M10 34 V52 M24 34 V52 M38 34 V52" stroke="#5A3D24" stroke-width="2"/>`;

const pillar = `
  <rect x="8" y="76" width="32" height="8" rx="2" fill="#2E2433" stroke="#1E1424" stroke-width="2"/>
  <rect x="11" y="26" width="26" height="52" fill="#5E4C68" stroke="#1E1424" stroke-width="2.5"/>
  <path d="M18 28 V76 M30 28 V76" stroke="#4A3B52" stroke-width="2.5"/>
  <rect x="7" y="20" width="34" height="9" rx="2" fill="#6E5B78" stroke="#1E1424" stroke-width="2.5"/>
  <rect x="19" y="8" width="10" height="13" rx="2" fill="#F3E3C3" stroke="#1E1424" stroke-width="2"/>
  <path d="M20 12 Q21 16 22.5 13" fill="#FFF6E2"/>
  <path d="M24 8 V5" stroke="#1E1424" stroke-width="1.6"/>`;

const altar = `
  <ellipse cx="56" cy="100" rx="40" ry="9" fill="#1B1420"/>
  <path d="M26 98 L32 60 H80 L86 98 Z" fill="#5E4C68" stroke="#1E1424" stroke-width="3" stroke-linejoin="round"/>
  <path d="M34 74 H78 M30 88 H82" stroke="#4A3B52" stroke-width="2.5"/>
  <rect x="24" y="52" width="64" height="12" rx="3" fill="#6E5B78" stroke="#1E1424" stroke-width="3"/>
  <path d="M34 52 Q34 34 56 32 Q78 34 78 52 Z" fill="#8C6A3A" stroke="#1E1424" stroke-width="3"/>
  <path d="M40 46 Q56 40 72 46" stroke="#B7793A" stroke-width="3" fill="none"/>
  <path d="M56 6 C64 16 70 22 68 31 C67 36 62 38 56 38 C50 38 45 36 44 31 C42 22 48 16 56 6 Z" fill="#F2A93B" stroke="#1E1424" stroke-width="2.5"/>
  <path d="M56 16 C60 21 62 25 61 29 C60.4 32 58.5 33.5 56 33.5 C53.5 33.5 51.6 32 51 29 C50 25 52 21 56 16 Z" fill="#FFE08A"/>
  <path d="M50 70 L56 64 L62 70 L56 82 Z" fill="#9FD3C7" stroke="#1E1424" stroke-width="2"/>`;

const merchant = `
  <ellipse cx="70" cy="112" rx="58" ry="8" fill="#1B1420"/>
  <path d="M18 50 H122 L116 108 H24 Z" fill="#6B4A2E" stroke="#1E1424" stroke-width="3" stroke-linejoin="round"/>
  <path d="M24 70 H116 M22 88 H118" stroke="#5A3D24" stroke-width="3"/>
  <circle cx="34" cy="108" r="9" fill="#3B2A2A" stroke="#1E1424" stroke-width="3"/>
  <circle cx="106" cy="108" r="9" fill="#3B2A2A" stroke="#1E1424" stroke-width="3"/>
  <path d="M24 50 V22 M116 50 V22" stroke="#4A3358" stroke-width="5"/>
  <path d="M10 26 L70 8 L130 26 Z" fill="#D9573B" stroke="#1E1424" stroke-width="3" stroke-linejoin="round"/>
  <path d="M10 26 H130 L126 34 Q118 38 110 34 Q102 38 94 34 Q86 38 78 34 Q70 38 62 34 Q54 38 46 34 Q38 38 30 34 Q22 38 14 34 Z" fill="#F3E3C3" stroke="#1E1424" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="70" cy="56" r="14" fill="#F2C9A0" stroke="#1E1424" stroke-width="2.5"/>
  <path d="M54 56 Q52 36 70 36 Q88 36 86 56 Q80 46 70 46 Q60 46 54 56 Z" fill="#8D8193" stroke="#1E1424" stroke-width="2.5"/>
  <path d="M64 58 Q66 60 68 58 M72 58 Q74 60 76 58" stroke="#1E1424" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <path d="M66 65 Q70 67 74 65" stroke="#1E1424" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <circle cx="42" cy="60" r="7" fill="#E8B04A" stroke="#1E1424" stroke-width="2"/>
  <path d="M96 52 L104 60 L96 70 L88 60 Z" fill="#9FD3C7" stroke="#1E1424" stroke-width="2" stroke-linejoin="round"/>
  <rect x="104" y="60" width="10" height="12" rx="2" fill="#D9573B" stroke="#1E1424" stroke-width="2"/>`;

/* ---------------- Items ---------------- */
function lanterne(metal: string, metalDark: string, glass: string): string {
  return `
    <circle cx="24" cy="5" r="3.2" fill="none" stroke="#1E1424" stroke-width="4"/>
    <circle cx="24" cy="5" r="3.2" fill="none" stroke="${metal}" stroke-width="2"/>
    <path d="M14 14 L18 8 H30 L34 14 Z" fill="${metal}" stroke="#1E1424" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="14" y="14" width="20" height="22" rx="2" fill="${glass}" stroke="#1E1424" stroke-width="2.4"/>
    <path d="M24 18 C27 22 28.5 25 27.5 28 C27 30 21 30 20.5 28 C19.5 25 21 22 24 18 Z" fill="#F2A93B"/>
    <path d="M19 14 V36 M29 14 V36" stroke="${metalDark}" stroke-width="1.8"/>
    <rect x="11" y="36" width="26" height="6" rx="2" fill="${metal}" stroke="#1E1424" stroke-width="2.2"/>`;
}
function manteau(cloth: string, clothDark: string, trim: string): string {
  return `
    <path d="M16 8 Q24 12 32 8 L40 14 L44 40 Q24 46 4 40 L8 14 Z" fill="${cloth}" stroke="#1E1424" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M24 12 V43" stroke="${clothDark}" stroke-width="2"/>
    <path d="M16 8 L24 18 L32 8" fill="none" stroke="${trim}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="21" cy="24" r="1.6" fill="#E8B04A"/><circle cx="21" cy="32" r="1.6" fill="#E8B04A"/>
    <path d="M8 14 L4 30 M40 14 L44 30" stroke="${clothDark}" stroke-width="2"/>`;
}
function anneau(gem: string): string {
  return `
    <circle cx="24" cy="29" r="11" fill="none" stroke="#1E1424" stroke-width="7"/>
    <circle cx="24" cy="29" r="11" fill="none" stroke="#E8B04A" stroke-width="3.6"/>
    <path d="M24 7 L31 14.5 L24 22 L17 14.5 Z" fill="${gem}" stroke="#1E1424" stroke-width="2" stroke-linejoin="round"/>
    <path d="M21 13 L24 10 L26 12" stroke="#fff" stroke-opacity=".7" stroke-width="1.4" fill="none"/>`;
}
const luciole = `
  <circle cx="24" cy="27" r="14" fill="#FFE08A" opacity=".3"/>
  <ellipse cx="17" cy="20" rx="6.5" ry="4" fill="#CFE7F2" fill-opacity=".85" stroke="#1E1424" stroke-width="1.6" transform="rotate(-25 17 20)"/>
  <ellipse cx="31" cy="20" rx="6.5" ry="4" fill="#CFE7F2" fill-opacity=".85" stroke="#1E1424" stroke-width="1.6" transform="rotate(25 31 20)"/>
  <ellipse cx="24" cy="26" rx="5" ry="7" fill="#3B2F44" stroke="#1E1424" stroke-width="1.8"/>
  <ellipse cx="24" cy="32.5" rx="4.2" ry="3.8" fill="#FFE08A" stroke="#1E1424" stroke-width="1.6"/>
  <circle cx="22" cy="23" r="1.2" fill="#fff"/><circle cx="26" cy="23" r="1.2" fill="#fff"/>`;
const phalene = `
  <circle cx="24" cy="26" r="14" fill="#9FD3E8" opacity=".25"/>
  <path d="M23 24 C14 10 4 14 6 24 C7 32 16 32 23 28 Z" fill="#B9A58C" stroke="#1E1424" stroke-width="1.8"/>
  <path d="M25 24 C34 10 44 14 42 24 C41 32 32 32 25 28 Z" fill="#B9A58C" stroke="#1E1424" stroke-width="1.8"/>
  <circle cx="13" cy="21" r="3" fill="#7A6886"/><circle cx="35" cy="21" r="3" fill="#7A6886"/>
  <ellipse cx="24" cy="28" rx="3.6" ry="9" fill="#5A4A63" stroke="#1E1424" stroke-width="1.8"/>
  <path d="M22 19 Q19 13 16 12 M26 19 Q29 13 32 12" stroke="#1E1424" stroke-width="1.4" fill="none"/>`;

/* ---------------- Skill glyphs (amber strokes on a dark badge) ---------------- */
const G = (body: string, stroke = '#F2A93B') =>
  `<g fill="none" stroke="${stroke}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
const DOT = (cx: number, cy: number, r = 3, c = '#FFE08A') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`;

const GLYPHS: Record<string, string> = {
  double: G('<path d="M17 39 V13 M11 19 L17 11 L23 19 M31 39 V13 M25 19 L31 11 L37 19"/>'),
  gerbe: G('<path d="M24 41 V12 M18 18 L24 10 L30 18 M24 41 L11 17 M24 41 L37 17"/>') + DOT(11, 17, 3, '#F2A93B') + DOT(37, 17, 3, '#F2A93B'),
  laterale: G('<path d="M6 24 H42 M12 18 L6 24 L12 30 M36 18 L42 24 L36 30"/>') + DOT(24, 24, 4),
  arriere: G('<path d="M24 7 V41 M18 13 L24 7 L30 13 M18 35 L24 41 L30 35"/>'),
  salve: G('<path d="M16 42 V18 M10 24 L16 16 L22 24 M32 34 V10 M26 16 L32 8 L38 16"/>'),
  perce: G('<circle cx="18" cy="24" r="6"/><circle cx="31" cy="24" r="6"/><path d="M5 24 H43 M37 18 L43 24 L37 30"/>'),
  rebond: G('<path d="M7 39 L19 15 L29 32 L41 9 M34 10 L41 9 L42 16"/>') + DOT(19, 15, 3.2) + DOT(29, 32, 3.2),
  murs: G('<path d="M8 38 L34 22 L14 8 M14 8 L21 8 M14 8 L16 15"/>') + '<path d="M40 4 V44" stroke="#8D8193" stroke-width="5" stroke-linecap="round"/>',
  braise: G('<path d="M24 6 C30 14 36 19 34 28 C33 35 28 40 24 40 C20 40 15 36 14 29 C13 23 17 20 19.5 15 C22 19 23.5 20 25 22 C26 17 25.5 11 24 6 Z"/>'),
  froid: G('<path d="M24 7 V41 M9.5 15.5 L38.5 32.5 M38.5 15.5 L9.5 32.5 M19 9 L24 14 L29 9 M19 39 L24 34 L29 39"/>', '#9FD3E8'),
  luciole: '<circle cx="24" cy="24" r="14" fill="none" stroke="#F2A93B" stroke-width="3" stroke-dasharray="4 5"/>' + DOT(24, 24, 4.5, '#F2A93B') + DOT(35, 14, 4.5),
  halo: G('<circle cx="24" cy="24" r="7"/><path d="M24 5 V10 M24 38 V43 M5 24 H10 M38 24 H43 M10.6 10.6 L14 14 M34 34 L37.4 37.4 M10.6 37.4 L14 34 M34 14 L37.4 10.6"/>'),
  souffle: G('<path d="M14 20 L24 10 L34 20 M14 30 L24 20 L34 30 M14 40 L24 30 L34 40"/>'),
  puissance: G('<path d="M28 4 L12 26 H24 L20 44 L36 20 H24 Z"/>'),
  oeil: G('<path d="M5 24 Q24 6 43 24 Q24 42 5 24 Z"/>') + DOT(24, 24, 6, '#F2A93B') + DOT(24, 24, 2.4, '#1E1424'),
  pas: G('<path d="M8 16 H22 M4 24 H22 M8 32 H22 M28 13 L39 24 L28 35"/>'),
  meche: G('<path d="M24 40 C10 30 6 22 10 15 C14 9 21 10 24 16 C27 10 34 9 38 15 C42 22 38 30 24 40 Z M24 20 V31 M18.5 25.5 H29.5"/>'),
  seconde: G('<path d="M24 8 C28 14 32 18 30.5 25 C29.5 29.5 18.5 29.5 17.5 25 C16 18 20 14 24 8 Z M9 30 A16 16 0 0 0 39 32 M39 32 L40 25 M39 32 L32 31.5"/>'),
  cloche: G('<path d="M12 38 Q12 12 24 10 Q36 12 36 38 Z M7 38 H41"/>', '#9FD3E8') + '<circle cx="24" cy="7" r="2.6" fill="#9FD3E8"/>',
  avidite: G('<path d="M24 6 C30 16 36 22 36 30 A12 12 0 0 1 12 30 C12 22 18 16 24 6 Z M24 24 V34 M19 29 H29"/>', '#E8695A'),
  aimant: G('<path d="M14 9 V25 A10 10 0 0 0 34 25 V9 M8 9 H20 M28 9 H40"/>'),
  esquive: G('<path d="M8 36 Q20 8 42 12 M12 42 Q26 20 44 24"/>') + DOT(10, 18, 3) + DOT(16, 10, 2.4),
  bouillon: G('<path d="M7 24 H41 Q39 41 24 41 Q9 41 7 24 Z M17 18 Q14 13 17 8 M24 18 Q21 13 24 8 M31 18 Q28 13 31 8"/>', '#8FD08A'),
  lanterne: G('<path d="M16 16 L19 10 H29 L32 16 Z M16 16 H32 V34 H16 Z M14 34 H34 M24 4 V10"/>') + DOT(24, 25, 4),
};

/* ---------------- UI icons ---------------- */
const coin = `<circle cx="12" cy="12" r="9" fill="#E8B04A" stroke="#2A1B22" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#B7793A" stroke-width="1.6"/><path d="M9 8.5 Q11 7.6 12 8" stroke="#FFF2C2" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
const shard = `<path d="M12 2 L19 10 L12 22 L5 10 Z" fill="#9FD3C7" stroke="#2A1B22" stroke-width="2" stroke-linejoin="round"/><path d="M12 2 V22 M5 10 H19" stroke="#5E9C90" stroke-width="1.2"/>`;
const heart = `<path d="M12 21 C4 15 2 11 4 7 C6 4 10 4 12 8 C14 4 18 4 20 7 C22 11 20 15 12 21 Z" fill="#E8695A" stroke="#2A1B22" stroke-width="2" stroke-linejoin="round"/><path d="M6.5 8 Q7.5 6.5 9 6.8" stroke="#FFD1C8" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
const wax = `<path d="M12 3 C15 8 18 11 18 15 A6 6 0 0 1 6 15 C6 11 9 8 12 3 Z" fill="#FFE7A8" stroke="#2A1B22" stroke-width="1.8"/><path d="M9.5 14 Q9.5 11.5 11 10" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
const lock = `<path d="M7 11 V8a5 5 0 0 1 10 0v3" fill="none" stroke="#C6C1DC" stroke-width="3"/><rect x="3" y="9" width="18" height="13" rx="4" fill="#FFAD36" stroke="#100D21" stroke-width="2"/><path d="M6 12h12" stroke="#FFE391" stroke-width="1.5"/><circle cx="12" cy="15" r="2" fill="#100D21"/><path d="M12 15v4" stroke="#100D21" stroke-width="2"/>`;
const NAV = (body: string) => `<g fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
const navStar = NAV('<path d="M12 3 L14.6 8.6 L20.5 9.2 L16 13.2 L17.3 19 L12 16 L6.7 19 L8 13.2 L3.5 9.2 L9.4 8.6 Z"/>');
const navLantern = NAV('<circle cx="12" cy="3.8" r="1.6"/><path d="M8 7 H16 L15 9 H9 Z M9 9 V18 M15 9 V18 M7.5 18 H16.5 V20.5 H7.5 Z M12 11.5 C13.5 13 13.5 15 12 16 C10.5 15 10.5 13 12 11.5 Z"/>');
const navFlame = NAV('<path d="M12 3 C15 7 18 10 17 15 C16.4 18 14 20 12 20 C10 20 7.6 18 7 15 C6 10 9 7 12 3 Z"/>');
const navBook = NAV('<path d="M4 5 Q8 4 12 6 Q16 4 20 5 V19 Q16 18 12 20 Q8 18 4 19 Z M12 6 V20"/>');
const navGear = NAV('<circle cx="12" cy="12" r="3.2"/><path d="M12 3 V6 M12 18 V21 M3 12 H6 M18 12 H21 M5.6 5.6 L7.8 7.8 M16.2 16.2 L18.4 18.4 M5.6 18.4 L7.8 16.2 M16.2 7.8 L18.4 5.6"/>');
const pause = `<path stroke="#FFAD36" stroke-width="5" stroke-linecap="round" d="M7 6v13 M17 6v13"/><path stroke="#FFF3DA" stroke-width="5" stroke-linecap="round" d="M7 5v12 M17 5v12"/>`;
const reroll = `<path d="M20 9a8.5 8.5 0 0 0-15-2 M4 15a8.5 8.5 0 0 0 15 2 M20 4v5h-5 M4 20v-5h5" fill="none" stroke="#FFE391" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;

/* ---------------- Registry ---------------- */
export const SPRITES: Record<string, SpriteDef> = {};

function add(key: string, vb: string, w: number, h: number, body: string) {
  SPRITES[key] = { w, h, svg: wrap(vb, w, h, body) };
}

add('hero', '0 0 96 96', 96, 96, hero(true));
add('hero-out', '0 0 96 96', 96, 96, hero(false));
// Large renders for menus (the in-game sprite is rasterized at its play size).
add('hero-big', '0 0 96 96', 240, 240, hero(true));
add('hero-out-big', '0 0 96 96', 240, 240, hero(false));

add('goutte', '0 0 64 64', 72, 72, goutte);
add('mouchard', '0 0 64 64', 72, 72, mouchard);
add('fumerolle', '0 0 64 64', 80, 80, fumerolle);
add('belier', '0 0 64 64', 84, 84, belier);
add('scindeur', '0 0 64 64', 78, 78, scindeur);
add('portecloche', '0 0 64 64', 84, 84, portecloche);
add('fumerolle-xl', '0 0 64 64', 150, 150, fumerolle);
add('belier-xl', '0 0 64 64', 150, 150, belier);
add('mouchard-xl', '0 0 64 64', 150, 150, mouchard);
add('fondue', '0 0 64 64', 210, 210, goutte);
add('lustre', '0 0 64 64', 210, 210, lustre);
add('eteignoir', '0 0 64 64', 210, 210, eteignoir);

add('crate', '0 0 48 60', 48, 60, crate);
add('pillar', '0 0 48 88', 48, 88, pillar);
add('altar', '0 0 112 112', 112, 112, altar);
add('merchant', '0 0 140 120', 140, 120, merchant);

add('it-lanterne-cuivre', '0 0 48 48', 96, 96, lanterne('#C27A3E', '#8C5A2E', '#FFE08A'));
add('it-lanterne-tempete', '0 0 48 48', 96, 96, lanterne('#7D8BA0', '#4F5A6B', '#CFE7F2'));
add('it-lanterne-eglise', '0 0 48 48', 96, 96, lanterne('#E8B04A', '#B7793A', '#FFD27A'));
add('it-manteau-laine', '0 0 48 48', 96, 96, manteau('#4A3358', '#2E2040', '#D9573B'));
add('it-manteau-cuir', '0 0 48 48', 96, 96, manteau('#8C5A2E', '#5A3D24', '#E8B04A'));
add('it-cape-suie', '0 0 48 48', 96, 96, manteau('#2E2433', '#1B1420', '#A35BD1'));
add('it-anneau-rubis', '0 0 48 48', 96, 96, anneau('#D9573B'));
add('it-anneau-ambre', '0 0 48 48', 96, 96, anneau('#F2A93B'));
add('it-anneau-jade', '0 0 48 48', 96, 96, anneau('#7FA36A'));
add('it-luciole', '0 0 48 48', 96, 96, luciole);
add('it-phalene', '0 0 48 48', 96, 96, phalene);

for (const [k, body] of Object.entries(GLYPHS)) add('sk-' + k, '0 0 48 48', 72, 72, body);

add('coin', '0 0 24 24', 40, 40, coin);
add('shard', '0 0 24 24', 40, 40, shard);
add('heart', '0 0 24 24', 40, 40, heart);
add('wax', '0 0 24 24', 28, 28, wax);
add('lock', '0 0 24 24', 48, 48, lock);
add('nav-star', '0 0 24 24', 52, 52, navStar);
add('nav-lantern', '0 0 24 24', 52, 52, navLantern);
add('nav-flame', '0 0 24 24', 52, 52, navFlame);
add('nav-book', '0 0 24 24', 52, 52, navBook);
add('nav-gear', '0 0 24 24', 52, 52, navGear);
add('pause', '0 0 24 24', 40, 40, pause);
add('reroll', '0 0 24 24', 36, 36, reroll);
