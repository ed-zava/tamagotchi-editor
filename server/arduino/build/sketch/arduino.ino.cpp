#include <Arduino.h>
#line 1 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
/*
 * ArduinoGotchi - A real Tamagotchi emulator for Arduino UNO
 *
 * Copyright (C) 2022 Gary Kwok
 *
 * This program is free software; you can redistribute it and/or
 * modify it under the terms of the GNU General Public License
 * as published by the Free Software Foundation; either version 2
 * of the License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program; if not, write to the Free Software
 * Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston, MA  02110-1301, USA.
 */

#include <U8g2lib.h>
#include <Wire.h>
#include <EEPROM.h>
#include <avr/wdt.h>
#include "tamalib.h"
#include "hw.h"
#include "bitmaps.h"
#include "hardcoded_state.h"

/***** U8g2 SSD1306 Library Setting *****/
#define DISPLAY_I2C_ADDRESS 0x3C
#define SCREEN_WIDTH 128 // OLED display width, in pixels
#define SCREEN_HEIGHT 64 // OLED display height, in pixels
/****************************************/

/***** Tama Setting and Features *****/
#define TAMA_DISPLAY_FRAMERATE  3   // 3 is optimal for Arduino UNO
//#define ENABLE_TAMA_SOUND
#define ENABLE_AUTO_SAVE_STATUS
#define AUTO_SAVE_MINUTES 60    // Auto save for every hour (to preserve EEPROM lifespan)
#define ENABLE_LOAD_STATE_FROM_EEPROM 
//#define ENABLE_DUMP_STATE_TO_SERIAL_WHEN_START
//#define ENABLE_SERIAL_DEBUG_INPUT
//#define ENABLE_LOAD_HARCODED_STATE_WHEN_START
/***************************/

/***** Set display orientation, U8G2_MIRROR_VERTICAL is not supported *****/
#define U8G2_LAYOUT_NORMAL
//#define U8G2_LAYOUT_ROTATE_180
//#define U8G2_LAYOUT_MIRROR
/**************************************************************************/

#ifdef U8G2_LAYOUT_NORMAL
U8G2_SSD1306_128X64_NONAME_1_HW_I2C display(U8G2_R0, U8X8_PIN_NONE);
#endif

#ifdef U8G2_LAYOUT_ROTATE_180
U8G2_SSD1306_128X64_NONAME_1_HW_I2C display(U8G2_R2);
#endif

#ifdef U8G2_LAYOUT_MIRROR
U8G2_SSD1306_128X64_NONAME_1_HW_I2C display(U8G2_MIRROR);
#endif

/**** TamaLib Specific Variables ****/
static uint16_t current_freq = 0; 
static bool_t matrix_buffer[LCD_HEIGHT][LCD_WIDTH/8] = {{0}};
static byte runOnceBool = 0;
static bool_t icon_buffer[ICON_NUM] = {0};
static cpu_state_t cpuState;
static unsigned long lastSaveTimestamp = 0;
/************************************/

#line 74 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static void hal_halt(void);
#line 78 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static void hal_log(log_level_t level, char *buff, ...);
#line 82 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static void hal_sleep_until(timestamp_t ts);
#line 90 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static timestamp_t hal_get_timestamp(void);
#line 94 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static void hal_update_screen(void);
#line 99 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static void hal_set_lcd_matrix(u8_t x, u8_t y, bool_t val);
#line 113 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static void hal_set_lcd_icon(u8_t icon, bool_t val);
#line 117 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static void hal_set_frequency(u32_t freq);
#line 121 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static void hal_play_frequency(bool_t en);
#line 133 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static int hal_handler(void);
#line 195 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
void drawTriangle(uint8_t x, uint8_t y);
#line 202 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
void drawTamaRow(uint8_t tamaLCD_y, uint8_t ActualLCD_y, uint8_t thick);
#line 213 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
void drawTamaSelection(uint8_t y);
#line 225 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
void displayTama();
#line 295 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
void saveStateToEEPROM();
#line 314 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
void loadStateFromEEPROM();
#line 328 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
uint8_t reverseBits(uint8_t num);
#line 339 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
void setup();
#line 395 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
void loop();
#line 74 "/Users/erikzavarelli/git_repos/tamagachi-editor/server/arduino/arduino.ino"
static void hal_halt(void) {
  //Serial.println("Halt!");
}

static void hal_log(log_level_t level, char *buff, ...) {
  Serial.println(buff); 
}

static void hal_sleep_until(timestamp_t ts) {
  //int32_t remaining = (int32_t) (ts - hal_get_timestamp());
  //if (remaining > 0) {
    //delayMicroseconds(1);
    //delay(1);
  //}
}

static timestamp_t hal_get_timestamp(void) {
  return millis() * 1000;
}

static void hal_update_screen(void) {
  // static bool t; digitalWrite(13, (t = !t));  // blink each frame
  displayTama();
} 

static void hal_set_lcd_matrix(u8_t x, u8_t y, bool_t val) {
  uint8_t mask;
  if (val) {
    mask = 0b10000000 >> (x % 8);
    matrix_buffer[y][x/8] = matrix_buffer[y][x/8] | mask;   
  } else { 
    mask = 0b01111111;
    for(byte i=0;i<(x % 8);i++) {
      mask = (mask >> 1) | 0b10000000;
    }
    matrix_buffer[y][x/8] = matrix_buffer[y][x/8] & mask;  
  }
}

static void hal_set_lcd_icon(u8_t icon, bool_t val) {
  icon_buffer[icon] = val;
}

static void hal_set_frequency(u32_t freq) {
  current_freq = freq;
}

static void hal_play_frequency(bool_t en) {
#ifdef ENABLE_TAMA_SOUND 
  if (en) {
    tone(9, current_freq); 
  } else {
    noTone(9); 
  }
#endif  
}

static bool_t button4state = 0;

static int hal_handler(void) {
#ifdef ENABLE_SERIAL_DEBUG_INPUT 
  if (Serial.available() > 0) {
    int incomingByte = Serial.read();
    Serial.println(incomingByte, DEC);
    if (incomingByte==49) {
      hw_set_button(BTN_LEFT, BTN_STATE_PRESSED );
    } else if (incomingByte==50) {
      hw_set_button(BTN_LEFT, BTN_STATE_RELEASED );
    } else if (incomingByte==51) {
      hw_set_button(BTN_MIDDLE, BTN_STATE_PRESSED );
    } else if (incomingByte==52) {
      hw_set_button(BTN_MIDDLE, BTN_STATE_RELEASED );
    } else if (incomingByte==53) {
      hw_set_button(BTN_RIGHT, BTN_STATE_PRESSED );
    } else if (incomingByte==54) {
      hw_set_button(BTN_RIGHT, BTN_STATE_RELEASED );
    }  
  } 
#else  
  if (digitalRead(2) == HIGH) {
    hw_set_button(BTN_LEFT, BTN_STATE_PRESSED );
  } else {
    hw_set_button(BTN_LEFT, BTN_STATE_RELEASED );
  }
  if (digitalRead(3) == HIGH) {
    hw_set_button(BTN_MIDDLE, BTN_STATE_PRESSED );
  } else {
    hw_set_button(BTN_MIDDLE, BTN_STATE_RELEASED );
  }
  if (digitalRead(4) == HIGH) {
    hw_set_button(BTN_RIGHT, BTN_STATE_PRESSED );
  } else {
    hw_set_button(BTN_RIGHT, BTN_STATE_RELEASED );
  }
  #ifdef ENABLE_AUTO_SAVE_STATUS 
    if (digitalRead(5) == HIGH) {
      if (button4state==0) {
        saveStateToEEPROM();
      }
      button4state = 1;
    } else {
      button4state = 0;
    }
  #endif
#endif  
  return 0;
}

static hal_t hal = {
  .halt = &hal_halt,
  .log = &hal_log,
  .sleep_until = &hal_sleep_until,
  .get_timestamp = &hal_get_timestamp,
  .update_screen = &hal_update_screen,
  .set_lcd_matrix = &hal_set_lcd_matrix,
  .set_lcd_icon = &hal_set_lcd_icon,
  .set_frequency = &hal_set_frequency,
  .play_frequency = &hal_play_frequency,
  .handler = &hal_handler,
};

void drawTriangle(uint8_t x, uint8_t y) {
  //display.drawLine(x,y,x+6,y);
  display.drawLine(x+1,y+1,x+5,y+1);
  display.drawLine(x+2,y+2,x+4,y+2); 
  display.drawLine(x+3,y+3,x+3,y+3); 
}

void drawTamaRow(uint8_t tamaLCD_y, uint8_t ActualLCD_y, uint8_t thick) {
  uint8_t i;
  for (i = 0; i < LCD_WIDTH; i++) {
    uint8_t mask = 0b10000000;
    mask = mask >> (i % 8);
    if ( (matrix_buffer[tamaLCD_y][i/8] & mask) != 0) {
        display.drawBox(i+i+i+16,ActualLCD_y,2,thick);
    }
  }
}

void drawTamaSelection(uint8_t y) {
  uint8_t i;
  for(i=0;i<7;i++) {
    if (icon_buffer[i]) drawTriangle(i*16+5,y);
    display.drawXBMP(i*16+4,y+6,16,9,bitmaps+i*18);
  }
  if (icon_buffer[7]) {
    drawTriangle(7*16+5,y);
    display.drawXBMP(7*16+4,y+6,16,9,bitmaps+7*18);
  } 
}

void displayTama() {
  display.firstPage();
  do {
#ifdef U8G2_LAYOUT_ROTATE_180
    drawTamaSelection(49);
    for (uint8_t j = 11; j < LCD_HEIGHT; j++) drawTamaRow(j, j+j+j, 2);
    for (uint8_t j = 5;  j <= 10;         j++) drawTamaRow(j, j+j+j, (j==5)?1:2);
    for (uint8_t j = 0;  j <= 5;          j++) drawTamaRow(j, j+j+j, (j==5)?1:2);
#else
    for (uint8_t j = 0; j < LCD_HEIGHT; j++) {
      if (j != 5) drawTamaRow(j, j+j+j, 2);
      else { drawTamaRow(j, j+j+j, 1); drawTamaRow(j, j+j+j+1, 1); }
    }
    drawTamaSelection(49);
#endif
  } while (display.nextPage());
}

#ifdef ENABLE_DUMP_STATE_TO_SERIAL_WHEN_START
void dumpStateToSerial() {
  uint16_t i, count=0;
  char tmp[10];
  cpu_get_state(&cpuState);
  u4_t *memTemp = cpuState.memory;
  uint8_t *cpuS = (uint8_t *)&cpuState;

  Serial.println("");
  Serial.println("static const uint8_t hardcodedState[] PROGMEM = {");
  for(i=0;i<sizeof(cpu_state_t);i++,count++) {
    sprintf(tmp, "0x%02X,", cpuS[i]);
    Serial.print(tmp);
    if ((count % 16)==15) Serial.println("");
  }
  for (i = 0; i < MEMORY_SIZE; i++,count++) {
    sprintf(tmp, "0x%02X,",memTemp[i]);
    Serial.print(tmp);
    if ((count % 16)==15) Serial.println("");
  }  
  Serial.println("};");
/*
  Serial.println("");
  Serial.println("static const uint8_t bitmaps[] PROGMEM = {");
  for(i=0;i<144;i++) {
    sprintf(tmp, "0x%02X,", bitmaps_raw[i]);
    Serial.print(tmp);
    if ((i % 18)==17) Serial.println("");
  }
  Serial.println("};");  */
} 
#endif

#ifdef ENABLE_LOAD_HARCODED_STATE_WHEN_START
void loadHardcodedState() {
  cpu_get_state(&cpuState);
  u4_t *memTemp = cpuState.memory;
  uint16_t i;
  uint8_t *cpuS = (uint8_t *)&cpuState;
  for(i=0;i<sizeof(cpu_state_t);i++) {
    cpuS[i]=pgm_read_byte_near(hardcodedState+i);
  }
  for(i=0;i<MEMORY_SIZE;i++) {
    memTemp[i]=pgm_read_byte_near(hardcodedState+ sizeof(cpu_state_t) + i);
  }
  cpuState.memory = memTemp;
  cpu_set_state(&cpuState);
  Serial.println("Hardcoded");
 }
#endif

#ifdef ENABLE_AUTO_SAVE_STATUS 
void saveStateToEEPROM() {
  int i=0;
  if (EEPROM.read(0)!=12) {
    // Clear EEPROM
    for (i = 0 ; i < EEPROM.length() ; i++) {
      EEPROM.write(i, 0);
    }
  }
  EEPROM.update(0, 12);
  cpu_get_state(&cpuState);
  EEPROM.put(1, cpuState); 
  for(i=0;i<MEMORY_SIZE;i++) {
    EEPROM.update(1 + sizeof(cpu_state_t) + i, cpuState.memory[i]);
  }
  Serial.println("S");
}
#endif

#ifdef ENABLE_LOAD_STATE_FROM_EEPROM
void loadStateFromEEPROM() {
  cpu_get_state(&cpuState);
  u4_t *memTemp = cpuState.memory;
  EEPROM.get(1, cpuState);
  cpu_set_state(&cpuState);
  int i=0;
  for(i=0;i<MEMORY_SIZE;i++) {
    memTemp[i] = EEPROM.read(1 + sizeof(cpu_state_t) + i);
  }
  Serial.println("L");
}
#endif


uint8_t reverseBits(uint8_t num) {
    uint8_t reverse_num = 0;
    uint8_t i;
    for (i = 0; i < 8; i++) {
        if((num & (1 << i)))
           reverse_num |= 1 << ((8 - 1) - i);  
   }
   return reverse_num;
}


void setup() {
  wdt_disable();
  Serial.begin(9600);
  Serial.println(F("setup start"));
  Serial.flush();
  delay(1000); // Give serial time to open

  Serial.println(F("Start setup"));

  pinMode(2, INPUT);
  pinMode(3, INPUT);
  pinMode(4, INPUT);
  pinMode(5, INPUT);
  pinMode(9, OUTPUT);
  pinMode(13, OUTPUT);

  Serial.println(F("Pins set"));

Wire.begin();
Wire.setClock(100000); // Slowest standard speed
delay(200); // Let OLED power stabilize

if (!display.begin()) {
  Serial.println(F("Display init failed"));
} else {
  Serial.println(F("Display init OK"));
}

display.setI2CAddress(0x3C << 1);
display.setBusClock(100000); // Ensure U8g2 also uses 100kHz
display.setPowerSave(0);



display.clearBuffer();
display.sendBuffer();

  Serial.println(F("Display init OK"));

  tamalib_register_hal(&hal);
  tamalib_set_framerate(TAMA_DISPLAY_FRAMERATE);
  Serial.println(F("Before tamalib_init"));
  tamalib_init(1000000);
  Serial.println(F("After tamalib_init"));

#ifdef ENABLE_LOAD_STATE_FROM_EEPROM 
  Serial.println(F("Before EEPROM check"));
  if (EEPROM.read(0) == 12) {
    Serial.println(F("Loading EEPROM"));
    loadStateFromEEPROM();
  }
#endif

  Serial.println(F("Setup complete"));
}

void loop() {


  tamalib_mainloop_step_by_step();

  #ifdef ENABLE_AUTO_SAVE_STATUS
  if ((millis() - lastSaveTimestamp) > (AUTO_SAVE_MINUTES * 60UL * 1000UL)) {
    lastSaveTimestamp = millis();
    saveStateToEEPROM();
  }
  #endif
}













// void setup() {
//   Serial.begin(9600);

//   pinMode(2, INPUT_PULLUP);
//   pinMode(3, INPUT_PULLUP);
//   pinMode(4, INPUT_PULLUP);
//   pinMode(5, INPUT_PULLUP);
//   pinMode(9, OUTPUT);
//   pinMode(13, OUTPUT);

//   Wire.begin();                 // bring up TWI before U8g2
//   Wire.setClock(100000);        // 100 kHz is most compatible
//   delay(200);                   // give the OLED time to wake

//   display.begin();  // initialize U8g2 graphics library for selected display module
//   display.setI2CAddress(0x3C << 1);  // required if display does not use default address of 0x3C
//   display.setPowerSave(0);          // make sure panel isn't sleeping
//   display.setBusClock(100000); 
//   display.clearBuffer();
//   display.sendBuffer(); // tiny, forces a first frame

//   tamalib_register_hal(&hal);
//   tamalib_set_framerate(TAMA_DISPLAY_FRAMERATE);
//   tamalib_init(1000000);
//   Serial.println(F("tama init ok"));

  

// #ifdef ENABLE_LOAD_STATE_FROM_EEPROM 
//   if (EEPROM.read(0)==12) {
//     loadStateFromEEPROM();
//   }
// #endif  

// #ifdef ENABLE_LOAD_HARCODED_STATE_WHEN_START
//   loadHardcodedState();
// #endif

// /*
//   int i;
//   for(i=0;i<(18*8);i++) {
//     bitmaps_raw[i]= reverseBits(bitmaps_raw[i]);
//   }
// */

// #ifdef ENABLE_DUMP_STATE_TO_SERIAL_WHEN_START
//   dumpStateToSerial();
// #endif 

// }

// void loop() {
//   static bool hb; digitalWrite(13, (hb=!hb)); delay(50);
//   tamalib_mainloop_step_by_step();
// #ifdef ENABLE_AUTO_SAVE_STATUS   
//   if ((millis() - lastSaveTimestamp) > (AUTO_SAVE_MINUTES * 60 * 1000)) {
//     lastSaveTimestamp = millis();
//     saveStateToEEPROM();
//   }
// #endif  
// }

