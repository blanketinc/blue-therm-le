const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const path = require('path');

/**
 * Metro configuration for local package development
 * https://reactnative.dev/docs/metro
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  // Watch the parent folder for changes
  watchFolders: [path.resolve(__dirname, '..')],

  resolver: {
    // Prevent duplicate react-native modules
    // npm v7+ will install ../node_modules/react-native because of peerDependencies
    blockList: [
      new RegExp(path.resolve(__dirname, '..', 'node_modules', 'react-native') + '/.*'),
      new RegExp(path.resolve(__dirname, '..', 'node_modules', 'react') + '/.*'),
    ],

    // Resolve modules from both example and parent
    nodeModulesPaths: [
      path.resolve(__dirname, 'node_modules'),
      path.resolve(__dirname, '..', 'node_modules'),
    ],

    // Map the local package to parent folder
    extraNodeModules: {
      'react-native-blue-therm-le': path.resolve(__dirname, '..'),
    },
  },

  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
