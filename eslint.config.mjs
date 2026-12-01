import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

// Signos que no se traducen y pueden quedar escritos en el JSX
const ALLOWED_STRINGS = ['$', '·', '—', '×', '/']
const USER_FACING_ATTRIBUTES = '/^(aria-label|alt|placeholder|title)$/'

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Todo texto visible pasa por next-intl (messages/es-UY.json)
    files: ['app/**/*.tsx', 'components/**/*.tsx'],
    ignores: ['components/ui/**'],
    rules: {
      'react/jsx-no-literals': ['error', { allowedStrings: ALLOWED_STRINGS }],
      // jsx-no-literals con noAttributeStrings marcaría también className, href, etc.:
      // acá solo se marcan los atributos que lee el usuario. Cualquier texto no vacío dentro
      // del atributo (también en un ternario o un template) salvo los argumentos de t("clave")
      'no-restricted-syntax': [
        'error',
        {
          selector: `JSXAttribute[name.name=${USER_FACING_ATTRIBUTES}] Literal[raw=/^["'][^"']/]:not(CallExpression > Literal)`,
          message: 'Translate user-facing attributes with next-intl (messages/es-UY.json).',
        },
        {
          selector: `JSXAttribute[name.name=${USER_FACING_ATTRIBUTES}] TemplateLiteral:not(CallExpression > TemplateLiteral)`,
          message: 'Translate user-facing attributes with next-intl (messages/es-UY.json).',
        },
      ],
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
])

export default eslintConfig
