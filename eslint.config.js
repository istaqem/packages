const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'coverage/*'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-require-imports': 'warn',
    },
  },
  {
    // Every package stands alone: none imports another @istaqem package, in its source or in its tests.
    files: ['packages/*/src/**/*.{ts,tsx}', 'packages/*/__tests__/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@istaqem/*'],
              message: 'Packages are independent: take the value as an argument or a prop instead of importing another @istaqem package.',
            },
          ],
        },
      ],
    },
  },
  {
    // The packages' one design (packages/guides/design-principles.md): plain functions and plain data. No classes
    // or `this`, no default exports, no state kept in a module; what needs state comes from a create* function.
    files: ['packages/*/src/**/*.ts', 'packages/*/src/**/*.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ClassDeclaration, ClassExpression',
          message: 'Packages have no classes: write a function, or a create* factory for something with state.',
        },
        { selector: 'ThisExpression', message: 'Packages do not use `this`: pass what the function needs as arguments.' },
        { selector: 'ExportDefaultDeclaration', message: 'Packages have named exports only.' },
        {
          selector: "Program > VariableDeclaration[kind!='const'], Program > ExportNamedDeclaration > VariableDeclaration[kind!='const']",
          message: 'No state in a module (no singletons): keep it in a create* factory.',
        },
        { selector: 'TSEnumDeclaration', message: 'Use a union of string literals instead of an enum.' },
      ],
      'no-param-reassign': ['error', { props: true }],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
]);
