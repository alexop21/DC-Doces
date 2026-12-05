/**
 * theme.ts
 * Tokens de design extraídos do protótipo: as 4 paletas selecionáveis
 * ("Rosa & Ouro" é o padrão), tipografia e raio de borda.
 */
import 'styled-components';

export type ThemeId = 'classic' | 'mono' | 'bege' | 'rosa';

export interface ThemeColors {
  cream: string;
  paper: string;
  plum: string;
  plumSoft: string;
  pink: string;
  pinkDeep: string;
  pinkLight: string;
  gold: string;
  goldLight: string;
  green: string;
  greenLight: string;
  red: string;
  redLight: string;
  amber: string;
  amberLight: string;
  ink: string;
  muted: string;
  line: string;
}

export interface AppTheme {
  id: ThemeId;
  name: string;
  /** Três bolinhas exibidas no seletor de aparência. */
  swatch: [string, string, string];
  colors: ThemeColors;
  radius: string;
  fonts: { display: string; body: string; mono: string };
  /** Gradientes radiais aplicados ao fundo do body. */
  bgGlow: string;
  breakpoints: {
    mobile: string;
    /** Abaixo disso a navegação lateral vira barra inferior. */
    nav: string;
  };
}

const baseColors: ThemeColors = {
  cream: '#FBF3E7',
  paper: '#FFFCF7',
  plum: '#3C1730',
  plumSoft: '#5A2748',
  pink: '#D9607C',
  pinkDeep: '#B84463',
  pinkLight: '#F3D2DA',
  gold: '#C79A4B',
  goldLight: '#EFDCB2',
  green: '#5E8A54',
  greenLight: '#E1EDD9',
  red: '#C1443B',
  redLight: '#F5D9D6',
  amber: '#C98A2E',
  amberLight: '#F3E2C2',
  ink: '#2B1B22',
  muted: '#8A7481',
  line: '#E7DACD',
};

const baseFonts = {
  display: "'Fraunces', serif",
  body: "'Plus Jakarta Sans', sans-serif",
  mono: "'Space Mono', monospace",
};

const common = {
  radius: '18px',
  breakpoints: { mobile: '480px', nav: '767px' },
};

const glow = (a: string, b: string) =>
  `radial-gradient(circle at 12% 8%, ${a}, transparent 40%), radial-gradient(circle at 90% 4%, ${b}, transparent 45%)`;

const classic: AppTheme = {
  ...common,
  id: 'classic',
  name: 'Rosa & Ouro',
  swatch: ['#3C1730', '#D9607C', '#C79A4B'],
  colors: baseColors,
  fonts: baseFonts,
  bgGlow: glow('rgba(217,96,124,.10)', 'rgba(199,154,75,.14)'),
};

const mono: AppTheme = {
  ...common,
  id: 'mono',
  name: 'Cinza Sofisticado',
  swatch: ['#26262A', '#6E6E76', '#8C8C93'],
  colors: {
    ...baseColors,
    cream: '#F3F2F0',
    paper: '#FDFDFC',
    plum: '#26262A',
    plumSoft: '#454549',
    pink: '#6E6E76',
    pinkDeep: '#4E4E55',
    pinkLight: '#E6E5E7',
    gold: '#8C8C93',
    goldLight: '#EAEAEC',
    ink: '#1E1E22',
    muted: '#8C8C92',
    line: '#E0DFDD',
  },
  fonts: { ...baseFonts, display: "'Cormorant Garamond', serif", body: "'Manrope', sans-serif" },
  bgGlow: glow('rgba(38,38,42,.06)', 'rgba(38,38,42,.05)'),
};

const bege: AppTheme = {
  ...common,
  id: 'bege',
  name: 'Bege & Marrom',
  swatch: ['#4A3524', '#B48054', '#8C6A3F'],
  colors: {
    ...baseColors,
    cream: '#F4EADC',
    paper: '#FFFAF1',
    plum: '#4A3524',
    plumSoft: '#6C4E36',
    pink: '#B48054',
    pinkDeep: '#96693D',
    pinkLight: '#EAD8BE',
    gold: '#8C6A3F',
    goldLight: '#E7D6B3',
    ink: '#3A2B1D',
    muted: '#9C8368',
    line: '#E2D2B7',
  },
  fonts: baseFonts,
  bgGlow: glow('rgba(180,128,84,.14)', 'rgba(140,106,63,.14)'),
};

const rosa: AppTheme = {
  ...common,
  id: 'rosa',
  name: 'Rosa Claro',
  swatch: ['#7A2E56', '#F0A0BF', '#E6AFC7'],
  colors: {
    ...baseColors,
    cream: '#FDF1F5',
    paper: '#FFFAFC',
    plum: '#7A2E56',
    plumSoft: '#93446C',
    pink: '#F0A0BF',
    pinkDeep: '#E17FA3',
    pinkLight: '#FCE2EC',
    gold: '#E6AFC7',
    goldLight: '#FBE7EF',
    ink: '#4A2438',
    muted: '#B586A0',
    line: '#F4D9E5',
  },
  fonts: baseFonts,
  bgGlow: glow('rgba(240,160,191,.16)', 'rgba(230,175,199,.18)'),
};

export const themes: Record<ThemeId, AppTheme> = { classic, mono, bege, rosa };
export const themeList: AppTheme[] = [classic, mono, bege, rosa];
export const DEFAULT_THEME_ID: ThemeId = 'classic';

// Permite usar `theme.colors.pink` etc. com autocomplete e checagem de tipos
// em qualquer `styled.xxx` do projeto, via `({ theme }) => theme.colors...`.
declare module 'styled-components' {
  // eslint-disable-next-line @typescript-eslint/no-empty-interface
  export interface DefaultTheme extends AppTheme {}
}
