# App Buttons and data test

- event text: 3
- size: phone
- extension export
- extension webdata
- extension sensors
- mic: on
- table lines: what, quantity (number), cost (number)

  | what | quantity | cost |
  |---|---|---|
  | Labour | 2 | 160 |
  | Cable | 10 | 35 |

- table weather: date, low (number), high (number), sky
- table places: name, region, country
- table quakes: place, size (number), date
- table holidays: date, name, where
- table money: currency, rate (number), date
- table wildlife: name, kind, date

# Screen Buttons

- MainMenu: menu; x: 0; y: 0; width: 390; height: 48; every screen: yes
- EmailButton: button "Email"; x: 20; y: 70; width: 350; height: 50
- CallButton: button "Call"; x: 20; y: 135; width: 350; height: 50
- TextButton: button "Text message"; x: 20; y: 200; width: 350; height: 50
- PrintButton: button "Print the invoice"; x: 20; y: 265; width: 350; height: 50
- LinesTable: table; x: 20; y: 335; width: 350; height: 160; shows: lines

## EmailButton clicked
- Open email to "sam@example.com": subject = "Quote & price", message = "Hi Sam,\nIt is ready."

## CallButton clicked
- Open call to "0491 570 156"

## TextButton clicked
- Open text to "0491 570 156": message = "On my way & nearly there"

## PrintButton clicked
- Print LinesTable: title = "Tax invoice 7", from = "Test Electrical\nABN 00 000 000 000", to = "Sam Example\n1 Example Street", date = asDate("2027-01-05"), logo = Pictures.star, money = "cost", totals = "GST: {asMoney(19.5)}\nTotal: {asMoney(214.5)}", note = "Please pay within 14 days"

---

# Screen Data

- WeatherButton: button "Weather"; x: 20; y: 60; width: 170; height: 44
- PlacesButton: button "Places"; x: 200; y: 60; width: 170; height: 44
- QuakesButton: button "Earthquakes"; x: 20; y: 114; width: 170; height: 44
- HolidaysButton: button "Holidays"; x: 200; y: 114; width: 170; height: 44
- MoneyButton: button "Money"; x: 20; y: 168; width: 170; height: 44
- WildlifeButton: button "Wildlife"; x: 200; y: 168; width: 170; height: 44
- WeatherText: text "Weather: {if(count(weather) == 0, "not yet", "{count(weather)} rows, {weather[0].date} {weather[0].high} {weather[0].sky}")}"; x: 20; y: 230; width: 350; height: 50
- PlacesText: text "Places: {if(count(places) == 0, "not yet", "{count(places)} rows, {places[0].name}, {places[0].region}")}"; x: 20; y: 285; width: 350; height: 50
- QuakesText: text "Earthquakes: {if(count(quakes) == 0, "not yet", "{count(quakes)} rows, {quakes[0].size} {quakes[0].place}")}"; x: 20; y: 340; width: 350; height: 50
- HolidaysText: text "Holidays: {if(count(holidays) == 0, "not yet", "{count(holidays)} rows, {holidays[0].date} {holidays[0].name}")}"; x: 20; y: 395; width: 350; height: 50
- MoneyText: text "Money: {if(count(money) == 0, "not yet", "{count(money)} rows, {money[0].currency} {money[0].rate}")}"; x: 20; y: 450; width: 350; height: 50
- WildlifeText: text "Wildlife: {if(count(wildlife) == 0, "not yet", "{count(wildlife)} rows, {wildlife[0].name}")}"; x: 20; y: 505; width: 350; height: 50

## WeatherButton clicked
- Import data to weather: from = "weather", place = "Ballarat", days = 5

## PlacesButton clicked
- Import data to places: from = "places", place = "Ballarat"

## QuakesButton clicked
- Import data to quakes: from = "earthquakes", days = 7

## HolidaysButton clicked
- Import data to holidays: from = "holidays", country = "AU", year = 2027

## MoneyButton clicked
- Import data to money: from = "money", currency = "AUD"

## WildlifeButton clicked
- Import data to wildlife: from = "wildlife", place = "Ballarat"

---

# Screen Sensors

- PhoneMotion: phone sensors; x: 16; y: 60; width: 358; height: 200
- TiltText: text ""; x: 16; y: 280; width: 358; height: 40
- CompassText: text ""; x: 16; y: 330; width: 358; height: 40
- SoundText: text ""; x: 16; y: 380; width: 358; height: 40
- ShakeText: text "Not shaken yet"; x: 16; y: 430; width: 358; height: 40

## Every tick
- TiltText.text = "Tilt: {round(PhoneMotion.tiltX)} left to right, {round(PhoneMotion.tiltY)} front to back"
- CompassText.text = "Compass: {round(PhoneMotion.heading)}"
- SoundText.text = "Sound: {round(PhoneMotion.sound)}"

## PhoneMotion shaken
- ShakeText.text = "Shaken at {time()}"
