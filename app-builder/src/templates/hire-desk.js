// A hire desk: tools to hire out, each with a QR code to print and a page on how to use it, and a calendar of who has what.
// Shows Calendar, Formatted text, QR code and Scanner. The tools, people and codes are made up.
export default {
  id: 'hire-desk',
  title: 'Hire Desk',
  tier: 'work',
  blurb: 'Scan a tool to see how to use it and when it’s free, then book it out. A calendar shows who has what.',
  tags: ['Calendar', 'QR codes', 'Formatted text', 'Phone'],
  text: `# App Hire Desk

- event text: 3
- size: phone
- extension codes
- variable chosen = 0
- variable bookDay = ""
- variable bookTool = ""
- variable clash = ""
- variable started = false (remembered)
- table tools: name, code, price (number), guide

  | name | code | price | guide |
  |---|---|---|---|
  | Pressure washer | TOOL-001 | 45 | ## Before you start\\n1. Connect the hose and turn the tap **fully on**.\\n2. Squeeze the trigger until water runs with no air in it.\\n3. Then switch on.\\n\\n## Stay safe\\n- Wear the goggles in the box.\\n- *Never* point it at people, pets or power points. |
  | Post hole digger | TOOL-002 | 60 | ## Before you start\\n- Call **Before You Dig** to find pipes and cables.\\n- Check the oil and fuel.\\n\\n## Stay safe\\nIt takes **two people**. Let go of the trigger if it catches. |
  | Trestle tables (6) | TOOL-003 | 30 | ## What’s in the set\\n- [ ] 6 tables\\n- [ ] 6 locking pins\\n- [ ] 1 trolley\\n\\nWipe them down before they come back. |
  | Marquee 3 x 6 m | TOOL-004 | 120 | ## Putting it up\\n1. Lay out the frame on the grass.\\n2. Fit the roof **before** you lift it.\\n3. Raise two legs at a time.\\n\\n> Take it down if the wind goes over 30 km/h. |

- table bookings: tool, customer, start, end (remembered)

---

# Function ShowTool(place)

- chosen = place
- Go to Tool

---

# Screen Calendar

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; screens: "Calendar, Scan, Tools, Help"; every screen: yes
- HireCalendar: calendar; x: 10; y: 58; width: 370; height: 500; shows: bookings; dateField: "start"; endField: "end"; titleField: "customer"; colourField: "tool"; rowField: "tool"
- HireText: text "Tap a day to book from it. In Week there's a row for each tool."; x: 16; y: 568; width: 358; height: 48
- ReturnButton: button "It's back"; x: 16; y: 622; width: 358; height: 44; hidden: yes

## Screen starts
### started == false
- started = true
- Add row to bookings: tool = "Marquee 3 x 6 m", customer = "Riverside Fete", start = daysAgo(-2), end = daysAgo(-4)
- Add row to bookings: tool = "Trestle tables (6)", customer = "Riverside Fete", start = daysAgo(-2), end = daysAgo(-4)
- Add row to bookings: tool = "Pressure washer", customer = "Noor", start = today(), end = today()
- Add row to bookings: tool = "Post hole digger", customer = "Ada", start = daysAgo(-7), end = daysAgo(-8)

## HireCalendar.item clicked
- chosen = indexOf(bookings, HireCalendar.clickedItem)
- HireText.text = "{HireCalendar.clickedItem.customer} has the {HireCalendar.clickedItem.tool}, {HireCalendar.clickedItem.start} to {HireCalendar.clickedItem.end}"
- Show ReturnButton

## HireCalendar.day clicked
- bookDay = HireCalendar.clickedDate
- bookTool = HireCalendar.clickedRow
- Go to Book

## ReturnButton clicked
- Remove bookings[chosen]
- Hide ReturnButton
- HireText.text = "Back on the shelf."

---

# Screen Scan

- ToolScanner: scanner; x: 16; y: 64; width: 358; height: 420
- ScanText: text "Scan the code on a tool."; x: 16; y: 500; width: 358; height: 60

## ToolScanner scanned
- ScanText.text = "No tool has the code {ToolScanner.code}."
### For each row in tools where row.code == ToolScanner.code
- ShowTool(place = index)

---

# Screen Tools

- ToolCards: cards; x: 10; y: 58; width: 370; height: 600; shows: tools; layout: "stack"
- CardCode: QR code "{row.code}"; x: 10; y: 10; width: 96; height: 96; in: ToolCards
- CardName: text "{row.name}"; x: 118; y: 14; width: 216; height: 30; in: ToolCards
- CardPrice: text "\${row.price} a day"; x: 118; y: 46; width: 216; height: 26; in: ToolCards

## ToolCards.item clicked
- ShowTool(place = ToolCards.clickedIndex)

---

# Screen Tool

- ToolName: text ""; x: 16; y: 60; width: 220; height: 60
- ToolPrice: text ""; x: 16; y: 126; width: 220; height: 28
- ToolCode: QR code; x: 254; y: 60; width: 120; height: 120
- ToolGuide: formatted text; x: 16; y: 192; width: 358; height: 400
- BookButton: button "Book it out"; x: 16; y: 606; width: 358; height: 48

## Screen starts
- ToolName.text = tools[chosen].name
- ToolPrice.text = "\${tools[chosen].price} a day"
- ToolCode.text = tools[chosen].code
- ToolGuide.text = tools[chosen].guide

## BookButton clicked
- bookDay = ""
- bookTool = tools[chosen].name
- Go to Book

---

# Screen Book

- ToolInput: dropdown; x: 16; y: 64; width: 358; height: 44; shows: tools; field: "name"
- CustomerInput: text input; label: "Who is it for?"; x: 16; y: 120; width: 358; height: 66
  - behaviour MustBeFilledIn
- FromInput: text input; label: "From"; takes: "date"; x: 16; y: 200; width: 172; height: 66
  - behaviour MustBeFilledIn
- ToInput: text input; label: "Back on"; takes: "date"; x: 202; y: 200; width: 172; height: 66
  - behaviour MustBeFilledIn
- SaveButton: button "Book it"; x: 16; y: 286; width: 358; height: 48
  - behaviour ChecksForm; within: screen
- BookText: text ""; x: 16; y: 346; width: 358; height: 70

## Screen starts
- FromInput.text = bookDay
- ToInput.text = bookDay
### bookTool != ""
- ToolInput.value = bookTool

## SaveButton clicked
### SaveButton.ChecksForm.passed == true
- clash = ""
#### For each row in bookings where row.tool == ToolInput.value
##### row.start <= ToInput.text and row.end >= FromInput.text
- clash = row.customer
#### ToInput.text < FromInput.text
- BookText.text = "It can't come back before it goes out."
#### Else if clash != ""
- BookText.text = "{clash} has it on some of those days."
#### Else
- Add row to bookings: tool = ToolInput.value, customer = CustomerInput.text, start = FromInput.text, end = ToInput.text
- Go to Calendar

---

# Screen Help

- HelpText: formatted text; x: 10; y: 58; width: 370; height: 600

  ~~~
  # How the desk works
  Every tool has a **QR code**. Print them from [Tools](Tools) and tape one to each tool.

  ## Hiring one out
  1. Go to [Scan](Scan) and hold the phone over the code.
  2. Check how to use it with the customer.
  3. Press **Book it out**.

  ## When it comes back
  Find it on the [Calendar](Calendar), tap it, then press **It's back**.

  | If | Then |
  |---|---|
  | The code won't scan | Type it in |
  | It's late | Ring the customer |

  > Everything here is made up. Change the tools to your own.
  ~~~
`,
};
