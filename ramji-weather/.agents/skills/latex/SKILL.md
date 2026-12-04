TRIGGER: latex, $$, formula, KaTeX
SCAN: cleaned/**/*.html glossary/**/*.html
REGEX:
- FIND: \$\$([^$]+)\$\$\s*\$\$\1\$\$ => REPLACE: $$ $1 $$
- FIND: \$\$\s*\$\$ => REPLACE: $$
- FIND: _\s*\{ => REPLACE: _{
- FIND: \s*\}\s* => REPLACE: }
- FIND: M_ \{ s \} => REPLACE: M_{s}
- FIND: R_ \{ i \} => REPLACE: R_{i}
ACTION: read_file, regex fix, write_file, show diff
AUTO_FIX: true
MODEL: gemini-2.5-flash
