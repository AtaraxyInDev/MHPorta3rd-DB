// Rasteriza app/logo.svg a resources/icon.png (fuente para @capacitor/assets)
const sharp = require('sharp');
const path = require('path');
const root = path.join(__dirname, '..');
const svg = path.join(root, 'app', 'logo.svg');
const out = path.join(root, 'resources', 'icon.png');

(async () => {
  const buf = await sharp(svg, { density: 300 }).resize(1024, 1024).png().toBuffer();
  require('fs').mkdirSync(path.dirname(out), { recursive: true });
  require('fs').writeFileSync(out, buf);
  console.log('written', out);
})().catch(e => { console.error(e); process.exit(1); });