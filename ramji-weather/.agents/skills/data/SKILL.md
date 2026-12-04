TRIGGER: pressure, CAPE, data, conflict
SCAN: cleaned/**/*.html
RULES:
- IF file contains 870 and 1085 hPa => REPLACE with 870-1085 hPa range
- IF CAPE 1000 1000 J/kg J/kg => REPLACE with CAPE >1000 J/kg
- IF temp C/F mismatch => flag, don't auto-fix
- IF 0 0 0 units => flag
VALIDATE: gemini-2.5-pro for science accuracy
ACTION: fix ranges, flag conflicts
