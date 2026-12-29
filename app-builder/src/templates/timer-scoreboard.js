export default {
  id: 'timer-scoreboard',
  title: 'Timer & Scoreboard',
  tier: 'common',
  blurb: 'Countdown timer with focus/game presets, live MM:SS display, finish chime, and a two-team scoreboard.',
  tags: ['Timers', 'Container', 'Groups', 'Sound', 'Dark'],
  text: `# App Timer & Scoreboard

- event text: 3
- rearrange on phones: on
- theme: dark
- group TeamAButtons = [APlus1Button, APlus5Button, AMinus1Button]
- group TeamBButtons = [BPlus1Button, BPlus5Button, BMinus1Button]
- variable secs = 120
- variable startSecs = 120
- variable running = 0
- variable scoreA = 0 (remembered)
- variable scoreB = 0 (remembered)
- variable nameA = "Team A" (remembered)
- variable nameB = "Team B" (remembered)

# Function ShowClock()
- ClockText.text = "{floor(secs / 60)}:{if(secs % 60 < 10, "0{secs % 60}", "{secs % 60}")}"
- BarFill.width = if(startSecs > 0, round((secs / startSecs) * 336), 0)
- BarFill.colour = if(secs <= 10, "#e5484d", "#3ddc97")

# Function SetPreset(total)
- running = 0
- secs = total
- startSecs = total
- StartButton.text = "▶ Start"
- StartButton.colour = "#3ddc97"
- StatusText.text = "Ready"
- ShowClock()

# Function ShowScores()
- ScoreAText.text = "{scoreA}"
- ScoreBText.text = "{scoreB}"
- LeadText.text = if(scoreA == scoreB, "Scores tied", if(scoreA > scoreB, "{TeamAName.text} leads!", "{TeamBName.text} leads!"))

# Screen Board
- Title: text "Timer & Scoreboard"; x: 24; y: 18; width: 420; height: 36; colour: "#f8fafc"
- CardsRow: container; x: 24; y: 70; width: 752; height: 496; layout: "row"; gap: 20; padding: 0; border: no
- TimerCard: container; width: 372; height: 496; layout: "column"; gap: 14; padding: 18; colour: "#1e293b"; in: CardsRow
- TimerLabel: text "COUNTDOWN TIMER"; width: 336; height: 24; colour: "#94a3b8"; in: TimerCard
- ClockText: text "2:00"; width: 336; height: 72; colour: "#f8fafc"; in: TimerCard
- BarWrap: container; width: 336; height: 14; layout: "free"; padding: 0; border: no; in: TimerCard
- BarBackground: box; x: 0; y: 0; width: 336; height: 14; colour: "#334155"; in: BarWrap
- BarFill: box; x: 0; y: 0; width: 336; height: 14; colour: "#3ddc97"; in: BarWrap
- TimerControls: container; width: 336; height: 48; layout: "row"; gap: 12; padding: 0; border: no; in: TimerCard
- StartButton: button "▶ Start"; width: 162; height: 48; colour: "#3ddc97"; in: TimerControls; fill: yes
- ResetTimerButton: button "Reset"; width: 162; height: 48; colour: "#475569"; in: TimerControls; fill: yes
- PresetLabel: text "Presets"; width: 336; height: 24; colour: "#94a3b8"; in: TimerCard
- PresetGrid: container; width: 336; height: 96; layout: "row"; gap: 10; padding: 0; wrap: yes; border: no; in: TimerCard
- Preset: button "30 sec"; width: 162; height: 42; colour: "#334155"; in: PresetGrid
  - variable secs = 30
  - copy "2 min"; width: 162; height: 42; colour: "#334155"; in: PresetGrid; variable secs: 120
  - copy "5 min"; width: 162; height: 42; colour: "#334155"; in: PresetGrid; variable secs: 300
  - copy "25 min Focus"; width: 162; height: 42; colour: "#334155"; in: PresetGrid; variable secs: 1500
- StatusText: text "Ready"; width: 336; height: 36; colour: "#ffd43b"; in: TimerCard
- ScoreCard: container; width: 360; height: 496; layout: "column"; gap: 14; padding: 18; colour: "#1e293b"; in: CardsRow; fill: yes
- ScoreLabel: text "SCOREBOARD"; width: 324; height: 24; colour: "#94a3b8"; in: ScoreCard
- TeamsRow: container; width: 324; height: 296; layout: "row"; gap: 16; padding: 0; border: no; in: ScoreCard; fill: yes
- TeamAColumn: container; width: 154; height: 296; layout: "column"; gap: 12; padding: 0; border: no; in: TeamsRow; fill: yes
- TeamAName: text input "Team A"; width: 154; height: 40; in: TeamAColumn
- ScoreAText: text "0"; width: 154; height: 60; colour: "#60a5fa"; in: TeamAColumn
- APlus1Button: button "+1"; width: 154; height: 46; colour: "#2563eb"; in: TeamAColumn
  - variable delta = 1
- APlus5Button: button "+5"; width: 154; height: 42; colour: "#1d4ed8"; in: TeamAColumn
  - variable delta = 5
- AMinus1Button: button "-1"; width: 154; height: 40; colour: "#334155"; in: TeamAColumn
  - variable delta = -1
- TeamBColumn: container; width: 154; height: 296; layout: "column"; gap: 12; padding: 0; border: no; in: TeamsRow; fill: yes
- TeamBName: text input "Team B"; width: 154; height: 40; in: TeamBColumn
- ScoreBText: text "0"; width: 154; height: 60; colour: "#f472b6"; in: TeamBColumn
- BPlus1Button: button "+1"; width: 154; height: 46; colour: "#db2777"; in: TeamBColumn
  - variable delta = 1
- BPlus5Button: button "+5"; width: 154; height: 42; colour: "#be185d"; in: TeamBColumn
  - variable delta = 5
- BMinus1Button: button "-1"; width: 154; height: 40; colour: "#334155"; in: TeamBColumn
  - variable delta = -1
- ResetScoreButton: button "Reset scores"; width: 324; height: 44; colour: "#475569"; in: ScoreCard
- LeadText: text "Scores tied"; width: 324; height: 34; colour: "#ffd43b"; in: ScoreCard
- EffectSound: sound; x: 24; y: 560; width: 140; height: 36; hidden: yes; sound: Sounds.win; player: no

## Screen starts
- ShowClock()
- TeamAName.text = nameA
- TeamBName.text = nameB
- ShowScores()

## TeamAName.text != nameA
- nameA = TeamAName.text
- ShowScores()

## TeamBName.text != nameB
- nameB = TeamBName.text
- ShowScores()

## StartButton clicked
### running == 1
- running = 0
- StartButton.text = "▶ Resume"
- StartButton.colour = "#3ddc97"
- StatusText.text = "Paused"
### Else
- running = 1
- StartButton.text = "❚❚ Pause"
- StartButton.colour = "#f59e0b"
- StatusText.text = "Running..."

## ResetTimerButton clicked
- SetPreset(total = startSecs)

## Preset clicked
- SetPreset(total = Preset.secs)

## Every 1 seconds
### running == 1 and secs > 0
- secs -= 1
- ShowClock()
#### secs == 0
- running = 0
- StartButton.text = "▶ Start"
- StartButton.colour = "#3ddc97"
- StatusText.text = "Time's up!"
- EffectSound.sound = Sounds.win
- Play EffectSound

## TeamAButtons clicked
- scoreA = max(0, scoreA + TeamAButtons.delta)
- ShowScores()

## TeamBButtons clicked
- scoreB = max(0, scoreB + TeamBButtons.delta)
- ShowScores()

## ResetScoreButton clicked
- scoreA = 0
- scoreB = 0
- ShowScores()
`,
};
