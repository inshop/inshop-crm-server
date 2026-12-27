import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// The architecture section of .swarmloop.json names, for each rule, its check and its
// proof, or a review, or a changed form. The proofs run in the test check.
const ROOT = resolve(import.meta.dirname, '../..');

interface Rule {
  check?: string | string[];
  proof?: string;
  review?: string;
  changed?: string;
}

const config = JSON.parse(readFileSync(resolve(ROOT, '.swarmloop.json'), 'utf8')) as {
  checks: { name: string }[];
  architecture: { rules: Record<string, Rule> };
};
const rules = Object.entries(config.architecture.rules);
const checkNames = new Set(config.checks.map((check) => check.name));

describe('the architecture section of .swarmloop.json', () => {
  it('gives every rule exactly one entry form', () => {
    for (const [name, rule] of rules) {
      const forms = ['check', 'review', 'changed'].filter((key) => key in rule);
      expect(forms, name).toHaveLength(1);
    }
  });

  it('names a check that exists for every rule with a check', () => {
    for (const [name, rule] of rules) {
      const named = [rule.check ?? []].flat();
      for (const check of named) {
        expect(checkNames.has(check), `${name} names ${check}`).toBe(true);
      }
    }
  });

  it('names a proof file that exists for every rule with a check', () => {
    for (const [name, rule] of rules) {
      if (rule.check !== undefined) {
        expect(rule.proof, name).toBeDefined();
        expect(existsSync(resolve(ROOT, rule.proof ?? '')), name).toBe(true);
      }
    }
  });
});
