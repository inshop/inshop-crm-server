import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, sep } from 'node:path';
import { finish, runIfMain } from './cli.mjs';
import { readMap } from './map.mjs';

const MAX_FILES_PER_FOLDER = 12;
const MIN_FILES_PER_SUBFOLDER = 3;
const MODULE_FILES = ['index.ts', 'entry.ts', 'service.ts', 'storage.ts'];
const GRAB_BAGS = new Set(['utils', 'helpers', 'misc', 'common']);
const ROOT_FILES = ['src/main.ts', 'src/app.module.ts'];

// Returns the problems of the tree at root, as the project's shape rules state them.
// An empty list means the tree holds.
export function checkStructure(root) {
  const { modules, shared } = readMap(root);
  const areas = modules.map((module) => module.name);
  const files = listFiles(root, 'src');
  const problems = [];

  for (const file of files) {
    if (!isOwned(file, areas, shared)) {
      problems.push(`${file} is not in a module or a shared place named in the map`);
    }
    if (file.split('/').some((part) => GRAB_BAGS.has(part))) {
      problems.push(`${file} is in a grab-bag folder`);
    }
    const folder = basename(dirname(file));
    if (basename(file, extension(file)) === folder) {
      problems.push(`${file} repeats its folder name`);
    }
  }

  for (const folder of foldersOf(files)) {
    const direct = files.filter((file) => dirname(file) === folder);
    if (direct.length > MAX_FILES_PER_FOLDER) {
      problems.push(
        `${folder} holds ${direct.length} files, at most ${MAX_FILES_PER_FOLDER} allowed`,
      );
    }
    if (isSubfolder(folder, areas, shared) && direct.length < MIN_FILES_PER_SUBFOLDER) {
      problems.push(
        `${folder} holds ${direct.length} files, at least ${MIN_FILES_PER_SUBFOLDER} needed`,
      );
    }
  }

  for (const area of areas) {
    problems.push(...checkModule(root, area, files));
  }
  return problems;
}

function checkModule(root, area, files) {
  const folder = `src/modules/${area}`;
  if (!files.some((file) => file.startsWith(`${folder}/`))) {
    return [];
  }
  const problems = MODULE_FILES.filter((name) => !files.includes(`${folder}/${name}`)).map(
    (name) => `${folder}/${name} is missing`,
  );
  if (importsOf(root, files, `${folder}/entry.ts`).some((spec) => /storage|typeorm/.test(spec))) {
    problems.push(`${folder}/entry.ts imports storage or typeorm`);
  }
  if (
    importsOf(root, files, `${folder}/storage.ts`).some((spec) =>
      /(^|\/)(service|entry)(\.js)?$/.test(spec),
    )
  ) {
    problems.push(`${folder}/storage.ts imports the service or the entry`);
  }
  return problems;
}

function isOwned(file, areas, shared) {
  if (ROOT_FILES.includes(file)) {
    return true;
  }
  const parts = file.split('/');
  const [, kind, name] = parts;
  if (kind === 'modules') {
    return areas.includes(name);
  }
  if (kind === 'shared') {
    return shared.includes(name);
  }
  return false;
}

function isSubfolder(folder, areas, shared) {
  const parts = folder.split('/');
  const isMapFolder = parts.length === 3 && (areas.includes(parts[2]) || shared.includes(parts[2]));
  return parts.length > 3 && (parts[1] === 'modules' || parts[1] === 'shared') && !isMapFolder;
}

function foldersOf(files) {
  const folders = new Set();
  for (const file of files) {
    let folder = dirname(file);
    while (folder.startsWith('src')) {
      folders.add(folder);
      folder = dirname(folder);
    }
  }
  return [...folders];
}

function extension(file) {
  const dot = file.lastIndexOf('.');
  return dot === -1 ? '' : file.slice(dot);
}

// The import specifiers of a file, or none when the file is not in the tree.
function importsOf(root, files, file) {
  if (!files.includes(file)) {
    return [];
  }
  const source = readFileSync(join(root, file), 'utf8');
  return [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
}

function listFiles(root, dir) {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (statSync(join(root, path)).isDirectory()) {
      return listFiles(root, path);
    }
    return [path.split(sep).join('/')];
  });
}

runIfMain(import.meta.url, () => {
  finish('modules', checkStructure(process.argv[2] ?? '.'));
});
