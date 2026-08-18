import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Vernex brand palette
        burnt: {
          DEFAULT: '#D9662C',
          50: '#FBEEE6',
          100: '#F6DAC7',
          200: '#EEB48F',
          300: '#E68F58',
          400: '#DF7A3F',
          500: '#D9662C',
          600: '#B65323',
          700: '#8C401B',
          800: '#622D13',
          900: '#381A0B',
        },
        ink: '#141414',
        cream: '#EFEAE3',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        heading: ['var(--font-fraunces)', 'ui-serif', 'Georgia', 'serif'],
        // Sora is the Vernex brand/logo typeface — used for the CRM
        // board's stage headings so they read as deliberately on-brand.
        brand: ['var(--font-sora)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // Space Grotesk: a bold geometric display face reserved for the
        // Finance page's gross-profit figure (paired with the 3D text
        // treatment in globals.css's .gross-profit-3d).
        display: ['var(--font-space-grotesk)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 20, 20, 0.06), 0 8px 24px -12px rgba(20, 20, 20, 0.12)',
      },
    },
  },
  plugins: [],
};

export default config;
