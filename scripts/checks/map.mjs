import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The names ARCHITECTURE.md states: each module with the modules it depends on,
// and the shared places. The checks read them here, so they hold what the map says.
export function readMap(root) {
  const text = readFileSync(join(root, 'ARCHITECTURE.md'), 'utf8');
  const modules = readModules(text);
  return { modules, shared: readSharedPlaces(text) };
}

// The text under a heading, up to the next heading of level two or three.
function sectionOf(text, heading) {
  const start = text.indexOf(`\n${heading}\n`);
  if (start === -1) {
    return '';
  }
  const rest = text.slice(start + heading.length + 2);
  const end = rest.search(/\n#{2,3} /);
  return end === -1 ? rest : rest.slice(0, end);
}

function readSharedPlaces(text) {
  const section = sectionOf(text, '### Shared places');
  return [...section.matchAll(/^- `([a-z]+)`:/gm)].map((match) => match[1]);
}

function readModules(text) {
  const section = sectionOf(text, '### Modules');
  const headings = [...section.matchAll(/^\*\*([a-z]+)\*\*, `src\/modules\/[a-z]+\/`/gm)];
  const names = headings.map((match) => match[1]);
  return headings.map((match, index) => {
    const end = headings[index + 1]?.index ?? section.length;
    const block = section.slice(match.index, end);
    const dependsLine = /^- Depends on: (.*)$/m.exec(block)?.[1] ?? '';
    const depends = names.filter((name) => new RegExp(`\\b${name}\\b`).test(dependsLine));
    return { name: match[1], depends };
  });
}
