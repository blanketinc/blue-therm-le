//
//  BlueThermLe.m
//  RNBlueThermLe
//
//  Created by Claude Code on 2025-01-07.
//  Copyright © 2025 Blanket Inc. All rights reserved.
//

#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

@interface RCT_EXTERN_MODULE(BlueThermLe, RCTEventEmitter)

// Check Bluetooth availability
RCT_EXTERN_METHOD(checkBluetooth:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

// Device scanning
RCT_EXTERN_METHOD(startScan:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(stopScan:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

// Get device list (synchronous)
RCT_EXTERN__BLOCKING_SYNCHRONOUS_METHOD(getDeviceList)

// Device management
RCT_EXTERN_METHOD(removeDeviceList:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

// Device connection
RCT_EXTERN_METHOD(connectToDevice:(NSString *)identifier
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(disconnectFromDevice:(NSString *)identifier
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(removeDevice:(NSString *)identifier
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(forgotDevice:(NSString *)identifier
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

// Event subscription management
RCT_EXTERN_METHOD(subscribeDeviceListCallBack)

RCT_EXTERN_METHOD(unsubscribeDeviceListCallBack)

// Required for RCTEventEmitter
+ (BOOL)requiresMainQueueSetup
{
  return YES;
}

@end
