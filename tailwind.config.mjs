/** Tokens de diseño de Barracu (paleta y tipografías). */
export default {
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F2',
        olive: { DEFAULT: '#3F5235', dark: '#2F3F28' },
        sage: { DEFAULT: '#A9B89A', light: '#E4EADD' },
        ink: '#1A1A1A',
      },
      fontFamily: {
        serif: ['"DM Serif Display"', 'Georgia', 'serif'],
        sans: ['Lato', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 6px rgba(26,26,26,0.04), 0 12px 32px -12px rgba(63,82,53,0.14)',
      },
    },
  },
};
