import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.expo/**',
      '**/coverage/**',
      '**/*.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['packages/engine/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'fs', message: 'Zero Leakage Rule: @rewrite-fc/engine must not import fs.' },
            { name: 'node:fs', message: 'Zero Leakage Rule: @rewrite-fc/engine must not import node:fs.' },
            { name: 'path', message: 'Zero Leakage Rule: @rewrite-fc/engine must not import path.' },
            { name: 'node:path', message: 'Zero Leakage Rule: @rewrite-fc/engine must not import node:path.' },
            { name: 'http', message: 'Zero Leakage Rule: @rewrite-fc/engine must not import http.' },
            { name: 'https', message: 'Zero Leakage Rule: @rewrite-fc/engine must not import https.' },
            { name: 'fastify', message: 'Zero Leakage Rule: @rewrite-fc/engine must not import fastify.' },
            { name: '@prisma/client', message: 'Zero Leakage Rule: @rewrite-fc/engine must not import Prisma.' },
            { name: 'react', message: 'Zero Leakage Rule: @rewrite-fc/engine must not import React.' },
            { name: 'expo', message: 'Zero Leakage Rule: @rewrite-fc/engine must not import Expo.' },
          ],
        },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use seeded mulberry32 PRNG in @rewrite-fc/engine.' },
        { object: 'Date', property: 'now', message: 'Zero Leakage Rule: Date.now() is forbidden in @rewrite-fc/engine.' },
        { object: 'Math', property: 'pow', message: 'Zero Leakage Rule: Math.pow() is forbidden in @rewrite-fc/engine.' },
        { object: 'Math', property: 'sin', message: 'Zero Leakage Rule: Math.sin() is forbidden in @rewrite-fc/engine.' },
        { object: 'Math', property: 'cos', message: 'Zero Leakage Rule: Math.cos() is forbidden in @rewrite-fc/engine.' },
      ],
    },
  },
);
