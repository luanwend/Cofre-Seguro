module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.js'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
    '^vue$': '<rootDir>/../node_modules/vue/dist/vue.cjs.js',
  },
  clearMocks: true,
}
