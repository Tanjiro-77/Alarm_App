module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testPathIgnorePatterns: ['/node_modules/', '/website/', '/dist/'],
  collectCoverageFrom: [
    'src/utils/**/*.{js,ts}',
    'src/services/**/*.{js,ts}',
    'src/hooks/**/*.{ts,tsx}',
    'src/components/EmptyState.jsx',
    'src/components/GlassCard.jsx',
    'src/components/widgets/WidgetConfig.js',
    'src/constants/challenges.js',
  ],
  coveragePathIgnorePatterns: ['/__tests__/'],
};
