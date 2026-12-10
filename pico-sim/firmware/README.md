# Firmware

`firmware.json` names the CircuitPython build the page loads.

- `adafruit-circuitpython-raspberry_pi_pico-en_US-11.0.0.uf2`: CircuitPython 11.0.0 for the Raspberry Pi Pico (RP2040),
  from circuitpython.org (supplied by Matthew, 11 Dec 2026). The one the page loads.
- `adafruit-circuitpython-raspberry_pi_pico-en_US-7.0.0-rc.1.uf2` (kept as a fallback): CircuitPython 7.0.0-rc.1 for the Raspberry Pi Pico,
  copied from [wokwi/rp2040js-circuitpython](https://github.com/wokwi/rp2040js-circuitpython) (commit 52d2573).
  CircuitPython is MIT licensed (Adafruit Industries and the MicroPython contributors). To change version, drop the
  `.uf2` here and change `firmware.json`.
