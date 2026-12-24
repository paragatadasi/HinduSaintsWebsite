package org.hindusaints.kiosk.system

import android.content.Context
import android.content.Intent
import android.os.Process
import android.util.Log
import org.hindusaints.kiosk.MainActivity
import org.hindusaints.kiosk.content.Library
import java.io.File
import kotlin.system.exitProcess

/**
 * Nobody stands next to this screen to press "Restart". After a crash the app opens again by itself.
 * When it keeps crashing, the last import is the likely cause, so it goes back to the pack.
 */
class Rescue(private val context: Context, private val library: Library) : Thread.UncaughtExceptionHandler {
    private val file = File(context.filesDir, "crash.txt")
    private val store = context.getSharedPreferences("rescue", Context.MODE_PRIVATE)

    override fun uncaughtException(thread: Thread, problem: Throwable) {
        try {
            Log.e("Kiosk", "Crashed on ${thread.name}", problem)
            file.writeText("${java.util.Date()}\n${Log.getStackTraceString(problem)}")
            val now = System.currentTimeMillis()
            val recent = store.getString("times", "").orEmpty().split(',').mapNotNull { it.toLongOrNull() }.filter { now - it in 0..WINDOW } + now
            store.edit().putString("times", recent.joinToString(",")).commit()
            if (recent.size == MANY) File(library.imported, Library.CONTENT).delete()
            // More often than that, a pause keeps the tablet from spinning.
            if (recent.size > MANY) Thread.sleep(5_000)
            context.startActivity(Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
        } finally {
            Process.killProcess(Process.myPid())
            exitProcess(10)
        }
    }

    private companion object {
        const val WINDOW = 5 * 60_000L
        const val MANY = 3
    }
}
