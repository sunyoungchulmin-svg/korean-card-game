/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg:      '#F7F4EF',
        surface: '#FFFFFF',
        surface2:'#F0EDE8',
        border:  '#E2DDD6',
        border2: '#C8C3BB',
        txt:     '#2C2A25',
        txt2:    '#6B6760',
        txt3:    '#9E9B96',
        indigo: {
          DEFAULT: '#5B52D4',
          light:   '#EEEDFE',
          dark:    '#3C3489',
        },
        teal: {
          DEFAULT: '#0F6E56',
          light:   '#E1F5EE',
          dark:    '#085041',
        },
        coral: {
          DEFAULT: '#D85A30',
          light:   '#FAECE7',
        },
        amber: {
          DEFAULT: '#BA7517',
          light:   '#FAEEDA',
        },
        green: {
          DEFAULT: '#3B6D11',
          light:   '#EAF3DE',
        },
        danger: {
          DEFAULT: '#A32D2D',
          light:   '#FCEBEB',
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
      },
      boxShadow: {
        card: '0 2px 12px rgba(0,0,0,0.08)',
        'card-hover': '0 6px 20px rgba(0,0,0,0.12)',
      },
    },
  },
  plugins: [],
}
