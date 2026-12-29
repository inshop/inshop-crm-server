import { beforeEach, describe, it } from 'vitest';
import { row } from '../harness/row.mjs';
import { signIn } from '../harness/session.mjs';
import { restoreSnapshot } from '../snapshot.mjs';
import { capture, rules } from './capture.mjs';
import { TASK } from './task-fixtures.mjs';
import { nestedRules } from './task-rules.mjs';

// The formats and headers of the task routes. Every test restores the snapshot and signs in, so no
// restore can remove another test's principal.

// The debug output that the legacy app adds to an HTML answer is not part of the answer. The toolbar
// draws random ids and a nonce on every request, and the log panels of an error page show the time
// of each entry. The number of distinct times depends on the second a request ran in, and the
// normaliser numbers every distinct value, which would shift the numbers of the time stamps the rows
// hold. So the toolbar (with its loader script and style) and the log times are taken out of the body.
const DEBUG_OUTPUT = [
  /<div id="sfwdt[\s\S]*?<!-- END of Symfony Web Debug Toolbar --><\/div>/g,
  /<script nonce="[^"]*">(?:(?!<\/script>)[\s\S])*?Sfjs\.loadToolbar[\s\S]*?<\/script>/g,
  /<style nonce="[^"]*">\s*\.sf-toolbarreset[\s\S]*?<\/style>/g,
  /(?<=<span class="text-muted newline">)\d{2}:\d{2}:\d{2}(?=<\/span>)/g,
];

function withoutDebugOutput<T extends { body: unknown }>(answer: T): T {
  if (typeof answer.body !== 'string') {
    return answer;
  }
  const body = DEBUG_OUTPUT.reduce((text, pattern) => text.replace(pattern, ''), answer.body);
  return { ...answer, body };
}

// The old API's own address inside an HTML answer (a stack trace link, the path of a 405 message) is
// replaced by a placeholder, so no record holds it. Other hosts in the page are fixed text and stay.
const HOST_IN_BODY = {
  field: 'body',
  form: 'random' as const,
  pattern: String.raw`https?://(?:legacy-web|127\.0\.0\.1:8080)`,
};

const options = { rules: [...rules, ...nestedRules(rules), HOST_IN_BODY] };

describe('work task formats and headers', () => {
  let token: string;

  beforeEach(async () => {
    await restoreSnapshot();
    token = await signIn('demo', 'demo');
  });

  it.each([
    ['work-task-format-jsonld-default', '/tasks', undefined],
    ['work-task-format-jsonld-suffix', '/tasks.jsonld', undefined],
    ['work-task-accept-json', '/tasks', 'application/json'],
    ['work-task-format-html', '/tasks.html', undefined],
    ['work-task-format-unsupported', '/tasks.xml', undefined],
    ['work-task-accept-unsupported', '/tasks', 'text/csv'],
  ])('%s', async (id, path, accept) => {
    await row(
      id,
      async () =>
        withoutDebugOutput(
          await capture(path, { token, headers: accept === undefined ? {} : { accept } }),
        ),
      options,
    );
  });

  it('work-task-format-json', async () => {
    await row(
      'work-task-format-json',
      async () => ({
        list: await capture('/tasks.json', { token }),
        item: await capture('/tasks/1.json', { token }),
      }),
      options,
    );
  });

  it('work-task-headers-create', async () => {
    await row(
      'work-task-headers-create',
      () => capture('/tasks', { method: 'POST', body: TASK, token, tables: ['task'] }),
      options,
    );
  });

  it('work-task-headers-method-not-allowed', async () => {
    await row(
      'work-task-headers-method-not-allowed',
      async () =>
        withoutDebugOutput(
          await capture('/tasks/1', {
            method: 'PATCH',
            body: { name: 'Patched' },
            token,
            tables: ['task'],
          }),
        ),
      options,
    );
  });
});
