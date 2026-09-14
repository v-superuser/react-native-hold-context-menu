// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  // Turns off any ESLint formatting rules that would otherwise conflict with Prettier —
  // Prettier owns formatting, ESLint owns everything else. Must come after expoConfig.
  prettierConfig,
  {
    ignores: [
      'build/**',
      // The example app is its own Expo project with its own package.json/tsconfig/lint
      // lifecycle (cd example && npm install) — same "separate package, not linted from here"
      // treatment as e.g. totalhealth's dashboard/.
      'example/**',
    ],
  },
  {
    // jest.mock(...)/jest.doMock(...) calls are conventionally written before the imports they
    // mock — Jest hoists them regardless of position, but import/first doesn't know that.
    files: ['**/*.test.ts', '**/*.test.tsx'],
    rules: {
      'import/first': 'off',
    },
  },
  {
    rules: {
      // react-hooks v6+'s "React Compiler readiness" `immutability` rule flags
      // `HoldMenuOverlay.tsx`'s direct `sharedValue.value = ...` assignments inside `useEffect` —
      // the standard Reanimated pattern for driving a worklet-backed animation, safe under
      // classic React and not a bug here (this package doesn't use React Compiler). Downgraded to
      // warn rather than restructuring the animation around it.
      'react-hooks/immutability': 'warn',
    },
  },
]);
