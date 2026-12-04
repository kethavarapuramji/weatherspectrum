TRIGGER: glossary, duplicate term
SCAN: glossary/*.html
ACTION: list_files, group by term name, if duplicate => merge content, keep newest timestamp, delete older, regenerate glossary/index.json
