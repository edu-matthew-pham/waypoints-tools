export default {
  id: 'loan-tracker',
  title: 'Maker Lab & Gear Loan Tracker',
  tier: 'advanced',
  blurb: 'Check lab or club gear in and out with colour-coded overdue cards, date-range filters, fault log, multi-sheet Excel (.xlsx) export, and JSON backup/restore.',
  tags: ['Export', 'Tables', 'Cards', 'Dialogs', 'Remember'],
  text: `# App Gear Loan Tracker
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
- group BoardGroup = [LoanHead, BorrowerInput, BtnBoard, BtnMeter, BtnSolder, BtnPhones, BtnCam, BtnOther, FaultHead, FaultInput, FaultBtn, OutHead, ReturnAllBtn, OutCards]
- group HistoryGroup = [RangeToday, RangeWeek, RangeAll, FilterBorrower, FilterItem, HistoryTable]
- group ExportGroup = [FaultListHead, FaultTable, ExportHead, BtnXlsx, BtnCsv, BtnPrint, BtnBackup, BtnRestore, BtnClear]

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
- elapsed = max(0, minutesBetween(row.outTime, time()))
- Loans[index].mins = elapsed
- Loans[index].cardBody = "{row.item} · out {row.outTime} ({elapsed} min)"
###### elapsed >= redMins
- Loans[index].colour = "#fde8e8"
###### Else if elapsed >= amberMins
- Loans[index].colour = "#fff4df"
###### Else
- Loans[index].colour = ItemColour(row.item)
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

# Function ShowView(tabName)
- Hide BoardGroup
- Hide HistoryGroup
- Hide ExportGroup
### tabName == "Board"
- Show BoardGroup
### Else if tabName == "History"
- Show HistoryGroup
### Else
- Show ExportGroup

# Screen LabDesk
- Title: text "Maker Lab & Gear Loan Tracker"; x: 24; y: 14; width: 480; height: 34; colour: "#176149"
- SessionLbl: text "Room:"; x: 540; y: 20; width: 64; height: 26
- SessionInput: text input "STEM Lab"; x: 608; y: 12; width: 160; height: 38
- ViewTabs: tabs "Board, History, Faults & Export"; x: 786; y: 12; width: 390; height: 40; value: "Board"
- StatOut: text "Currently loaned: 0"; x: 24; y: 62; width: 274; height: 34; colour: "#9a5710"
- StatRet: text "Returned today: 0"; x: 314; y: 62; width: 274; height: 34; colour: "#176149"
- StatTot: text "Loans today: 0"; x: 604; y: 62; width: 274; height: 34
- StatFault: text "Faults logged: 0"; x: 894; y: 62; width: 282; height: 34; colour: "#a23b3b"
- LoanHead: text "Check out gear (bench or tag, e.g. B4)"; x: 24; y: 112; width: 340; height: 28
- BorrowerInput: text input ""; x: 24; y: 144; width: 340; height: 42
- BtnBoard: button "Micro:bit"; x: 24; y: 198; width: 164; height: 48; colour: "#174c91"
- BtnMeter: button "Multimeter"; x: 200; y: 198; width: 164; height: 48; colour: "#6535a0"
- BtnSolder: button "Soldering Kit"; x: 24; y: 256; width: 164; height: 48; colour: "#12676a"
- BtnPhones: button "Headphones"; x: 200; y: 256; width: 164; height: 48; colour: "#914b0b"
- BtnCam: button "Camera"; x: 24; y: 314; width: 164; height: 48; colour: "#216534"
- BtnOther: button "Other…"; x: 200; y: 314; width: 164; height: 48; colour: "#475569"
- FaultHead: text "Log a fault or low stock item"; x: 24; y: 390; width: 340; height: 28
- FaultInput: text input ""; x: 24; y: 422; width: 190; height: 42
- FaultBtn: button "Log fault"; x: 224; y: 422; width: 140; height: 42; colour: "#176149"
- OutHead: text "Currently loaned out — tap a card when returned"; x: 392; y: 112; width: 520; height: 28
- ReturnAllBtn: button "Return all"; x: 1036; y: 106; width: 140; height: 38
- OutCards: cards; x: 392; y: 152; width: 784; height: 540; shows: Loans; titleField: cardTitle; bodyField: cardBody; colourField: colour; cols: 2
- RangeToday: button "Today"; x: 24; y: 112; width: 100; height: 38; hidden: yes
- RangeWeek: button "This week"; x: 132; y: 112; width: 110; height: 38; hidden: yes
- RangeAll: button "All"; x: 250; y: 112; width: 84; height: 38; hidden: yes
- FilterBorrower: text input ""; x: 350; y: 112; width: 150; height: 38; hidden: yes
- FilterItem: dropdown; x: 512; y: 112; width: 180; height: 38; options: "All items, Micro:bit, Multimeter, Soldering Kit, Headphones, Camera, Other"; value: "All items"; hidden: yes
- HistoryTable: table; x: 24; y: 162; width: 1152; height: 530; shows: Loans; columns: "date, borrower, session, outTime, backTime, mins, item, status"; colourField: colour; hidden: yes
- FaultListHead: text "Faults & maintenance log"; x: 24; y: 112; width: 320; height: 28; hidden: yes
- FaultTable: table; x: 24; y: 148; width: 740; height: 544; shows: Faults; hidden: yes
- ExportHead: text "Export, print & backup"; x: 792; y: 112; width: 384; height: 28; hidden: yes
- BtnXlsx: button "Download Excel (.xlsx)"; x: 792; y: 152; width: 384; height: 46; colour: "#176149"; hidden: yes
- BtnCsv: button "Download Loans (.csv)"; x: 792; y: 208; width: 384; height: 44; hidden: yes
- BtnPrint: button "Print Loans table"; x: 792; y: 262; width: 384; height: 44; hidden: yes
- BtnBackup: button "Download JSON backup"; x: 792; y: 332; width: 384; height: 44; colour: "#2f6fdd"; hidden: yes
- BtnRestore: button "Restore JSON backup"; x: 792; y: 386; width: 384; height: 44; hidden: yes
- BtnClear: button "Clear all records"; x: 792; y: 462; width: 384; height: 44; colour: "#a23b3b"; hidden: yes

## Screen starts
- SessionInput.text = sessionLabel
- Filter OutCards: "status" == "Out"
- Filter HistoryTable: "date" >= today()
- ShowView(tabName = "Board")
- RefreshAll()

## Every 30 seconds
- RefreshAll()

## SessionInput.text changes
- sessionLabel = SessionInput.text

## ViewTabs tab changed
- ShowView(tabName = ViewTabs.value)

## BtnBoard clicked
- LogLoan(category = "Micro:bit", detail = "Micro:bit")

## BtnMeter clicked
- LogLoan(category = "Multimeter", detail = "Multimeter")

## BtnSolder clicked
- LogLoan(category = "Soldering Kit", detail = "Soldering Kit")

## BtnPhones clicked
- LogLoan(category = "Headphones", detail = "Headphones")

## BtnCam clicked
- LogLoan(category = "Camera", detail = "Camera")

## BtnOther clicked
### BorrowerInput.text == ""
- Toast "Enter a bench or borrower tag first (e.g. B4)."
### Else
- Prompt "other": "Which item is being loaned out?"

## Confirmed "other"
### Dialog.value == ""
- LogLoan(category = "Other", detail = "Other")
### Else
- LogLoan(category = "Other", detail = "Other: {Dialog.value}")

## OutCards item clicked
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
- Confirm "returnAll": "Mark all {outCount} loaned items as returned now?"
### Else
- Toast "No items are currently loaned out."

## Confirmed "returnAll"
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
- Filter HistoryTable: "date" >= today()
- Toast "Showing today."

## RangeWeek clicked
- Filter HistoryTable: "date" >= daysAgo(weekday(today()) - 1)
- Toast "Showing this week."

## RangeAll clicked
- Filter HistoryTable: "date" >= ""
- Toast "Showing all dates."

## FilterBorrower.text changes
- Filter HistoryTable: "borrower" contains FilterBorrower.text

## FilterItem changed
### FilterItem.value == "All items"
- Filter HistoryTable: "item" contains ""
### Else
- Filter HistoryTable: "item" contains FilterItem.value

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
- Confirm "clearAll": "Clear all loan and fault records? Download a JSON backup first."

## Confirmed "clearAll"
- Clear Loans
- Clear Faults
- RefreshAll()
- Toast "All records cleared."
`,
};
