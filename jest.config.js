module.exports = {
  preset: 'jest-expo',
  // React Native component rendering can take several seconds on cold start/CI.
  testTimeout: 15000,
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testPathIgnorePatterns: ['/node_modules/', '/website/', '/dist/'],
  collectCoverageFrom: [
    'src/utils/**/*.{js,ts}',
    'src/services/**/*.{js,ts}',
    'src/hooks/**/*.{ts,tsx}',
    'src/components/EmptyState.jsx',
    'src/components/GlassCard.jsx',
    'src/constants/challenges.js',
  ],
  coveragePathIgnorePatterns: ['/__tests__/'],
};
