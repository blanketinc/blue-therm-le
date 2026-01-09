import React, {useEffect, useState} from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
  Platform,
  PermissionsAndroid,
} from 'react-native';

import {
  BlueThermLe,
  subscribeToDeviceListUpdates,
  subscribeToConnectedDeviceUpdates,
  type Device,
  ThermConnectionState,
  ThermNotificationType,
} from 'react-native-blue-therm-le';

function App(): React.JSX.Element {
  const [devices, setDevices] = useState<Device[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [bluetoothStatus, setBluetoothStatus] = useState<{
    isAvailable: boolean;
    errorMessage?: string;
  }>({isAvailable: false});
  const [notifications, setNotifications] = useState<{
    type: number;
    timestamp: number;
    temperature?: number;
    unit?: string;
    deviceName?: string;
  }[]>([]);

  // Request Bluetooth permissions on Android
  useEffect(() => {
    requestBluetoothPermissions();
  }, []);

  // Subscribe to device list updates
  useEffect(() => {
    const unsubscribe = subscribeToDeviceListUpdates((updatedDevices: Device[]) => {
      setDevices(updatedDevices);
    });
    return unsubscribe;
  }, []);

  // Subscribe to notifications
  useEffect(() => {
    const unsubscribe = subscribeToConnectedDeviceUpdates((notificationType: number) => {
      // Get current device list to capture temperature
      const currentDevices = BlueThermLe.getDeviceList();
      const connectedDevice = currentDevices.find(d => d.isConnected || d.isReady);

      setNotifications(prev => [
        {
          type: notificationType,
          timestamp: Date.now(),
          temperature: connectedDevice?.temperature,
          unit: connectedDevice?.unit,
          deviceName: connectedDevice?.name,
        },
        ...prev
      ].slice(0, 10)); // Keep last 10
    });
    return unsubscribe;
  }, []);

  // Check Bluetooth status
  useEffect(() => {
    checkBluetoothStatus();
  }, []);

  async function requestBluetoothPermissions() {
    if (Platform.OS === 'android') {
      try {
        const apiLevel = parseInt(Platform.Version.toString(), 10);

        // For Android < 12, request location permission
        if (apiLevel < 31 && PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION) {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            Alert.alert(
              'Permissions Required',
              'Location permission is required for Bluetooth scanning.',
            );
            return false;
          }
          return true;
        }

        // For Android 12+, request Bluetooth permissions if they exist
        if (
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN &&
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT
        ) {
          const result = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          ]);

          const allGranted =
            result['android.permission.BLUETOOTH_CONNECT'] ===
              PermissionsAndroid.RESULTS.GRANTED &&
            result['android.permission.BLUETOOTH_SCAN'] ===
              PermissionsAndroid.RESULTS.GRANTED;

          if (!allGranted) {
            Alert.alert(
              'Permissions Required',
              'Bluetooth permissions are required to scan for devices.',
            );
            return false;
          }
          return true;
        }

        // Fallback - permissions not available
        Alert.alert(
          'Permissions Error',
          'Required Bluetooth permissions are not available on this device.',
        );
        return false;
      } catch (err) {
        console.error('Permission error:', err);
        return false;
      }
    }
    return true;
  }

  async function checkBluetoothStatus() {
    try {
      const status = await BlueThermLe.checkBluetooth();
      setBluetoothStatus(status);
    } catch (error) {
      console.error('Error checking Bluetooth:', error);
    }
  }

  async function handleStartScan() {
    setIsScanning(true);
    try {
      await BlueThermLe.startScan();
      // Scan automatically stops after 5 seconds
      setTimeout(() => setIsScanning(false), 5500);
    } catch (error) {
      console.error('Scan error:', error);
      setIsScanning(false);
      Alert.alert('Scan Error', String(error));
    }
  }

  async function handleStopScan() {
    try {
      await BlueThermLe.stopScan();
      setIsScanning(false);
    } catch (error) {
      console.error('Stop scan error:', error);
    }
  }

  async function handleConnectDevice(device: Device) {
    try {
      if (device.isConnected) {
        await BlueThermLe.disconnectFromDevice(device.identifier);
      } else {
        await BlueThermLe.connectToDevice(device.identifier);
      }
    } catch (error) {
      console.error('Connection error:', error);
      Alert.alert('Connection Error', String(error));
    }
  }

  async function handleRemoveDevice(identifier: string) {
    try {
      await BlueThermLe.removeDevice(identifier);
    } catch (error) {
      console.error('Remove error:', error);
    }
  }

  async function handleForgetDevice(identifier: string) {
    try {
      await BlueThermLe.forgetDevice(identifier);
    } catch (error) {
      console.error('Forget error:', error);
    }
  }

  async function handleClearAll() {
    try {
      await BlueThermLe.removeDeviceList();
    } catch (error) {
      console.error('Clear all error:', error);
    }
  }

  function getConnectionStateColor(state: string): string {
    switch (state) {
      case 'Ready':
        return '#4CAF50'; // Green
      case 'Connected':
        return '#2196F3'; // Blue
      case 'Connecting':
        return '#FF9800'; // Orange
      case 'Error':
        return '#F44336'; // Red
      default:
        return '#9E9E9E'; // Gray
    }
  }

  function getConnectionStateText(state: string): string {
    return state || 'Unknown';
  }

  function getNotificationTypeName(type: number): string {
    switch (type) {
      case ThermNotificationType.BUTTON_PRESSED:
        return 'Button Pressed';
      case ThermNotificationType.SHUTDOWN:
        return 'Shutdown';
      case ThermNotificationType.CHECKPOINT:
        return 'Checkpoint';
      case ThermNotificationType.REQUEST_REFRESH:
        return 'Refresh';
      default:
        return `Event ${type}`;
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1976D2" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>BlueThermLe Example</Text>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: bluetoothStatus.isAvailable
                ? '#4CAF50'
                : '#F44336',
            },
          ]}>
          <Text style={styles.statusText}>
            {bluetoothStatus.isAvailable
              ? 'Bluetooth Ready'
              : 'Bluetooth Unavailable'}
          </Text>
        </View>
      </View>

      {/* Scan Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={handleStartScan}
          disabled={isScanning}>
          <Text style={styles.buttonText}>
            {isScanning ? 'Scanning...' : 'Start Scan'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={handleStopScan}
          disabled={!isScanning}>
          <Text style={styles.buttonText}>Stop Scan</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.dangerButton]}
          onPress={handleClearAll}>
          <Text style={styles.buttonText}>Clear All</Text>
        </TouchableOpacity>
      </View>

      {/* Device List */}
      <ScrollView style={styles.deviceList}>
        <Text style={styles.sectionTitle}>
          Devices ({devices.length})
        </Text>

        {devices.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No devices found</Text>
            <Text style={styles.emptySubtext}>
              Press "Start Scan" to discover thermometers
            </Text>
          </View>
        ) : (
          devices.map(device => (
            <View key={device.identifier} style={styles.deviceCard}>
              <View style={styles.deviceHeader}>
                <View style={styles.deviceInfo}>
                  <Text style={styles.deviceName}>
                    {device.name || 'Unknown Device'}
                  </Text>
                  <Text style={styles.deviceId}>{device.identifier}</Text>
                  <Text style={styles.deviceType}>
                    {device.type || 'Unknown Type'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusIndicator,
                    {
                      backgroundColor: getConnectionStateColor(
                        device.connectionState,
                      ),
                    },
                  ]}>
                  <Text style={styles.statusIndicatorText}>
                    {getConnectionStateText(device.connectionState)}
                  </Text>
                </View>
              </View>

              <View style={styles.deviceDetails}>
                <Text style={styles.detailText}>
                  Battery: {device.batteryLevel ?? 'N/A'}%
                </Text>
                <Text style={styles.detailText}>
                  Sensors: {device.maxSensorCount ?? 'N/A'}
                </Text>
                {device.temperature !== undefined && (
                  <Text style={styles.temperatureText}>
                    🌡️ {device.temperature}
                    {device.unit || '°C'}
                  </Text>
                )}
              </View>

              <View style={styles.deviceActions}>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    device.isConnected
                      ? styles.disconnectButton
                      : styles.connectButton,
                  ]}
                  onPress={() => handleConnectDevice(device)}>
                  <Text style={styles.actionButtonText}>
                    {device.isConnected ? 'Disconnect' : 'Connect'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, styles.removeButton]}
                  onPress={() => handleRemoveDevice(device.identifier)}>
                  <Text style={styles.actionButtonText}>Remove</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, styles.forgetButton]}
                  onPress={() => handleForgetDevice(device.identifier)}>
                  <Text style={styles.actionButtonText}>Forget</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Notifications Panel */}
      <View style={styles.notificationsPanel}>
        <Text style={styles.sectionTitle}>
          Notifications ({notifications.length})
        </Text>
        <ScrollView style={styles.notificationsList} horizontal>
          {notifications.map((notif, index) => (
            <View key={index} style={styles.notificationCard}>
              <Text style={styles.notificationText}>
                {getNotificationTypeName(notif.type)}
              </Text>
              {notif.temperature !== undefined && (
                <Text style={styles.notificationTemp}>
                  🌡️ {notif.temperature}{notif.unit || '°C'}
                </Text>
              )}
              <Text style={styles.notificationDevice}>
                {new Date(notif.timestamp).toLocaleTimeString()}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#1976D2',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 8 : 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  controls: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#2196F3',
  },
  secondaryButton: {
    backgroundColor: '#757575',
  },
  dangerButton: {
    backgroundColor: '#F44336',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  deviceList: {
    flex: 1,
    padding: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 12,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    color: '#757575',
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9E9E9E',
    marginTop: 8,
  },
  deviceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  deviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  deviceId: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 2,
  },
  deviceType: {
    fontSize: 12,
    color: '#9E9E9E',
  },
  statusIndicator: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusIndicatorText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  deviceDetails: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  detailText: {
    fontSize: 13,
    color: '#616161',
  },
  temperatureText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1976D2',
  },
  deviceActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  connectButton: {
    backgroundColor: '#4CAF50',
  },
  disconnectButton: {
    backgroundColor: '#FF9800',
  },
  removeButton: {
    backgroundColor: '#757575',
  },
  forgetButton: {
    backgroundColor: '#F44336',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  notificationsPanel: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    padding: 12,
    maxHeight: 120,
  },
  notificationsList: {
    flexDirection: 'row',
  },
  notificationCard: {
    backgroundColor: '#E3F2FD',
    padding: 8,
    borderRadius: 8,
    marginRight: 8,
    minWidth: 150,
  },
  notificationText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1976D2',
  },
  notificationTemp: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF6B6B',
    marginTop: 4,
  },
  notificationDevice: {
    fontSize: 11,
    color: '#757575',
    marginTop: 4,
  },
});

export default App;
