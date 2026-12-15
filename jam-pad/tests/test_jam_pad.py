"""Checks for Jam Pad in headless Chrome, with pretend MIDI instruments (no Pico needed).

Run from anywhere:  python3 jam-pad/tests/test_jam_pad.py
Needs:  pip install playwright  &&  python3 -m playwright install chromium

Each check prints a line; the script stops at the first failure and lists any page errors at the end. Checks cover
behaviour, not sound: listen to the page yourself too, and look at it (screenshots go to jam-pad/tests/out/).
"""
import asyncio
import functools
import http.server
import pathlib
import threading
from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
PAGE = (HERE.parent / 'index.html').as_uri()
OUT = HERE / 'out'


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/jam-pad/index.html'

# Pretend Web MIDI: fake.plug(id) / fake.unplug(id) / fake.send(id, [bytes]) act like Picos being plugged in and played.
FAKE_MIDI = """
(function () {
  var inputs = new Map(), access = { inputs: inputs, onstatechange: null };
  navigator.requestMIDIAccess = function () { return Promise.resolve(access); };
  function changed() { if (access.onstatechange) access.onstatechange({}); }
  window.fake = {
    plug: function (id) { inputs.set(id, { id: id, name: 'CircuitPython usb_midi', state: 'connected', onmidimessage: null }); changed(); },
    unplug: function (id) { inputs.get(id).state = 'disconnected'; inputs.delete(id); changed(); },
    send: function (id, d) { var i = inputs.get(id); if (i.onmidimessage) i.onmidimessage({ data: new Uint8Array(d) }); },
  };
})();
"""
DRUMS = [49, 51, 56, 70, 50, 47, 45, 54, 37, 39, 46, 64, 36, 38, 42, 44]


def check(name, ok, got=''):
    print(('ok    ' if ok else 'FAIL  ') + name + ('' if ok else '   (got ' + repr(got) + ')'))
    if not ok:
        raise SystemExit(1)


async def fresh(browser, url=PAGE):
    page = await browser.new_page(viewport={'width': 1280, 'height': 1100})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    await page.add_init_script(FAKE_MIDI)
    await page.goto(url)
    return page, errors


async def main():
    OUT.mkdir(exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])

        # --- Learn a song: waiting lights, exact notes, streak ---
        page, errors = await fresh(browser)
        check('loops are hidden at first', not await page.is_visible('#loopPanel'))
        await page.select_option('#song', 'Twinkle Twinkle')
        await page.select_option('#songMode', 'wait')
        await page.keyboard.press('q')   # C5: the right letter in the wrong octave
        check('only the lit octave counts', await page.evaluate('jam.song.i') == 0)
        for key in 'aagghh':
            await page.keyboard.press(key)
        check('waiting lights move on with each right note', await page.evaluate('jam.song.i') == 6)
        check('a streak shows', '6 in a row' in await page.text_content('#streak'))

        # --- Two Picos: cards, own pads, own layouts ---
        await page.click('#midiBtn')
        await page.wait_for_timeout(100)
        await page.evaluate("fake.plug('a'); fake.plug('b')")
        check('each instrument gets a card', await page.eval_on_selector_all('.pcard', 'e => e.length') == 2)
        await page.evaluate("fake.send('a', [0x90, 72, 100])")
        mine = await page.eval_on_selector_all('.pcard:nth-child(1) .pk.pheld', 'e => e.length')
        theirs = await page.eval_on_selector_all('.pcard:nth-child(2) .pk.pheld', 'e => e.length')
        check("a press lights only that player's pad", mine == 1 and theirs == 0, (mine, theirs))
        await page.evaluate("fake.send('a', [0x80, 72, 0])")

        # --- Messages from the Pico: key, Shift, layout, pad notes, drums ---
        await page.evaluate("fake.send('a', [0xB0, 20, 62])")
        check('key message shifts the pad', (await page.evaluate('jam.players()[0].pad.notes.slice(0, 2)')) == [62, 64])
        await page.evaluate("fake.send('a', [0xB0, 21, 1])")
        check('Shift message shows on the card', 'Shift held' in await page.text_content('.pcard:nth-child(1) .pinfo'))
        await page.evaluate("fake.send('a', [0xB0, 21, 0])")
        msgs = [[0xB0, 22, 2]] + [[0xB0, 32 + k, 0 if k == 15 else DRUMS[k]] for k in range(16)]
        await page.evaluate(f"{msgs}.forEach(m => fake.send('b', m))")
        await page.wait_for_timeout(120)
        names = await page.eval_on_selector_all('.pcard:nth-child(2) .pk b', 'e => e.map(x => x.textContent)')
        check('layout messages redraw the pad as MPC drums', names[0] == 'Crash' and names[12:15] == ['Kick', 'Snare', 'Closed hat'] and names[15] == '–', names)
        fams = await page.eval_on_selector_all('.pcard:nth-child(2) .pk', 'e => [e[0].className, e[12].className, e[4].className]')
        check('drum pads get family colour classes', 'df-hat' in fams[0] and 'df-groove' in fams[1] and 'df-tom' in fams[2], fams)
        await page.evaluate("fake.send('a', [0xB0, 64, 127])")
        check('CC 64 sustain shows on the card', 'Sustain' in await page.text_content('.pcard:nth-child(1) .pinfo'))
        await page.evaluate("fake.send('a', [0xB0, 64, 0])")
        check('releasing CC 64 clears Sustain', 'Sustain' not in await page.text_content('.pcard:nth-child(1) .pinfo'))
        await page.evaluate("fake.send('a', [0xB0, 1, 90])")
        check('CC 1 modulation shows on the card', 'Mod' in await page.text_content('.pcard:nth-child(1) .pinfo'))
        await page.evaluate("fake.send('a', [0xB0, 1, 0]); fake.send('a', [0xB0, 74, 110])")
        check('CC 74 filter shows on the card', 'Filter' in await page.text_content('.pcard:nth-child(1) .pinfo'))
        await page.evaluate("fake.send('a', [0xB0, 74, 64]); fake.send('a', [0xE0, 0, 100])")
        # --- Pedal 2 DIY Looper (CC 24): tap rec -> play -> overdub -> undo -> clear ---
        await page.evaluate("fake.send('a', [0xB0, 24, 127]); fake.send('a', [0xB0, 24, 0])")
        check('Pedal 2 tap starts looper recording', (await page.evaluate('jam.looper().state')) == 'rec')
        await page.evaluate("fake.send('a', [0x90, 60, 100])")
        await page.wait_for_timeout(380)
        await page.evaluate("fake.send('a', [0x80, 60, 0]); fake.send('a', [0xB0, 24, 127]); fake.send('a', [0xB0, 24, 0])")
        lp = await page.evaluate('jam.looper()')
        check('second Pedal 2 tap closes loop and plays 1 layer', lp['state'] == 'play' and lp['layers'] == 1, lp)
        await page.click('#loopStopBtn')
        check('Stop button stops looper playback', (await page.evaluate('jam.looper().state')) == 'stopped')
        await page.click('#loopClearBtn')
        check('Clear resets looper to empty', (await page.evaluate('jam.looper().state')) == 'empty')
        await page.evaluate("fake.send('b', [0x99, 38, 100])")
        await page.wait_for_timeout(30)
        check('a channel 10 note hits a drum', 'Snare' in await page.text_content('.pcard:nth-child(2) .pstat'))
        await page.screenshot(path=str(OUT / 'two-picos.png'))
        await page.evaluate("fake.unplug('a')")
        check('unplugging clears the card', await page.text_content('.pcard:nth-child(1) .pinfo') == '')
        check('no page errors (songs, players)', not errors, errors)
        await page.close()

        # --- In time: Perfect / Great / OK, and a miss ---
        page, errors = await fresh(browser)
        await page.select_option('#song', 'Twinkle Twinkle')
        await page.select_option('#songMode', 'time')
        await page.select_option('#songSpeed', '1')
        await page.click('#songStart')
        for i, key, late in [(0, 'a', 0.02), (1, 'a', 0.15), (2, 'g', 0.25), (3, 'g', 0.45)]:
            await page.evaluate(f"""() => new Promise(res => {{ var r = jam.song.run, x = jam.songs['Twinkle Twinkle'].notes[{i}];
                (function poll() {{ if (jam.now() >= r.t0 + x.at * r.spb + {late}) res(); else setTimeout(poll, 2); }})(); }})""")
            await page.keyboard.press(key)
        spb = await page.evaluate('jam.song.run.spb')
        await page.wait_for_timeout(int(spb * 3000))
        grades = await page.evaluate("jam.songs['Twinkle Twinkle'].notes.slice(0, 4).map(x => x.grade)")
        check('timing words: Perfect, Great, OK, then a late press misses', grades == ['Perfect', 'Great', 'OK', 'Miss'], grades)
        await page.click('#songStart')
        check('Stop gives a summary', 'Perfect 1' in await page.text_content('#songMsg'))
        check('no page errors (in time)', not errors, errors)
        await page.close()

        # --- Pretend player: layout and key controls, laptop keys as its pad ---
        page, errors = await fresh(browser)
        await page.click('#pretendBtn')
        check('pretend player starts on the scale in C', 'Scale · Key C4' in await page.text_content('.pcard .pinfo'))
        await page.click('.pkey button[title="Key up a semitone"]')
        check('Key + moves the pad up', (await page.evaluate('jam.players()[0].pad.notes[0]')) == 61)
        await page.select_option('.pctl select', '2')
        await page.keyboard.press('w')   # second row, second pad (Mid tom)
        await page.wait_for_timeout(20)
        check('laptop keys play the pad by position (W = Mid tom)', 'Mid tom' in await page.text_content('.pcard .pstat'))
        await page.screenshot(path=str(OUT / 'pretend-drums.png'))

        # --- Set up a pad from the Pico's own presses ---
        await page.click('#midiBtn')
        await page.wait_for_timeout(100)
        await page.evaluate("fake.plug('c')")
        await page.click('.pcard:nth-child(2) .ptabs button:has-text("Set up")')
        await page.evaluate("fake.send('c', [0x90, 48, 100]); fake.send('c', [0x80, 48, 0])")
        check('Set up: a press fills the chosen pad', (await page.evaluate('jam.players()[1].pad.notes[0]')) == 48)
        await page.click('#padDone')
        await page.reload()
        await page.wait_for_timeout(200)
        check('layouts are remembered after a reload', (await page.evaluate('jam.players()[1].pad.notes[0]')) == 48)
        check('no page errors (pretend, set up)', not errors, errors)
        await page.close()

        # --- Better sounds: GM + Synth menus, drum kits, MIDI program changes, HTTP SpessaSynth ---
        srv, http_url = start_server()
        try:
            page, errors = await fresh(browser, http_url)
            groups = await page.eval_on_selector_all('#preset optgroup', 'e => e.map(x => x.label)')
            check('Sound menu has Instruments and Synth groups', groups == ['Instruments', 'Synth'], groups)
            check('Keys defaults to GM Piano with synth sliders disabled',
                  (await page.input_value('#preset')) == 'gm:0' and await page.is_disabled('#wave'))
            await page.select_option('#preset', 'Pluck')
            check('picking a Synth sound enables wave/attack/release', not await page.is_disabled('#wave'))
            check('Keys header Sound picker stays synced', (await page.input_value('#keysSound')) == 'Pluck')
            await page.select_option('#keysSound', 'gm:4')   # Electric piano (program 4)
            check('Keys header Sound picker updates Sound panel', (await page.input_value('#preset')) == 'gm:4')
            await page.click('#pianoToggle')
            check('Hide piano collapses the piano', not await page.is_visible('#pianoWrap'))
            await page.click('#pianoToggle')
            check('Show piano brings the piano back', await page.is_visible('#pianoWrap'))
            await page.keyboard.press('a')
            await page.wait_for_function("() => jam.gm().ready && jam.gm().sounds['4'] === 'ready'", timeout=15000)
            gm_st = await page.evaluate('jam.gm()')
            check('SpessaSynth loads GM instrument soundfont over HTTP', gm_st['ready'] and gm_st['sounds'].get('4') == 'ready', gm_st)

            # Drum kit: Acoustic loads drums.sf3; Electronic switches cleanly and persists
            await page.click('#pretendBtn')
            check('pretend player disables Keys laptop-key controls', await page.is_disabled('#keyMode'))
            await page.select_option('.pctl select', '2')   # Drums layout
            await page.keyboard.press('1')   # Kick (36)
            await page.wait_for_function("() => jam.gm().sounds.drums === 'ready'", timeout=15000)
            check('Acoustic drum kit loads drums.sf3', (await page.evaluate('jam.gm().sounds.drums')) == 'ready')
            await page.select_option('#drumKit', 'electronic')
            await page.keyboard.press('z')   # Kick (row 3 col 0)
            await page.keyboard.press('d')   # Open hat (row 2 col 2)
            await page.keyboard.press('c')   # Closed hat (chokes open hat)
            check('Electronic drum kit selection persists on card',
                  (await page.evaluate('jam.drumKit()')) == 'electronic' and (await page.input_value('.pcard select[aria-label*="drum kit"]')) == 'electronic')

            # Recording writes GM program changes into the .mid file
            await page.select_option('.pctl select', '3')   # Split (8x4): left MPC drums, right scale
            split_pads = await page.eval_on_selector_all('.pcard .pk', 'e => e.length')
            split_wide = await page.eval_on_selector('.pcard', 'e => e.classList.contains("widecard")')
            check('Split (8x4) draws 32 pads in a wide card', split_pads == 32 and split_wide, (split_pads, split_wide))
            await page.screenshot(path=str(OUT / 'split-8x4.png'))
            await page.select_option('.pctl select', '4')   # Piano (8x4)
            piano_gap = await page.text_content('.pcard .pk:nth-child(1) b')
            piano_c4 = await page.text_content('.pcard .pk:nth-child(25) b')
            check('Piano (8x4) puts gaps above white keys and C on row 3', piano_gap == '–' and 'C' in piano_c4, (piano_gap, piano_c4))
            await page.select_option('.pctl select', '0')   # back to Scale so player has Sound menu
            await page.select_option('.pcard select[aria-label*="sound"]', 'gm:33')   # Electric bass (program 33)
            await page.click('.pkey button[title="Octave down"]')
            check('Octave down drops pretend player by 12 semitones', (await page.evaluate('jam.players()[0].pad.notes[0]')) == 48)
            await page.keyboard.press('1')   # C3 (48) — below 2-octave piano, should auto-widen to 4 octaves
            check('bass note auto-widens shared piano to 4 octaves', (await page.input_value('#pianoRange')) == '4')
            await page.evaluate('jam.startRec()')
            await page.keyboard.press('a')
            await page.wait_for_timeout(40)
            await page.evaluate('jam.stopRec()')
            midi_bytes = await page.evaluate("""async () => Array.from(new Uint8Array(await jam.recMidi().arrayBuffer()))""")
            has_pc_keys = any(midi_bytes[i] == 0xC0 and midi_bytes[i + 1] == 4 for i in range(len(midi_bytes) - 1))
            has_pc_p1 = any(midi_bytes[i] == 0xC2 and midi_bytes[i + 1] == 33 for i in range(len(midi_bytes) - 1))
            check('.mid recording includes GM program changes', has_pc_keys and has_pc_p1, (has_pc_keys, has_pc_p1))
            await page.screenshot(path=str(OUT / 'better-sounds.png'))
            check('no page errors (better sounds)', not errors, errors)
            await page.close()
        finally:
            srv.shutdown()

        await browser.close()
    print('All checks passed. Screenshots in', OUT)


asyncio.run(main())
