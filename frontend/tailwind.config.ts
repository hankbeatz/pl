import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        popeyes: {
          red: '#E31837',
          orange: '#F47920',
          gold: '#FDB913',
          dark: '#1a1a1a',
        },
      },
    },
  },
  plugins: [],
};

export default config;
