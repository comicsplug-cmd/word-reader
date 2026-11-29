import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const out = path.resolve('assets');
const fontFiles = ['C:\\Windows\\Fonts\\msyhbd.ttc'];

function render(svg, file, width) {
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: {
      fontFiles,
      loadSystemFonts: false,
      defaultFontFamily: 'Microsoft YaHei',
    },
  })
    .render()
    .asPng();
  fs.writeFileSync(path.join(out, file), png);
  console.log(file, png.length, 'bytes');
}

function iconSvg({ size = 1024, background, tile = 632, glyph = 330 }) {
  const offset = (size - tile) / 2;
  const radius = tile * 0.3;
  const glyphSize = glyph;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  ${background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : ''}
  <rect x="${offset}" y="${offset}" width="${tile}" height="${tile}" rx="${radius}" fill="#211B16"/>
  <text x="${size / 2}" y="${size / 2}" text-anchor="middle" dominant-baseline="central"
    font-family="Microsoft YaHei" font-weight="700" font-size="${glyphSize}"
    fill="#F7F2E9">言</text>
</svg>`;
}

render(iconSvg({ background: '#F7F2E9' }), 'icon.png', 1024);

render(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <defs>
      <radialGradient id="warm" cx="50%" cy="42%" r="70%">
        <stop offset="0%" stop-color="#FBF7F0"/>
        <stop offset="65%" stop-color="#F7F2E9"/>
        <stop offset="100%" stop-color="#EFE5D5"/>
      </radialGradient>
    </defs>
    <rect width="1024" height="1024" fill="url(#warm)"/>
  </svg>`,
  'android-icon-background.png',
  1024,
);

render(
  iconSvg({ background: null, tile: 520, glyph: 276 }),
  'android-icon-foreground.png',
  1024,
);

render(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <text x="512" y="512" text-anchor="middle" dominant-baseline="central"
      font-family="Microsoft YaHei" font-weight="700" font-size="560"
      fill="#000000">言</text>
  </svg>`,
  'android-icon-monochrome.png',
  1024,
);

render(iconSvg({ background: null, tile: 632, glyph: 330 }), 'splash-icon.png', 1024);

render(iconSvg({ background: '#F7F2E9', size: 64, tile: 40, glyph: 21 }), 'favicon.png', 64);
