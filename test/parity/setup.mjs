import { expect } from 'vitest';
import { applyMarker } from './settings.mjs';
import { restoreSnapshot } from './snapshot.mjs';

// The setup file of the parity suite. Vitest runs it before each test file: it sets the target
// from the area's marker, then restores the snapshot, so every file starts from it.
applyMarker(expect.getState().testPath);
await restoreSnapshot();
