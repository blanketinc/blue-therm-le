//
//  BlueThermLe.swift
//  RNBlueThermLe
//
//  Created by Claude Code on 2025-01-07.
//  Copyright © 2025 Blanket Inc. All rights reserved.
//

import Foundation
import React

@objc(BlueThermLe)
class BlueThermLe: RCTEventEmitter {

    // MARK: - Properties

    private let thermaLib = ThermaLib.sharedInstance()!
    private var hasListeners = false
    private var observersAdded = false

    // MARK: - Lifecycle

    override init() {
        super.init()
        setupNotifications()
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    // MARK: - RCTEventEmitter Overrides

    @objc
    override static func requiresMainQueueSetup() -> Bool {
        return true
    }

    @objc
    override func supportedEvents() -> [String] {
        return ["deviceListUpdated", "notificationReceived"]
    }

    @objc
    override func startObserving() {
        hasListeners = true
    }

    @objc
    override func stopObserving() {
        hasListeners = false
    }

    // MARK: - TurboModule Methods

    @objc
    func checkBluetooth(
        _ resolve: @escaping RCTPromiseResolveBlock,
        reject: @escaping RCTPromiseRejectBlock
    ) {
        let isAvailable = thermaLib.isBluetoothAvailable()
        let result: [String: Any] = [
            "isAvailable": isAvailable,
            "errorCode": isAvailable ? 0 : 2,
            "errorMessage": isAvailable ? "" : "Bluetooth is not enabled"
        ]
        resolve(result)
    }

    @objc
    func startScan(
        _ resolve: @escaping RCTPromiseResolveBlock,
        reject: @escaping RCTPromiseRejectBlock
    ) {
        thermaLib.startDeviceScan()
        resolve(nil)
    }

    @objc
    func stopScan(
        _ resolve: @escaping RCTPromiseResolveBlock,
        reject: @escaping RCTPromiseRejectBlock
    ) {
        thermaLib.stopDeviceScan()
        resolve(nil)
    }

    @objc
    func getDeviceList() -> [[String: Any]] {
        guard let devices = thermaLib.deviceList() else {
            return []
        }
        return devices.map { convertDevice($0) }
    }

    @objc
    func removeDeviceList(
        _ resolve: @escaping RCTPromiseResolveBlock,
        reject: @escaping RCTPromiseRejectBlock
    ) {
        let devices = thermaLib.deviceList() ?? []
        devices.forEach { thermaLib.remove($0) }
        resolve(nil)
    }

    @objc
    func connectToDevice(
        _ identifier: String,
        resolve: @escaping RCTPromiseResolveBlock,
        reject: @escaping RCTPromiseRejectBlock
    ) {
        guard let device = thermaLib.device(withIdentifier: identifier) else {
            reject("DEVICE_NOT_FOUND", "Device not found", nil)
            return
        }

        if device.connectionState == .available || device.connectionState == .disconnected {
            if thermaLib.isServiceConnected(.bluetoothLE) {
                thermaLib.connect(to: device)
                setupDeviceNotifications(for: device)
                resolve(nil)
            } else {
                reject("BLUETOOTH_NOT_CONNECTED", "Bluetooth service not connected", nil)
            }
        } else {
            reject("INVALID_STATE", "Device is not in a connectable state", nil)
        }
    }

    @objc
    func disconnectFromDevice(
        _ identifier: String,
        resolve: @escaping RCTPromiseResolveBlock,
        reject: @escaping RCTPromiseRejectBlock
    ) {
        guard let device = thermaLib.device(withIdentifier: identifier) else {
            reject("DEVICE_NOT_FOUND", "Device not found", nil)
            return
        }
        thermaLib.disconect(from: device)
        resolve(nil)
    }

    @objc
    func removeDevice(
        _ identifier: String,
        resolve: @escaping RCTPromiseResolveBlock,
        reject: @escaping RCTPromiseRejectBlock
    ) {
        guard let device = thermaLib.device(withIdentifier: identifier) else {
            reject("DEVICE_NOT_FOUND", "Device not found", nil)
            return
        }
        thermaLib.remove(device)
        resolve(nil)
    }

    @objc
    func forgotDevice(
        _ identifier: String,
        resolve: @escaping RCTPromiseResolveBlock,
        reject: @escaping RCTPromiseRejectBlock
    ) {
        guard let device = thermaLib.device(withIdentifier: identifier) else {
            reject("DEVICE_NOT_FOUND", "Device not found", nil)
            return
        }
        thermaLib.remove(device)
        resolve(nil)
    }

    @objc
    func subscribeDeviceListCallBack() {
        // Notifications are already set up in init
        // This method exists for API compatibility
    }

    @objc
    func unsubscribeDeviceListCallBack() {
        // We keep observers alive for the module lifecycle
        // This method exists for API compatibility
    }

    // MARK: - Helper Methods

    private func setupNotifications() {
        guard !observersAdded else { return }

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(newDeviceFound(_:)),
            name: NSNotification.Name(ThermaLibNewDeviceFoundNotificationName),
            object: nil
        )

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(deviceUpdated(_:)),
            name: NSNotification.Name(ThermaLibDeviceUpdatedNotificationName),
            object: nil
        )

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(deviceRemoved(_:)),
            name: NSNotification.Name(ThermaLibDeviceDeletedNotificationName),
            object: nil
        )

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(deviceDisconnected(_:)),
            name: NSNotification.Name(ThermaLibDeviceDisconnectionNotificationName),
            object: nil
        )

        observersAdded = true
    }

    private func setupDeviceNotifications(for device: TLDevice) {
        NotificationCenter.default.removeObserver(
            self,
            name: NSNotification.Name(ThermaLibNotificationReceivedNotificationName),
            object: device
        )

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(deviceNotificationReceived(_:)),
            name: NSNotification.Name(ThermaLibNotificationReceivedNotificationName),
            object: device
        )
    }

    @objc private func newDeviceFound(_ notification: Notification) {
        sendDeviceListUpdate()
    }

    @objc private func deviceUpdated(_ notification: Notification) {
        sendDeviceListUpdate()
    }

    @objc private func deviceRemoved(_ notification: Notification) {
        sendDeviceListUpdate()
    }

    @objc private func deviceDisconnected(_ notification: Notification) {
        sendDeviceListUpdate()
    }

    @objc private func deviceNotificationReceived(_ notification: Notification) {
        guard let notificationType = notification.userInfo?[ThermaLibNotificationReceivedNotificationTypeKey] as? Int else {
            return
        }

        if hasListeners {
            sendEvent(withName: "notificationReceived", body: notificationType)
        }
    }

    private func sendDeviceListUpdate() {
        guard hasListeners else { return }
        let devices = getDeviceList()
        sendEvent(withName: "deviceListUpdated", body: devices)
    }

    private func convertDevice(_ device: TLDevice) -> [String: Any] {
        var dict: [String: Any] = [
            "identifier": device.deviceIdentifier ?? "",
            "name": device.deviceName ?? "",
            "type": device.deviceTypeName ?? "",
            "manufacturerName": device.manufacturerName ?? "",
            "modelNumber": device.modelNumber ?? "",
            "serialNumber": device.serialNumber ?? "",
            "batteryLevel": device.batteryLevel,
            "connectionState": connectionStateString(device.connectionState),
            "isConnected": device.connectionState == .connected,
            "isReady": device.isReady,
            "maxSensorCount": device.maxSensorCount
        ]

        // Add temperature reading if device is ready
        if device.isReady, let sensor = device.sensors?.first {
            dict["unit"] = unitString(sensor.readingUnit)
            dict["temperature"] = sensor.reading
        }

        return dict
    }

    private func connectionStateString(_ state: TLDeviceConnectionState) -> String {
        switch state {
        case .unknown: return "Unknown"
        case .available: return "Available"
        case .connecting: return "Connecting"
        case .connected: return "Connected"
        case .disconnecting: return "Disconnecting"
        case .disconnected: return "Disconnected"
        case .unavailable: return "Unavailable"
        case .unsupported: return "Unsupported"
        case .unregistered: return "Unregistered"
        @unknown default: return "Unknown"
        }
    }

    private func unitString(_ unit: TLDeviceUnit) -> String {
        switch unit {
        case .fahrenheit: return "°F"
        case .celsius: return "°C"
        case .PH: return "pH"
        case .relativeHumidity: return "%rh"
        case .unknown: return "Unknown"
        @unknown default: return "Unknown"
        }
    }
}
