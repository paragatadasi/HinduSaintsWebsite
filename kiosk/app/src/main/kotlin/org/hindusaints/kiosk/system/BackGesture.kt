package org.hindusaints.kiosk.system

import android.annotation.TargetApi
import android.app.Activity
import android.os.Build
import android.window.BackEvent
import android.window.OnBackAnimationCallback
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import org.hindusaints.kiosk.stage.Stage

/**
 * Android's own Back. It goes one step back in the trail and never leaves the app. From Android 14 the
 * system also tells how far the swipe has come, and the page follows it. Before Android 13 the activity
 * hears of it instead.
 */
object BackGesture {
    fun listen(activity: Activity, stage: Stage) {
        if (Build.VERSION.SDK_INT >= 34) register(activity, following(stage)) else if (Build.VERSION.SDK_INT >= 33) register(activity) { stage.back() }
    }

    @TargetApi(33)
    private fun register(activity: Activity, back: OnBackInvokedCallback) =
        activity.onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, back)

    @TargetApi(34)
    private fun following(stage: Stage) = object : OnBackAnimationCallback {
        override fun onBackStarted(event: BackEvent) = stage.backStarted(event.swipeEdge == BackEvent.EDGE_LEFT)
        override fun onBackProgressed(event: BackEvent) = stage.backMoved(event.progress)
        override fun onBackCancelled() = stage.backCancelled()
        override fun onBackInvoked() = stage.back()
    }
}
