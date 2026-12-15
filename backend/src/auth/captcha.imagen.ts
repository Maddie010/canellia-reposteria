import { randomInt } from 'crypto';
import { deflateSync } from 'zlib';

// Letras definidas a mano en una rejilla de 5 x 7 puntos.
const LETRAS: Record<string, string[]> = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  C: ['01110','10001','10000','10000','10000','10001','01110'],
  D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  J: ['00111','00010','00010','00010','00010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','11001','10101','10011','10011','10001'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','11011','10001'],
  X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
};
const ANCHO = 190, ALTO = 64;

function crc32(b: Buffer) {
  let c = ~0;
  for (const x of b) {
    c ^= x;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function bloque(tipo: string, datos: Buffer) {
  const cuerpo = Buffer.concat([Buffer.from(tipo), datos]);
  const largo = Buffer.alloc(4), crc = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length);
  crc.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([largo, cuerpo, crc]);
}

/** Dibuja el código con giro, ondulación, líneas y ruido, y lo devuelve como PNG en grises. */
export function dibujarCaptcha(codigo: string): Buffer {
  const px = Buffer.alloc(ANCHO * ALTO, 235);
  const punto = (x: number, y: number, tono: number) => {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && x < ANCHO && y >= 0 && y < ALTO) px[y * ANCHO + x] = tono;
  };
  const fase = randomInt(628) / 100;

  [...codigo].forEach((letra, i) => {
    const cx = 24 + i * 35 + randomInt(-3, 4), cy = 32 + randomInt(-5, 6);
    const ang = (randomInt(-16, 17) * Math.PI) / 180, tono = randomInt(10, 50);
    LETRAS[letra].forEach((fila, f) => [...fila].forEach((v, c) => {
      if (v !== '1') return;
      for (let dy = 0; dy < 5; dy += 0.7) for (let dx = 0; dx < 5; dx += 0.7) {
        const x = (c - 2.5) * 5 + dx, y = (f - 3.5) * 5 + dy;
        const rx = cx + x * Math.cos(ang) - y * Math.sin(ang);
        const ry = cy + x * Math.sin(ang) + y * Math.cos(ang);
        punto(rx, ry + 2 * Math.sin(rx / 14 + fase), tono);
      }
    }));
  });

  for (let l = 0; l < 3; l++) {
    const y1 = randomInt(ALTO), y2 = randomInt(ALTO), tono = randomInt(120, 170);
    for (let x = 0; x < ANCHO; x++) {
      const y = y1 + ((y2 - y1) * x) / ANCHO + 4 * Math.sin(x / 13 + l);
      punto(x, y, tono);
    }
  }
  for (let n = 0; n < 500; n++) punto(randomInt(ANCHO), randomInt(ALTO), randomInt(40, 200));

  // Cada fila del PNG empieza con un byte de filtro (0).
  const filas = Buffer.alloc((ANCHO + 1) * ALTO);
  for (let y = 0; y < ALTO; y++) px.copy(filas, y * (ANCHO + 1) + 1, y * ANCHO, (y + 1) * ANCHO);
  const cab = Buffer.alloc(13);
  cab.writeUInt32BE(ANCHO, 0); cab.writeUInt32BE(ALTO, 4);
  cab[8] = 8; // 8 bits, escala de grises
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloque('IHDR', cab), bloque('IDAT', deflateSync(filas)), bloque('IEND', Buffer.alloc(0)),
  ]);
}
