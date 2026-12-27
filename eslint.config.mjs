import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const MAX_LINES = 400;
const MAX_COMPLEXITY = 20;

// Dangerous uses, banned in every linted file.
const DANGEROUS_USES = [
  {
    selector: 'CallExpression[callee.name=/^exec(Sync)?$/]',
    message: 'Run a command with execFile or spawn and an argument list, never exec or execSync.',
  },
  {
    // A shell string may not reach exec or execSync through an alias, a string name or a re-export.
    selector:
      'ImportDeclaration[source.value=/^(node:)?child_process$/] > ImportSpecifier:matches([imported.name=/^(exec|execSync|default)$/], [imported.value=/^(exec|execSync|default)$/])',
    message: 'Run a command with execFile or spawn and an argument list, never exec or execSync.',
  },
  {
    selector:
      'ExportNamedDeclaration[source.value=/^(node:)?child_process$/] > ExportSpecifier:matches([local.name=/^(exec|execSync|default)$/], [local.value=/^(exec|execSync|default)$/], [exported.name=/^(exec|execSync|default)$/], [exported.value=/^(exec|execSync|default)$/])',
    message: 'Run a command with execFile or spawn and an argument list, never exec or execSync.',
  },
  {
    selector: 'ExportAllDeclaration[source.value=/^(node:)?child_process$/]',
    message: 'Import the functions of child_process by name, never the module object.',
  },
  {
    // Covers require, a createRequire result under any name, and process.getBuiltinModule.
    selector: 'CallExpression > Literal[value=/^(node:)?child_process$/]',
    message: 'Import the functions of child_process by name, never the module object.',
  },
  {
    selector: "Property[key.name='shell'][value.raw='true']",
    message: 'Do not run a command through a shell.',
  },
  {
    // A command is run through a function imported by name, so no call can reach exec
    // through the module object.
    selector:
      'ImportDeclaration[source.value=/^(node:)?child_process$/] > ImportNamespaceSpecifier',
    message: 'Import the functions of child_process by name, never the module object.',
  },
  {
    selector: 'ImportDeclaration[source.value=/^(node:)?child_process$/] > ImportDefaultSpecifier',
    message: 'Import the functions of child_process by name, never the module object.',
  },
  {
    selector: 'ImportExpression[source.value=/^(node:)?child_process$/]',
    message: 'Import the functions of child_process by name, never the module object.',
  },
  {
    selector:
      "CallExpression[callee.property.name='query'] > TemplateLiteral[expressions.length>0]",
    message: 'Pass SQL values as query parameters, never interpolated into the text.',
  },
  {
    selector: "CallExpression[callee.property.name='query'] > BinaryExpression[operator='+']",
    message: 'Pass SQL values as query parameters, never concatenated into the text.',
  },
];

// Time is read through one place only. That place does not exist yet, so no file reads it.
const TIME_USES = [
  {
    selector: "MemberExpression[object.name='Date'][property.name='now']",
    message: 'Read the time only through the clock place, which is not built yet.',
  },
  {
    selector: "NewExpression[callee.name='Date']",
    message: 'Read the time only through the clock place, which is not built yet.',
  },
];

const LOGGER_CONSTRUCTION = {
  selector: 'NewExpression[callee.name=/Logger$/]',
  message: 'Build a logger only in src/shared/logs.',
};

const LOGS = 'src/shared/logs/**';
const SETTINGS = 'src/shared/settings/**';
const DATABASE_PLACES = ['src/shared/database/**', 'src/modules/*/storage.ts'];

export default tseslint.config(
  { ignores: ['dist/**', 'coverage/**'] },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ['**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { globals: globals.node, sourceType: 'commonjs' },
  },
  {
    files: ['**/*.ts', '**/*.mjs', '**/*.cjs'],
    rules: {
      'max-lines': ['error', { max: MAX_LINES, skipBlankLines: true, skipComments: true }],
      complexity: ['error', MAX_COMPLEXITY],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-restricted-syntax': ['error', ...DANGEROUS_USES],
    },
  },
  {
    // The typed rule needs the typescript-eslint plugin, which only the .ts block loads.
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: [LOGS],
    rules: {
      'no-console': 'error',
      'no-restricted-syntax': ['error', ...DANGEROUS_USES, ...TIME_USES, LOGGER_CONSTRUCTION],
    },
  },
  {
    files: ['src/shared/logs/**/*.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...DANGEROUS_USES, ...TIME_USES],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: [SETTINGS],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message: 'Read the settings only through src/shared/settings.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: DATABASE_PLACES,
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'typeorm', message: 'Use the database place or a module storage file.' },
            {
              name: '@nestjs/typeorm',
              message: 'Use the database place or a module storage file.',
            },
            { name: 'pg', message: 'Use the database place or a module storage file.' },
          ],
        },
      ],
    },
  },
);
