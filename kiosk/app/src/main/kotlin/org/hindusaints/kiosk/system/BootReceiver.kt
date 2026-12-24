package org.hindusaints.kiosk.system

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.hindusaints.kiosk.MainActivity

/** Opens the screen after a restart or an update, where the app is meant to open by itself. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED && intent.action != Intent.ACTION_MY_PACKAGE_REPLACED) return
        if (!Kiosk.isOwner(context) && !Settings(context).home) return
        runCatching { context.startActivity(Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }
}
