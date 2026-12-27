const fs=require('fs');
let html=fs.readFileSync('D:/GitHub_智能记账/web/frontend/index.html','utf8');
// Add cache busting to dashboard.js
html=html.replace('<script src="/js/dashboard.js"></script>', '<script src="/js/dashboard.js?v='+Date.now()+'"></script>');
fs.writeFileSync('D:/GitHub_智能记账/web/frontend/index.html',html,'utf8');
console.log('Added cache-busting:',html.match(/dashboard\.js[^>]+>/)[0]);