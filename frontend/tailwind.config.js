/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        plum: {
          DEFAULT: '#514267',
          dark: '#3D3050',
          deep: '#2E243D',
          light: '#6A5885',
        },
        lavender: {
          soft: '#EDE7F4',
          muted: '#9B87B8',
          tint: '#F4F0F8',
          border: '#DDD3EA',
        },
        mint: {
          soft: '#E8F1EF',
          muted: '#9FC2BA',
          deep: '#2D6A61',
          border: '#CFE1DD',
        },
        surface: {
          off: '#F8F7FA',
          card: '#FFFFFF',
        },
        ink: {
          primary: '#344054',
          secondary: '#667085',
          muted: '#98A2B3',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgb(52 64 84 / 0.05), 0 1px 3px rgb(81 66 103 / 0.06)',
        elevated: '0 10px 30px -10px rgb(81 66 103 / 0.16), 0 2px 8px rgb(52 64 84 / 0.05)',
      },
    },
  },
  plugins: [],
}
