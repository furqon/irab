/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{vue,ts,js}"],
  theme: {
    extend: {
      fontFamily: {
        arabic: ["Amiri", "Noto Naskh Arabic", "Traditional Arabic", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        rumus: {
          3: "#3B82F6", // blue
          4: "#10B981", // green
          5: "#F59E0B", // amber
          6: "#8B5CF6", // purple
        },
      },
    },
  },
  plugins: [],
};
