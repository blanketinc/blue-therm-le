/**
 * react-native-blue-therm-le
 * React Native bridge for ETI ThermaLib Bluetooth thermometers
 *
 * @packageDocumentation
 * @format
 */

import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import NativeBlueThermLe from './NativeBlueThermLe';
import type { Device, BluetoothStatus } from './NativeBlueThermLe';

/**
 * Error message shown when the module is not linked properly
 */
const LINKING_ERROR =
  `The package 'react-native-blue-therm-le' doesn't seem to be linked. Make sure: \n\n` +
  Platform.select({ ios: "- You have run 'pod install'\n", default: '' }) +
  '- You rebuilt the app after installing the package\n' +
  '- You are not using Expo Go (this module requires custom native code)\n';

/**
 * Get the native module with proper error handling
 * For older React Native versions that don't support TurboModules,
 * fall back to the legacy NativeModules approach
 */
const BlueThermLeModule = NativeBlueThermLe
  ? NativeBlueThermLe
  : NativeModules.BlueThermLe
  ? NativeModules.BlueThermLe
  : new Proxy(
      {},
      {
        get() {
          throw new Error(LINKING_ERROR);
        },
      }
    );

/**
 * Event emitter for native events
 */
const eventEmitter = new NativeEventEmitter(NativeModules.BlueThermLe as any);

/**
 * Main API object for BlueThermLe
 */
export const BlueThermLe = {
  /**
   * Check if Bluetooth is available and enabled
   *
   * @returns Promise resolving to bluetooth status
   *
   * @example
   * ```typescript
   * const status = await BlueThermLe.checkBluetooth();
   * if (!status.isAvailable) {
   *   console.log('Bluetooth error:', status.errorMessage);
   * }
   * ```
   */
  checkBluetooth: (): Promise<BluetoothStatus> =>
    BlueThermLeModule.checkBluetooth(),

  /**
   * Start scanning for Bluetooth LE thermometer devices
   * Scan typically lasts 5 seconds
   *
   * @returns Promise that resolves when scan starts
   *
   * @example
   * ```typescript
   * await BlueThermLe.startScan();
   * console.log('Scanning for devices...');
   * ```
   */
  startScan: (): Promise<void> => BlueThermLeModule.startScan(),

  /**
   * Stop the current device scan
   *
   * @returns Promise that resolves when scan stops
   *
   * @example
   * ```typescript
   * await BlueThermLe.stopScan();
   * console.log('Scan stopped');
   * ```
   */
  stopScan: (): Promise<void> => BlueThermLeModule.stopScan(),

  /**
   * Get the current list of discovered devices
   * This is a synchronous call for better performance
   *
   * @returns Array of discovered devices
   *
   * @example
   * ```typescript
   * const devices = BlueThermLe.getDeviceList();
   * console.log(`Found ${devices.length} devices`);
   * ```
   */
  getDeviceList: (): Device[] => BlueThermLeModule.getDeviceList(),

  /**
   * Remove all devices from the device list
   * This does not revoke access, just clears the list
   *
   * @returns Promise that resolves when devices are removed
   *
   * @example
   * ```typescript
   * await BlueThermLe.removeDeviceList();
   * console.log('Device list cleared');
   * ```
   */
  removeDeviceList: (): Promise<void> => BlueThermLeModule.removeDeviceList(),

  /**
   * Connect to a device by its identifier
   *
   * @param identifier - Device identifier (MAC address or UUID)
   * @returns Promise that resolves when connection is initiated
   *
   * @example
   * ```typescript
   * try {
   *   await BlueThermLe.connectToDevice(device.identifier);
   *   console.log('Connected to device');
   * } catch (error) {
   *   console.error('Connection failed:', error);
   * }
   * ```
   */
  connectToDevice: (identifier: string): Promise<void> =>
    BlueThermLeModule.connectToDevice(identifier),

  /**
   * Disconnect from a device
   *
   * @param identifier - Device identifier
   * @returns Promise that resolves when disconnection is initiated
   *
   * @example
   * ```typescript
   * await BlueThermLe.disconnectFromDevice(device.identifier);
   * console.log('Disconnected from device');
   * ```
   */
  disconnectFromDevice: (identifier: string): Promise<void> =>
    BlueThermLeModule.disconnectFromDevice(identifier),

  /**
   * Remove a device from the device list
   *
   * @param identifier - Device identifier
   * @returns Promise that resolves when device is removed
   *
   * @example
   * ```typescript
   * await BlueThermLe.removeDevice(device.identifier);
   * console.log('Device removed from list');
   * ```
   */
  removeDevice: (identifier: string): Promise<void> =>
    BlueThermLeModule.removeDevice(identifier),

  /**
   * Revoke device access and remove from list
   * This is more thorough than removeDevice
   *
   * @param identifier - Device identifier
   * @returns Promise that resolves when access is revoked
   *
   * @example
   * ```typescript
   * await BlueThermLe.forgotDevice(device.identifier);
   * console.log('Device access revoked');
   * ```
   */
  forgotDevice: (identifier: string): Promise<void> =>
    BlueThermLeModule.forgotDevice(identifier),
} as const;

/**
 * Subscribe to device list updates
 *
 * @param listener - Callback function that receives updated device list
 * @returns Unsubscribe function
 *
 * @example
 * ```typescript
 * const unsubscribe = subscribeToDeviceListUpdates((devices) => {
 *   console.log(`Device list updated: ${devices.length} devices`);
 *   setDevices(devices);
 * });
 *
 * // Later, when component unmounts:
 * unsubscribe();
 * ```
 */
export const subscribeToDeviceListUpdates = (
  listener: (devices: Device[]) => void
): (() => void) => {
  const subscription = eventEmitter.addListener('deviceListUpdated', listener);
  BlueThermLeModule.subscribeDeviceListCallBack();

  return () => {
    subscription.remove();
    BlueThermLeModule.unsubscribeDeviceListCallBack();
  };
};

/**
 * Subscribe to device notifications
 *
 * @param listener - Callback function that receives notification type
 * @returns Unsubscribe function
 *
 * @example
 * ```typescript
 * import { ThermNotificationType } from 'react-native-blue-therm-le';
 *
 * const unsubscribe = subscribeToConnectedDeviceUpdates((notificationType) => {
 *   if (notificationType === ThermNotificationType.BUTTON_PRESSED) {
 *     console.log('Device button was pressed');
 *   }
 * });
 *
 * // Later:
 * unsubscribe();
 * ```
 */
export const subscribeToConnectedDeviceUpdates = (
  listener: (notificationType: number) => void
): (() => void) => {
  const subscription = eventEmitter.addListener(
    'notificationReceived',
    listener
  );

  return () => {
    subscription.remove();
  };
};

// Export types
export type { Device, BluetoothStatus };
export * from './types';
