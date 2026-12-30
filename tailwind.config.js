/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  corePlugins: {
    // Disable preflight reset to preserve existing project CSS and avoid conflicts
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        // Letterhead blue (50-700) into the logo's maroon-brown (900-950).
        brand: {
          50: '#f2f8fd', 100: '#dceffb', 200: '#b9dff6', 300: '#9bd3f5',
          400: '#5fb3e6', 500: '#2b94d6', 600: '#0f75b8', 700: '#0b5e98',
          800: '#0a4a78', 900: '#3b1a17', 950: '#2b1110',
        },
      },
    },
  },
  plugins: [],
};
