## TAMAGOTCHI-P1-EDITOR

### a sprite editor for the [ArduinoGotchi][arduino-gotchi] project

### using [tamagotchi-disassembled][tamagotchi-disassembled] for identifying sprite locations in the ROM

---

## Software

### Intro
- motivation
- what projects I referenced
- what the app acomplishes

### Setup
- cloning repo
- run install script -or- manually install dependencies
- optional: register for wowki to test arduino sketches virtually
- sourcing a rom.bin file for tamagotchi-p1

### Running the app
- how to run start command to launch client and server -or- manually start the server and client separately
- sprites are typically one half of an entire sprite currrently top and bottom frames must be manually matched
- edited sprites can be saved to the sprites.json
- *currently in order to reflect the sprite changes into the game file, the inject-sprites.js script must be ran from the comand line*

### using an arduino nano vs uno
- loading programmer sketch
- wiring programmer to arduino
- optiboot

---

## Hardware

### Components
- 1 arduino nano w/ optiboot
- 3 push-buttons <https://www.amazon.com/dp/B01E38OS7K?ref=ppx_yo2ov_dt_b_fed_asin_title>
- 1 white oled display <https://www.amazon.com/dp/B09T6SJBV5/ref=dp_iou_view_item?ie=UTF8&th=1>
- 2 CR2032 3V lithium batteries <https://www.amazon.com/dp/B071D4DKTZ?ref=ppx_yo2ov_dt_b_fed_asin_title&th=1>
- 1 piezo buzzer <https://www.amazon.com/dp/B07VX87W5Q?ref=ppx_yo2ov_dt_b_fed_asin_title>
- 1 2xBattery holder for CR2032 <https://www.amazon.com/dp/B09J7XNMMM?ref=ppx_yo2ov_dt_b_fed_asin_title>
- 10 M1.6 screws
- 1 box of 28awg wire

### Equipment
- Soldering iron w/ solder & flux <https://www.amazon.com/dp/B082HP4513?ref=ppx_yo2ov_dt_b_fed_asin_title&th=1>
- glue gun
- 3d printer(or access to one) -- I used a Neptune Pro 3

### Models
- made in FREECAD
- 3 pieces: front, back, and a brace for the batteries

[arduino-gotchi]: https://github.com/GaryZ88/ArduinoGotchi/
[tamagotchi-disassembled]: https://github.com/agg23/tamagotchi-disassembled
