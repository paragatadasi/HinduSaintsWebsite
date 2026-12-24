package org.hindusaints.kiosk.core

import android.annotation.TargetApi
import android.graphics.Canvas
import android.graphics.RenderNode
import android.os.Build
import kotlin.math.ceil

/**
 * Something drawn once and then moved and scaled as a single picture, which saves setting all its text
 * again for every frame. Tablets before Android 10 draw it afresh each time.
 */
class Layer {
    private val node: Any? = if (Build.VERSION.SDK_INT >= 29) New.node() else null
    private var width = 0f
    private var height = 0f

    /** Anything here has changed and has to be drawn again. */
    fun forget() {
        width = 0f
    }

    fun draw(canvas: Canvas, width: Float, height: Float, content: (Canvas) -> Unit) {
        if (node == null || !canvas.isHardwareAccelerated) return content(canvas)
        if (width != this.width || height != this.height) {
            this.width = width
            this.height = height
            New.record(node, ceil(width * Screen.scale).toInt(), ceil(height * Screen.scale).toInt(), content)
        }
        canvas.save()
        canvas.scale(1f / Screen.scale, 1f / Screen.scale)
        New.draw(node, canvas)
        canvas.restore()
    }

    /** Apart from the rest, because older tablets do not know these calls. */
    @TargetApi(29)
    private object New {
        fun node(): Any = RenderNode("layer").apply { setUseCompositingLayer(true, null) }

        fun record(node: Any, wide: Int, high: Int, content: (Canvas) -> Unit) {
            node as RenderNode
            node.setPosition(0, 0, wide, high)
            val canvas = node.beginRecording(wide, high)
            canvas.scale(Screen.scale, Screen.scale)
            content(canvas)
            node.endRecording()
        }

        fun draw(node: Any, canvas: Canvas) = canvas.drawRenderNode(node as RenderNode)
    }
}
