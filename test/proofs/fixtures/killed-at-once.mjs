// A server that writes one plain line to stdout and then kills itself with SIGKILL, so it
// ends by a signal and its error output is the end of stdout.
process.stdout.write('killed-stdout-marker-2f8d\n');
process.kill(process.pid, 'SIGKILL');
