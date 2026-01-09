/**
 * Jest setup file
 * Runs before each test suite
 */

// Mock TurboModuleRegistry
jest.mock('react-native/Libraries/TurboModule/TurboModuleRegistry', () => {
  return {
    getEnforcing: jest.fn(() => ({
      checkBluetooth: jest.fn(),
      startScan: jest.fn(),
      stopScan: jest.fn(),
      getDeviceList: jest.fn(() => []),
      connectToDevice: jest.fn(),
      disconnectFromDevice: jest.fn(),
      removeDevice: jest.fn(),
      forgotDevice: jest.fn(),
      removeDeviceList: jest.fn(),
      subscribeDeviceListCallBack: jest.fn(),
      unsubscribeDeviceListCallBack: jest.fn(),
      addListener: jest.fn(),
      removeListeners: jest.fn(),
    })),
  };
});

// Mock NativeEventEmitter
jest.mock('react-native/Libraries/EventEmitter/NativeEventEmitter');

// Suppress console warnings in tests
global.console = {
  ...console,
  warn: jest.fn(),
  error: jest.fn(),
};
