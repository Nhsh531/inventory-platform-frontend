module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Brand colors (semantic)
        brand: {
          primary: '#3B82F6',
          teal: '#14B8A6',
          purple: '#A855F7'
        },
        // Status colors (semantic)
        status: {
          success: '#22C55E',
          warning: '#EAB308',
          error: '#F97316',
          info: '#38BDF8'
        },
        // Base colors (semantic)
        base: {
          bg: '#020617',
          surface: '#0B1120',
          textMain: '#F8FAFC',
          textSoft: '#94A3B8'
        },
        // Legacy colors for backward compatibility
        accent: {
          400: '#22D3EE',
          500: '#06B6D4'
        }
      },
      boxShadow: {
        'glow': '0 0 20px rgba(129, 140, 248, 0.3)',
        'glow-lg': '0 0 40px rgba(129, 140, 248, 0.4)',
        'brand-soft': '0 18px 45px rgba(59, 130, 246, 0.15)',
        'brand-subtle': '0 10px 30px rgba(11, 17, 32, 0.15)'
      },
      borderRadius: {
        '3xl': '1.75rem'
      }
    }
  },
  plugins: []
}
