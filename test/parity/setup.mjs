import { restoreSnapshot } from './snapshot.mjs';

// The setup file of the parity suite. Vitest runs it before each test file, so every file
// starts from the snapshot.
await restoreSnapshot();
