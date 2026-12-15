# Three layouts, a Shift key, and an optional foot pedal, shown in Jam Pad.
# Pad 15 is Shift. Hold it and press:
#   0  scale       (the major scale from KEY: two octaves on pads 0 to 14)
#   1  every note  (KEY + pad number)
#   2  drums       (MPC-style drum kit on MIDI channel 10: cymbals top, toms middle, kick/snare/hat bottom)
#   9  octave down      10 octave up
#   12 key back to C    13 key down a semitone    14 key up a semitone
# Optional foot pedal on GP10 (pin 14) + GND (pin 13) — free on both matrix (GP2–GP9) and Pimoroni (GP4–5, GP17–19):
#   In Scale / Every note: Sustain (MIDI CC 64). In Drums: Kick (note 36). Auto-detects pedal polarity at boot.
# MIDI control changes tell Jam Pad the key, Shift, the layout and the note on each pad, so the player's card works
# as the Pico's display. Needs grid.py (from Any grid) beside it, and adafruit_midi in lib.

import time
import board
import digitalio
import usb_midi
import adafruit_midi
from adafruit_midi.note_on import NoteOn
from adafruit_midi.note_off import NoteOff
from adafruit_midi.control_change import ControlChange
from grid import Grid

KIND = "matrix"                    # or "pimoroni"
KEY = 60
SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24, 26]
# General MIDI drums, MPC-style row by row (top to bottom):
#   Row 0: crash, ride, cowbell, shaker
#   Row 1: high tom, mid tom, low tom, tambourine
#   Row 2: rim, clap, open hat, low conga
#   Row 3: kick, snare, closed hat, (pad 15 is Shift)
DRUMS = [49, 51, 56, 70, 50, 47, 45, 54, 37, 39, 46, 64, 36, 38, 42, 44]
SHIFT_PAD = 15
DRUM_CHANNEL = 9                   # channel 10, counting from 0
PEDAL_PIN = board.GP10             # pin 14 (next to GND on pin 13); set to None to disable
PEDAL_DRUM = 36                    # Kick in drum mode (or 44 for pedal hi-hat)

midi = adafruit_midi.MIDI(midi_out=usb_midi.ports[1], out_channel=0)
keys = Grid(KIND)
playing = {}                       # pad -> (note, channel), so each note is let go on the channel it started on
shift = False
layout = 0                         # 0 scale, 1 every note, 2 drums

pedal = None
pedal_rest = True
pedal_down = False
pedal_mode = 0                     # layout when pressed, so releasing after a layout switch still cleans up
pedal_t = 0.0
if PEDAL_PIN is not None:
    pedal = digitalio.DigitalInOut(PEDAL_PIN)
    pedal.direction = digitalio.Direction.INPUT
    pedal.pull = digitalio.Pull.UP
    time.sleep(0.02)
    pedal_rest = pedal.value       # works with both normally-open and normally-closed sustain pedals


def note_for(k):
    if layout == 0:
        return KEY + SCALE[k]
    if layout == 1:
        return KEY + k
    return DRUMS[k]


def tell_layout():
    """Control change 22 is the layout; 32 to 47 are the notes on pads 0 to 15 (0 = no note), so Jam Pad can draw it."""
    midi.send(ControlChange(22, layout))
    for k in range(16):
        midi.send(ControlChange(32 + k, 0 if k == SHIFT_PAD else note_for(k)))


def tell_key():
    """Control change 20 is the key."""
    midi.send(ControlChange(20, KEY))


def tell_shift():
    """Control change 21 says whether Shift is held. On the Pimoroni, the Shift choices light up while it is."""
    midi.send(ControlChange(21, 1 if shift else 0))
    menu = {SHIFT_PAD: (255, 120, 0), 0: (0, 80, 255), 1: (160, 0, 255), 2: (255, 0, 120),
            9: (0, 180, 255), 10: (255, 200, 0),
            12: (80, 80, 80), 13: (255, 0, 0), 14: (0, 255, 0)}
    for k, colour in menu.items():
        keys.light(k, colour if shift else (0, 0, 0))


tell_key()       # say it all once at the start, so Jam Pad knows straight away
tell_layout()
tell_shift()

while True:
    for k, pressed in keys.events():
        if k == SHIFT_PAD:
            shift = pressed
            tell_shift()
        elif shift:
            if pressed:
                if k in (0, 1, 2):
                    layout = k
                elif k == 9:
                    KEY = max(24, KEY - 12)
                elif k == 10:
                    KEY = min(84, KEY + 12)
                elif k == 12:
                    KEY = 60
                elif k == 13:
                    KEY = max(24, KEY - 1)
                elif k == 14:
                    KEY = min(84, KEY + 1)
                tell_key()
                tell_layout()
        elif pressed:
            ch = DRUM_CHANNEL if layout == 2 else 0
            playing[k] = (note_for(k), ch)
            midi.send(NoteOn(playing[k][0], 100), channel=ch)
        elif k in playing:
            note, ch = playing.pop(k)
            midi.send(NoteOff(note, 0), channel=ch)

    if pedal is not None:
        now = time.monotonic()
        down = pedal.value != pedal_rest
        if down != pedal_down and (now - pedal_t) >= 0.015:
            pedal_t = now
            pedal_down = down
            if down:
                pedal_mode = layout
                if pedal_mode == 2:
                    midi.send(NoteOn(PEDAL_DRUM, 100), channel=DRUM_CHANNEL)
                else:
                    midi.send(ControlChange(64, 127))
            else:
                if pedal_mode == 2:
                    midi.send(NoteOff(PEDAL_DRUM, 0), channel=DRUM_CHANNEL)
                else:
                    midi.send(ControlChange(64, 0))
