# Node SDK

Use Node 22 and npm. Run "npm ci", "npm run lint:fix", "npm test" and
"npm audit" before committing. Babel builds one CommonJS file that also
works with a default import. Keep that contract and the documented methods.

Use isolated transport fixtures in tests. The live example requests a real
render and requires a private VIDEOMATIK_API_KEY. Never use it as a test.
Keep keys and request bodies out of logs. The examples in the separate
repository use the published npm version. A Git merge does not publish it.
