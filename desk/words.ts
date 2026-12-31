// Takes the words out of the teacher's own file: text, PDF, Word or a photo. It runs here on the desk, so any file Box can hold can be an assignment.
import { inflateRawSync } from 'node:zlib';

export const READS = /\.(txt|md|pdf|docx|jpe?g|png|webp|heic)$/i;
const PHOTO = /\.(jpe?g|png|webp)$/i;
const MOST = 20_000_000; // a small file can unpack to a huge one

/** One file from inside a zip. A Word file is a zip. */
export function inside(zip: Uint8Array, want: string): Buffer | undefined {
  const b = Buffer.from(zip.buffer, zip.byteOffset, zip.byteLength);
  const end = b.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (end < 0 || end + 22 > b.length) return undefined;
  let at = b.readUInt32LE(end + 16);
  for (let n = b.readUInt16LE(end + 10); n > 0 && at + 46 <= b.length && b.readUInt32LE(at) === 0x02014b50; n--) {
    const long = b.readUInt16LE(at + 28);
    if (b.toString('utf8', at + 46, at + 46 + long) === want) {
      const head = b.readUInt32LE(at + 42);
      const from = head + 30 + b.readUInt16LE(head + 26) + b.readUInt16LE(head + 28);
      const data = b.subarray(from, from + b.readUInt32LE(at + 20));
      return b.readUInt16LE(at + 10) === 8 ? inflateRawSync(data, { maxOutputLength: MOST }) : data;
    }
    at += 46 + long + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
  }
  return undefined;
}
export const plain = (t: string) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(Math.min(parseInt(n, x ? 16 : 10) || 32, 0x10ffff))).replace(/&amp;/g, '&');

function word(data: Uint8Array): string {
  const xml = inside(data, 'word/document.xml')?.toString('utf8');
  if (!xml) throw new Error('it is not a Word file, or it is damaged');
  return xml.split(/<\/w:p>/).map((p) => {
    const text = [...p.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr)\b[^>]*\/>/g)].map((m) => (m[2] ? (m[2] === 'tab' ? ' ' : '\n') : plain(m[1]))).join('');
    return text.trim() && /<w:numPr>|<w:pStyle w:val="List/.test(p) ? `- ${text}` : text;
  }).join('\n');
}
async function pdf(data: Uint8Array): Promise<string> {
  const { extractText } = await import('unpdf');
  return (await extractText(new Uint8Array(data), { mergePages: true })).text; // it takes the bytes for itself, so give it a copy
}

/** The words in a file, or an error a teacher can act on. */
export async function wordsIn(data: Uint8Array, name: string): Promise<string> {
  let text: string;
  if (/\.heic$/i.test(name)) throw new Error(`"${name}" is in Apple’s own photo format. Please save it as a JPG first`);
  try { text = PHOTO.test(name) ? await (await import('./photo.js')).wordsInPhoto(data) : /\.pdf$/i.test(name) ? await pdf(data) : /\.docx$/i.test(name) ? word(data) : new TextDecoder().decode(data); }
  catch (e) { throw new Error(`I could not open "${name}": ${(e as Error).message}`); }
  text = text.replace(/\r/g, '').replace(/^[ \t]*[•●▪◦\uf0b7][ \t]*\n?/gm, '- ').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  if (!text) throw new Error(PHOTO.test(name) ? `I could not read an assignment in "${name}". Please take a sharper photo, from straight above` : `"${name}" has no words in it. If it is a scan, put a photo of the page in Box`);
  return text;
}
