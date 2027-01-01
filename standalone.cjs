// Generate a portable, network-independent game. No bundler is required.
const fs = require('node:fs');
const path = require('node:path');
const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');
const mime = { webp: 'image/webp', woff: 'font/woff', ttf: 'font/ttf', svg: 'image/svg+xml' };
function embed(asset) {
  const type = mime[asset.split('.').pop()];
  const base64 = fs.readFileSync(path.join(__dirname, asset)).toString('base64');
  return 'data:' + type + ';base64,' + base64;
}
const html = read('index.html')
  .replace(
    /<link\s+rel="stylesheet"\s+href="style.css"\s*\/?>/,
    () => '<style>\n' + read('style.css') + '\n</style>',
  )
  .replace(/assets\/[\w-]+\.(?:webp|woff|ttf|svg)/g, embed)
  .replace(/<script src="([\w-]+\.js)"><\/script>/g, (_, name) => '<script>\n' + read(name) + '\n</script>')
  .replace(
    '</head>',
    () => '<\!--\n' + read('assets/OFL-Lilita.txt') + '\n' + read('assets/OFL-Noto.txt') + '\n-->\n</head>',
  );
fs.writeFileSync(process.argv[2] || path.join(__dirname, '..', 'Swat.html'), html);
