package org.hindusaints.kiosk.stage

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.drawable.Drawable
import android.os.SystemClock
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View as AndroidView
import org.hindusaints.kiosk.content.Archive
import org.hindusaints.kiosk.content.Saint
import org.hindusaints.kiosk.core.Align
import org.hindusaints.kiosk.core.Anim
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Grip
import org.hindusaints.kiosk.core.Language
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.TextBlock
import org.hindusaints.kiosk.core.Touches
import org.hindusaints.kiosk.core.Type
import org.hindusaints.kiosk.core.Words
import org.hindusaints.kiosk.gallery.Gallery
import org.hindusaints.kiosk.image.Art
import org.hindusaints.kiosk.image.Atlas
import org.hindusaints.kiosk.image.Cover
import org.hindusaints.kiosk.image.Covers
import org.hindusaints.kiosk.image.Images
import org.hindusaints.kiosk.image.Look
import org.hindusaints.kiosk.scene.PostScene
import org.hindusaints.kiosk.scene.SaintScene
import org.hindusaints.kiosk.scene.ShelfScene

/**
 * The one view of the app. It holds the gallery, the pages in front of it and the dock, and paints
 * them all on one canvas, so anything can grow into anything else without a seam.
 */
@SuppressLint("ViewConstructor")
class Stage(context: Context, val images: Images, val art: Art, val cinema: Cinema) : AndroidView(context) {
    val trail = Trail()
    val gallery = Gallery(this)
    val printer = Printer(images)
    val ripples = Ripples(this)
    var archive: Archive? = null
        private set

    private val dock = Dock(this)
    private val scenes = ArrayList<Scene>()
    private val touches = Touches(::pick)
    private val pause = Pause(this)
    private val pull = Pull(this)
    val languages = Languages(this)

    /** Nobody is here; one cover after the other fills the screen. */
    var resting = true
        private set

    /** Seconds without a touch before the screen asks, and then rests. */
    var patience = 90

    /** The language every visit begins in. */
    var native = Language.ENGLISH
        set(value) {
            field = value
            if (resting) speak(value)
        }

    private var touchedAt = SystemClock.elapsedRealtime()

    /** Somebody has begun, or the screen has come to rest. Rest is the moment to swap in new content. */
    var onVisitor: (Boolean) -> Unit = {}

    /** The question whether somebody is still here has come, or has been answered. */
    var onQuestion: (Boolean) -> Unit = {}
    val asking get() = pause.asking

    /** Staff have held the lower left corner. */
    var onStaff: () -> Unit = {}

    /** At night the resting screen is black. A touch lights it again. */
    var night = false
        set(value) {
            if (field == value) return
            field = value
            if (resting && archive != null) shade()
        }

    /** The screen is black for the night, and nobody is here. */
    val dark get() = night && resting && curtain.target == 1f && !curtain.running && swap == null

    /** The website a phone is sent to. */
    var site = ""
        private set

    /** Said in the middle of the screen while there is nothing to show. */
    var notice: String? = null
        set(value) {
            if (field == value) return
            field = value
            said = value?.let { TextBlock(it, Type.serif(40f, Palette.SOFT), 760f, 6, Align.CENTRE, 1.2f) }
            invalidate()
        }
    private var said: TextBlock? = null

    private val curtain = Anim(1f)
    private var swap: (() -> Unit)? = null
    private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
    private val area = RectF()

    init {
        Frame.request = { postInvalidateOnAnimation() }
        setLayerType(LAYER_TYPE_NONE, null)
    }

    /** Shows an archive. When another one was there before, the change hides behind a short fade. */
    fun show(archive: Archive, atlas: Atlas, covers: Covers, site: String) {
        val put = {
            this.archive = archive
            this.site = site
            notice = null
            images.clear()
            cinema.look()
            images.covers = covers
            printer.show(atlas, covers)
            scenes.clear()
            gallery.show(archive, atlas)
            dock.show(archive)
            shade()
        }
        if (this.archive == null || pause.covers) put() else {
            swap = put
            curtain.to(1f, 700f)
        }
    }

    private fun shade() = if (night && resting) curtain.to(1f, DUSK) else curtain.to(0f, 900f)

    // ---- Going places ----

    /** [page] opens a post at that page, even when it was left at another. */
    fun open(to: Stop, from: Origin? = null, page: Int? = null) {
        if (archive == null) return
        if (to.key == trail.current.key) return
        pull.letGo()
        val stop = trail.go(to)
        // A post read to the end starts again; a post left in the middle goes on there.
        if (stop is Stop.Reading) stop.page = page ?: if (stop.page < stop.post.slides.size) stop.page else 0
        dock.follow()
        if (stop is Stop.Gallery) {
            gallery.arrange(stop.view)
            gallery.point(stop)
            clear()
            return
        }
        ripples.clear(Screen.dockTop)
        scenes.add(scene(stop, from).also { it.appear() })
    }

    fun back() {
        if (languages.hide()) return
        val stop = trail.back() ?: return
        ripples.clear(Screen.dockTop)
        dock.follow()
        val leaving = front
        if (stop is Stop.Gallery) {
            lookAgain(stop)
            clear()
            return
        }
        val behind = behind(stop)
        leaving?.leave(behind.place(leaving.stop))
    }

    /** Back in the same arrangement, everything is as the visitor left it. */
    private fun lookAgain(stop: Stop.Gallery, instantly: Boolean = false) {
        val left = gallery.view != stop.view
        gallery.arrange(stop.view, instantly)
        if (left) gallery.point(stop) else gallery.show(stop)
    }

    /** What the visitor returns to is already there when the page in front of it leaves. */
    private fun behind(stop: Stop) = scenes.firstOrNull { it.stop === stop && !it.closing && it !== front } ?: scene(stop, null).also {
        it.appearAtOnce()
        scenes.add(0, it)
    }

    /** The page in front, unless it is the gallery itself. */
    val front get() = scenes.lastOrNull { !it.closing }

    /** Shows what Back would lead to behind the page in front, while that is being pulled away. */
    fun peek() {
        when (val stop = trail.previous) {
            null -> Unit
            is Stop.Gallery -> lookAgain(stop, instantly = true)
            else -> behind(stop)
        }
    }

    /** The page in front went back to its place, so nothing is needed behind it. */
    fun unpeek() {
        val front = front
        scenes.removeAll { !it.closing && it !== front }
    }

    fun home() {
        trail.goHome()
        dock.follow()
        gallery.arrange(View.HOME)
        clear()
    }

    /** All pages leave and the gallery is there again. */
    private fun clear() {
        scenes.filter { !it.closing }.let { open ->
            open.dropLast(1).forEach { scenes.remove(it) }
            open.lastOrNull()?.let { it.leave((it.stop as? Stop.Person)?.let { person -> gallery.origin(person.saint) }) }
        }
    }

    /** Everything says the same in another language. The visitor stays exactly where they are. */
    fun speak(language: Language) {
        if (language == Words.language) return
        Words.use(language)
        val archive = archive ?: return
        images.reprint(archive.saints.filter { Words.translates(it.dates) }.map { it.id })
        gallery.speak()
        ripples.clear(Screen.height)
        val stop = front?.stop
        if (stop != null) {
            pull.letGo()
            cinema.stop()
            scenes.clear()
            scenes.add(scene(stop, null).also { it.appearAtOnce() })
        }
        Frame.wake()
    }

    private fun scene(stop: Stop, from: Origin?): Scene = when (stop) {
        is Stop.Person -> SaintScene(this, stop, from)
        is Stop.Reading -> PostScene(this, stop, from)
        is Stop.Shelf -> ShelfScene(this, stop, from)
        is Stop.Gallery -> error("The gallery is not a page")
    }

    // ---- Coming and going of visitors ----

    fun begin() {
        touchedAt = SystemClock.elapsedRealtime()
        resting = false
        pause.hurry()
        if (night) shade()
        gallery.rest.to(0f)
        onVisitor(true)
    }

    fun rest() {
        if (resting) return
        resting = true
        languages.hide()
        touches.cancel()
        trail.forget()
        dock.follow()
        // Behind the paper of the question everything is put away at once, and nobody sees the last page again.
        ripples.clear(Screen.height)
        scenes.clear()
        gallery.sleep()
        speak(native)
        images.trim()
        if (night) {
            shade()
            pause.fade(DUSK)
        } else pause.open()
        onVisitor(false)
    }

    /** Called about once a second. */
    fun watch() {
        if (resting || patience <= 0) return
        // Somebody who watches a film to its end has no reason to touch the screen.
        if (cinema.running) touchedAt = SystemClock.elapsedRealtime()
        val quiet = (SystemClock.elapsedRealtime() - touchedAt) / 1000f
        when {
            quiet > patience + Pause.SECONDS -> rest()
            quiet > patience -> {
                cinema.stop()
                gallery.expect()
                if (pause.show(quiet - patience)) {
                    onQuestion(true)
                    // The next look is up to a second late, and the sun must not be gone that long.
                    postDelayed(::watch, ((patience + Pause.SECONDS - quiet) * 1000).toLong() + 20)
                }
            }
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
        if (x < CORNER && y > Screen.height - CORNER) {
            postDelayed(staff, HOLD)
            return null
        }
        if (archive == null || swap != null) return null
        if (pause.hide()) {
            onQuestion(false)
            return null
        }
        if (resting) {
            begin()
            return gallery.awaken(x, y)
        }
        if (gallery.rest.value > 0.4f) return null
        front?.takeIf { it.full > 0.5f }?.let { return it.grip(x, y) }
        if (y >= Screen.dockTop - 4f) {
            if (languages.hide()) return null
            return dock.grip(x, y)
        }
        if (languages.open) return languages.grip(x, y)
        val front = front ?: return gallery.grip(x, y)
        if (front.open.value < 0.6f) return null
        return pull.edge(x, y, front) ?: front.grip(x, y)
    }

    /** Lets a page follow a finger that drags it down from its top. */
    fun pullDown(): Grip? = front?.let { pull.down(it) }

    /** Android's own Back gesture, from the start to the end of the swipe. */
    fun backStarted(left: Boolean) {
        val front = front
        if (front != null && !resting && !languages.open) pull.start(front, if (left) 1f else -1f)
    }

    fun backMoved(progress: Float) = pull.follow(progress)
    fun backCancelled() = pull.letGo()

    private var ticked = Int.MIN_VALUE

    /** A light tick in the hand when what lies under the finger has changed, on devices that can. */
    fun tick(step: Int) {
        if (step == ticked) return
        ticked = step
        performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
    }

    override fun verifyDrawable(who: Drawable) = super.verifyDrawable(who) || ripples.owns(who)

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
        if (dark) {
            // Black, and nothing to do until morning or the next touch.
            canvas.drawColor(BLACK)
            if (Frame.end() == Frame.Next.SOON) postInvalidateOnAnimation() else Frame.rest()
            return
        }
        canvas.save()
        canvas.drawColor(Palette.PAPER)
        if (Screen.margin > 0f) {
            canvas.translate(Screen.margin, 0f)
            canvas.clipRect(0f, 0f, Screen.WIDTH * Screen.scale, height.toFloat())
        }
        canvas.scale(Screen.scale, Screen.scale)

        scenes.removeAll { it.gone }
        pull.step()
        val covering = scenes.indexOfLast { it.covers && !pull.holds(it) }
        if (covering > 0) repeat(covering) { scenes.removeAt(0) }
        if (covering < 0) {
            gallery.step()
            gallery.draw(canvas)
        }
        for (scene in scenes.toList()) {
            scene.step()
            scene.draw(canvas)
        }
        // A film ends with its page, however the visitor leaves it.
        if (cinema.owner != null && cinema.owner !== front) post { if (cinema.owner !== this.front) cinema.stop() }
        languages.draw(canvas)
        dock.draw(canvas, (1f - gallery.rest.value) * (1f - (scenes.lastOrNull()?.full ?: 0f)))
        ripples.draw(canvas)
        pause.draw(canvas)

        val dark = curtain.value
        if (dark > 0f) {
            paint.color = if (night) BLACK else Palette.PAPER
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
        val y = Screen.height * 0.4f
        art.sun?.let {
            paint.color = BLACK
            area.set(540f - 100f, y - 100f, 540f + 100f, y + 100f)
            canvas.drawBitmap(it, null, area, paint)
        }
        words.draw(canvas, 160f, y + 160f)
    }

    private val redraw = Runnable { invalidate() }

    private companion object {
        /** Just more than one frame at 60 a second, so the one after next is taken. */
        const val HALF_PACE = 17L

        /** The corner for staff, below the dock where visitors have no reason to rest a finger. */
        const val CORNER = 110f
        const val HOLD = 3000L

        /** How long the resting screen takes to turn black for the night. */
        const val DUSK = 4000f
        const val BLACK = 0xFF000000.toInt()
    }
}
