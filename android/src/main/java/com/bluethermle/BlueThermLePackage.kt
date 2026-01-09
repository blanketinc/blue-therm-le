package com.bluethermle

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

/**
 * BlueThermLe React Native Package
 *
 * Registers the BlueThermLeModule with React Native
 *
 * @author Claude Code
 * @version 2.0.0
 */
class BlueThermLePackage : ReactPackage {

    /**
     * Create native modules to register with React Native
     *
     * @param reactContext The React application context
     * @return List of native modules
     */
    override fun createNativeModules(
        reactContext: ReactApplicationContext
    ): List<NativeModule> {
        return listOf(BlueThermLeModule(reactContext))
    }

    /**
     * Create view managers to register with React Native
     * This module doesn't provide any custom views
     *
     * @param reactContext The React application context
     * @return Empty list (no view managers)
     */
    override fun createViewManagers(
        reactContext: ReactApplicationContext
    ): List<ViewManager<*, *>> {
        return emptyList()
    }
}
