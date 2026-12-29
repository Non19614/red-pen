// Reads the list of files in a zip, without unpacking it. Unpacking a student's work happens only in the lab.
import { crc32, deflateRawSync } from 'node:zlib';

export type Entry = { name: string; size: number };
export function contents(zip: Uint8Array): Entry[] {
  const b = Buffer.from(zip.buffer, zip.byteOffset, zip.byteLength);
  let end = -1;
  for (let i = b.length - 22; i >= 0 && i >= b.length - 65_600; i--) if (b.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error('This is not a zip file');
  const out: Entry[] = [];
  let at = b.readUInt32LE(end + 16);
  for (let n = b.readUInt16LE(end + 10); n > 0; n--) {
    if (at + 46 > b.length || b.readUInt32LE(at) !== 0x02014b50) throw new Error('This zip file is damaged');
    const long = b.readUInt16LE(at + 28);
    out.push({ name: b.toString('utf8', at + 46, at + 46 + long), size: b.readUInt32LE(at + 24) });
    at += 46 + long + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
  }
  return out;
}
/** What a student should fix before this can be marked, in words for the student. Nothing: it is fine. */
export function refuse(zip: Uint8Array): string | undefined {
  let files: Entry[];
  try { files = contents(zip); } catch (e) { return `${(e as Error).message}. Please make it again and put it here.`; }
  files = files.filter((f) => !f.name.endsWith('/') && !/(^|\/)(node_modules|__MACOSX|\.git)\//.test(f.name));
  if (!files.some((f) => /(^|\/)(index\.html|package\.json)$/i.test(f.name))) return 'I could not find a web page in it. The zip should hold your whole project folder, with a file called index.html.';
  if (files.length > 3000 || files.reduce((n, f) => n + f.size, 0) > 60_000_000) return 'The project is too big. Please leave out the node_modules folder and large files.';
  return undefined;
}
/** Makes a small zip. Only the tests use this. */
export function pack(files: Record<string, string>): Buffer {
  const parts: Buffer[] = []; const list: Buffer[] = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text); const data = deflateRawSync(raw); const n = Buffer.from(name);
    const same = Buffer.alloc(26); // the part that both headers share
    same.writeUInt16LE(20, 0); same.writeUInt16LE(0x800, 2); same.writeUInt16LE(8, 4); same.writeUInt16LE(0x21, 8);
    same.writeUInt32LE(crc32(raw), 10); same.writeUInt32LE(data.length, 14); same.writeUInt32LE(raw.length, 18); same.writeUInt16LE(n.length, 22);
    parts.push(Buffer.from('PK\x03\x04'), same, n, data);
    const where = Buffer.alloc(14); where.writeUInt32LE(at, 10);
    list.push(Buffer.from('PK\x01\x02'), Buffer.from([20, 0]), same, where, n);
    at += 30 + n.length + data.length;
  }
  const dir = Buffer.concat(list); const end = Buffer.alloc(22);
  end.write('PK\x05\x06', 'latin1'); end.writeUInt16LE(Object.keys(files).length, 8); end.writeUInt16LE(Object.keys(files).length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, end]);
}
