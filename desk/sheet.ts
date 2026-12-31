// A small spreadsheet writer and reader, for the class register. Every cell is written as plain text, so words from a student's project can never run as a formula.
import { inside, plain } from './words.js';
import { pack } from './zip.js';

export type Sheet = { name: string; widths: number[]; rows: string[][]; /** columns the teacher fills in, coloured */ mine?: number[]; /** columns kept out of the way */ hidden?: number[] };
const safe = (t: string) => t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').slice(0, 30_000);
const letter = (n: number) => String.fromCharCode(65 + n); // the register never has more than 26 columns
const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

export function writeSheets(sheets: Sheet[]): Buffer {
  const one = (s: Sheet) => `${X}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"${s.hidden?.includes(i) ? ' hidden="1"' : ''}/>`).join('')}</cols><sheetData>${s.rows.map((r, y) => `<row r="${y + 1}">${r.map((v, x) => `<c r="${letter(x)}${y + 1}" t="inlineStr" s="${y === 0 ? (s.mine?.includes(x) ? 3 : 1) : s.mine?.includes(x) ? 2 : 0}"><is><t xml:space="preserve">${safe(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const align = '<alignment vertical="top" wrapText="1"/>';
  return pack({
    '[Content_Types].xml': `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${X}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${sheets.map((s, i) => `<sheet name="${safe(s.name).slice(0, 31)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${X}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF6D6"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDEBE4"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1">${align}</xf><xf fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">${align}</xf><xf fontId="0" fillId="2" borderId="0" xfId="0" applyFill="1" applyAlignment="1">${align}</xf><xf fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">${align}</xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    ...Object.fromEntries(sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, one(s)])),
  });
}
const texts = (xml: string) => [...xml.replace(/<(?:\w+:)?rPh\b[^]*?<\/(?:\w+:)?rPh>/g, '').matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([^<]*)<\/(?:\w+:)?t>/g)].map((m) => plain(m[1])).join('');
/** Every sheet as rows of words, also after Excel, Numbers, LibreOffice or Google Sheets saved it. */
export function readSheets(data: Uint8Array): string[][][] {
  const shared = [...(inside(data, 'xl/sharedStrings.xml')?.toString('utf8') ?? '').matchAll(/<(?:\w+:)?si>([^]*?)<\/(?:\w+:)?si>/g)].map((m) => texts(m[1]));
  const out: string[][][] = [];
  for (let n = 1; n <= 20; n++) {
    const xml = inside(data, `xl/worksheets/sheet${n}.xml`)?.toString('utf8');
    if (!xml) continue;
    out.push([...xml.matchAll(/<(?:\w+:)?row\b[^>]*?(?:\/>|>([^]*?)<\/(?:\w+:)?row>)/g)].map((r) => {
      const row: string[] = [];
      for (const c of (r[1] ?? '').matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([^]*?)<\/(?:\w+:)?c>)/g)) {
        const at = c[1].match(/\br="([A-Z]+)\d+"/)?.[1];
        const x = at ? [...at].reduce((v, l) => v * 26 + l.charCodeAt(0) - 64, 0) - 1 : row.length;
        if (x > 200) continue;
        const type = c[1].match(/\bt="(\w+)"/)?.[1];
        const v = plain(c[2]?.match(/<(?:\w+:)?v>([^<]*)</)?.[1] ?? '');
        row[x] = type === 's' ? shared[Number(v)] ?? '' : type === 'inlineStr' ? texts(c[2] ?? '') : type === 'b' ? (v === '1' ? 'TRUE' : '') : v;
      }
      return Array.from(row, (t) => t ?? '');
    }));
  }
  if (!out.length) throw new Error('it is not a spreadsheet, or it is damaged');
  return out;
}
