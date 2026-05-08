import type { KnipConfig } from 'knip';

const config: KnipConfig = {
  // Files to exclude from Knip analysis
  ignore: ['tests/**/*.ts'],
  // Dependencies to ignore during analysis
  ignoreDependencies: [
    '@commitlint/types',
    'lefthook',
    '@swc/helpers', // Avoid error in CI: "`npm ci` can only install packages when your package.json and package-lock.json or npm-shrinkwrap.json are in sync."
    'postcss',
    'vite',
    'go-captcha-react', // Reserved for the upcoming captcha integration; placeholder dialog is in use.
  ],
  compilers: {
    css: (text: string) => [...text.matchAll(/(?<=@)import[^;]+/g)].join('\n'),
  },
};

export default config;
