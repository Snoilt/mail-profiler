import antfu from '@antfu/eslint-config'
import vaaski from 'eslint-plugin-vaaski'

export default antfu(
  {
    vue: true,
    typescript: true,
    ignores: ['server/db/migrations/**', '.data/**'],
  },
  {
    // vaaski's variant of if-newline replaces antfu's.
    plugins: { vaaski },
    rules: {
      'antfu/if-newline': 'off',
      'vaaski/if-newline': 'error',
    },
  },
)
