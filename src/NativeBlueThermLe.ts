/**
 * Codegen specification for BlueThermLe TurboModule
 *
 * This file defines the native module interface that will be used by
 * React Native Codegen to generate type-safe bindings between JavaScript
 * and native code (iOS/Android).
 *
 * IMPORTANT: This file must be named "Native<ModuleName>.ts"
 *
 * @format
 */

import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/**
 * Device object returned by ThermaLib SDK
 */
export interface Device {
  /** Unique device identifier (MAC address or UUID) */
  identifier: string;
  /** Human-readable device name */
  name: string;
  /** Device type (e.g., "BlueTherm® One", "Thermapen® Blue") */
  type: string;
  /** Manufacturer name (usually "ETI") */
  manufacturerName: string;
  /** Device serial number */
  serialNumber: string;
  /** Device model number */
  modelNumber: string;
  /** Current connection state */
  connectionState: string;
  /** Whether device is currently connected */
  isConnected: boolean;
  /** Whether device is ready to read data */
  isReady: boolean;
  /** Maximum number of sensors this device supports */
  maxSensorCount: number;
  /** Battery level (0-100) */
  batteryLevel: number;
  /** Temperature unit (only available when isReady = true) */
  unit?: string;
  /** Temperature reading (only available when isReady = true) */
  temperature?: number;
}

/**
 * Bluetooth availability status
 */
export interface BluetoothStatus {
  /** Whether Bluetooth is available and enabled */
  isAvailable: boolean;
  /** Error code (0 = no error, 1 = unavailable, 2 = disabled, 3 = LE not supported) */
  errorCode: number;
  /** Human-readable error message */
  errorMessage: string;
}

/**
 * TurboModule specification for BlueThermLe
 *
 * All methods defined here will be automatically implemented by Codegen
 * and must be implemented in the native iOS and Android modules.
 */
export interface Spec extends TurboModule {
  /**
   * Check if Bluetooth is available and enabled
   * @returns Promise resolving to bluetooth status
   */
  checkBluetooth(): Promise<BluetoothStatus>;

  /**
   * Start scanning for Bluetooth LE devices
   * Scan duration is typically 5 seconds
   * @returns Promise that resolves when scan starts
   */
  startScan(): Promise<void>;

  /**
   * Stop scanning for devices
   * @returns Promise that resolves when scan stops
   */
  stopScan(): Promise<void>;

  /**
   * Get list of discovered devices
   * This is a synchronous method for performance
   * @returns Array of discovered devices
   */
  getDeviceList(): Device[];

  /**
   * Remove all devices from the device list
   * @returns Promise that resolves when devices are removed
   */
  removeDeviceList(): Promise<void>;

  /**
   * Connect to a device by its identifier
   * @param identifier - Device identifier (MAC address or UUID)
   * @returns Promise that resolves when connection is initiated
   */
  connectToDevice(identifier: string): Promise<void>;

  /**
   * Disconnect from a device
   * @param identifier - Device identifier
   * @returns Promise that resolves when disconnection is initiated
   */
  disconnectFromDevice(identifier: string): Promise<void>;

  /**
   * Remove a device from the device list
   * @param identifier - Device identifier
   * @returns Promise that resolves when device is removed
   */
  removeDevice(identifier: string): Promise<void>;

  /**
   * Revoke device access and remove from list
   * This is a more thorough removal than removeDevice
   * @param identifier - Device identifier
   * @returns Promise that resolves when access is revoked
   */
  forgotDevice(identifier: string): Promise<void>;

  /**
   * Subscribe to device list update callbacks
   * After calling this, the native module will start emitting
   * 'deviceListUpdated' events
   */
  subscribeDeviceListCallBack(): void;

  /**
   * Unsubscribe from device list update callbacks
   * After calling this, the native module will stop emitting
   * 'deviceListUpdated' events
   */
  unsubscribeDeviceListCallBack(): void;

  /**
   * Add event listener (required by EventEmitter)
   * @param eventType - Event name
   */
  addListener(eventType: string): void;

  /**
   * Remove event listeners (required by EventEmitter)
   * @param count - Number of listeners to remove
   */
  removeListeners(count: number): void;
}

/**
 * Export the TurboModule instance
 * This will be the actual native module accessed by JavaScript
 */
export default TurboModuleRegistry.getEnforcing<Spec>('BlueThermLe');
