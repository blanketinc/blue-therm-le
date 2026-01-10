/**
 * Type definitions for react-native-blue-therm-le
 *
 * @format
 */

/**
 * Notification types from ThermaLib devices
 */
export const ThermNotificationType = {
  NONE: 0,
  BUTTON_PRESSED: 1,
  SHUTDOWN: 2,
  INVALID_SETTING: 3,
  INVALID_COMMAND: 4,
  COMMUNICATION_ERROR: 5,
  UNKNOWN: 6,
  CHECKPOINT: 7,
  REQUEST_REFRESH: 8,
} as const;

/**
 * Device connection states
 */
export const ThermConnectionState = {
  UNKNOWN: 'Unknown',
  AVAILABLE: 'Available',
  CONNECTING: 'Connecting',
  CONNECTED: 'Connected',
  DISCONNECTING: 'Disconnecting',
  DISCONNECTED: 'Disconnected',
  UNAVAILABLE: 'Unavailable',
  UNSUPPORTED: 'Unsupported',
  UNREGISTERED: 'Unregistered',
} as const;

/**
 * Temperature and measurement units
 */
export const ThermUnit = {
  FAHRENHEIT: '°F',
  CELSIUS: '°C',
  PH: 'pH',
  RELATIVEHUMIDITY: '%rh',
  UNKNOWN: 'Unknown',
} as const;

/**
 * Bluetooth error codes
 */
export const ThermBlueToothErrorCode = {
  UNAVAILABLE: 1,
  DISABLED: 2,
  LE_DISABLED: 3,
} as const;

/**
 * Bluetooth status information
 */
export interface BluetoothStatus {
  isAvailable: boolean;
  errorCode: number;
  errorMessage: string;
}

/**
 * Bluetooth thermometer device information
 */
export interface Device {
  identifier: string;
  name: string;
  type: string;
  manufacturerName: string;
  serialNumber: string;
  modelNumber: string;
  connectionState: string;
  isConnected: boolean;
  isReady: boolean;
  maxSensorCount: number;
  batteryLevel: number;
  unit?: string;
  temperature?: number;
}

// Type exports
export type NotificationType =
  typeof ThermNotificationType[keyof typeof ThermNotificationType];
export type ConnectionState =
  typeof ThermConnectionState[keyof typeof ThermConnectionState];
export type Unit = typeof ThermUnit[keyof typeof ThermUnit];
export type BluetoothErrorCode =
  typeof ThermBlueToothErrorCode[keyof typeof ThermBlueToothErrorCode];
