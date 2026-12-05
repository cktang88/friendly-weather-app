// Extracts a DiceBear style's components into plain JSON templates, reading the
// package's compiled JS as TEXT (nothing from it is executed).
//
// Output shape: { meta, groups: { [group]: { [name]: template } } } where each
// template is SVG markup with placeholders:
//   {{c:<colorName>}}   a colour (e.g. {{c:clothes}})
//   {{s:<group>}}       a nested component slot (e.g. {{s:clothing}})
//
// Usage: node scripts/extract-dicebear.mjs <path/to/@dicebear/<style>/lib> <out.json>
import fs from 'node:fs';
import path from 'node:path';

const [libDir, outFile] = process.argv.slice(2);
if (!libDir || !outFile) throw new Error('usage: extract-dicebear.mjs <lib dir> <out.json>');

function readTemplate(src, start) {
  // src[start] === '`'. Returns [templateWithPlaceholders, endIndex].
  let i = start + 1;
  let out = '';
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') { out += src[i + 1]; i += 2; continue; }
    if (ch === '`') return [out, i + 1];
    if (ch === '$' && src[i + 1] === '{') {
      // Find the matching close brace, skipping nested template literals.
      let depth = 1;
      let j = i + 2;
      while (depth > 0) {
        if (src[j] === '`') { j = readTemplate(src, j)[1]; continue; }
        if (src[j] === '{') depth++;
        else if (src[j] === '}') depth--;
        j++;
      }
      const expr = src.slice(i + 2, j - 1);
      let m;
      if ((m = /colors\.(\w+)/.exec(expr))) out += `{{c:${m[1]}}}`;
      else if ((m = /components\.(\w+)/.exec(expr))) out += `{{s:${m[1]}}}`;
      else throw new Error('unknown expression: ' + expr.slice(0, 80));
      i = j;
      continue;
    }
    out += ch;
    i++;
  }
  throw new Error('unterminated template');
}

const groups = {};
const compDir = path.join(libDir, 'components');
for (const file of fs.readdirSync(compDir).filter((f) => f.endsWith('.js') && f !== 'index.js')) {
  const src = fs.readFileSync(path.join(compDir, file), 'utf8');
  const group = file.replace(/\.js$/, '');
  groups[group] = {};
  // Entries look like:  name: (components, colors) => `...`   or   => { var ...; return `...`; }
  const re = /^\s{4}'?([\w-]+)'?: \(components, colors\) => /gm;
  let m;
  while ((m = re.exec(src))) {
    const tick = src.indexOf('`', m.index + m[0].length);
    const [tpl, end] = readTemplate(src, tick);
    groups[group][m[1]] = tpl;
    re.lastIndex = end;
  }
}

const index = fs.readFileSync(path.join(libDir, 'index.js'), 'utf8');
const field = (k) => (new RegExp(`${k}: '([^']*)'`).exec(index) ?? [])[1];
const viewBox = (/viewBox: '([^']*)'/.exec(index) ?? [])[1];
const body = (/body: `([^`]*)/.exec(index) ?? [])[0];
const meta = { title: field('title'), creator: field('creator'), source: field('source'), license: field('name'), viewBox };
fs.writeFileSync(outFile, JSON.stringify({ meta, root: body ? readTemplate(index, index.indexOf('`', index.indexOf('body:')))[0] : '', groups }));
console.log(outFile, Object.fromEntries(Object.entries(groups).map(([g, v]) => [g, Object.keys(v).length])), meta);
