/* eslint-env jest */
jest.mock('@react-native-async-storage/async-storage', () => {
  const mock = require('@react-native-async-storage/async-storage/jest/async-storage-mock');
  return { __esModule: true, default: mock, ...mock };
});

jest.mock('expo-linear-gradient', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    LinearGradient: ({ children, ...props }) => React.createElement(View, props, children),
  };
});

jest.mock('expo-blur', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    BlurView: ({ children, ...props }) => React.createElement(View, props, children),
  };
});

jest.mock('expo-linking', () => ({
  parse: (url) => {
    if (typeof url !== 'string') throw new Error('Invalid URL');
    const match = url.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\/([^/?#]*)([^?#]*)(?:\?([^#]*))?/);
    if (!match) throw new Error('Invalid URL');
    const queryParams = {};
    if (match[4]) {
      for (const pair of match[4].split('&')) {
        const [key, value = ''] = pair.split('=');
        queryParams[decodeURIComponent(key)] = decodeURIComponent(value);
      }
    }
    return {
      scheme: match[1],
      hostname: match[2] || null,
      path: match[3] ? match[3].replace(/^\/+/, '') : '',
      queryParams,
    };
  },
  getInitialURL: jest.fn(async () => null),
  addEventListener: jest.fn(() => ({ remove: jest.fn() })),
}));
