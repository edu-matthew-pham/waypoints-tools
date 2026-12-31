# App PDFs in an App

- event text: 3
- size: wide
- variable chosen = 0
- table jobs: number (number), page (number), job, who, done

  | number | page | job | who | done |
  |---|---|---|---|---|
  | 1 | 1 | Door catches on the floor | Ada | no |
  | 2 | 1 | Bath tap drips | Noor | no |

- table found: file, field, words
- table bills: file, number, date, total

# Function ShowJob(place)

- chosen = place
- JobInput.text = jobs[place].job
- WhoInput.text = jobs[place].who
- JobTitle.text = "Pin {jobs[place].number}"

# Screen Jobs on a plan

- MainMenu: menu; x: 0; y: 0; width: 1200; height: 52; every screen: yes
- Plan: embed; x: 24; y: 68; width: 736; height: 600; page: "pdf"; sends: "ready, onPage, number, pinned, chosen, field, words, file, found, boxed, allRead"; listens: "open, label, goto, done, readAll"
- PlanHeading: text "Jobs"; x: 784; y: 68; width: 392; height: 34
- PlanHelp: text "Tap the plan to drop a pin. Each pin is a job in the list."; x: 784; y: 104; width: 392; height: 48
- JobTable: table view; x: 784; y: 156; width: 392; height: 236; shows: jobs
- JobTitle: text "Pick a job, or drop a pin"; x: 784; y: 408; width: 392; height: 30
- JobInput: text input; label: "What needs doing?"; x: 784; y: 442; width: 392; height: 66
- WhoInput: text input; label: "Who's doing it?"; x: 784; y: 516; width: 392; height: 66
- SaveJobButton: button "Save the job"; x: 784; y: 600; width: 190; height: 48
- DoneButton: button "It's done"; x: 986; y: 600; width: 190; height: 48; colour: "#2a8a57"

## Plan sends param ready
- Send to Plan: param open = "plan"

## Plan sends param pinned
- Add row to jobs: number = Plan.number, page = Plan.onPage, job = "", who = "", done = "no"
- ShowJob(place = count(jobs) - 1)

## Plan sends param chosen
- ShowJob(place = Plan.chosen - 1)

## JobTable.item clicked
- ShowJob(place = JobTable.clickedIndex)
- Send to Plan: param goto = jobs[chosen].number

## SaveJobButton clicked
- jobs[chosen].job = JobInput.text
- jobs[chosen].who = WhoInput.text

## DoneButton clicked
- jobs[chosen].done = "yes"
- Send to Plan: param done = jobs[chosen].number

# Screen Details from invoices

- Invoice: embed; x: 24; y: 68; width: 560; height: 600; page: "pdf"; sends: "ready, onPage, number, pinned, chosen, field, words, file, found, boxed, allRead"; listens: "open, label, goto, done, readAll"
- StepOne: text "1. What are you about to draw a box around?"; x: 608; y: 72; width: 568; height: 30
- FieldInput: dropdown; x: 608; y: 106; width: 270; height: 44; options: "Number, Date, Total"
- StepTwo: text "2. Drag a box around it on the invoice."; x: 608; y: 166; width: 568; height: 30
- FoundText: text "Nothing boxed yet."; x: 608; y: 198; width: 568; height: 56; colour: "#2f6fdd"
- StepThree: text "3. Use the same boxes on all three invoices."; x: 608; y: 266; width: 568; height: 30
- ReadButton: button "Read all the invoices"; x: 608; y: 300; width: 270; height: 48
- BillTable: table view; x: 608; y: 366; width: 568; height: 220; shows: bills
- PickInvoice: dropdown; x: 608; y: 604; width: 270; height: 44; options: "BM-2041, BM-2057, BM-2063"
- PickHelp: text "Look at another invoice"; x: 894; y: 612; width: 280; height: 30

## Invoice sends param ready
- Send to Invoice: param open = "inv1"
- Send to Invoice: param label = "Number"

## FieldInput changed
- Send to Invoice: param label = FieldInput.value

## Invoice sends param boxed
- FoundText.text = "{Invoice.field}: {Invoice.words}"

## ReadButton clicked
- Clear bills
- Clear found
- Send to Invoice: param readAll = 1

## Invoice sends param found
- Add row to found: file = Invoice.file, field = Invoice.field, words = Invoice.words

## Invoice sends param allRead
### For each row in found
#### count(filter(bills, "file", row.file)) == 0
- Add row to bills: file = row.file, number = "", date = "", total = ""
#### row.field == "Number"
- bills[count(bills) - 1].number = row.words
#### row.field == "Date"
- bills[count(bills) - 1].date = row.words
#### row.field == "Total"
- bills[count(bills) - 1].total = row.words

## PickInvoice changed
### PickInvoice.value == "BM-2041"
- Send to Invoice: param open = "inv1"
### PickInvoice.value == "BM-2057"
- Send to Invoice: param open = "inv2"
### PickInvoice.value == "BM-2063"
- Send to Invoice: param open = "inv3"
