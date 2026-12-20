// Identifica una imagen por su contenido (bytes mágicos), nunca por el nombre o el tipo que declara el cliente,
// y lee sus dimensiones de la cabecera. Solo JPEG, PNG y WebP: un archivo que no lo sea, o cuya cabecera no
// se pueda leer, se rechaza.

export type ImageType = "image/jpeg" | "image/png" | "image/webp";

export interface ImageInfo {
  contentType: ImageType;
  width: number;
  height: number;
}

export const IMAGE_EXTENSIONS: Record<ImageType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const ascii = (b: Uint8Array, start: number, text: string) =>
  [...text].every((ch, i) => b[start + i] === ch.charCodeAt(0));

function probePng(b: Uint8Array, v: DataView): ImageInfo | null {
  // Firma de 8 bytes y primer bloque IHDR: ancho y alto en big-endian.
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || !signature.every((x, i) => b[i] === x) || !ascii(b, 12, "IHDR")) return null;
  return { contentType: "image/png", width: v.getUint32(16), height: v.getUint32(20) };
}

function probeJpeg(b: Uint8Array, v: DataView): ImageInfo | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < b.length) {
    if (b[offset] !== 0xff) return null;
    const marker = b[offset + 1]!;
    if (marker === 0xff) {
      offset += 1; // relleno
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) return null; // fin o inicio de datos sin SOF
    const length = v.getUint16(offset + 2);
    if (length < 2) return null;
    // SOF0–SOF15, salvo DHT (C4), JPG (C8) y DAC (CC): alto y ancho tras la precisión.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return {
        contentType: "image/jpeg",
        height: v.getUint16(offset + 5),
        width: v.getUint16(offset + 7),
      };
    offset += 2 + length;
  }
  return null;
}

function probeWebp(b: Uint8Array, v: DataView): ImageInfo | null {
  if (b.length < 30 || !ascii(b, 0, "RIFF") || !ascii(b, 8, "WEBP")) return null;
  if (ascii(b, 12, "VP8 ")) {
    // Fotograma clave con código de inicio 9d 01 2a; 14 bits de ancho y alto.
    if (b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return null;
    return {
      contentType: "image/webp",
      width: v.getUint16(26, true) & 0x3fff,
      height: v.getUint16(28, true) & 0x3fff,
    };
  }
  if (ascii(b, 12, "VP8L")) {
    if (b[20] !== 0x2f) return null;
    const bits = v.getUint32(21, true);
    return {
      contentType: "image/webp",
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  if (ascii(b, 12, "VP8X")) {
    const width = (b[24]! | (b[25]! << 8) | (b[26]! << 16)) + 1;
    const height = (b[27]! | (b[28]! << 8) | (b[29]! << 16)) + 1;
    return { contentType: "image/webp", width, height };
  }
  return null;
}

export function probeImage(bytes: Uint8Array): ImageInfo | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const info = probePng(bytes, view) ?? probeJpeg(bytes, view) ?? probeWebp(bytes, view);
  if (!info || info.width <= 0 || info.height <= 0) return null;
  return info;
}
