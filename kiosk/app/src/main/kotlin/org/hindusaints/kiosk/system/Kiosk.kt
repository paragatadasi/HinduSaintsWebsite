package org.hindusaints.kiosk.system

import android.app.Activity
import android.app.ActivityManager
import android.app.admin.DevicePolicyManager
import android.app.admin.SystemUpdatePolicy
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.BatteryManager
import android.os.Build
import android.os.UserManager
import android.provider.Settings.Global
import android.view.View
import android.view.Window
import android.view.WindowInsets

/**
 * Keeps the tablet on this app. That needs the app to be the tablet's owner, which is set once
 * over USB when it is installed (see the README). Without it the app still runs full screen.
 */
object Kiosk {
    fun isOwner(context: Context) = manager(context).isDeviceOwnerApp(context.packageName)

    private fun home(context: Context) = ComponentName(context, "org.hindusaints.kiosk.Home")

    /** As the home screen, the app opens by itself after a restart. */
    fun setHome(context: Context, on: Boolean) {
        val state = if (on) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED
        context.packageManager.setComponentEnabledSetting(home(context), state, PackageManager.DONT_KILL_APP)
    }

    fun lock(activity: Activity) {
        if (!isOwner(activity)) return
        val manager = manager(activity)
        val admin = ComponentName(activity, AdminReceiver::class.java)
        runCatching {
            setHome(activity, true)
            manager.setLockTaskPackages(admin, arrayOf(activity.packageName))
            manager.addPersistentPreferredActivity(admin, IntentFilter(Intent.ACTION_MAIN).apply {
                addCategory(Intent.CATEGORY_HOME)
                addCategory(Intent.CATEGORY_DEFAULT)
            }, home(activity))
            manager.setKeyguardDisabled(admin, true)
            manager.setStatusBarDisabled(admin, true)
            keepOn(activity, true)
            // Android updates itself between two and four in the night instead of in front of visitors.
            manager.setSystemUpdatePolicy(admin, SystemUpdatePolicy.createWindowedInstallPolicy(120, 240))
            manager.addUserRestriction(admin, UserManager.DISALLOW_SAFE_BOOT)
            // A crash then restarts the app instead of leaving a message on the screen.
            if (Build.VERSION.SDK_INT >= 28) manager.addUserRestriction(admin, UserManager.DISALLOW_SYSTEM_ERROR_DIALOGS)
        }
        val state = (activity.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).lockTaskModeState
        if (state == ActivityManager.LOCK_TASK_MODE_NONE) runCatching { activity.startLockTask() }
    }

    /** Whether a tablet that belongs to the app stays on while it has power. At night it need not. */
    fun keepOn(context: Context, on: Boolean) {
        if (!isOwner(context)) return
        val always = BatteryManager.BATTERY_PLUGGED_AC or BatteryManager.BATTERY_PLUGGED_USB or BatteryManager.BATTERY_PLUGGED_WIRELESS
        runCatching { manager(context).setGlobalSetting(ComponentName(context, AdminReceiver::class.java), Global.STAY_ON_WHILE_PLUGGED_IN, (if (on) always else 0).toString()) }
    }

    /** Lets staff leave for Android's settings. Opening the app again locks it. */
    fun release(activity: Activity) {
        if (!isOwner(activity)) return
        runCatching {
            activity.stopLockTask()
            manager(activity).setStatusBarDisabled(ComponentName(activity, AdminReceiver::class.java), false)
        }
    }

    /** Undoes everything [lock] did, so the tablet can be used for something else and the app removed. */
    fun giveUp(activity: Activity) {
        if (!isOwner(activity)) return
        val manager = manager(activity)
        val admin = ComponentName(activity, AdminReceiver::class.java)
        release(activity)
        runCatching {
            manager.clearPackagePersistentPreferredActivities(admin, activity.packageName)
            manager.setKeyguardDisabled(admin, false)
            manager.setSystemUpdatePolicy(admin, null)
            manager.clearUserRestriction(admin, UserManager.DISALLOW_SAFE_BOOT)
            if (Build.VERSION.SDK_INT >= 28) manager.clearUserRestriction(admin, UserManager.DISALLOW_SYSTEM_ERROR_DIALOGS)
        }
        @Suppress("DEPRECATION") runCatching { manager.clearDeviceOwnerApp(activity.packageName) }
        setHome(activity, false)
    }

    private fun manager(context: Context) = context.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
}

@Suppress("DEPRECATION")
fun Window.fillScreen() {
    decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
        View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or
        View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
        View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
        View.SYSTEM_UI_FLAG_FULLSCREEN or
        View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
}

/** Android can leave its bars standing after many hands on the screen at once. This puts them away again. */
fun Window.clearBars() {
    if (Build.VERSION.SDK_INT >= 30 && decorView.rootWindowInsets?.isVisible(WindowInsets.Type.systemBars()) == true) insetsController?.hide(WindowInsets.Type.systemBars())
}
