package org.hindusaints.kiosk.system

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.view.WindowManager
import org.hindusaints.kiosk.MainActivity
import java.util.Calendar
import java.util.TimeZone

/**
 * Lets the screen go off for the night and lights it again in the morning. The screen is black at once. Then the app stops
 * keeping it on, so Android turns it off after the time set in its settings. The processor stays awake: a tablet on the
 * wall has power, and some do not come back from a deep sleep by themselves. An alarm makes sure of it all the same.
 */
object Night {
    private val ZONE: TimeZone = TimeZone.getTimeZone("Europe/Berlin")
    private val main by lazy { Handler(Looper.getMainLooper()) }
    private var guard: PowerManager.WakeLock? = null
    private var morning: Runnable? = null

    /** Minutes since midnight where the museum is, whatever the tablet's own clock is set to. */
    fun minute(now: Long = System.currentTimeMillis()): Int = Calendar.getInstance(ZONE).run {
        timeInMillis = now
        get(Calendar.HOUR_OF_DAY) * 60 + get(Calendar.MINUTE)
    }

    /** The next time it is [minute] o'clock there. On the days when the clocks change, too. */
    fun next(minute: Int, now: Long = System.currentTimeMillis()): Long = Calendar.getInstance(ZONE).run {
        timeInMillis = now
        set(Calendar.HOUR_OF_DAY, minute / 60)
        set(Calendar.MINUTE, minute % 60)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
        if (timeInMillis <= now) add(Calendar.DATE, 1)
        timeInMillis
    }

    /** Nobody is here and it is night. Told again and again, it does its work once. */
    @SuppressLint("WakelockTimeout")
    fun begin(activity: Activity, until: Int) {
        if (morning != null) return
        val app = activity.applicationContext
        val at = next(until)
        activity.window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        show(activity, true)
        Kiosk.keepOn(activity, false)
        guard = power(app).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "kiosk:night").apply {
            setReferenceCounted(false)
            acquire(at - System.currentTimeMillis() + 10 * 60_000L)
        }
        morning = Runnable { wake(app) }.also { main.postDelayed(it, at - System.currentTimeMillis()) }
        alarm(app, at)
    }

    /** It is morning, or somebody is here. */
    fun end(activity: Activity) {
        val planned = morning ?: return
        main.removeCallbacks(planned)
        morning = null
        guard?.release()
        guard = null
        (activity.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(call(activity))
        activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        show(activity, false)
        Kiosk.keepOn(activity, true)
    }

    /** Lights the screen. The app then notices by itself that the night is over. */
    @Suppress("DEPRECATION")
    fun wake(context: Context) {
        power(context).newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP, "kiosk:morning").acquire(20_000L)
        runCatching { context.startActivity(Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
    }

    /** In the morning nobody is there to unlock the tablet. */
    @Suppress("DEPRECATION")
    private fun show(activity: Activity, on: Boolean) {
        if (Build.VERSION.SDK_INT >= 27) activity.setShowWhenLocked(on)
        else if (on) activity.window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED)
        else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED)
    }

    private fun alarm(context: Context, at: Long) {
        val alarms = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        try {
            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, call(context))
        } catch (refused: SecurityException) {
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, call(context))
        }
    }

    private fun call(context: Context) = PendingIntent.getBroadcast(context, 0, Intent(context, Morning::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    private fun power(context: Context) = context.getSystemService(Context.POWER_SERVICE) as PowerManager
}

/** The alarm in the morning. */
class Morning : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = Night.wake(context)
}
