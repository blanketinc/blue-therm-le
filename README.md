# react-native-blue-therm-le

[![npm version](https://badge.fury.io/js/react-native-blue-therm-le.svg)](https://badge.fury.io/js/react-native-blue-therm-le)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

React Native library for connecting to ETI (Electronic Temperature Instruments Ltd) Bluetooth LE thermometers using the ThermaLib SDK.

## Features

- ✅ **React Native 0.76+ Support** with TurboModules
- ✅ **TypeScript** with full type definitions
- ✅ **Autolinking** - No manual installation steps required
- ✅ **iOS 13.0+** with Swift implementation
- ✅ **Android 5.0+ (API 21+)** with Kotlin implementation
- ✅ **Event-driven** device discovery and updates
- ✅ **Promise-based API** for all async operations

## Supported Devices

- BlueTherm® One
- ThermaQ® Blue
- Thermapen® Blue
- ThermaQ® WiFi (via Bluetooth)
- ThermaData® WiFi (via Bluetooth)
- RayTemp Blue

## Requirements

### iOS

- iOS 13.0 or higher
- Xcode 14.0 or higher
- Swift 5.4 or higher
- CocoaPods

### Android

- Android 5.0 (API 21) or higher
- Gradle 8.1.1 or higher
- Kotlin 1.8.0 or higher
- Java 17

### React Native

- React Native 0.70.0 or higher (0.76+ recommended)
- React 18.0.0 or higher

## Installation

```bash
npm install react-native-blue-therm-le
# or
yarn add react-native-blue-therm-le
```

### iOS Setup

1. Install CocoaPods dependencies:

```bash
cd ios && pod install && cd ..
```

2. Add Bluetooth permissions to your `Info.plist`:

```xml
<key>NSBluetoothAlwaysUsageDescription</key>
<string>This app needs Bluetooth to connect to thermometer devices</string>
<key>NSBluetoothPeripheralUsageDescription</key>
<string>This app needs Bluetooth to connect to thermometer devices</string>
```

### Android Setup

Permissions are automatically handled by the library's `AndroidManifest.xml`, but you need to **request runtime permissions** in your app:

```typescript
import { PermissionsAndroid, Platform } from 'react-native';

async function requestBluetoothPermissions() {
  if (Platform.OS === 'android') {
    if (Platform.Version >= 31) {
      // Android 12+ (API 31+)
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      ]);
      return (
        granted['android.permission.BLUETOOTH_SCAN'] === PermissionsAndroid.RESULTS.GRANTED &&
        granted['android.permission.BLUETOOTH_CONNECT'] === PermissionsAndroid.RESULTS.GRANTED
      );
    } else {
      // Android < 12 (API < 31)
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADMIN,
      ]);
      return (
        granted['android.permission.ACCESS_FINE_LOCATION'] === PermissionsAndroid.RESULTS.GRANTED
      );
    }
  }
  return true;
}
```

## Usage

### Basic Example

```typescript
import {
  BlueThermLe,
  subscribeToDeviceListUpdates,
  subscribeToNotifications,
  type Device,
  ThermConnectionState,
} from 'react-native-blue-therm-le';

// Check if Bluetooth is available
const status = await BlueThermLe.checkBluetooth();
if (!status.isAvailable) {
  console.error('Bluetooth not available:', status.errorMessage);
  return;
}

// Subscribe to device list updates
const unsubscribe = subscribeToDeviceListUpdates((devices: Device[]) => {
  console.log('Devices updated:', devices.length);
  devices.forEach(device => {
    console.log(`- ${device.name} (${device.identifier})`);
    if (device.temperature !== undefined) {
      console.log(`  Temperature: ${device.temperature}${device.unit}`);
    }
  });
});

// Start scanning for devices (5 second scan)
await BlueThermLe.startScan();

// Get current device list (synchronous)
const devices = BlueThermLe.getDeviceList();
console.log(`Found ${devices.length} devices`);

// Connect to a device
if (devices.length > 0) {
  const device = devices[0];
  await BlueThermLe.connectToDevice(device.identifier);

  // Wait for connection
  // Device updates will come through the subscription
}

// Disconnect when done
await BlueThermLe.disconnectFromDevice(device.identifier);

// Clean up
unsubscribe();
```

### React Hook Example

```typescript
import { useEffect, useState } from 'react';
import {
  BlueThermLe,
  subscribeToDeviceListUpdates,
  type Device,
} from 'react-native-blue-therm-le';

function useThermometers() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    // Subscribe to device updates
    const unsubscribe = subscribeToDeviceListUpdates(setDevices);
    return unsubscribe;
  }, []);

  const startScan = async () => {
    setIsScanning(true);
    try {
      await BlueThermLe.startScan();
    } finally {
      // Scan automatically stops after 5 seconds
      setTimeout(() => setIsScanning(false), 5000);
    }
  };

  const connectToDevice = async (identifier: string) => {
    await BlueThermLe.connectToDevice(identifier);
  };

  const disconnectFromDevice = async (identifier: string) => {
    await BlueThermLe.disconnectFromDevice(identifier);
  };

  return {
    devices,
    isScanning,
    startScan,
    connectToDevice,
    disconnectFromDevice,
  };
}

// Usage in component
function ThermometerScreen() {
  const { devices, isScanning, startScan, connectToDevice } = useThermometers();

  return (
    <View>
      <Button title={isScanning ? 'Scanning...' : 'Start Scan'} onPress={startScan} disabled={isScanning} />
      {devices.map(device => (
        <TouchableOpacity key={device.identifier} onPress={() => connectToDevice(device.identifier)}>
          <Text>{device.name}</Text>
          <Text>{device.isConnected ? 'Connected' : 'Available'}</Text>
          {device.temperature !== undefined && (
            <Text>{device.temperature}{device.unit}</Text>
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
}
```

## API Reference

### BlueThermLe

Main module with all methods for interacting with thermometer devices.

#### Methods

##### `checkBluetooth(): Promise<BluetoothStatus>`

Check if Bluetooth is available and enabled.

```typescript
const status = await BlueThermLe.checkBluetooth();
if (status.isAvailable) {
  console.log('Bluetooth is ready');
} else {
  console.error(`Bluetooth error: ${status.errorMessage} (code: ${status.errorCode})`);
}
```

**Returns:**
```typescript
{
  isAvailable: boolean;    // true if Bluetooth is available
  errorCode: number;       // 0 = success, 1 = not available, 2 = not enabled, 3 = BLE not supported
  errorMessage: string;    // Human-readable error message
}
```

##### `startScan(): Promise<void>`

Start scanning for Bluetooth LE devices. Scan duration is **5 seconds** and stops automatically.

```typescript
await BlueThermLe.startScan();
// Devices will be reported via subscribeToDeviceListUpdates
```

##### `stopScan(): Promise<void>`

Manually stop an ongoing scan.

```typescript
await BlueThermLe.stopScan();
```

##### `getDeviceList(): Device[]`

Get current list of discovered devices. This is a **synchronous** method for performance.

```typescript
const devices = BlueThermLe.getDeviceList();
console.log(`Found ${devices.length} devices`);
```

##### `connectToDevice(identifier: string): Promise<void>`

Connect to a device by its identifier (MAC address on Android, UUID on iOS).

```typescript
await BlueThermLe.connectToDevice(device.identifier);
```

##### `disconnectFromDevice(identifier: string): Promise<void>`

Disconnect from a connected device.

```typescript
await BlueThermLe.disconnectFromDevice(device.identifier);
```

##### `removeDevice(identifier: string): Promise<void>`

Remove a device from the device list.

```typescript
await BlueThermLe.removeDevice(device.identifier);
```

##### `forgotDevice(identifier: string): Promise<void>`

Revoke device access and remove from list. More thorough than `removeDevice`.

```typescript
await BlueThermLe.forgotDevice(device.identifier);
```

##### `removeDeviceList(): Promise<void>`

Remove all devices from the device list.

```typescript
await BlueThermLe.removeDeviceList();
```

### Event Subscriptions

#### `subscribeToDeviceListUpdates(listener: (devices: Device[]) => void): () => void`

Subscribe to device list updates. Returns an unsubscribe function.

```typescript
const unsubscribe = subscribeToDeviceListUpdates((devices) => {
  console.log('Device list updated:', devices);
});

// Later, clean up
unsubscribe();
```

**Events are emitted when:**
- Scan completes
- New device is discovered
- Device connection state changes
- Device properties update (battery, temperature, etc.)
- Device disconnects unexpectedly

#### `subscribeToNotifications(listener: (notificationType: number) => void): () => void`

Subscribe to device notifications (button presses, alarms, etc.).

```typescript
import { ThermNotificationType } from 'react-native-blue-therm-le';

const unsubscribe = subscribeToNotifications((type) => {
  if (type === ThermNotificationType.BUTTON_PRESSED) {
    console.log('Device button was pressed');
  } else if (type === ThermNotificationType.ALARM_STATUS_CHANGED) {
    console.log('Alarm status changed');
  }
});

// Clean up
unsubscribe();
```

### Types

#### `Device`

```typescript
interface Device {
  identifier: string;         // Unique device identifier (MAC/UUID)
  name: string;              // Device name
  type: string;              // Human-readable type (e.g., "BlueTherm® One")
  manufacturerName: string;   // Manufacturer name
  serialNumber: string;       // Device serial number
  modelNumber: string;        // Model number
  connectionState: string;    // Connection state string
  isConnected: boolean;       // true if connected
  isReady: boolean;          // true if ready to read data
  maxSensorCount: number;     // Number of available sensors
  batteryLevel: number;       // Battery level (0-100)
  unit?: string;             // Temperature unit (e.g., "°C", "°F")
  temperature?: number;       // Current temperature reading
}
```

#### `BluetoothStatus`

```typescript
interface BluetoothStatus {
  isAvailable: boolean;
  errorCode: number;
  errorMessage: string;
}
```

### Constants

#### `ThermConnectionState`

```typescript
const ThermConnectionState = {
  UNKNOWN: 'Unknown',
  AVAILABLE: 'Available',
  REQUESTING_CONNECTION: 'Requesting Connection',
  CONNECTED: 'Connected',
  REQUESTING_DATA: 'Requesting Data',
  READY: 'Ready',
  REQUESTING_DISCONNECTION: 'Requesting Disconnection',
  DISCONNECTED: 'Disconnected',
  UNAVAILABLE: 'Unavailable',
  ERROR: 'Error',
} as const;
```

#### `ThermNotificationType`

```typescript
const ThermNotificationType = {
  NONE: 0,
  BUTTON_PRESSED: 1,
  SENSOR_ADDED: 2,
  SENSOR_REMOVED: 3,
  ALARM_STATUS_CHANGED: 4,
  SENSOR_ENABLED_STATE_CHANGED: 5,
  READY_STATE_CHANGED: 6,
  RECORD_ADDED: 7,
  LOGGING_STATUS_CHANGED: 8,
  UNIT_CHANGED: 9,
} as const;
```

## Error Handling

All async methods return Promises that reject with error codes:

```typescript
try {
  await BlueThermLe.connectToDevice(identifier);
} catch (error) {
  if (error.code === 'DEVICE_NOT_FOUND') {
    console.error('Device not found in device list');
  } else if (error.code === 'CONNECTION_ERROR') {
    console.error('Failed to connect:', error.message);
  } else {
    console.error('Unexpected error:', error);
  }
}
```

### Error Codes

- `BLUETOOTH_ERROR` - Bluetooth system error
- `SCAN_ERROR` - Error during scanning
- `DEVICE_NOT_FOUND` - Device identifier not found in device list
- `CONNECTION_ERROR` - Connection failed
- `DISCONNECTION_ERROR` - Disconnection failed
- `REMOVE_ERROR` - Failed to remove device
- `REVOKE_ERROR` - Failed to revoke device access

## Migration from v1.x

See [MIGRATION.md](./MIGRATION.md) for detailed migration instructions from v1.x to v2.0.

## Troubleshooting

### iOS

**Issue:** Build fails with "Module 'ThermaLib' not found"

**Solution:** Run `pod install` in the `ios/` directory:
```bash
cd ios && pod install && cd ..
```

**Issue:** Bluetooth not working

**Solution:** Ensure you've added Bluetooth permissions to `Info.plist` and requested them at runtime.

### Android

**Issue:** "BLUETOOTH_SCAN permission denied"

**Solution:** Request runtime permissions before scanning (see Android Setup section above).

**Issue:** Gradle build fails

**Solution:** Ensure your project uses:
- Gradle 8.1.1 or higher
- Java 17
- Android compileSdkVersion 34

**Issue:** Devices not found

**Solution:** On Android 12+, you must request `BLUETOOTH_SCAN` and `BLUETOOTH_CONNECT` permissions at runtime.

## Example App

See the [example/](./example) directory for a complete React Native app demonstrating all features.

## License

MIT

## Credits

This library uses the ThermaLib SDK from ETI (Electronic Temperature Instruments Ltd).

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## Support

For issues related to:
- **This library**: Open an issue on GitHub
- **ThermaLib SDK**: Contact ETI support
- **ETI devices**: Visit [www.thermometer.co.uk](https://www.thermometer.co.uk)
