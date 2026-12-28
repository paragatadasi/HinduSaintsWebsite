package org.hindusaints.kiosk.stage

import android.annotation.TargetApi
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.SurfaceTexture
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Build
import android.view.Surface
import android.view.TextureView
import android.widget.FrameLayout
import org.hindusaints.kiosk.content.Library
import org.hindusaints.kiosk.content.Post
import org.hindusaints.kiosk.core.Frame
import org.hindusaints.kiosk.core.Palette
import org.hindusaints.kiosk.core.Screen
import org.hindusaints.kiosk.core.withAlpha
import kotlin.concurrent.thread
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Plays the film of a reel. It lies over the stage, exactly on top of the still the stage draws, and
 * is there only while a film plays or is paused. Films come from the tablet, so they start at once.
 */
class Cinema(context: Context, private val library: Library) : FrameLayout(context) {
    /** The page whose film is on. */
    var owner: Scene? = null
        private set

    var sound = true

    /** What its page writes on the film. It is measured like everything on the stage. */
    var words: ((Canvas) -> Unit)? = null

    /** False while paused, by the visitor or because the page has been turned. */
    var running = false
        private set

    private var player: MediaPlayer? = null
    private var film = ""
    private var ready = false
    private var ended: () -> Unit = {}
    private var wantedAt = -1
    private var seeking = false
    private var screen: TextureView? = null
    private val here = HashMap<String, Boolean>()
    private val area = RectF()

    init {
        // Touches belong to the stage below.
        isClickable = false
        setWillNotDraw(false)
    }

    /** Whether the film of [post] is on the tablet. */
    fun has(post: Post): Boolean = post.film?.let { film -> here.getOrPut(film) { library.hasFilm(film) } } ?: false

    /** Films have arrived or gone. */
    fun look() = here.clear()

    fun play(post: Post, owner: Scene, ended: () -> Unit) {
        stop()
        val film = post.film ?: return
        val player = MediaPlayer()
        this.player = player
        this.film = film
        this.owner = owner
        this.ended = ended
        running = true
        player.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MOVIE).build())
        player.setOnPreparedListener {
            if (player !== this.player) return@setOnPreparedListener
            ready = true
            if (!sound) player.setVolume(0f, 0f)
            if (running) player.start()
            tick()
        }
        player.setOnSeekCompleteListener {
            seeking = false
            if (wantedAt >= 0) seek(wantedAt) else Frame.wake()
        }
        player.setOnCompletionListener { if (player === this.player && ready) finish() }
        player.setOnErrorListener { _, _, _ ->
            // A film this tablet cannot play is left out from now on; its still stays.
            here[film] = false
            if (player === this.player) stop()
            true
        }
        area.setEmpty()
        Frame.wake()
    }

    /** Made once the stage has said where the film lies. Until its first picture it lets the still show through. */
    private fun raise(player: MediaPlayer, film: String): TextureView {
        val screen = TextureView(context).apply { isOpaque = false }
        screen.surfaceTextureListener = object : TextureView.SurfaceTextureListener {
            private var surface: Surface? = null

            override fun onSurfaceTextureAvailable(texture: SurfaceTexture, width: Int, height: Int) {
                if (player !== this@Cinema.player) return
                try {
                    surface = Surface(texture).also(player::setSurface)
                    if (!library.openFilm(film, player)) return stop()
                    player.prepareAsync()
                } catch (unusable: Exception) {
                    here[film] = false
                    stop()
                }
            }

            override fun onSurfaceTextureSizeChanged(texture: SurfaceTexture, width: Int, height: Int) = Unit
            override fun onSurfaceTextureUpdated(texture: SurfaceTexture) = Unit

            override fun onSurfaceTextureDestroyed(texture: SurfaceTexture): Boolean {
                surface?.release()
                return true
            }
        }
        screen.pivotX = 0f
        screen.pivotY = 0f
        addView(screen, LayoutParams(area.width().roundToInt(), area.height().roundToInt()))
        return screen
    }

    private fun finish() {
        val then = ended
        stop()
        then()
    }

    fun pause() = run(false)
    fun resume() = run(true)

    private fun run(on: Boolean) {
        val player = player ?: return
        if (running == on) return
        running = on
        if (ready) if (on) player.start() else player.pause()
        invalidate()
        tick()
    }

    fun stop() {
        val old = player ?: return
        player = null
        owner = null
        words = null
        ready = false
        running = false
        seeking = false
        wantedAt = -1
        ended = {}
        removeCallbacks(ticking)
        removeAllViews()
        screen = null
        // Letting go of a player can take a while on slow tablets.
        thread(name = "film") { old.release() }
        invalidate()
        Frame.wake()
    }

    val position get() = if (wantedAt >= 0) wantedAt else if (ready) player?.currentPosition ?: 0 else 0
    val length get() = if (ready) player?.duration?.coerceAtLeast(0) ?: 0 else 0

    /** Goes to a moment in milliseconds. While one jump is under way only the last wish is kept. */
    fun seek(to: Int) {
        val player = player ?: return
        if (!ready) return
        wantedAt = to
        if (seeking) return
        wantedAt = -1
        seeking = true
        if (Build.VERSION.SDK_INT >= 26) Exact.seek(player, to) else player.seekTo(to)
        Frame.wake()
    }

    @TargetApi(26)
    private object Exact {
        fun seek(player: MediaPlayer, to: Int) = player.seekTo(to.toLong(), MediaPlayer.SEEK_CLOSEST)
    }

    /** Where the stage draws the still right now, in pixels. */
    fun place(left: Float, top: Float, right: Float, bottom: Float) {
        if (area.left == left && area.top == top && area.right == right && area.bottom == bottom) return
        area.set(left, top, right, bottom)
        put()
    }

    /** The size is set once. After that the film is only moved and scaled, which costs nothing. */
    private fun put() {
        val player = player ?: return
        val screen = screen ?: raise(player, film).also { screen = it }
        screen.translationX = area.left
        screen.translationY = area.top
        screen.scaleX = area.width() / screen.layoutParams.width
        screen.scaleY = area.height() / screen.layoutParams.height
        if (!running) invalidate()
    }

    /** The time below the film moves on four times a second. */
    private val ticking = Runnable { tick() }

    private fun tick() {
        removeCallbacks(ticking)
        Frame.wake()
        if (running && player != null) postDelayed(ticking, 250)
    }

    override fun dispatchDraw(canvas: Canvas) {
        super.dispatchDraw(canvas)
        if (player == null) return
        words?.let {
            canvas.save()
            canvas.translate(Screen.margin, 0f)
            canvas.scale(Screen.scale, Screen.scale)
            it(canvas)
            canvas.restore()
        }
        if (!running) mark(canvas, area.centerX(), area.centerY(), area.width() * 0.1f, 1f)
    }

    companion object {
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        private val shape = Path()

        /** The sign that something plays: a triangle on a disc of paper. */
        fun mark(canvas: Canvas, x: Float, y: Float, radius: Float, alpha: Float) {
            paint.color = Palette.PAPER.withAlpha(0.94f * alpha)
            canvas.drawCircle(x, y, radius, paint)
            shape.rewind()
            shape.moveTo(x - radius * 0.3f, y - radius * 0.46f)
            shape.lineTo(x - radius * 0.3f, y + radius * 0.46f)
            shape.lineTo(x + radius * 0.5f, y)
            shape.close()
            paint.color = Palette.CLAY.withAlpha(alpha)
            canvas.drawPath(shape, paint)
        }

        /** The same sign in the corner of a cover in a list. */
        fun mark(canvas: Canvas, cover: RectF, alpha: Float = 1f) {
            val radius = min(30f, cover.width() * 0.17f)
            mark(canvas, cover.right - radius * 1.45f, cover.top + radius * 1.45f, radius, alpha)
        }
    }
}
