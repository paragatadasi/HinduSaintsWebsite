package org.hindusaints.kiosk.stage

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View as AndroidView
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.Touches
import org.hindusaints.kiosk.image.Art
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Images
import org.hindusaints.kiosk.scene.SaintScene
import org.hindusaints.kiosk.scene.ShelfScene
import org.hindusaints.kiosk.scene.StoryScene
import org.hindusaints.kiosk.sky.Names
import org.hindusaints.kiosk.sky.Sky

/**
 * The one view of the app. It holds the sky, the scenes in front of it and the dock, and paints
 * them all on one canvas, so anything can grow into anything else without a seam.
 */
@SuppressLint("ViewConstructor")
class Stage(context: Context, val images: Images, val art: Art) : AndroidView(context) {
    val trail = Trail()
    val sky = Sky(this)
    var archive: Archive? = null
        private set

    private val dock = Dock(this)
    private val scenes = ArrayList<Scene>()
    private val touches = Touches(::pick)
    private val ripples = Ripples(art)
    private val pause = Pause(this)

    /** Nobody is here; the river is showing. */
    var resting = true
        private set

    /** Seconds without a touch before the screen asks, and then rests. */
    var patience = 90

    private var touchedAt = SystemClock.elapsedRealtime()

    /** Called when the screen has come to rest, the moment to swap in new content. */
    var onRest: () -> Unit = {}

    private val curtain = Anim(1f)
    private val paint = Paint()

    init {
        Frame.request = { postInvalidateOnAnimation() }
        setLayerType(LAYER_TYPE_NONE, null)
        isHapticFeedbackEnabled = false
    }

    /** Where the face sits inside each portrait, by picture key. */
    var faces: Map<String, FloatArray> = emptyMap()
        private set

    fun show(archive: Archive, atlas: Atlas, names: Names, faces: Map<String, FloatArray>) {
        this.archive = archive
        this.faces = faces
        images.clear()
        sky.show(archive, atlas, names)
        dock.show(archive)
        curtain.to(0f, 900f)
    }

    // ---- Going places ----

    /** [page] opens a story at that page, even when it was left at another. */
    fun open(to: Stop, from: Origin? = null, page: Int? = null) {
        if (archive == null) return
        if (to.key == trail.current.key) return
        val stop = trail.go(to)
        if (page != null && stop is Stop.Reading) stop.page = page
        dock.follow()
        if (stop is Stop.Sky) {
            sky.arrange(stop.view)
            clear()
            return
        }
        scenes.add(scene(stop, from).also { it.appear() })
    }

    fun back() {
        val stop = trail.back() ?: return
        dock.follow()
        val leaving = scenes.lastOrNull { !it.closing }
        if (stop is Stop.Sky) {
            if (sky.view != stop.view) sky.arrange(stop.view)
            clear()
            return
        }
        // What the visitor returns to is already there when the scene in front of it leaves.
        scenes.add(0, scene(stop, null).also { it.appearAtOnce() })
        leaving?.leave(place(leaving.stop))
    }

    fun home() {
        trail.goHome()
        dock.follow()
        if (sky.view != View.ORBIT) sky.arrange(View.ORBIT)
        clear()
    }

    /** All scenes leave and the sky is there again. */
    private fun clear() {
        scenes.filter { !it.closing }.let { open ->
            open.dropLast(1).forEach { scenes.remove(it) }
            open.lastOrNull()?.let { it.leave(place(it.stop)) }
        }
        sky.settle()
    }

    /** Where in the sky a scene can return to. */
    private fun place(stop: Stop): Origin? = (stop as? Stop.Person)?.let { sky.origin(it.saint.index) }

    private fun scene(stop: Stop, from: Origin?): Scene = when (stop) {
        is Stop.Person -> SaintScene(this, stop, from)
        is Stop.Reading -> StoryScene(this, stop, from)
        is Stop.Shelf -> ShelfScene(this, stop, from)
        is Stop.Sky -> error("The sky is not a scene")
    }

    // ---- Coming and going of visitors ----

    private fun begin() {
        resting = false
        sky.tilt.to(1f, 1500f, ease = Ease.inOut)
        sky.arrange(View.ORBIT)
    }

    fun rest() {
        if (resting) return
        resting = true
        pause.hide()
        touches.cancel()
        trail.forget()
        dock.follow()
        clear()
        sky.tilt.to(0f, 2200f, ease = Ease.inOut)
        sky.arrange(View.PROCESSION)
        images.trim()
        onRest()
    }

    /** Called about once a second. */
    fun tick() {
        if (resting || patience <= 0) return
        val quiet = (SystemClock.elapsedRealtime() - touchedAt) / 1000f
        when {
            quiet > patience + Pause.SECONDS -> rest()
            quiet > patience -> pause.show(quiet - patience)
        }
    }

    // ---- Touch ----

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(event: MotionEvent): Boolean {
        touchedAt = SystemClock.elapsedRealtime()
        touches.handle(event)
        return true
    }

    private fun pick(x: Float, y: Float): Grip? {
        ripples.add(x, y)
        if (archive == null) return null
        if (pause.hide()) return null
        if (resting) {
            begin()
            return null
        }
        if (sky.tilt.value < 0.8f) return null
        if (y >= Screen.dockTop - 8f) return dock.grip(x, y)
        val front = scenes.lastOrNull { !it.closing }
        return if (front != null) (if (front.open.value > 0.6f) front.grip(x, y) else null) else sky.grip(x, y)
    }

    // ---- Drawing ----

    override fun onSizeChanged(width: Int, height: Int, oldWidth: Int, oldHeight: Int) {
        if (width > 0 && height > 0) Screen.measure(width, height)
    }

    override fun onDraw(canvas: Canvas) {
        Frame.begin(drawingTime)
        canvas.save()
        canvas.scale(Screen.scale, Screen.scale)

        scenes.removeAll { it.gone }
        val covering = scenes.indexOfLast { it.covers }
        if (covering > 0) repeat(covering) { scenes.removeAt(0) }
        if (covering < 0) {
            sky.step()
            sky.draw(canvas)
        }
        for (scene in scenes.toList()) {
            scene.step()
            scene.draw(canvas)
        }
        dock.draw(canvas, sky.tilt.value)
        pause.draw(canvas)
        ripples.draw(canvas)

        val dark = curtain.value
        if (dark > 0f) {
            paint.color = Palette.NIGHT
            paint.alpha = (255 * dark).toInt()
            canvas.drawRect(0f, 0f, Screen.WIDTH, Screen.height, paint)
        }
        canvas.restore()
        when (Frame.end()) {
            Frame.Next.SOON -> postInvalidateOnAnimation()
            Frame.Next.LATER -> postOnAnimationDelayed(redraw, HALF_PACE)
            Frame.Next.NEVER -> Frame.rest()
        }
    }

    private val redraw = Runnable { invalidate() }

    private companion object {
        /** Just more than one frame at 60 a second, so the one after next is taken. */
        const val HALF_PACE = 17L
    }
}

/** A touch of light under every finger, in the same frame as the touch. */
private class Ripples(private val art: Art) {
    private class Ripple(val x: Float, val y: Float) {
        val spread = Anim(0f).apply { to(1f, 620f) }
    }

    private val ripples = ArrayList<Ripple>()
    private val ring = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val light = Paint(Paint.FILTER_BITMAP_FLAG).apply { xfermode = PorterDuffXfermode(PorterDuff.Mode.ADD) }
    private val area = RectF()

    fun add(x: Float, y: Float) {
        if (ripples.size > 8) ripples.removeAt(0)
        ripples.add(Ripple(x, y))
    }

    fun draw(canvas: Canvas) {
        if (ripples.isEmpty()) return
        for (ripple in ripples) {
            val part = ripple.spread.value
            val radius = 26f + 74f * part
            light.alpha = (150 * (1f - part)).toInt()
            area.set(ripple.x - radius * 1.3f, ripple.y - radius * 1.3f, ripple.x + radius * 1.3f, ripple.y + radius * 1.3f)
            canvas.drawBitmap(art.glow, null, area, light)
            ring.strokeWidth = 3.5f * (1f - part) + 0.5f
            ring.color = Palette.BRIGHT
            ring.alpha = (220 * (1f - part)).toInt()
            canvas.drawCircle(ripple.x, ripple.y, radius, ring)
        }
        ripples.removeAll { !it.spread.running }
    }
}
