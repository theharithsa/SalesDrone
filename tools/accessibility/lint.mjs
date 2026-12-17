import { ESLint } from 'eslint';
import ts from 'typescript-eslint';
import a11y from 'eslint-plugin-jsx-a11y';
import { fileURLToPath } from 'node:url';

// Keep this plugin inside its supported ESLint peer boundary. Main lint uses v10.
export function accessibilityLinter() {
  return new ESLint({
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    overrideConfigFile: true,
    overrideConfig: [{
      files: ['apps/web/src/**/*.{ts,tsx}'],
      languageOptions: { parser: ts.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
      plugins: { 'jsx-a11y': a11y },
      rules: Object.fromEntries(Object.entries(a11y.configs.recommended.rules).map(([name, rule]) => [
        name, Array.isArray(rule)
          ? [rule[0] === 0 || rule[0] === 'off' ? 'off' : 'warn', ...rule.slice(1)]
          : rule === 0 || rule === 'off' ? 'off' : 'warn',
      ])),
    }, {
      files: ['apps/web/src/features/ImportPage.tsx', 'apps/web/src/components/ProductHome.tsx', 'apps/web/src/features/CalendarPage.tsx'],
      rules: {
        // Labelled workbook, screenshot and time-grid viewports need focus for keyboard scrolling.
        'jsx-a11y/no-noninteractive-tabindex': ['warn', { roles: ['region', 'tabpanel'] }],
      },
    }],
  });
}
