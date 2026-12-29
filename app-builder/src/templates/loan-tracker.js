export default {
  id: 'loan-tracker',
  title: 'Maker Lab & Gear Loan Tracker',
  tier: 'data',
  blurb: 'Check lab or club gear in and out with colour-coded overdue cards, date-range filters, fault log, multi-sheet Excel (.xlsx) export, and JSON backup/restore.',
  tags: ['Export', 'Tabs', 'Container', 'Cards', 'Dialogs'],
  text: `# App Gear Loan Tracker

- event text: 3
- rearrange on phones: on
- size: wide
- extension export
- variable sessionLabel = "STEM Lab" (remembered)
- variable amberMins = 15 (remembered)
- variable redMins = 30 (remembered)
- variable outCount = 0
- variable returnedToday = 0
- variable loansToday = 0
- variable faultsToday = 0
- variable borrower = ""
- variable idx = -1
- variable elapsed = 0
- table loans: date, borrower, session, outTime, backTime, mins (number), item, status, colour, cardTitle, cardBody (remembered)
- table faults: date, item, session, note, reportedAt (remembered)
- group GearButtons = [BoardButton, MeterButton, SolderButton, HeadphonesButton, CameraButton]

# Function ItemColour(kind)
## kind == "Micro:bit"
- Return "#e5f0ff"
## kind == "Multimeter"
- Return "#f0e8ff"
## kind == "Soldering Kit"
- Return "#dff6f5"
## kind == "Headphones"
- Return "#fff0d9"
## kind == "Camera"
- Return "#e5f4e6"
## Else
- Return "#edf0f3"

# Function TrackOut(i)
- elapsed = max(0, minutesBetween(loans[i].outTime, time()))
- loans[i].mins = elapsed
- loans[i].cardBody = "{loans[i].item} · out {loans[i].outTime} ({elapsed} min)"
### elapsed >= redMins
- loans[i].colour = "#fde8e8"
### Else if elapsed >= amberMins
- loans[i].colour = "#fff4df"
### Else
- loans[i].colour = ItemColour(loans[i].item)

# Function RefreshAll()
- outCount = 0
- returnedToday = 0
- loansToday = 0
- faultsToday = count(filter(faults, "date", today()))
### For each row in loans
#### row.date == today()
- loansToday += 1
##### row.status == "Out"
- outCount += 1
- TrackOut(i = index)
##### Else
- returnedToday += 1
### Always
- OutText.text = "Currently loaned: {outCount}"
- ReturnedText.text = "Returned today: {returnedToday}"
- TotalText.text = "Loans today: {loansToday}"
- FaultText.text = "Faults logged: {faultsToday}"

# Function LogLoan(category, detail)
- borrower = upper(BorrowerInput.text)
### borrower == ""
- Toast "Enter a bench or borrower tag first (e.g. B4)."
- Return 0
### Always
- Add row to loans: date = today(), borrower = borrower, session = SessionInput.text, outTime = time(), backTime = "—", mins = 0, item = detail, status = "Out", colour = ItemColour(category), cardTitle = "{borrower} · {category}", cardBody = "{detail} · out {time()} (0 min)"
- BorrowerInput.text = ""
- RefreshAll()
- Toast "{borrower} checked out {detail} at {time()}"

# Screen LabDesk
- HeaderRow: container; x: 24; y: 12; width: 1152; height: 40; layout: "row"; gap: 12; padding: 0; align: center; border: no
- Title: text "Maker Lab & Gear Loan Tracker"; width: 520; height: 34; colour: "#176149"; in: HeaderRow; fill: yes
- SessionLabel: text "Room:"; width: 64; height: 26; in: HeaderRow
- SessionInput: text input "STEM Lab"; width: 180; height: 38; in: HeaderRow
- StatsBar: container; x: 24; y: 58; width: 1152; height: 34; layout: "row"; gap: 12; padding: 0; border: no
- OutText: text "Currently loaned: 0"; width: 274; height: 34; colour: "#9a5710"; in: StatsBar; fill: yes
- ReturnedText: text "Returned today: 0"; width: 274; height: 34; colour: "#176149"; in: StatsBar; fill: yes
- TotalText: text "Loans today: 0"; width: 274; height: 34; in: StatsBar; fill: yes
- FaultText: text "Faults logged: 0"; width: 274; height: 34; colour: "#a23b3b"; in: StatsBar; fill: yes
- ViewTabs: tabs; x: 24; y: 98; width: 1152; height: 604; tabs: "Board, History, Faults & Export"; value: "Board"; layout: "column"; gap: 10; padding: 14
- BoardRow: container; width: 1124; height: 530; layout: "row"; gap: 20; padding: 0; border: no; in: ViewTabs; tab: "Board"; fill: yes
- CheckOutColumn: container; width: 344; height: 530; layout: "column"; gap: 10; padding: 0; border: no; in: BoardRow
- LoanHeading: text "Check out gear (bench or tag, e.g. B4)"; width: 344; height: 26; in: CheckOutColumn
- BorrowerInput: text input ""; width: 344; height: 42; in: CheckOutColumn
- GearRow1: container; width: 344; height: 48; layout: "row"; gap: 10; padding: 0; border: no; in: CheckOutColumn
- BoardButton: button "Micro:bit"; width: 164; height: 48; colour: "#174c91"; in: GearRow1; fill: yes
- MeterButton: button "Multimeter"; width: 164; height: 48; colour: "#6535a0"; in: GearRow1; fill: yes
- GearRow2: container; width: 344; height: 48; layout: "row"; gap: 10; padding: 0; border: no; in: CheckOutColumn
- SolderButton: button "Soldering Kit"; width: 164; height: 48; colour: "#12676a"; in: GearRow2; fill: yes
- HeadphonesButton: button "Headphones"; width: 164; height: 48; colour: "#914b0b"; in: GearRow2; fill: yes
- GearRow3: container; width: 344; height: 48; layout: "row"; gap: 10; padding: 0; border: no; in: CheckOutColumn
- CameraButton: button "Camera"; width: 164; height: 48; colour: "#216534"; in: GearRow3; fill: yes
- OtherButton: button "Other…"; width: 164; height: 48; colour: "#475569"; in: GearRow3; fill: yes
- FaultHeading: text "Log a fault or low stock item"; width: 344; height: 26; in: CheckOutColumn
- FaultRow: container; width: 344; height: 42; layout: "row"; gap: 10; padding: 0; border: no; in: CheckOutColumn
- FaultInput: text input ""; width: 190; height: 42; in: FaultRow; fill: yes
- FaultButton: button "Log fault"; width: 130; height: 42; colour: "#176149"; in: FaultRow
- OutColumn: container; width: 760; height: 530; layout: "column"; gap: 10; padding: 0; border: no; in: BoardRow; fill: yes
- OutBar: container; width: 760; height: 38; layout: "row"; gap: 12; padding: 0; align: center; border: no; in: OutColumn
- OutHeading: text "Currently loaned out — tap a card when returned"; width: 520; height: 28; in: OutBar; fill: yes
- ReturnAllButton: button "Return all"; width: 140; height: 38; in: OutBar
- OutCards: cards; width: 760; height: 480; shows: loans; titleField: cardTitle; bodyField: cardBody; colourField: colour; cols: 2; in: OutColumn; fill: yes
- FilterBar: container; width: 1124; height: 38; layout: "row"; gap: 10; padding: 0; border: no; in: ViewTabs; tab: "History"
- TodayButton: button "Today"; width: 100; height: 38; in: FilterBar
- WeekButton: button "This week"; width: 110; height: 38; in: FilterBar
- AllButton: button "All"; width: 84; height: 38; in: FilterBar
- BorrowerFilter: text input ""; width: 220; height: 38; in: FilterBar; fill: yes
- ItemFilter: dropdown; width: 200; height: 38; options: "All items, Micro:bit, Multimeter, Soldering Kit, Headphones, Camera, Other"; value: "All items"; in: FilterBar
- HistoryTable: table; width: 1124; height: 480; shows: loans; columns: "date, borrower, session, outTime, backTime, mins, item, status"; colourField: colour; in: ViewTabs; tab: "History"; fill: yes
- ExportRow: container; width: 1124; height: 530; layout: "row"; gap: 20; padding: 0; border: no; in: ViewTabs; tab: "Faults & Export"; fill: yes
- FaultColumn: container; width: 740; height: 530; layout: "column"; gap: 10; padding: 0; border: no; in: ExportRow; fill: yes
- FaultListHeading: text "Faults & maintenance log"; width: 320; height: 28; in: FaultColumn
- FaultTable: table; width: 740; height: 490; shows: faults; in: FaultColumn; fill: yes
- ExportColumn: container; width: 360; height: 530; layout: "column"; gap: 10; padding: 0; border: no; in: ExportRow
- ExportHeading: text "Export, print & backup"; width: 360; height: 28; in: ExportColumn
- ExcelButton: button "Download Excel (.xlsx)"; width: 360; height: 46; colour: "#176149"; in: ExportColumn
- CsvButton: button "Download Loans (.csv)"; width: 360; height: 44; in: ExportColumn
- PrintButton: button "Print Loans table"; width: 360; height: 44; in: ExportColumn
- BackupButton: button "Download JSON backup"; width: 360; height: 44; colour: "#2f6fdd"; in: ExportColumn
- RestoreButton: button "Restore JSON backup"; width: 360; height: 44; in: ExportColumn
- ClearButton: button "Clear all records"; width: 360; height: 44; colour: "#a23b3b"; in: ExportColumn

## Screen starts
- SessionInput.text = sessionLabel
- Filter OutCards by "status" == "Out"
- Filter HistoryTable by "date" >= today()
- RefreshAll()

## Every 30 seconds
- RefreshAll()

## SessionInput.text changed
- sessionLabel = SessionInput.text

## GearButtons clicked
- LogLoan(category = GearButtons.text, detail = GearButtons.text)

## OtherButton clicked
### BorrowerInput.text == ""
- Toast "Enter a bench or borrower tag first (e.g. B4)."
### Else
- Prompt "other": message = "Which item is being loaned out?"

## Dialog "other" confirmed
### Dialog.value == ""
- LogLoan(category = "Other", detail = "Other")
### Else
- LogLoan(category = "Other", detail = "Other: {Dialog.value}")

## OutCards.item clicked
- idx = indexOf(loans, OutCards.clickedItem)
### idx >= 0
- loans[idx].backTime = time()
- loans[idx].mins = max(0, minutesBetween(loans[idx].outTime, time()))
- loans[idx].status = "Returned"
- loans[idx].colour = "#e5f4e6"
- Toast "{loans[idx].borrower} returned {loans[idx].item} at {time()}"
- RefreshAll()

## ReturnAllButton clicked
### outCount > 0
- Confirm "returnAll": message = "Mark all {outCount} loaned items as returned now?"
### Else
- Toast "No items are currently loaned out."

## Dialog "returnAll" confirmed
### For each row in loans
#### row.status == "Out"
- loans[index].backTime = time()
- loans[index].mins = max(0, minutesBetween(row.outTime, time()))
- loans[index].status = "Returned"
- loans[index].colour = "#e5f4e6"
### Always
- RefreshAll()
- Toast "All items marked returned."

## FaultButton clicked
### FaultInput.text == ""
- Toast "Enter a short fault or stock note first."
### Else
- Add row to faults: date = today(), item = "Lab gear", session = SessionInput.text, note = FaultInput.text, reportedAt = time()
- Toast "Fault logged at {time()}"
- FaultInput.text = ""
- RefreshAll()

## TodayButton clicked
- Filter HistoryTable by "date" >= today()
- Toast "Showing today."

## WeekButton clicked
- Filter HistoryTable by "date" >= daysAgo(weekday(today()) - 1)
- Toast "Showing this week."

## AllButton clicked
- Filter HistoryTable by "date" >= ""
- Toast "Showing all dates."

## BorrowerFilter.text changed
- Filter HistoryTable by "borrower" contains BorrowerFilter.text

## ItemFilter changed
### ItemFilter.value == "All items"
- Filter HistoryTable by "item" contains ""
### Else
- Filter HistoryTable by "item" contains ItemFilter.value

## ExcelButton clicked
- Export Excel "loans, faults"
- Toast "Excel workbook (.xlsx) download requested."

## CsvButton clicked
- Export CSV loans
- Toast "CSV download requested."

## PrintButton clicked
- Print loans

## BackupButton clicked
- Export backup
- Toast "JSON backup download requested."

## RestoreButton clicked
- Import backup

## Backup restored
- RefreshAll()
- Toast "Backup restored."

## ClearButton clicked
- Confirm "clearAll": message = "Clear all loan and fault records? Download a JSON backup first."

## Dialog "clearAll" confirmed
- Clear loans
- Clear faults
- RefreshAll()
- Toast "All records cleared."
`,
};
