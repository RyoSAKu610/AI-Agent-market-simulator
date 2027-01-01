// 江戸前 Edomae: lint rules (tools/lint.sh runs them). Mistakes are errors; how the code is laid out is not checked.
import { createRequire } from 'node:module';

const js = createRequire(`${process.env.EDOMAE_LINT}/package.json`)('@eslint/js'), names = list => Object.fromEntries(list.split(' ').map(k => [k, 'readonly']));
const both = 'console URL URLSearchParams Response Headers ReadableStream AbortController TextDecoder TextEncoder setTimeout clearTimeout setInterval clearInterval queueMicrotask performance fetch', page = 'window document location self matchMedia devicePixelRatio screen navigator requestAnimationFrame cancelAnimationFrame ResizeObserver Worker Blob DecompressionStream DOMPoint', node = 'process Buffer globalThis';
const rules = {
    ...js.configs.recommended.rules, 'no-empty': ['error', { allowEmptyCatch: true }], 'no-irregular-whitespace': ['error', { skipTemplates: true }],
    'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }], // an unused parameter still says what is handed over
    eqeqeq: ['error', 'always', { null: 'ignore' }], 'no-eval': 'error', 'no-implied-eval': 'error', 'no-new-func': 'error', 'no-script-url': 'error', 'no-var': 'error', 'prefer-const': ['error', { destructuring: 'all' }], 'no-self-compare': 'error', 'no-unmodified-loop-condition': 'error', 'no-promise-executor-return': 'off', 'no-throw-literal': 'error',
    'no-restricted-globals': ['error', { name: 'localStorage', message: 'nothing is written to localStorage' }], 'no-restricted-properties': ['error', { property: 'innerHTML', message: 'write text with textContent' }, { property: 'outerHTML' }, { property: 'insertAdjacentHTML' }, { object: 'document', property: 'write' }]
};
export default [
    { files: ['js/**/*.js'], languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: names(`${both} ${page}`) }, linterOptions: { reportUnusedDisableDirectives: 'error' }, rules },
    { files: ['tools/*.mjs'], languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: names(`${both} ${node}`) }, rules }
];
