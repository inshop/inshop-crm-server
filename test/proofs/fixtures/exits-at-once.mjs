// A server that fails at once with exit code 3: a plain stdout line, more than 2000
// characters of stderr, then a JSON fatal line on stdout. The markers are not in the
// file name, so a problem line that shows them proves what it printed.
process.stdout.write('plain-stdout-marker-7c1a\n');
process.stderr.write(`${'stderr filler line '.repeat(150)}\n`);
process.stdout.write(`${JSON.stringify({ level: 'fatal', message: 'fatal-marker-9b3e' })}\n`);
process.exitCode = 3;
