import { nodeResolve } from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import terser from '@rollup/plugin-terser';
import json from '@rollup/plugin-json';

export default [
  // ESM build
  {
    input: 'src/index.js',
    output: {
      file: 'dist/index.js',
      format: 'esm',
      sourcemap: true,
      inlineDynamicImports: true
    },
    external: [
      'express',
      'cors',
      'redis',
      'mongoose',
      'uuid',
      'path',
      'fs',
      'child_process',
      'url'
    ],
    plugins: [
      nodeResolve({
        preferBuiltins: true
      }),
      commonjs(),
      json(),
      terser({
        compress: {
          drop_console: true
        }
      })
    ]
  },
  // CommonJS build
  {
    input: 'src/index.js',
    output: {
      file: 'dist/index.cjs',
      format: 'cjs',
      sourcemap: true,
      inlineDynamicImports: true
    },
    external: [
      'express',
      'cors',
      'redis',
      'mongoose',
      'uuid',
      'path',
      'fs',
      'child_process',
      'url'
    ],
    plugins: [
      nodeResolve({
        preferBuiltins: true
      }),
      commonjs(),
      json(),
      terser({
        compress: {
          drop_console: true
        }
      })
    ]
  },
  // tryCatch utility ESM build
  {
    input: 'src/utils/tryCatch.js',
    output: {
      file: 'dist/utils/tryCatch.js',
      format: 'esm',
      sourcemap: true
    },
    external: [],
    plugins: [
      nodeResolve({
        preferBuiltins: true
      }),
      commonjs(),
      json(),
      terser({
        compress: {
          drop_console: true
        }
      })
    ]
  },
  // tryCatch utility CommonJS build
  {
    input: 'src/utils/tryCatch.js',
    output: {
      file: 'dist/utils/tryCatch.cjs',
      format: 'cjs',
      sourcemap: true
    },
    external: [],
    plugins: [
      nodeResolve({
        preferBuiltins: true
      }),
      commonjs(),
      json(),
      terser({
        compress: {
          drop_console: true
        }
      })
    ]
  },
  // consoleCapture utility ESM build
  {
    input: 'src/utils/consoleCapture.js',
    output: {
      file: 'dist/utils/consoleCapture.js',
      format: 'esm',
      sourcemap: true
    },
    external: [],
    plugins: [
      nodeResolve({
        preferBuiltins: true
      }),
      commonjs(),
      json(),
      terser({
        compress: {
          drop_console: true
        }
      })
    ]
  },
  // consoleCapture utility CommonJS build
  {
    input: 'src/utils/consoleCapture.js',
    output: {
      file: 'dist/utils/consoleCapture.cjs',
      format: 'cjs',
      sourcemap: true
    },
    external: [],
    plugins: [
      nodeResolve({
        preferBuiltins: true
      }),
      commonjs(),
      json(),
      terser({
        compress: {
          drop_console: true
        }
      })
    ]
  }
]; 