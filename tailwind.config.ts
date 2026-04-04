import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      boxShadow: {
        glow: '0 20px 80px rgba(79, 70, 229, 0.18)',
        soft: '0 20px 40px rgba(15, 23, 42, 0.12)',
      },
      backgroundImage: {
        'hero-gradient': 'radial-gradient(circle at top, rgba(129, 140, 248, 0.42), transparent 40%), radial-gradient(circle at 20% 70%, rgba(56, 189, 248, 0.18), transparent 15%), radial-gradient(circle at 80% 20%, rgba(251, 146, 60, 0.2), transparent 18%)',
      },
      colors: {
        'surface': 'rgba(255,255,255,0.09)',
        'surface-strong': 'rgba(255,255,255,0.18)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
