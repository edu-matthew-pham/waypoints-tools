# App Records test

- event text: 3
- size: web
- rearrange on phones: on
- undo after removing: on
- table people: name, suburb

  | name | suburb |
  |---|---|
  | Mary Chen | Glebe |
  | José Alvarez | Newtown |
  | Rosemary Hall | Balmain |
  | Sam Reid | Ryde |
  | Noor Aziz | Glebe |
  | Tam Nguyen | Ryde |

- table hires: tool, kind, person (links to people), days (number), price (number), cost (computed), due (remembered)
  - computed cost = days * price

  | tool | kind | person | days | price | due |
  |---|---|---|---|---|---|
  | Saw | Power | Mary Chen | 2 | 10 | 2027-02-01 |
  | Drill | Power | Sam Reid | 1 | 15 | 2027-02-03 |
  | Ladder | Access | Noor Aziz | 3 | 20 | 2027-02-05 |
  | Trestle | Access | Tam Nguyen | 4 | 5 | 2027-02-08 |

# Screen Table

- MainMenu: menu; x: 0; y: 0; width: 800; height: 48; every screen: yes
- NewButton: button "New hire"; x: 24; y: 60; width: 160; height: 46
  - behaviour OpensForm; screen: HirePanel
- TotalText: text "Total: {asMoney(sum(hires, "cost"))}"; x: 210; y: 70; width: 300; height: 30
- HireTable: table; x: 24; y: 120; width: 740; height: 320; shows: hires; columns: "tool, person, days, cost"; sorts: yes; search: yes; edits: "days"
  - behaviour OpensForm; screen: HirePanel
- HirePanel: container "Hire"; width: 340; popup: yes
- ToolBox: text input; label: "Tool"; height: 66; in: HirePanel; savesTo: "hires.tool"
  - behaviour MustBeFilledIn
- PersonPicker: dropdown; label: "Person"; height: 66; in: HirePanel; shows: people; field: "name"; search: yes; also: "suburb"; savesTo: "hires.person"
- DueBox: text input; label: "Due back"; takes: "date"; height: 66; in: HirePanel; savesTo: "hires.due"
- SaveButton: button "Save"; height: 46; in: HirePanel
  - behaviour ChecksForm
  - behaviour SavesForm; table: hires
- RemoveButton: button "Remove"; height: 46; in: HirePanel
  - behaviour RemovesRow; table: hires

---

# Screen Order

- OrderText: text "Drag a grip to change the order. First: {hires[0].tool}"; x: 24; y: 60; width: 700; height: 30
- OrderCards: cards; x: 24; y: 100; width: 400; height: 340; shows: hires; titleField: "tool"; bodyField: "person"; layout: "stack"
  - behaviour Reorders

---

# Screen Filters

- KindButtons: tick list; x: 24; y: 60; width: 340; height: 70; label: "Kind"; look: buttons; filters: "FilterCards.kind"
- PersonFilter: dropdown; x: 400; y: 60; width: 300; height: 66; label: "Person"; filters: "FilterCards.person"
- FilterCards: cards; x: 24; y: 150; width: 700; height: 300; lists: hires where row.days < 4; titleField: "tool"; bodyField: "person"; layout: "stack"; search: yes
