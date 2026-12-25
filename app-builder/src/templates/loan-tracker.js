export default {
  id: 'loan-tracker',
  title: 'Maker Lab & Gear Loan Tracker',
  tier: 'advanced',
  blurb: 'Check lab or club gear in and out with colour-coded overdue cards, date-range filters, fault log, multi-sheet Excel (.xlsx) export, and JSON backup/restore.',
  tags: ['Export', 'Tabs', 'Container', 'Cards', 'Dialogs'],
  text: `# App Gear Loan Tracker

- event text: 3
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
- table Loans: date, borrower, session, outTime, backTime, mins (number), item, status, colour, cardTitle, cardBody (remembered)
- table Faults: date, item, session, note, reportedAt (remembered)
- group GearBtns = [BtnBoard, BtnMeter, BtnSolder, BtnPhones, BtnCam]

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
- elapsed = max(0, minutesBetween(Loans[i].outTime, time()))
- Loans[i].mins = elapsed
- Loans[i].cardBody = "{Loans[i].item} · out {Loans[i].outTime} ({elapsed} min)"
### elapsed >= redMins
- Loans[i].colour = "#fde8e8"
### Else if elapsed >= amberMins
- Loans[i].colour = "#fff4df"
### Else
- Loans[i].colour = ItemColour(Loans[i].item)

# Function RefreshAll()
- outCount = 0
- returnedToday = 0
- loansToday = 0
- faultsToday = count(filter(Faults, "date", today()))
### For each row in Loans
#### row.date == today()
- loansToday += 1
##### row.status == "Out"
- outCount += 1
- TrackOut(i = index)
##### Else
- returnedToday += 1
### Always
- StatOut.text = "Currently loaned: {outCount}"
- StatRet.text = "Returned today: {returnedToday}"
- StatTot.text = "Loans today: {loansToday}"
- StatFault.text = "Faults logged: {faultsToday}"

# Function LogLoan(category, detail)
- borrower = upper(BorrowerInput.text)
### borrower == ""
- Toast "Enter a bench or borrower tag first (e.g. B4)."
- Return 0
### Always
- Add row to Loans: date = today(), borrower = borrower, session = SessionInput.text, outTime = time(), backTime = "—", mins = 0, item = detail, status = "Out", colour = ItemColour(category), cardTitle = "{borrower} · {category}", cardBody = "{detail} · out {time()} (0 min)"
- BorrowerInput.text = ""
- RefreshAll()
- Toast "{borrower} checked out {detail} at {time()}"

# Screen LabDesk
- HeaderRow: container; x: 24; y: 12; width: 1152; height: 40; layout: "row"; gap: 12; padding: 0; align: center; border: no
- Title: text "Maker Lab & Gear Loan Tracker"; width: 520; height: 34; colour: "#176149"; in: HeaderRow; fill: yes
- SessionLbl: text "Room:"; width: 64; height: 26; in: HeaderRow
- SessionInput: text input "STEM Lab"; width: 180; height: 38; in: HeaderRow
- StatBar: container; x: 24; y: 58; width: 1152; height: 34; layout: "row"; gap: 12; padding: 0; border: no
- StatOut: text "Currently loaned: 0"; width: 274; height: 34; colour: "#9a5710"; in: StatBar; fill: yes
- StatRet: text "Returned today: 0"; width: 274; height: 34; colour: "#176149"; in: StatBar; fill: yes
- StatTot: text "Loans today: 0"; width: 274; height: 34; in: StatBar; fill: yes
- StatFault: text "Faults logged: 0"; width: 274; height: 34; colour: "#a23b3b"; in: StatBar; fill: yes
- ViewTabs: tabs; x: 24; y: 98; width: 1152; height: 604; tabs: "Board, History, Faults & Export"; value: "Board"; layout: "column"; gap: 10; padding: 14
- BoardRow: container; width: 1124; height: 530; layout: "row"; gap: 20; padding: 0; border: no; in: ViewTabs; tab: "Board"; fill: yes
- CheckOutCol: container; width: 344; height: 530; layout: "column"; gap: 10; padding: 0; border: no; in: BoardRow
- LoanHead: text "Check out gear (bench or tag, e.g. B4)"; width: 344; height: 26; in: CheckOutCol
- BorrowerInput: text input ""; width: 344; height: 42; in: CheckOutCol
- GearRow1: container; width: 344; height: 48; layout: "row"; gap: 10; padding: 0; border: no; in: CheckOutCol
- BtnBoard: button "Micro:bit"; width: 164; height: 48; colour: "#174c91"; in: GearRow1; fill: yes
- BtnMeter: button "Multimeter"; width: 164; height: 48; colour: "#6535a0"; in: GearRow1; fill: yes
- GearRow2: container; width: 344; height: 48; layout: "row"; gap: 10; padding: 0; border: no; in: CheckOutCol
- BtnSolder: button "Soldering Kit"; width: 164; height: 48; colour: "#12676a"; in: GearRow2; fill: yes
- BtnPhones: button "Headphones"; width: 164; height: 48; colour: "#914b0b"; in: GearRow2; fill: yes
- GearRow3: container; width: 344; height: 48; layout: "row"; gap: 10; padding: 0; border: no; in: CheckOutCol
- BtnCam: button "Camera"; width: 164; height: 48; colour: "#216534"; in: GearRow3; fill: yes
- BtnOther: button "Other…"; width: 164; height: 48; colour: "#475569"; in: GearRow3; fill: yes
- FaultHead: text "Log a fault or low stock item"; width: 344; height: 26; in: CheckOutCol
- FaultRow: container; width: 344; height: 42; layout: "row"; gap: 10; padding: 0; border: no; in: CheckOutCol
- FaultInput: text input ""; width: 190; height: 42; in: FaultRow; fill: yes
- FaultBtn: button "Log fault"; width: 130; height: 42; colour: "#176149"; in: FaultRow
- OutCol: container; width: 760; height: 530; layout: "column"; gap: 10; padding: 0; border: no; in: BoardRow; fill: yes
- OutBar: container; width: 760; height: 38; layout: "row"; gap: 12; padding: 0; align: center; border: no; in: OutCol
- OutHead: text "Currently loaned out — tap a card when returned"; width: 520; height: 28; in: OutBar; fill: yes
- ReturnAllBtn: button "Return all"; width: 140; height: 38; in: OutBar
- OutCards: cards; width: 760; height: 480; shows: Loans; titleField: cardTitle; bodyField: cardBody; colourField: colour; cols: 2; in: OutCol; fill: yes
- FilterBar: container; width: 1124; height: 38; layout: "row"; gap: 10; padding: 0; border: no; in: ViewTabs; tab: "History"
- RangeToday: button "Today"; width: 100; height: 38; in: FilterBar
- RangeWeek: button "This week"; width: 110; height: 38; in: FilterBar
- RangeAll: button "All"; width: 84; height: 38; in: FilterBar
- FilterBorrower: text input ""; width: 220; height: 38; in: FilterBar; fill: yes
- FilterItem: dropdown; width: 200; height: 38; options: "All items, Micro:bit, Multimeter, Soldering Kit, Headphones, Camera, Other"; value: "All items"; in: FilterBar
- HistoryTable: table; width: 1124; height: 480; shows: Loans; columns: "date, borrower, session, outTime, backTime, mins, item, status"; colourField: colour; in: ViewTabs; tab: "History"; fill: yes
- ExportRow: container; width: 1124; height: 530; layout: "row"; gap: 20; padding: 0; border: no; in: ViewTabs; tab: "Faults & Export"; fill: yes
- FaultCol: container; width: 740; height: 530; layout: "column"; gap: 10; padding: 0; border: no; in: ExportRow; fill: yes
- FaultListHead: text "Faults & maintenance log"; width: 320; height: 28; in: FaultCol
- FaultTable: table; width: 740; height: 490; shows: Faults; in: FaultCol; fill: yes
- ExportCol: container; width: 360; height: 530; layout: "column"; gap: 10; padding: 0; border: no; in: ExportRow
- ExportHead: text "Export, print & backup"; width: 360; height: 28; in: ExportCol
- BtnXlsx: button "Download Excel (.xlsx)"; width: 360; height: 46; colour: "#176149"; in: ExportCol
- BtnCsv: button "Download Loans (.csv)"; width: 360; height: 44; in: ExportCol
- BtnPrint: button "Print Loans table"; width: 360; height: 44; in: ExportCol
- BtnBackup: button "Download JSON backup"; width: 360; height: 44; colour: "#2f6fdd"; in: ExportCol
- BtnRestore: button "Restore JSON backup"; width: 360; height: 44; in: ExportCol
- BtnClear: button "Clear all records"; width: 360; height: 44; colour: "#a23b3b"; in: ExportCol

## Screen starts
- SessionInput.text = sessionLabel
- Filter OutCards by "status" == "Out"
- Filter HistoryTable by "date" >= today()
- RefreshAll()

## Every 30 seconds
- RefreshAll()

## SessionInput.text changed
- sessionLabel = SessionInput.text

## GearBtns clicked
- LogLoan(category = GearBtns.text, detail = GearBtns.text)

## BtnOther clicked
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
- idx = indexOf(Loans, OutCards.clickedItem)
### idx >= 0
- Loans[idx].backTime = time()
- Loans[idx].mins = max(0, minutesBetween(Loans[idx].outTime, time()))
- Loans[idx].status = "Returned"
- Loans[idx].colour = "#e5f4e6"
- Toast "{Loans[idx].borrower} returned {Loans[idx].item} at {time()}"
- RefreshAll()

## ReturnAllBtn clicked
### outCount > 0
- Confirm "returnAll": message = "Mark all {outCount} loaned items as returned now?"
### Else
- Toast "No items are currently loaned out."

## Dialog "returnAll" confirmed
### For each row in Loans
#### row.status == "Out"
- Loans[index].backTime = time()
- Loans[index].mins = max(0, minutesBetween(row.outTime, time()))
- Loans[index].status = "Returned"
- Loans[index].colour = "#e5f4e6"
### Always
- RefreshAll()
- Toast "All items marked returned."

## FaultBtn clicked
### FaultInput.text == ""
- Toast "Enter a short fault or stock note first."
### Else
- Add row to Faults: date = today(), item = "Lab gear", session = SessionInput.text, note = FaultInput.text, reportedAt = time()
- Toast "Fault logged at {time()}"
- FaultInput.text = ""
- RefreshAll()

## RangeToday clicked
- Filter HistoryTable by "date" >= today()
- Toast "Showing today."

## RangeWeek clicked
- Filter HistoryTable by "date" >= daysAgo(weekday(today()) - 1)
- Toast "Showing this week."

## RangeAll clicked
- Filter HistoryTable by "date" >= ""
- Toast "Showing all dates."

## FilterBorrower.text changed
- Filter HistoryTable by "borrower" contains FilterBorrower.text

## FilterItem changed
### FilterItem.value == "All items"
- Filter HistoryTable by "item" contains ""
### Else
- Filter HistoryTable by "item" contains FilterItem.value

## BtnXlsx clicked
- Export Excel "Loans, Faults"
- Toast "Excel workbook (.xlsx) download requested."

## BtnCsv clicked
- Export CSV Loans
- Toast "CSV download requested."

## BtnPrint clicked
- Print Loans

## BtnBackup clicked
- Export backup
- Toast "JSON backup download requested."

## BtnRestore clicked
- Import backup

## Backup restored
- RefreshAll()
- Toast "Backup restored."

## BtnClear clicked
- Confirm "clearAll": message = "Clear all loan and fault records? Download a JSON backup first."

## Dialog "clearAll" confirmed
- Clear Loans
- Clear Faults
- RefreshAll()
- Toast "All records cleared."
`,
};
