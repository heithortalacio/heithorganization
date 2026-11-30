// Generates the PWA icons from an inline SVG. Run: node scripts/generate-icons.mjs
import sharp from "sharp";

const icon = (padding) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#4b5bd6"/>
  <g transform="translate(${padding} ${padding}) scale(${(512 - 2 * padding) / 512})">
    <rect x="96"  y="120" width="88" height="272" rx="20" fill="#ffffff"/>
    <rect x="212" y="120" width="88" height="200" rx="20" fill="#ffffff" opacity="0.8"/>
    <rect x="328" y="120" width="88" height="128" rx="20" fill="#ffffff" opacity="0.6"/>
  </g>
</svg>`;

const outputs = [
  ["public/icons/icon-192.png", 192, 0],
  ["public/icons/icon-512.png", 512, 0],
  ["public/icons/icon-maskable-512.png", 512, 64],
  ["public/icons/apple-touch-icon.png", 180, 24],
  ["src/app/icon.png", 64, 0],
];

for (const [file, size, padding] of outputs) {
  await sharp(Buffer.from(icon(padding))).resize(size, size).png().toFile(file);
  console.log("wrote", file);
}
