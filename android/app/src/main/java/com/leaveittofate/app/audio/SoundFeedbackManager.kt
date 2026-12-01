package com.leaveittofate.app.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.SoundPool
import com.leaveittofate.app.R

class SoundFeedbackManager(context: Context) {

    private var muted: Boolean = false
    private val soundPool: SoundPool
    private val tickId: Int
    private val flipId: Int
    private val winId: Int

    init {
        val attributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_GAME)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()

        soundPool = SoundPool.Builder()
            .setMaxStreams(4)
            .setAudioAttributes(attributes)
            .build()

        tickId = soundPool.load(context, R.raw.tick, 1)
        flipId = soundPool.load(context, R.raw.flip, 1)
        winId = soundPool.load(context, R.raw.win, 1)
    }

    fun setMuted(isMuted: Boolean) {
        muted = isMuted
    }

    fun playTick() {
        if (!muted && tickId != 0) {
            soundPool.play(tickId, 0.6f, 0.6f, 1, 0, 1.0f)
        }
    }

    fun playFlip() {
        if (!muted && flipId != 0) {
            soundPool.play(flipId, 0.7f, 0.7f, 1, 0, 1.0f)
        }
    }

    fun playWin() {
        if (!muted && winId != 0) {
            soundPool.play(winId, 0.85f, 0.85f, 1, 0, 1.0f)
        }
    }

    fun playGallopTick() {
        if (!muted && tickId != 0) {
            soundPool.play(tickId, 0.55f, 0.55f, 1, 0, 0.78f)
        }
    }

    fun playChime() {
        if (!muted && winId != 0) {
            soundPool.play(winId, 0.65f, 0.65f, 1, 0, 1.15f)
        }
    }

    fun release() {
        soundPool.release()
    }
}
