package com.bluethermle

import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.pm.PackageManager
import android.util.Log
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import uk.co.etiltd.thermalib.Device
import uk.co.etiltd.thermalib.DeviceType
import uk.co.etiltd.thermalib.Sensor
import uk.co.etiltd.thermalib.ThermaLib
import uk.co.etiltd.thermalib.ThermaLibException

/**
 * BlueThermLe TurboModule for React Native
 *
 * Provides a bridge between React Native and the ETI ThermaLib SDK
 * for connecting to and managing Bluetooth LE thermometer devices.
 *
 * @author Claude Code
 * @version 2.0.0
 */
class BlueThermLeModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        private const val TAG = "BlueThermLe"
        internal const val NAME = "BlueThermLe"
    }

    private val thermaLib: ThermaLib = ThermaLib.instance(reactContext)
    private var callbackHandle: Any? = null

    /**
     * ThermaLib SDK callbacks for device events
     */
    private val callbacks = object : ThermaLib.ClientCallbacksBase() {
        override fun onScanComplete(
            transport: Int,
            scanResult: ThermaLib.ScanResult,
            numDevices: Int,
            errorMsg: String?
        ) {
            super.onScanComplete(transport, scanResult, numDevices, errorMsg)
            Log.d(TAG, "Scan complete: $numDevices devices found")
            sendDeviceListUpdate()
        }

        override fun onNewDevice(device: Device, timestamp: Long) {
            Log.d(TAG, "New device discovered: ${device.identifier}")
            sendDeviceListUpdate()
        }

        override fun onDeviceConnectionStateChanged(
            device: Device,
            newState: Device.ConnectionState?,
            timestamp: Long
        ) {
            Log.d(TAG, "Device ${device.identifier} state changed to: $newState")
            sendDeviceListUpdate()
        }

        override fun onDeviceUpdated(device: Device, timestamp: Long) {
            Log.d(TAG, "Device updated: ${device.identifier}")
            sendDeviceListUpdate()
        }

        override fun onDeviceNotificationReceived(
            device: Device,
            notificationType: Int,
            payload: ByteArray?,
            timestamp: Long
        ) {
            super.onDeviceNotificationReceived(device, notificationType, payload, timestamp)
            Log.d(TAG, "Device notification received: type=$notificationType")
            sendEvent("notificationReceived", notificationType)
        }

        override fun onDeviceRevokeRequestComplete(
            device: Device,
            succeeded: Boolean,
            errorMessage: String?
        ) {
            Log.d(TAG, "Device revoke complete: ${device.identifier}, success=$succeeded")
            sendDeviceListUpdate()
        }
    }

    init {
        // Configure ThermaLib to use Bluetooth LE transport only
        thermaLib.setSupportedTransports(listOf(ThermaLib.Transport.BLUETOOTH_LE))
    }

    override fun getName(): String = NAME

    // MARK: - TurboModule Methods

    /**
     * Check if Bluetooth is available and enabled
     *
     * @param promise Promise that resolves with bluetooth status
     */
    @ReactMethod
    fun checkBluetooth(promise: Promise) {
        try {
            val bleManager = reactApplicationContext
                .getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager

            if (bleManager == null) {
                promise.resolve(createBluetoothStatus(false, 1, "Bluetooth is not available"))
                return
            }

            val adapter = BluetoothAdapter.getDefaultAdapter()
            if (adapter == null || !adapter.isEnabled) {
                promise.resolve(createBluetoothStatus(false, 2, "Bluetooth is not enabled"))
                return
            }

            if (!reactApplicationContext.packageManager
                    .hasSystemFeature(PackageManager.FEATURE_BLUETOOTH_LE)) {
                promise.resolve(createBluetoothStatus(false, 3, "Bluetooth LE is not supported"))
                return
            }

            promise.resolve(createBluetoothStatus(true, 0, ""))
        } catch (e: Exception) {
            promise.reject("BLUETOOTH_ERROR", e.message, e)
        }
    }

    /**
     * Start scanning for Bluetooth LE devices
     * Scan duration is 5 seconds
     *
     * @param promise Promise that resolves when scan starts
     */
    @ReactMethod
    fun startScan(promise: Promise) {
        try {
            thermaLib.startScanForDevices(ThermaLib.Transport.BLUETOOTH_LE, 5)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("SCAN_ERROR", e.message, e)
        }
    }

    /**
     * Stop scanning for devices
     *
     * @param promise Promise that resolves when scan stops
     */
    @ReactMethod
    fun stopScan(promise: Promise) {
        try {
            thermaLib.stopScanForDevices()
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("SCAN_ERROR", e.message, e)
        }
    }

    /**
     * Get list of discovered devices
     * This is a synchronous method for performance
     *
     * @return Array of discovered devices
     */
    @ReactMethod(isBlockingSynchronousMethod = true)
    fun getDeviceList(): WritableArray {
        val array = Arguments.createArray()
        thermaLib.deviceList.forEach { device ->
            array.pushMap(convertDevice(device))
        }
        return array
    }

    /**
     * Remove all devices from the device list
     *
     * @param promise Promise that resolves when devices are removed
     */
    @ReactMethod
    fun removeDeviceList(promise: Promise) {
        try {
            thermaLib.reset()
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("REMOVE_ERROR", e.message, e)
        }
    }

    /**
     * Connect to a device by its identifier
     *
     * @param identifier Device identifier (MAC address)
     * @param promise Promise that resolves when connection is initiated
     */
    @ReactMethod
    fun connectToDevice(identifier: String, promise: Promise) {
        try {
            val device = thermaLib.getDeviceWithIdentifierAndTransport(
                identifier,
                ThermaLib.Transport.BLUETOOTH_LE
            )

            if (device == null) {
                promise.reject("DEVICE_NOT_FOUND", "Device not found with identifier: $identifier")
                return
            }

            device.requestConnection()
            promise.resolve(null)
        } catch (e: ThermaLibException) {
            Log.e(TAG, "Connection error", e)
            promise.reject("CONNECTION_ERROR", e.message, e)
        } catch (e: Exception) {
            Log.e(TAG, "Unexpected error during connection", e)
            promise.reject("CONNECTION_ERROR", e.message, e)
        }
    }

    /**
     * Disconnect from a device
     *
     * @param identifier Device identifier
     * @param promise Promise that resolves when disconnection is initiated
     */
    @ReactMethod
    fun disconnectFromDevice(identifier: String, promise: Promise) {
        try {
            val device = thermaLib.getDeviceWithIdentifierAndTransport(
                identifier,
                ThermaLib.Transport.BLUETOOTH_LE
            )

            if (device == null) {
                promise.reject("DEVICE_NOT_FOUND", "Device not found with identifier: $identifier")
                return
            }

            device.requestDisconnection()
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("DISCONNECTION_ERROR", e.message, e)
        }
    }

    /**
     * Remove a device from the device list
     *
     * @param identifier Device identifier
     * @param promise Promise that resolves when device is removed
     */
    @ReactMethod
    fun removeDevice(identifier: String, promise: Promise) {
        try {
            val device = thermaLib.getDeviceWithIdentifierAndTransport(
                identifier,
                ThermaLib.Transport.BLUETOOTH_LE
            )

            if (device == null) {
                promise.reject("DEVICE_NOT_FOUND", "Device not found with identifier: $identifier")
                return
            }

            thermaLib.deleteDevice(device)
            promise.resolve(null)
        } catch (e: Exception) {
            promise.reject("REMOVE_ERROR", e.message, e)
        }
    }

    /**
     * Revoke device access and remove from list
     * This is more thorough than removeDevice
     *
     * @param identifier Device identifier
     * @param promise Promise that resolves when access is revoked
     */
    @ReactMethod
    fun forgotDevice(identifier: String, promise: Promise) {
        try {
            val device = thermaLib.getDeviceWithIdentifierAndTransport(
                identifier,
                ThermaLib.Transport.BLUETOOTH_LE
            )

            if (device == null) {
                promise.reject("DEVICE_NOT_FOUND", "Device not found with identifier: $identifier")
                return
            }

            thermaLib.revokeDeviceAccess(device)
            promise.resolve(null)
        } catch (e: ThermaLibException) {
            promise.reject("REVOKE_ERROR", e.message, e)
        } catch (e: Exception) {
            promise.reject("REVOKE_ERROR", e.message, e)
        }
    }

    /**
     * Subscribe to device list update callbacks
     * After calling this, the native module will start emitting events
     */
    @ReactMethod
    fun subscribeDeviceListCallBack() {
        callbackHandle = thermaLib.registerCallbacks(callbacks, TAG)
    }

    /**
     * Unsubscribe from device list update callbacks
     */
    @ReactMethod
    fun unsubscribeDeviceListCallBack() {
        callbackHandle?.let {
            thermaLib.deregisterCallbacks(it)
            callbackHandle = null
        }
    }

    /**
     * Add event listener (required by EventEmitter)
     */
    @ReactMethod
    fun addListener(eventName: String) {
        // Required for EventEmitter interface
        // Actual listener registration is handled by React Native
    }

    /**
     * Remove event listeners (required by EventEmitter)
     */
    @ReactMethod
    fun removeListeners(count: Int) {
        // Required for EventEmitter interface
        // Actual listener removal is handled by React Native
    }

    // MARK: - Helper Methods

    /**
     * Create a bluetooth status object
     */
    private fun createBluetoothStatus(
        isAvailable: Boolean,
        errorCode: Int,
        errorMessage: String
    ): WritableMap {
        return Arguments.createMap().apply {
            putBoolean("isAvailable", isAvailable)
            putInt("errorCode", errorCode)
            putString("errorMessage", errorMessage)
        }
    }

    /**
     * Send device list update event to JavaScript
     */
    private fun sendDeviceListUpdate() {
        val devices = getDeviceList()
        sendEvent("deviceListUpdated", devices)
    }

    /**
     * Send an event to JavaScript
     */
    private fun sendEvent(eventName: String, params: Any) {
        reactApplicationContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            ?.emit(eventName, params)
    }

    /**
     * Convert a ThermaLib Device object to a WritableMap
     */
    private fun convertDevice(device: Device): WritableMap {
        return Arguments.createMap().apply {
            putString("identifier", device.identifier)
            putString("name", device.deviceName)
            putString("type", getDeviceTypeName(device.deviceType))
            putString("manufacturerName", device.manufacturerName)
            putString("serialNumber", device.serialNumber)
            putString("modelNumber", device.modelNumber)
            putString("connectionState", device.connectionState.toString())
            putBoolean("isConnected", device.isConnected)
            putBoolean("isReady", device.isReady)
            putInt("maxSensorCount", device.maxSensorCount)
            putInt("batteryLevel", device.batteryLevel)

            // Add temperature reading if device is ready
            if (device.isReady && device.maxSensorCount > 0) {
                val sensor = device.getSensor(0)
                if (sensor.isEnabled && !sensor.isFault) {
                    putString("unit", getUnitString(sensor))
                    putDouble("temperature", sensor.reading.toDouble())
                }
            }
        }
    }

    /**
     * Get human-readable device type name
     */
    private fun getDeviceTypeName(type: DeviceType): String {
        return when (type) {
            DeviceType.BT_ONE -> "BlueTherm® One"
            DeviceType.Q_BLUE -> "ThermaQ® Blue"
            DeviceType.PEN_BLUE -> "Thermapen® Blue"
            DeviceType.WIFI_Q -> "ThermaQ® WiFi"
            DeviceType.WIFI_TD -> "ThermaData® WiFi"
            DeviceType.RT_BLUE -> "RayTemp Blue"
            DeviceType.SIMULATED -> "Simulated"
            else -> "Unknown"
        }
    }

    /**
     * Get temperature unit string from sensor
     */
    private fun getUnitString(sensor: Sensor): String {
        return when (sensor.readingUnit) {
            Device.Unit.FAHRENHEIT -> "°F"
            Device.Unit.CELSIUS -> "°C"
            Device.Unit.PH -> "pH"
            Device.Unit.RELATIVEHUMIDITY -> "%rh"
            else -> "Unknown"
        }
    }
}
