const fs = require('node:fs');
const babel = require('@babel/core');

const result = babel.transformFileSync('src/index.js', { envName: 'production' });
if (!result?.code) throw new Error('No SDK output');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.js', result.code);
