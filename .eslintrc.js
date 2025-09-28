module.exports = {
  root: true,
  env: {
    node: true,
  },
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: './tsconfig.json',
    sourceType: 'module',
    extraFileExtensions: ['.json'],
  },
  ignorePatterns: ['.eslintrc.js', 'gulpfile.js', 'dist/**/*'],
  plugins: ['eslint-plugin-n8n-nodes-base'],
  extends: ['plugin:n8n-nodes-base/recommended'],
  rules: {
    'n8n-nodes-base/node-dirname-against-convention': 'off',
    'n8n-nodes-base/cred-class-field-display-name-missing-oauth2': 'off',
    'n8n-nodes-base/cred-class-name-unsuffixed': 'off',
    'n8n-nodes-base/node-param-fixed-collection-type-unsorted-items': 'off',
  },
};