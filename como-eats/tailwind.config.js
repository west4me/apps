// Styles for index.html are prebuilt into app.css. After changing classes in index.html, rebuild with:
//   npx tailwindcss@3.4.17 -c tailwind.config.js -i tailwind.input.css -o app.css --minify
module.exports = {
  content: ['./index.html', './about.html'],
  theme: {
        extend: {
          fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
          colors: {
            brand: {
              50: '#fff8ed',
              100: '#ffefd4',
              200: '#ffdba8',
              300: '#ffc070',
              400: '#ff9a36',
              500: '#f97316',
              600: '#ea580c',
              700: '#c2410c',
              800: '#9a3412',
              900: '#7c2d12',
            }
          }
        }
      }
};
