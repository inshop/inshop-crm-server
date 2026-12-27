import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readSettings } from '../src/shared/settings/index.js';

describe('settings', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'settings-'));
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it('applies the defaults when no setting is given', () => {
    expect(readSettings({})).toMatchObject({
      PORT: 3000,
      DATABASE_HOST: 'localhost',
      DATABASE_PORT: 5432,
      DATABASE_NAME: 'inshop',
      DATABASE_USER: 'inshop',
      NODE_ENV: 'production',
    });
  });

  it('reads the database password from the file it names', async () => {
    const file = join(dir, 'password');
    await writeFile(file, 'from-the-file\n');

    const settings = readSettings({ DATABASE_PASSWORD_FILE: file });

    expect(settings.DATABASE_PASSWORD).toBe('from-the-file');
  });

  it('fails naming PORT and does not print its value', () => {
    let message = '';
    try {
      readSettings({ PORT: 'lucky-7777' });
    } catch (error) {
      message = error instanceof Error ? error.message : '';
    }

    expect(message).toBe('Invalid setting: PORT');
    expect(message).not.toContain('lucky-7777');
  });

  it('fails naming DATABASE_PASSWORD_FILE when the file cannot be read', () => {
    expect(() => readSettings({ DATABASE_PASSWORD_FILE: join(dir, 'missing') })).toThrow(
      'Invalid setting: DATABASE_PASSWORD_FILE',
    );
  });
});
