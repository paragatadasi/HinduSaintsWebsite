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
import org.hindusaints.kiosk.core.Align
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Ease
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Touches
import org.hindusaints.kiosk.core.Type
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

    /** Somebody has begun, or the screen has come to rest. Rest is the moment to swap in new content. */
    var onVisitor: (Boolean) -> Unit = {}

    /** Staff have held the lower left corner. */
    var onStaff: () -> Unit = {}

    /** At night the resting screen is black. A touch lights it again. */
    var night = false
        set(value) {
            if (field == value) return
            field = value
            if (resting && archive != null) shade()
        }

    /** The website a phone is sent to. */
    var site = ""
        private set

    /** Said in the middle of the screen while there is nothing to show. */
    var notice: String? = null
        set(value) {
            if (field == value) return
            field = value
            said = value?.let { TextBlock(it, Type.body(40f, Palette.MUTED), 760f, 6, Align.CENTRE, 1.2f) }
            invalidate()
        }
    private var said: TextBlock? = null

    private val curtain = Anim(1f)
    private var swap: (() -> Unit)? = null
    private val paint = Paint()

    init {
        Frame.request = { postInvalidateOnAnimation() }
        setLayerType(LAYER_TYPE_NONE, null)
        isHapticFeedbackEnabled = false
    }

    /** Where the face sits inside each portrait, by picture key. */
    var faces: Map<String, FloatArray> = emptyMap()
        private set

    /** Shows an archive. When another one was there before, the change hides behind a short fade. */
    fun show(archive: Archive, atlas: Atlas, names: Names, faces: Map<String, FloatArray>, site: String) {
        val put = {
            this.archive = archive
            this.faces = faces
            this.site = site
            notice = null
            images.clear()
            scenes.clear()
            sky.show(archive, atlas, names)
            dock.show(archive)
            shade()
        }
        if (this.archive == null) put() else {
            swap = put
            curtain.to(1f, 700f)
        }
    }

    private fun shade() = if (night && resting) curtain.to(1f, 4000f) else curtain.to(0f, 900f)

    // ---- Going places ----

    /** [page] opens a story at that page, even when it was left at another. */
    fun open(to: Stop, from: Origin? = null, page: Int? = null) {
        if (archive == null) return
        if (to.key == trail.current.key) return
        val stop = trail.go(to)
        // A story read to the end starts again; a story left in the middle goes on there.
        if (stop is Stop.Reading) stop.page = page ?: if (stop.page < stop.story.slides.size) stop.page else 0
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
        val behind = scene(stop, null).also { it.appearAtOnce() }
        scenes.add(0, behind)
        leaving?.leave(behind.place(leaving.stop))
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

    fun begin() {
        resting = false
        if (night) shade()
        sky.tilt.to(1f, 1500f, ease = Ease.inOut)
        sky.arrange(View.ORBIT)
        onVisitor(true)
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
        if (night) shade()
        onVisitor(false)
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
        if (event.actionMasked != MotionEvent.ACTION_MOVE) removeCallbacks(staff)
        touches.handle(event)
        return true
    }

    private val staff = Runnable { onStaff() }

    private fun pick(x: Float, y: Float): Grip? {
        ripples.add(x, y)
        if (x < CORNER && y > Screen.height - CORNER) {
            postDelayed(staff, HOLD)
            return null
        }
        if (archive == null || swap != null) return null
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
        if (!curtain.running) swap?.let {
            swap = null
            it()
        }
        if (night && resting && curtain.target == 1f && !curtain.running && swap == null) {
            // Black, and nothing to do until morning or the next touch.
            canvas.drawColor(BLACK)
            ripples.draw(canvas)
            if (Frame.end() == Frame.Next.SOON) postInvalidateOnAnimation() else Frame.rest()
            return
        }
        canvas.save()
        if (Screen.margin > 0f) {
            canvas.drawColor(Palette.NIGHT)
            canvas.translate(Screen.margin, 0f)
            canvas.clipRect(0f, 0f, Screen.WIDTH * Screen.scale, height.toFloat())
        }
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
        if (archive == null) drawNotice(canvas)
        canvas.restore()
        when (Frame.end()) {
            Frame.Next.SOON -> postInvalidateOnAnimation()
            Frame.Next.LATER -> postOnAnimationDelayed(redraw, HALF_PACE)
            Frame.Next.NEVER -> Frame.rest()
        }
    }

    private fun drawNotice(canvas: Canvas) {
        val words = said ?: return
        art.emblem?.let {
            paint.alpha = 255
            paint.isFilterBitmap = true
            canvas.drawBitmap(it, null, RectF(540f - 90f, Screen.height * 0.4f - 90f, 540f + 90f, Screen.height * 0.4f + 90f), paint)
        }
        words.draw(canvas, 160f, Screen.height * 0.4f + 150f)
    }

    private val redraw = Runnable { invalidate() }

    private companion object {
        /** Just more than one frame at 60 a second, so the one after next is taken. */
        const val HALF_PACE = 17L

        /** The corner for staff, below the dock where visitors have no reason to rest a finger. */
        const val CORNER = 110f
        const val HOLD = 3000L
        const val BLACK = 0xFF000000.toInt()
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
