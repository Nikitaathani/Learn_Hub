const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crcBuf]);
}

function createRecoloredMark(size) {
  const width = size;
  const height = size;
  const rowBytes = width * 4 + 1;
  const rawData = Buffer.alloc(rowBytes * height);

  // Colors:
  // square: #616F84
  const squareColor = [97, 111, 132, 255];
  // letter L: #F7F3EE
  const letterColor = [247, 243, 238, 255];
  // three books: #DCD1C7
  const bookColor = [220, 209, 199, 255];

  const leftX = Math.round(size * 0.24);
  const stemWidth = Math.round(size * 0.15);
  const topY = Math.round(size * 0.22);
  const bottomY = Math.round(size * 0.78);
  const armRightX = Math.round(size * 0.76);
  const armHeight = Math.round(size * 0.14);

  // Three book shapes coordinates
  const b1Left = Math.round(size * 0.45);
  const b1Right = b1Left + Math.round(size * 0.08);
  const b1Top = Math.round(size * 0.25);
  const b1Bottom = Math.round(size * 0.60);

  const b2Left = Math.round(size * 0.57);
  const b2Right = b2Left + Math.round(size * 0.08);
  const b2Top = Math.round(size * 0.20);
  const b2Bottom = Math.round(size * 0.60);

  const b3Left = Math.round(size * 0.69);
  const b3Right = b3Left + Math.round(size * 0.08);
  const b3Top = Math.round(size * 0.26);
  const b3Bottom = Math.round(size * 0.60);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowBytes;
    rawData[rowOffset] = 0;

    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;

      const inStem = (x >= leftX && x < leftX + stemWidth && y >= topY && y < bottomY);
      const inArm = (x >= leftX && x < armRightX && y >= bottomY - armHeight && y < bottomY);
      const inBook1 = (x >= b1Left && x <= b1Right && y >= b1Top && y <= b1Bottom);
      const inBook2 = (x >= b2Left && x <= b2Right && y >= b2Top && y <= b2Bottom);
      const inBook3 = (x >= b3Left && x <= b3Right && y >= b3Top && y <= b3Bottom);

      if (inStem || inArm) {
        rawData[pixelOffset] = letterColor[0];
        rawData[pixelOffset + 1] = letterColor[1];
        rawData[pixelOffset + 2] = letterColor[2];
        rawData[pixelOffset + 3] = letterColor[3];
      } else if (inBook1 || inBook2 || inBook3) {
        rawData[pixelOffset] = bookColor[0];
        rawData[pixelOffset + 1] = bookColor[1];
        rawData[pixelOffset + 2] = bookColor[2];
        rawData[pixelOffset + 3] = bookColor[3];
      } else {
        rawData[pixelOffset] = squareColor[0];
        rawData[pixelOffset + 1] = squareColor[1];
        rawData[pixelOffset + 2] = squareColor[2];
        rawData[pixelOffset + 3] = squareColor[3];
      }
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const compressed = zlib.deflateSync(rawData);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Function to generate a clean placeholder kle-tech-logo.png if not present
function createPlaceholderCollegeLogo() {
  const size = 48;
  const rowBytes = size * 4 + 1;
  const rawData = Buffer.alloc(rowBytes * size);

  for (let y = 0; y < size; y++) {
    const rowOffset = y * rowBytes;
    rawData[rowOffset] = 0;
    for (let x = 0; x < size; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;
      // Circle shape
      const dx = x - 24;
      const dy = y - 24;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist <= 22) {
        if (dist >= 19 || (y >= 22 && y <= 26 && x >= 8 && x <= 40)) {
          rawData[pixelOffset] = 97;     // #616F84
          rawData[pixelOffset + 1] = 111;
          rawData[pixelOffset + 2] = 132;
          rawData[pixelOffset + 3] = 255;
        } else {
          rawData[pixelOffset] = 220;    // #DCD1C7
          rawData[pixelOffset + 1] = 209;
          rawData[pixelOffset + 2] = 199;
          rawData[pixelOffset + 3] = 255;
        }
      } else {
        // Transparent
        rawData[pixelOffset] = 0;
        rawData[pixelOffset + 1] = 0;
        rawData[pixelOffset + 2] = 0;
        rawData[pixelOffset + 3] = 0;
      }
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const ihdrChunk = makeChunk('IHDR', ihdr);
  const compressed = zlib.deflateSync(rawData);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const faviconDir = path.resolve(__dirname, '../../public/favicon');
fs.writeFileSync(path.join(faviconDir, 'favicon-32x32.png'), createRecoloredMark(32));
fs.writeFileSync(path.join(faviconDir, 'apple-touch-icon-180x180.png'), createRecoloredMark(180));
console.log('Regenerated favicon PNGs: square #616F84, letter L #F7F3EE, three books #DCD1C7.');

const imgDir = path.resolve(__dirname, '../../public/img');
const kleLogoPath = path.join(imgDir, 'kle-tech-logo.png');
if (!fs.existsSync(kleLogoPath)) {
  fs.writeFileSync(kleLogoPath, createPlaceholderCollegeLogo());
  console.log('Created placeholder public/img/kle-tech-logo.png (will be replaced by user file).');
}
