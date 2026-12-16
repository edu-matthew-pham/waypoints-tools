export default {
  id: 'timer-scoreboard',
  title: 'Timer & Scoreboard',
  tier: 'common',
  blurb: 'Countdown timer with focus/game presets, live MM:SS display, finish chime, and a two-team scoreboard.',
  tags: ['Timers', 'Groups', 'Sound', 'Dark'],
  text: `# App Timer & Scoreboard
- theme: dark
- group TeamABtns = [APlus1, APlus5, AMinus1]
- group TeamBBtns = [BPlus1, BPlus5, BMinus1]
- variable secs = 120
- variable startSecs = 120
- variable running = 0
- variable scoreA = 0
- variable scoreB = 0

# Function ShowClock()
- ClockText.text = "{floor(secs / 60)}:{if(secs % 60 < 10, "0{secs % 60}", "{secs % 60}")}"
- BarFill.width = if(startSecs > 0, round((secs / startSecs) * 340), 0)
- BarFill.colour = if(secs <= 10, "#e5484d", "#3ddc97")

# Function SetPreset(total)
- running = 0
- secs = total
- startSecs = total
- StartBtn.text = "▶ Start"
- StartBtn.colour = "#3ddc97"
- StatusText.text = "Ready"
- ShowClock()

# Function ShowScores()
- ScoreAText.text = "{scoreA}"
- ScoreBText.text = "{scoreB}"
- LeadText.text = if(scoreA == scoreB, "Scores tied", if(scoreA > scoreB, "{TeamAName.text} leads!", "{TeamBName.text} leads!"))

# Screen Board
- Title: text "Timer & Scoreboard"; x: 24; y: 18; width: 420; height: 36; colour: "#f8fafc"
- TimerCard: box; x: 24; y: 70; width: 372; height: 496; colour: "#1e293b"
- TimerLabel: text "COUNTDOWN TIMER"; x: 44; y: 90; width: 332; height: 26; colour: "#94a3b8"
- ClockText: text "2:00"; x: 44; y: 136; width: 332; height: 72; colour: "#f8fafc"
- BarBg: box; x: 44; y: 224; width: 340; height: 14; colour: "#334155"
- BarFill: box; x: 44; y: 224; width: 340; height: 14; colour: "#3ddc97"
- StartBtn: button "▶ Start"; x: 44; y: 262; width: 162; height: 48; colour: "#3ddc97"
- ResetTimerBtn: button "Reset"; x: 222; y: 262; width: 162; height: 48; colour: "#475569"
- PresetLabel: text "Presets"; x: 44; y: 334; width: 332; height: 26; colour: "#94a3b8"
- Preset: button "30 sec"; x: 44; y: 368; width: 162; height: 42; colour: "#334155"
  - variable secs = 30
  - copy "2 min"; x: 222; y: 368; width: 162; height: 42; colour: "#334155"; variable secs: 120
  - copy "5 min"; x: 44; y: 422; width: 162; height: 42; colour: "#334155"; variable secs: 300
  - copy "25 min Focus"; x: 222; y: 422; width: 162; height: 42; colour: "#334155"; variable secs: 1500
- StatusText: text "Ready"; x: 44; y: 492; width: 332; height: 36; colour: "#ffd43b"
- ScoreCard: box; x: 416; y: 70; width: 360; height: 496; colour: "#1e293b"
- ScoreLabel: text "SCOREBOARD"; x: 436; y: 90; width: 320; height: 26; colour: "#94a3b8"
- TeamAName: text input "Team A"; x: 436; y: 128; width: 150; height: 40
- TeamBName: text input "Team B"; x: 606; y: 128; width: 150; height: 40
- ScoreAText: text "0"; x: 436; y: 186; width: 150; height: 64; colour: "#60a5fa"
- ScoreBText: text "0"; x: 606; y: 186; width: 150; height: 64; colour: "#f472b6"
- APlus1: button "+1"; x: 436; y: 264; width: 150; height: 46; colour: "#2563eb"
  - variable delta = 1
- BPlus1: button "+1"; x: 606; y: 264; width: 150; height: 46; colour: "#db2777"
  - variable delta = 1
- APlus5: button "+5"; x: 436; y: 322; width: 150; height: 42; colour: "#1d4ed8"
  - variable delta = 5
- BPlus5: button "+5"; x: 606; y: 322; width: 150; height: 42; colour: "#be185d"
  - variable delta = 5
- AMinus1: button "-1"; x: 436; y: 376; width: 150; height: 40; colour: "#334155"
  - variable delta = -1
- BMinus1: button "-1"; x: 606; y: 376; width: 150; height: 40; colour: "#334155"
  - variable delta = -1
- ResetScoreBtn: button "Reset scores"; x: 436; y: 442; width: 320; height: 44; colour: "#475569"
- LeadText: text "Scores tied"; x: 436; y: 500; width: 320; height: 36; colour: "#ffd43b"
- Sfx: sound; x: 24; y: 560; width: 140; height: 36; hidden: yes; sound: Sounds.win; player: no

## Screen starts
- ShowClock()

## StartBtn clicked
### running == 1
- running = 0
- StartBtn.text = "▶ Resume"
- StartBtn.colour = "#3ddc97"
- StatusText.text = "Paused"
### Else
- running = 1
- StartBtn.text = "❚❚ Pause"
- StartBtn.colour = "#f59e0b"
- StatusText.text = "Running..."

## ResetTimerBtn clicked
- SetPreset(total = startSecs)

## Preset clicked
- SetPreset(total = Preset.secs)

## Every 1 seconds
### running == 1 and secs > 0
- secs -= 1
- ShowClock()
#### secs == 0
- running = 0
- StartBtn.text = "▶ Start"
- StartBtn.colour = "#3ddc97"
- StatusText.text = "Time's up!"
- Sfx.sound = Sounds.win
- Play Sfx

## TeamABtns clicked
- scoreA = max(0, scoreA + TeamABtns.delta)
- ShowScores()

## TeamBBtns clicked
- scoreB = max(0, scoreB + TeamBBtns.delta)
- ShowScores()

## ResetScoreBtn clicked
- scoreA = 0
- scoreB = 0
- ShowScores()
`,
};
