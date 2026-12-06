/** Palettes are driven by CSS variables so the whole site re-themes when the network toggles (XRPL blue ⇄ LUMA purple/orange). */
const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const themed = (name) =>
  Object.fromEntries(shades.map((s) => [s, `rgb(var(--${name}-${s}) / <alpha-value>)`]));

export default {
  content: ['./index.html', './**/*.{ts,tsx}', '!./node_modules/**'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: {
        primary: 'rgb(var(--primary-rgb) / <alpha-value>)',
        accent: 'rgb(var(--accent-rgb) / <alpha-value>)',
        blue: themed('blue'),
        indigo: themed('indigo'),
        purple: themed('purple'),
        violet: themed('purple'),
        sky: themed('blue'),
        cyan: themed('blue'),
        // true-black neutrals (matches LoveCoin's near-black surfaces)
        slate: {
          50: '#fafafa', 100: '#f4f4f5', 200: '#e4e4e7', 300: '#d4d4d8', 400: '#a1a1aa',
          500: '#71717a', 600: '#52525b', 700: '#3f3f46', 800: '#27272a', 900: '#121214', 950: '#060608',
        },
      },
      boxShadow: { '3xl': '0 30px 80px -20px rgba(0,0,0,.7)' },
    },
  },
  plugins: [],
};
