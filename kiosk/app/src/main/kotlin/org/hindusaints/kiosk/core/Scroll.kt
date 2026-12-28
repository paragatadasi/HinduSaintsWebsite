package org.hindusaints.kiosk.core

import android.annotation.TargetApi
import android.content.Context
import android.graphics.Canvas
import android.graphics.RenderNode
import android.os.Build
import android.view.ViewConfiguration
import android.widget.EdgeEffect
import android.widget.OverScroller
import kotlin.math.abs
import kotlin.math.roundToInt

/**
 * A position that is dragged, thrown and stopped by Android itself, so a list painted here moves like
 * every other list on the tablet. Past its ends it stretches from Android 12 on, and glows before that.
 */
class Scroll(context: Context, private val sideways: Boolean = false) {
    private val scroller = OverScroller(context)
    private val density = context.resources.displayMetrics.density
    private val before = EdgeEffect(context)
    private val after = EdgeEffect(context)
    private var held = false

    /** How far it can go. */
    var max = 0f

    /** The length of the window it is seen through. */
    var length = Screen.WIDTH
    var position = 0f
        private set

    val moving get() = held || !scroller.isFinished

    /** The finger stops whatever was still moving. */
    fun hold() {
        scroller.abortAnimation()
        held = true
        Frame.wake()
    }

    /** [across] is where along the other side the finger is, from 0 to 1: the stretch is strongest there. */
    fun drag(delta: Float, across: Float = 0.5f) {
        var left = delta
        if (STRETCHES) {
            // A list that is stretched gives way first.
            if (left > 0f && before.distance > 0f) left += before.onPullDistance(-left / length, across) * length
            if (left < 0f && after.distance > 0f) left -= after.onPullDistance(left / length, 1f - across) * length
        }
        val wanted = position + left
        position = wanted.coerceIn(0f, max)
        val beyond = wanted - position
        if (beyond < 0f) pull(before, -beyond, across) else if (beyond > 0f) pull(after, beyond, 1f - across)
        Frame.wake()
    }

    private fun pull(edge: EdgeEffect, distance: Float, across: Float) {
        if (STRETCHES) edge.onPullDistance(distance / length, across) else edge.onPull(distance / length, across)
    }

    fun release(velocity: Float) {
        letGo()
        // Android takes the screen for a phone. On a tall one the same hand passes far fewer pixels, so a
        // page would hardly glide. This makes it glide as far on every screen, whatever density it reports.
        scroller.setFriction(ViewConfiguration.getScrollFriction() * GLIDES * Screen.scale / density)
        scroller.fling(pixels(position), 0, (velocity * Screen.scale).roundToInt(), 0, 0, pixels(max), 0, 0)
    }

    /** The finger lifted without throwing. A glide that began meanwhile goes on. */
    fun letGo() {
        held = false
        before.onRelease()
        after.onRelease()
        Frame.wake()
    }

    fun glideTo(target: Float) {
        held = false
        val from = pixels(position)
        scroller.startScroll(from, 0, pixels(target.coerceIn(0f, max)) - from, 0, GLIDE)
        Frame.wake()
    }

    fun jumpTo(target: Float) {
        scroller.abortAnimation()
        position = target.coerceIn(0f, max)
        Frame.wake()
    }

    fun step() {
        if (scroller.computeScrollOffset() && !held) {
            position = (scroller.currX / Screen.scale).coerceIn(0f, max)
            val speed = scroller.currVelocity.toInt()
            val edge = if (position <= 0f && scroller.finalX <= 0) before else if (position >= max && scroller.finalX >= pixels(max)) after else null
            if (edge != null && !scroller.isFinished && abs(speed) > 400) {
                edge.onAbsorb(speed)
                scroller.abortAnimation()
            }
            Frame.wake()
        }
        if (!before.isFinished || !after.isFinished) Frame.wake()
    }

    private val layer by lazy { Layer() }

    /** Draws what scrolls inside the window, with the stretch or the glow at its ends. */
    fun draw(canvas: Canvas, left: Float, top: Float, width: Float, height: Float, content: (Canvas) -> Unit) {
        length = if (sideways) width else height
        val still = before.isFinished && after.isFinished
        canvas.save()
        canvas.clipRect(left, top, left + width, top + height)
        if (still || !STRETCHES || !canvas.isHardwareAccelerated) {
            content(canvas)
            if (!still) {
                canvas.translate(left, top)
                edges(canvas, width, height)
            }
        } else {
            // Android stretches a whole layer, so the content gets one while it is pulled.
            val wide = (width * Screen.scale).roundToInt()
            val high = (height * Screen.scale).roundToInt()
            canvas.translate(left, top)
            canvas.scale(1f / Screen.scale, 1f / Screen.scale)
            layer.draw(canvas, wide, high) { own ->
                own.save()
                own.scale(Screen.scale, Screen.scale)
                own.translate(-left, -top)
                content(own)
                own.restore()
                edges(own, wide.toFloat(), high.toFloat())
            }
        }
        canvas.restore()
    }

    /** Apart from the rest, because tablets before Android 10 do not know this class. */
    @TargetApi(29)
    private class Layer {
        private val node = RenderNode("scroll")

        fun draw(canvas: Canvas, wide: Int, high: Int, content: (Canvas) -> Unit) {
            node.setPosition(0, 0, wide, high)
            content(node.beginRecording(wide, high))
            node.endRecording()
            canvas.drawRenderNode(node)
        }
    }

    private fun edges(canvas: Canvas, width: Float, height: Float) {
        for (edge in arrayOf(before, after)) {
            if (edge.isFinished) continue
            if (!STRETCHES) edge.color = Palette.CLAY.withAlpha(0.5f)
            val far = edge === after
            canvas.save()
            if (sideways) {
                canvas.rotate(if (far) 90f else 270f)
                canvas.translate(if (far) 0f else -height, if (far) -width else 0f)
                edge.setSize(height.roundToInt(), width.roundToInt())
            } else {
                if (far) canvas.rotate(180f, width / 2, height / 2)
                edge.setSize(width.roundToInt(), height.roundToInt())
            }
            if (edge.draw(canvas)) Frame.wake()
            canvas.restore()
        }
    }

    private fun pixels(position: Float) = (position * Screen.scale).roundToInt()

    private companion object {
        val STRETCHES = Build.VERSION.SDK_INT >= 31
        const val GLIDE = 420

        /** How much of the usual friction a page has. */
        const val GLIDES = 0.6f
    }
}
