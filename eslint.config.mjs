export default [
  {
    files: ['src/**/*.js', 'example/index.js', 'test/**/*.cjs', 'scripts/**/*.cjs'],
    languageOptions: {
      globals: {
        URL: 'readonly', process: 'readonly', console: 'readonly',
        require: 'readonly', module: 'readonly', exports: 'readonly',
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'error',
      'no-eval': 'error',
      'no-new-func': 'error',
      'no-unreachable': 'error',
      'no-constant-condition': 'error',
      'no-dupe-keys': 'error',
      'no-promise-executor-return': 'error',
    },
  },
];
