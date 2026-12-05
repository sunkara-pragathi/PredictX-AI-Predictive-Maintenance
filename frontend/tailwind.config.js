/** @type {import('tailwindcss').Config} */
export default {
content: [
"./index.html",
"./src/**/*.{js,ts,jsx,tsx}",
],
theme: {
extend: {
colors: {
navy: {
950: "#070C1A",
900: "#0D1528",
800: "#17233B",
700: "#263650",
},
brand: {
blue: "#2563EB",
accent: "#38BDF8",
},
},
},
},
plugins: [],
};
