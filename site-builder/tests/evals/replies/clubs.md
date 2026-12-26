- **What a visitor sees first:** a big heading, "Find a lunchtime club you'll enjoy", with a short line and two buttons, "Show beginner clubs" and "Show the menu". Students came to find a club fast, so the choices sit at the top.
- **One page is enough:** a short intro, four club cards, a table of when and where they meet, and a footer. The menu button opens a short list of links to the clubs and the meeting times, and the beginner button outlines and bolds the clubs for beginners, so it doesn't rely on colour alone.
- **Everything I made up, to check:** the four clubs (Chess club, Art studio, Judo, Robotics); which ones are for beginners (Chess and Judo); all the days and times (12:30 to 1:00 pm); the places (Room 4, the art room, the gym, Room 9); the library desk as the place to ask questions; and the claim that most clubs meet at lunch on weekdays. There are no prices, phone numbers or email addresses.
- **Berry colours, Clean style:** I chose these because you asked for them; no custom colours or shapes are set.

```text
# Site Lunchtime Clubs
- event text: 3
- style: Clean
- colours: Berry
- css:
  .highlight {
    outline: 3px solid;
    font-weight: bold;
  }

# Page Lunchtime clubs
- title: Lunchtime clubs
- Hero
  - Heading 1: Find a lunchtime club you'll enjoy
  - Paragraph: Pick a club, try something new and meet people who share your interests. Most clubs meet at lunch on weekdays.
  - Button to #clubs: See all clubs
  - Action button, id beginner-button: Show beginner clubs
  - Action button, id menu-button: Show the menu
- Text section, id menu
  - Link to #clubs: All clubs
  - Link to #when: When and where
- Heading 2, id clubs: Our clubs
- Card row
  - Card
    @classes: beginner
    - Heading 3: Chess club
    - Paragraph: Learn the moves or sharpen your game. No experience needed.
    - List
      - Mondays and Thursdays, 12:30 to 1:00 pm
      - Room 4
  - Card
    - Heading 3: Art studio
    - Paragraph: Paint, draw or try a new craft with other students.
    - List
      - Tuesdays, 12:30 to 1:00 pm
      - Art room
  - Card
    @classes: beginner
    - Heading 3: Judo
    - Paragraph: Learn falls, throws and balance on the mat. Wear comfortable clothes.
    - List
      - Wednesdays, 12:30 to 1:00 pm
      - Gym
  - Card
    - Heading 3: Robotics
    - Paragraph: Build and program small robots in teams. Some building or coding experience helps.
    - List
      - Fridays, 12:30 to 1:00 pm
      - Room 9
- Heading 2, id when: When and where
- Table
  | Day | Club | Place |
  | Monday | Chess club | Room 4 |
  | Tuesday | Art studio | Art room |
  | Wednesday | Judo | Gym |
  | Thursday | Chess club | Room 4 |
  | Friday | Robotics | Room 9 |
- Footer
  - Paragraph: New students are welcome at any club. Ask at the library desk if you have a question.

## beginner-button clicked
- Toggle class highlight on class beginner

## menu-button clicked
- Toggle menu
```

The built-in pictures are simple drawings and none of them shows these clubs, so I haven't used any. Real photos would help more: a photo of the chess set in Room 4 for the Chess club card, the art room or some student work for Art studio, the judo mat in the gym for Judo, and a table of robots for Robotics. A photo of the library desk would also suit the footer.
