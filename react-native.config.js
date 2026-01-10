/**
 * Autolinking configuration for react-native-blue-therm-le
 *
 * This file enables automatic linking for both iOS and Android platforms,
 * eliminating the need for manual native code integration.
 *
 * For iOS: Autolinking works through CocoaPods (RNBlueThermLe.podspec)
 * For Android: Autolinking configured below
 *
 * @see https://github.com/react-native-community/cli/blob/main/docs/autolinking.md
 */
module.exports = {
  dependency: {
    platforms: {
      // iOS autolinking works through podspec
      // Empty object = enable autolinking, detect from podspec
      ios: {},
      android: {
        // Path to the Android source directory
        sourceDir: './android',
        // Package import path for automatic registration
        packageImportPath: 'import com.bluethermle.BlueThermLePackage;',
        // Package instance creation (optional with New Architecture)
        packageInstance: 'new BlueThermLePackage()',
        // Explicitly disable codegen - this is a Bridge-only module
        componentDescriptors: null,
        cmakeListsPath: null,
      },
    },
  },
};
