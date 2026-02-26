/** @type {import('tailwindcss').Config} */
import defaultTheme from 'tailwindcss/defaultTheme';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', ...defaultTheme.fontFamily.sans],
      },
      colors: {
        primary: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155', // Main Theme Color
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
        // We can override the default gray with "slate" or "zinc" for a more premium look if desired, 
        // but let's stick to adding semantic names.
      },
      borderRadius: {
        '5xl': '8rem',
      },
      screens: {
        'xxs': '320px',
        'xs': '375px',
        'mob-l': '425px',
        ...defaultTheme.screens,
        '2xl': '1350px',
        '3xl': '2560px',
      },
      maxWidth: {
        '8xl': '88rem',
        '9xl': '96rem',
        'screen-3xl': '1600px', // Custom for 2560px screens to not be too wide but wider than 7xl
      },
      boxShadow: {
        'premium': '0 10px 40px -10px rgba(0,0,0,0.08)',
        'premium-hover': '0 20px 40px -10px rgba(0,0,0,0.12)',
        'glow': '0 0 20px rgba(14, 165, 233, 0.5)',
        'glow-sm': '0 0 10px rgba(14, 165, 233, 0.3)',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'shine': 'shine 3s linear infinite',
        'fade-in-up': 'fadeInUp 0.8s ease-out forwards',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shine: {
          '0%': { backgroundPosition: '200% center' },
          '100%': { backgroundPosition: '-200% center' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
