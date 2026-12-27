// The text of one job of a workflow file: from its line under `jobs:` up to the next job.
// It returns no text when the workflow has no such job.
export function jobBlock(workflow: string, job: string): string {
  const lines = workflow.split('\n');
  const start = lines.indexOf(`  ${job}:`);
  if (start === -1) {
    return '';
  }
  const next = lines.findIndex((line, index) => index > start && /^ {2}\S/.test(line));
  return lines.slice(start, next === -1 ? undefined : next).join('\n');
}

// The steps of a job block: each step starts at the dash of a line under `steps:`.
export function stepsOf(block: string): string[] {
  return block.split(/\n(?= {6}- )/);
}
