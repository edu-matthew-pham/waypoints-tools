# Layouts, a Shift key, two foot pedals, an auto-detected joystick, and auto-detected 2-pad (8x4) mode for Jam Pad.
# Shift pad is the bottom-right key (15 on 4x4, 31 on 8x4). Hold Shift and press (on Pad 1):
#   0  scale       (4x4: two octaves; 8x4: 1 full octave per row across 4 octaves)
#   1  every note  (chromatic from KEY)
#   2  drums       (4x4: MPC drum kit on ch 10; 8x4: Split — left 4x4 MPC drums, right 4x4 scale melody)
#   3  piano       (8x4 only: 2-octave piano layout with black keys on rows 0 & 2, white keys on rows 1 & 3)
#   7  toggle 4x4 / 8x4 (also auto-switches to 8x4 the first time any key on Pad 2 is pressed)
#   9  octave down      10 octave up
#   12 key back to C    13 key down a semitone    14 key up a semitone
#
# Pin map (zero clashes across all accessories):
#   Pad 1 (left 4x4):   GP2–GP5 (rows), GP6–GP9 (cols) via grid.py (or Pimoroni / NeoTrellis on GP4–GP5)
#   Pad 2 (right 4x4):  GP12–GP15 (rows), GP18–GP21 (cols) — auto-detected when KIND == "matrix" (independent, no ghosting)
#   Pedal 1 (Play):     GP10 (pin 14) + GND (pin 13) — Sustain (CC 64), or Kick (36) in 4x4 Drums
#   Pedal 2 (Looper):   GP11 (pin 15) + GND (pin 13) — DIY Looper (CC 24: tap=rec/play/overdub, double-tap=stop, hold=clear)
#   Joystick:           GP26 (X), GP27 (Y), GP16 (click), 3V3 (pin 36!), GND (pin 38) — auto-detected at boot or on click
#     Click cycles 3 joystick modes:
#       0 = Bend + Mod (CC 1)
#       1 = Bend + Filter (CC 74)
#       2 = Momentary shift (X: left=flat -1, right=sharp +1; Y: up=+12 octave, down=-12 octave)
#
# Needs grid.py (from Any grid) beside it, and adafruit_midi in lib.

import time
import board
import analogio
import digitalio
import usb_midi
import adafruit_midi
from adafruit_midi.note_on import NoteOn
from adafruit_midi.note_off import NoteOff
from adafruit_midi.control_change import ControlChange
from adafruit_midi.pitch_bend import PitchBend
from grid import Grid

KIND = "matrix"                    # or "pimoroni"
PAD2_ROWS = (board.GP12, board.GP13, board.GP14, board.GP15)
PAD2_COLS = (board.GP18, board.GP19, board.GP20, board.GP21)
PAD2_ROTATE_180 = True             # True = Pad 2 placed upside down (180°) so cables exit cleanly away from the middle

KEY = 60
SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24, 26]
OCT_ROW = [0, 2, 4, 5, 7, 9, 11, 12]   # 1 full octave across an 8-key row
# 8x4 2-octave piano offsets from KEY (None = gap between black-key groups):
PIANO_8X4 = [
    None, 13, 15, None, 18, 20, 22, None,
    12,   14, 16, 17,   19, 21, 23, 24,
    None, 1,  3,  None, 6,  8,  10, None,
    0,    2,  4,  5,    7,  9,  11, None,
]
# General MIDI drums, MPC-style row by row (top to bottom):
#   Row 0: crash, ride, cowbell, shaker
#   Row 1: high tom, mid tom, low tom, tambourine
#   Row 2: rim, clap, open hat, low conga
#   Row 3: kick, snare, closed hat, (pad 15 is Shift on 4x4 / pedal hat on 8x4 Split)
DRUMS = [49, 51, 56, 70, 50, 47, 45, 54, 37, 39, 46, 64, 36, 38, 42, 44]
DRUM_CHANNEL = 9                   # channel 10, counting from 0
LIGHT_NOTE = (0, 160, 255)            # Pimoroni: a pad lights this colour while it is held (drum pads use LIGHT_DRUM)
LIGHT_DRUM = (255, 120, 0)
MODE_COLOURS = {0: (0, 80, 255), 1: (160, 0, 255), 2: (255, 0, 120)}   # Pimoroni: the Shift pad glows the mode: scale, every note, drums
PEDAL_PIN = board.GP10             # pin 14 (next to GND on pin 13); set to None to disable
PEDAL_DRUM = 36                    # Kick in 4x4 drum mode (or 44 for pedal hi-hat)
PEDAL2_PIN = board.GP11            # pin 15 + GND pin 13: DIY Looper (CC 24); set to None to disable
CC_LOOPER = 24
CC_STICK_MODE = 25                 # tells Jam Pad current joystick mode (0 Bend+Mod, 1 Bend+Filter, 2 Shift)

USE_STICK = None                   # None = auto-detect at boot (or on click), True = force on, False = force off
STICK_X_PIN = board.GP26
STICK_Y_PIN = board.GP27
STICK_BTN_PIN = board.GP16
STICK_Y_INVERT = False             # set True if pushing the stick up gives a negative reading
STICK_DEADZONE = 2200              # ~7% deadzone around centre (0..65535)

midi = adafruit_midi.MIDI(midi_out=usb_midi.ports[1], out_channel=0)
keys = Grid(KIND)
pad2 = None
if KIND == "matrix":               # quietly scan Pad 2; skipped on Pimoroni (uses GP18/19 for LEDs)
    import keypad
    pad2 = keypad.KeyMatrix(row_pins=PAD2_ROWS, column_pins=PAD2_COLS)

two_pads = False                   # auto-enables on first Pad 2 press, or toggle with Shift + 7
playing = {}                       # pad -> (note, channel), so each note is let go on the channel it started on
shift = False
layout = 0                         # 0 scale, 1 every note, 2 drums (or Split on 8x4), 3 piano (8x4)


def make_pedal(pin):
    if pin is None:
        return None, True
    p = digitalio.DigitalInOut(pin)
    p.direction = digitalio.Direction.INPUT
    p.pull = digitalio.Pull.UP
    time.sleep(0.02)
    return p, p.value              # auto-detects normally-open or normally-closed polarity


pedal, pedal_rest = make_pedal(PEDAL_PIN)
pedal_down = False
pedal_mode = 0
pedal_t = 0.0

pedal2, pedal2_rest = make_pedal(PEDAL2_PIN)
pedal2_down = False
pedal2_t = 0.0

stick_x = None
stick_y = None
stick_btn = None
stick_active = False
stick_cx = 32768
stick_cy = 32768
stick_bend = 8192
stick_cc_val = 0
stick_mode = 0                     # 0 = Bend + Mod (CC 1), 1 = Bend + Filter (CC 74), 2 = Momentary shift (flat/sharp + oct)
stick_shift = 0                    # semitone offset in stick_mode == 2 (-13 .. +13)
stick_btn_down = False
stick_btn_t = 0.0
stick_t = 0.0


def calibrate_stick():
    global stick_cx, stick_cy
    xs, ys = [], []
    for _ in range(10):
        xs.append(stick_x.value)
        ys.append(stick_y.value)
        time.sleep(0.004)
    stick_cx = sum(xs) // len(xs)
    stick_cy = sum(ys) // len(ys)
    return (max(xs) - min(xs)) < 3000 and (max(ys) - min(ys)) < 3000 and 20000 < stick_cx < 46000 and 20000 < stick_cy < 46000


if USE_STICK is not False:
    stick_x = analogio.AnalogIn(STICK_X_PIN)
    stick_y = analogio.AnalogIn(STICK_Y_PIN)
    stick_btn = digitalio.DigitalInOut(STICK_BTN_PIN)
    stick_btn.direction = digitalio.Direction.INPUT
    stick_btn.pull = digitalio.Pull.UP
    centered = calibrate_stick()
    stick_active = True if USE_STICK is True else centered


def shift_pad():
    return 31 if two_pads else 15


def num_pads():
    return 32 if two_pads else 16


def stick_axis(raw, centre):
    """Map raw 0..65535 ADC reading with deadzone to -1.0 .. 1.0."""
    d = raw - centre
    if abs(d) < STICK_DEADZONE:
        return 0.0
    span = (65535 - centre - STICK_DEADZONE) if d > 0 else (centre - STICK_DEADZONE)
    if span <= 0:
        return 0.0
    v = (abs(d) - STICK_DEADZONE) / span
    return max(-1.0, min(1.0, v if d > 0 else -v))


def is_drum_pad(k):
    if not two_pads:
        return layout == 2
    return layout == 2 and (k % 8) < 4


def note_for(k):
    if k == shift_pad():
        return None
    if not two_pads:
        if layout == 0:
            return KEY + SCALE[k]
        if layout == 1:
            return KEY + k
        return DRUMS[k]
    row, col = k // 8, k % 8
    if layout == 0:                # 8x4 Scale: 1 full octave per row
        return min(127, KEY + row * 12 + OCT_ROW[col])
    if layout == 1:                # 8x4 Every note: 31 chromatic notes
        return min(127, KEY + k)
    if layout == 2:                # 8x4 Split: left 4x4 MPC drums, right 4x4 major scale
        if col < 4:
            return DRUMS[row * 4 + col]
        return min(127, KEY + SCALE[row * 4 + (col - 4)])
    off = PIANO_8X4[k]             # 8x4 Piano: 2 chromatic octaves
    return None if off is None else min(127, KEY + off)


def jam_layout_id():
    if two_pads and layout == 2:
        return 3                   # Split (Drums + Melody)
    if two_pads and layout == 3:
        return 4                   # Piano
    return layout


def tell_layout():
    """Control change 22 is the layout; 32..63 are the notes on pads 0..31 (0 = no note), so Jam Pad can draw it."""
    midi.send(ControlChange(22, jam_layout_id()))
    for k in range(num_pads()):
        n = note_for(k)
        midi.send(ControlChange(32 + k, 0 if n is None else n))


def tell_key():
    """Control change 20 is the key."""
    midi.send(ControlChange(20, KEY))


def tell_shift():
    """Control change 21 says whether Shift is held. On the Pimoroni, the Shift choices light up while it is."""
    midi.send(ControlChange(21, 1 if shift else 0))
    menu = {15: (255, 120, 0), 0: (0, 80, 255), 1: (160, 0, 255), 2: (255, 0, 120),
            9: (0, 180, 255), 10: (255, 200, 0),
            12: (80, 80, 80), 13: (255, 0, 0), 14: (0, 255, 0)}
    if layout in (0, 1, 2):        # the mode that is on shows white; the other mode pads keep their own colour
        menu[layout] = (255, 255, 255)
    for k, colour in menu.items():
        keys.light(k, colour if shift else (0, 0, 0))
    if KIND == "pimoroni" and not shift:
        keys.light(shift_pad(), MODE_COLOURS.get(layout, (0, 0, 0)))   # the Shift pad stays lit in the mode's colour


def release_all():
    for k, (note, ch) in list(playing.items()):
        midi.send(NoteOff(note, 0), channel=ch)
        if KIND == "pimoroni":
            keys.light(k, (0, 0, 0))
    playing.clear()


def set_two_pads(on):
    global two_pads, layout, shift
    if two_pads == on:
        return
    release_all()
    two_pads = on
    shift = False
    if not two_pads and layout == 3:
        layout = 0
    tell_shift()
    tell_key()
    tell_layout()


def all_events():
    """Yield (pad_index, pressed) across Pad 1 and Pad 2 (auto-enabling 8x4 on first Pad 2 press)."""
    for k, pressed in keys.events():
        if two_pads:
            yield (k // 4) * 8 + (k % 4), pressed
        else:
            yield k, pressed
    if pad2 is not None:
        ev = pad2.events.get()
        while ev is not None:
            if ev.pressed and not two_pads:
                set_two_pads(True)
            if two_pads:
                k = (15 - ev.key_number) if PAD2_ROTATE_180 else ev.key_number
                yield (k // 4) * 8 + 4 + (k % 4), ev.pressed
            ev = pad2.events.get()


tell_key()       # say it all once at the start, so Jam Pad knows straight away
tell_layout()
tell_shift()
if stick_active:
    midi.send(ControlChange(CC_STICK_MODE, stick_mode))

while True:
    for k, pressed in all_events():
        if k == shift_pad():
            shift = pressed
            tell_shift()
        elif shift:
            if pressed:
                # Shift commands use the left pad's numbers (0..14) in both 4x4 and 8x4 modes
                cmd = (k // 8) * 4 + (k % 8) if (two_pads and (k % 8) < 4) else k
                if cmd in (0, 1, 2) or (two_pads and cmd == 3):
                    layout = cmd
                elif cmd == 7 and pad2 is not None:
                    set_two_pads(not two_pads)
                    continue
                elif cmd == 9:
                    KEY = max(24, KEY - 12)
                elif cmd == 10:
                    KEY = min(84, KEY + 12)
                elif cmd == 12:
                    KEY = 60
                elif cmd == 13:
                    KEY = max(24, KEY - 1)
                elif cmd == 14:
                    KEY = min(84, KEY + 1)
                tell_key()
                tell_layout()
                if shift:
                    tell_shift()       # redraw the Shift lights so the new mode shows white
        elif pressed:
            n = note_for(k)
            if n is not None:
                drum = is_drum_pad(k)
                ch = DRUM_CHANNEL if drum else 0
                if not drum and stick_active and stick_mode == 2:
                    n = max(0, min(127, n + stick_shift))
                playing[k] = (n, ch)
                midi.send(NoteOn(n, 100), channel=ch)
                if KIND == "pimoroni":
                    keys.light(k, LIGHT_DRUM if drum else LIGHT_NOTE)
        elif k in playing:
            note, ch = playing.pop(k)
            midi.send(NoteOff(note, 0), channel=ch)
            if KIND == "pimoroni":
                keys.light(k, (0, 0, 0))

    now = time.monotonic()

    if pedal is not None:
        down = pedal.value != pedal_rest
        if down != pedal_down and (now - pedal_t) >= 0.015:
            pedal_t = now
            pedal_down = down
            if down:
                pedal_mode = layout
                if pedal_mode == 2 and not two_pads:
                    midi.send(NoteOn(PEDAL_DRUM, 100), channel=DRUM_CHANNEL)
                else:
                    midi.send(ControlChange(64, 127))
            else:
                if pedal_mode == 2 and not two_pads:
                    midi.send(NoteOff(PEDAL_DRUM, 0), channel=DRUM_CHANNEL)
                else:
                    midi.send(ControlChange(64, 0))

    if pedal2 is not None:
        down2 = pedal2.value != pedal2_rest
        if down2 != pedal2_down and (now - pedal2_t) >= 0.015:
            pedal2_t = now
            pedal2_down = down2
            midi.send(ControlChange(CC_LOOPER, 127 if down2 else 0))

    if stick_btn is not None:
        bdown = not stick_btn.value
        if bdown != stick_btn_down and (now - stick_btn_t) >= 0.03:
            stick_btn_t = now
            stick_btn_down = bdown
            if bdown:
                if not stick_active:
                    calibrate_stick()
                    stick_active = True
                else:
                    # Reset outgoing CC/bend before cycling: 0 Bend+Mod -> 1 Bend+Filter -> 2 Momentary shift
                    if stick_mode == 1:
                        midi.send(ControlChange(74, 64))
                    elif stick_mode == 0:
                        midi.send(ControlChange(1, 0))
                    if stick_bend != 8192:
                        stick_bend = 8192
                        midi.send(PitchBend(8192))
                    stick_mode = (stick_mode + 1) % 3
                    stick_shift = 0
                    stick_cc_val = -1
                midi.send(ControlChange(CC_STICK_MODE, stick_mode))
        if stick_active and (now - stick_t) >= 0.025:
            stick_t = now
            ax = stick_axis(stick_x.value, stick_cx)
            ay = stick_axis(stick_y.value, stick_cy)
            if STICK_Y_INVERT:
                ay = -ay
            if stick_mode == 2:
                semi = 1 if ax > 0.45 else (-1 if ax < -0.45 else 0)
                octs = 12 if ay > 0.45 else (-12 if ay < -0.45 else 0)
                stick_shift = semi + octs
            else:
                bend = max(0, min(16383, int(8192 + ax * 8191)))
                if abs(bend - stick_bend) >= 64 or (bend == 8192 and stick_bend != 8192):
                    stick_bend = bend
                    midi.send(PitchBend(bend))
                y_cc = 74 if stick_mode == 1 else 1
                if y_cc == 1:
                    ccv = max(0, min(127, int(abs(ay) * 127)))
                else:
                    ccv = max(0, min(127, int(64 + ay * 63)))
                if abs(ccv - stick_cc_val) >= 2 or (ccv in (0, 64) and stick_cc_val != ccv):
                    stick_cc_val = ccv
                    midi.send(ControlChange(y_cc, ccv))
