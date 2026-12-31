- The home page shows sample ticket prices and a calculator.
- Families enter adult and child quantities, then press Calculate. It checks for non-negative whole numbers and shows their estimated cost.
- Prices are $10 per adult and $5 per child, supplied in the brief. The site does not accept payments or bookings.
- The layout and wording are proposed. Prompt: App Builder 2.88.0

```text
# Site School fundraiser
- style: Clean
- colours: Ocean
# Page Home
- title: School fundraiser
- Hero
  - Heading 1: Join our school fundraiser
  - Paragraph: Find the ticket prices and estimate what your family will spend.
- Text section
  - Heading 2: Ticket prices
  - Paragraph: Adult tickets are $10 each. Child tickets are $5 each.
- App ticket-calculator: Estimate your ticket cost
- Show more: Buying tickets
  - Paragraph: This calculator is for estimates only. It does not reserve or sell tickets.
- Footer
  - Paragraph: School fundraiser
```
```markdown
# App Ticket calculator
- event text: 3
- size: web
- theme: light
- fit: 16
- rearrange on phones: on
# Screen Calculator
- Panel: container; x: 20; y: 20; width: 760; height: 340; layout: "column"; gap: 12; padding: 16; scroll: yes
- TitleText: text "Estimate your ticket cost"; width: 700; height: 40; in: Panel
- AdultInput: text input; label: "Adult tickets ($10 each)"; takes: "number"; from: 0; width: 700; height: 60; in: Panel
- ChildInput: text input; label: "Child tickets ($5 each)"; takes: "number"; from: 0; width: 700; height: 60; in: Panel
- CalculateButton: button "Calculate"; width: 700; height: 48; in: Panel
- TotalText: text "Estimated total: $0.00"; width: 700; height: 42; in: Panel

// Calculate the total after checking that both quantities are whole and non-negative.
## CalculateButton clicked
### AdultInput.value < 0 or ChildInput.value < 0 or AdultInput.value != floor(AdultInput.value) or ChildInput.value != floor(ChildInput.value)
- TotalText.text = "Enter whole numbers of tickets, zero or more."
### Else
- TotalText.text = "Estimated total: {asMoney(AdultInput.value * 10 + ChildInput.value * 5)}"
```
Missing from App Builder: nothing.
