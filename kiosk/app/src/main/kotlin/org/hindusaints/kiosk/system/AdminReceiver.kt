package org.hindusaints.kiosk.system

import android.app.admin.DeviceAdminReceiver

/** Lets the app become the tablet's owner, which allows it to lock the screen to itself. */
class AdminReceiver : DeviceAdminReceiver()
