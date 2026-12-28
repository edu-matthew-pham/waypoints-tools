# App Builder's program for a micro:bit V2. It sends the sensors down the USB cable, five times a second, and shows
# what the app asks for on the lights. Each line it sends is name:value, such as light:40 or press:A.
from microbit import *
from math import atan2, sqrt

ICONS = {'heart': Image.HEART, 'yes': Image.YES, 'no': Image.NO, 'happy': Image.HAPPY, 'sad': Image.SAD,
         'surprised': Image.SURPRISED, 'asleep': Image.ASLEEP, 'up': Image.ARROW_N, 'down': Image.ARROW_S,
         'left': Image.ARROW_W, 'right': Image.ARROW_E, 'dot': Image('00000:00000:00900:00000:00000')}


def degrees(a, b):
    return round(atan2(a, b) * 57.29578)


def send(name, value):
    print(name + ':' + str(value))


def obey(line):
    name, _, value = line.partition(':')
    if name == 'hello':
        send('ready', 1)
    elif name == 'icon' and value in ICONS:
        display.show(ICONS[value])
    elif name == 'icon' or name == 'text' and not value:
        display.clear()
    elif name == 'text' and len(value) == 1:
        display.show(value)
    elif name == 'text':
        display.scroll(value, wait=False, loop=True)


uart.init(baudrate=115200)
display.show(ICONS['dot'])
typed = b''
touched = False
last = 0
while True:
    if uart.any():
        typed += uart.read() or b''
        lines = typed.split(b'\n')
        typed = lines.pop()[-200:]
        for one in lines:
            try:
                obey(str(one, 'utf-8').strip())
            except Exception:
                pass
    a = button_a.was_pressed()
    b = button_b.was_pressed()
    if a or b:
        sleep(120)  # time for the other thumb
        a = a or button_a.was_pressed()
        b = b or button_b.was_pressed()
        send('press', 'A+B' if a and b else 'A' if a else 'B')
    now = pin_logo.is_touched()
    if now and not touched:
        send('press', 'logo')
    touched = now
    if accelerometer.was_gesture('shake'):
        send('shake', 1)
    if running_time() - last >= 200:
        last = running_time()
        x, y, z = accelerometer.get_values()
        send('temperature', temperature())
        send('light', round(display.read_light_level() / 2.55))
        send('sound', round(microphone.sound_level() / 2.55))
        send('tiltX', degrees(x, sqrt(y * y + z * z)))
        send('tiltY', degrees(y, sqrt(x * x + z * z)))
    sleep(20)
