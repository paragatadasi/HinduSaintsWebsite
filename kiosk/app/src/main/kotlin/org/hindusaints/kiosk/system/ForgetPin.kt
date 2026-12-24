package org.hindusaints.kiosk.system

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Lets whoever has the tablet on a USB cable choose a new PIN, see the README. The panel asks for one the next time it opens. */
class ForgetPin : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = Settings(context).forgetPin()
}
