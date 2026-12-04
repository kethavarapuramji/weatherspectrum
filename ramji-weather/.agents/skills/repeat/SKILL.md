TRIGGER: repeat, duplicate, wind wind
SCAN: cleaned/chennai-weather-today.html FIRST, then cleaned/**/*.html
REGEX:
- FIND: \b(\w+)(?:\s+\1){2,} => REPLACE: $1
- FIND: \b(\d+)(?:\s+\1)+ => REPLACE: $1
- FIND: (J/kg)(?:\s+\1)+ => REPLACE: $1
EXAMPLE: wind wind wind wind => wind
EXAMPLE: 200 200 200 => 200
EXAMPLE: J/kg J/kg => J/kg
ACTION: auto fix
MODEL: gemini-2.5-flash
