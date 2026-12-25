/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        page: '#171E2C',
        panel: '#1E2738',
        deep: '#111724',
        raised: '#2A354A',
        line: '#3B475F',
        ink: '#E6EAF2',
        soft: '#B3BDCF',
        small: '#95A1B7',
        blue: '#8DB1F2',
        coral: '#EBA37A',
      },
      fontFamily: { sans: ['"Schibsted Grotesk"', 'sans-serif'] },
    },
  },
  plugins: [],
};
