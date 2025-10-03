import { server } from '../mocks/node.js';
import { beforeAll, afterEach, afterAll } from 'vitest';
import React from 'react';

// Provide React globally for test files that rely on the classic JSX transform
// (avoids needing `import React from 'react'` at the top of every test)
// If you later enable the automatic JSX runtime in Vitest, this can be removed.
globalThis.React = React;

beforeAll(() => {
  server.listen();
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});
