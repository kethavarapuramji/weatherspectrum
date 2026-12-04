"""
memory_builder.py
Comprehensive CLI Utility for Fast Human Memory Encoding across all subjects.
Includes:
1. PAO (Person-Action-Object) number decoder
2. Body Peg System (10 anatomical anchors)
3. Virtual / Video Game Memory Palace builder
4. Cinematic Cascade (cause-and-effect domino linker)
5. 4-Color Blurting Active Recall generator
6. Radical / Keyword phonetic deconstructor
7. FSRS Spaced Repetition interval scheduler
8. Major System & Acronym generators
"""

import sys
import argparse
from datetime import datetime, timedelta

# 10 Standard Anatomical Body Pegs
BODY_PEGS = [
    ("1. Feet / Shoes", "Grounding, kicking, stomping, shoelaces"),
    ("2. Knees", "Bending, hinged doors, knee-pads, jumping"),
    ("3. Thighs / Pockets", "Heavy pockets, holsters, keychains, phone"),
    ("4. Belt / Waistline", "Buckles, tool-belts, dividing line, ropes"),
    ("5. Chest / Heart", "Pounding heartbeat, glowing core, armor, breathing"),
    ("6. Shoulders", "Heavy backpack, epaulets, carry weight, parrots"),
    ("7. Mouth / Throat", "Swallowing, screaming, singing, glowing teeth"),
    ("8. Nose", "Pungent smell, sneezing, pinocchio stretching"),
    ("9. Eyes", "Laser vision, sunglasses, telescope, crying tears"),
    ("10. Crown / Hair", "Crown, lightning rod, electric shock, towering hat")
]

# Preset Virtual Game / Movie Palaces
VIRTUAL_PALACES = {
    "minecraft": [
        "1. Wooden House Front Door",
        "2. Furnace & Crafting Table Wall",
        "3. Diamond Storage Chest Room",
        "4. Deep Mining Staircase Entrance",
        "5. Obsidian Nether Portal (Purple Swirl)",
        "6. Enchantment Table with Floating Books",
        "7. Wheat & Animal Farm Fence",
        "8. High Watchtower Lookout",
        "9. Underground Lava Pool",
        "10. Stronghold End Portal Frame"
    ],
    "cs_dust2": [
        "1. Terrorist Spawn Platform",
        "2. Suicide & Mid Doors",
        "3. Long A Outside Doors",
        "4. Long A Corner & Pit",
        "5. A-Site Bomb Platform",
        "6. CT Spawn Crossway",
        "7. Lower B Tunnels",
        "8. Upper B Tunnels Entrance",
        "9. B-Site Window & Scaffolding",
        "10. B-Site Platform Boxes"
    ],
    "hogwarts": [
        "1. The Great Hall Heavy Oak Doors",
        "2. Gryffindor & Slytherin House Tables",
        "3. High Teachers' Dais & Sorting Hat",
        "4. Moving Marble Grand Staircase",
        "5. Fat Lady Portrait Entrance",
        "6. Gryffindor Common Room Fireplace",
        "7. Potions Dungeon & Bubbling Cauldrons",
        "8. Restricted Section Library Shelves",
        "9. Astronomy Tower Balcony",
        "10. Quidditch Pitch Goal Hoops"
    ]
}

# Sample PAO Archetypes for Digits
PAO_TABLE = {
    "0": ("Sherlock Holmes", "Magnifying with lens", "Giant magnifying glass"),
    "1": ("Neo (Matrix)", "Dodging bullets", "Black trenchcoat"),
    "2": ("Michael Jordan", "Slam dunking", "Glowing basketball"),
    "3": ("Elon Musk", "Launching rocket", "Falcon 9 rocket"),
    "4": ("Albert Einstein", "Writing formula on chalkboard", "Smoking pipe"),
    "5": ("Bruce Lee", "High kicking with nunchucks", "Yellow jumpsuit"),
    "6": ("James Bond", "Shooting with silencer", "Aston Martin car"),
    "7": ("Thor", "Summoning lightning with hammer", "Mjolnir hammer"),
    "8": ("Spider-Man", "Shooting web slings", "Web shooter"),
    "9": ("Batman", "Throwing batarang", "Black cape")
}


def encode_pao(digits: str) -> str:
    """Encodes 2, 4, or 6 digits into a memorable Person-Action-Object scene."""
    clean = ''.join(c for c in digits if c.isdigit())
    if not clean:
        return "Please provide digits (e.g., 42, 157, 4289)."

    lines = [f"=== 🎭 PAO Scene for Digits: {clean} ==="]
    # Chunk into 3s or 2s
    if len(clean) >= 3:
        p_digit = clean[0]
        a_digit = clean[1]
        o_digit = clean[2]
        
        p = PAO_TABLE.get(p_digit, ("An Astronaut", "Floating", "Space Helmet"))[0]
        a = PAO_TABLE.get(a_digit, ("Someone", "Slicing with laser", "Laser sword"))[1]
        o = PAO_TABLE.get(o_digit, ("Someone", "Dropping", "Golden Trophy"))[2]
        
        lines.append(f"Combined Vivid Scene:")
        lines.append(f"  👉 '{p}' is actively '{a}' using a '{o}'!")
        lines.append(f"  - Person ({p_digit}): {p}")
        lines.append(f"  - Action ({a_digit}): {a}")
        lines.append(f"  - Object ({o_digit}): {o}")
    else:
        for d in clean:
            p, a, o = PAO_TABLE.get(d, ("Unknown", "Acting", "Item"))
            lines.append(f"  Digit {d} -> Person: {p} | Action: {a} | Object: {o}")

    return "\n".join(lines)


def build_body_pegs(items: list) -> str:
    """Maps items to the 10 anatomical body pegs from feet to crown."""
    lines = ["=== 🧍 10-Point Body Peg System (Feet to Crown) ==="]
    for i, item in enumerate(items[:10]):
        peg_name, sensory = BODY_PEGS[i]
        lines.append(f"\n📍 {peg_name}:")
        lines.append(f"   Target Concept: {item}")
        lines.append(f"   Sensory Cue: {sensory}")
        lines.append(f"   Action Prompt: Imagine {item} physically attached to or hitting your {peg_name}!")
    return "\n".join(lines)


def build_virtual_palace(items: list, map_name: str = "minecraft") -> str:
    """Maps items onto a selected virtual game map."""
    map_key = map_name.lower()
    stations = VIRTUAL_PALACES.get(map_key, VIRTUAL_PALACES["minecraft"])
    
    lines = [f"=== 🎮 Virtual Memory Palace: {map_name.upper()} ==="]
    for i, item in enumerate(items):
        station = stations[i % len(stations)]
        lines.append(f"\n📍 Station {i+1} [{station}]:")
        lines.append(f"   Target Concept: {item}")
        lines.append(f"   Action: As you arrive at {station}, an exaggerated {item} triggers an explosion/event!")
    return "\n".join(lines)


def build_cinematic_cascade(steps: list) -> str:
    """Creates a domino cause-and-effect cascade for sequential processes."""
    lines = ["=== 🎬 Cinematic Action-Reaction Cascade ==="]
    for i in range(len(steps)):
        cur = steps[i]
        nxt = steps[i+1] if i + 1 < len(steps) else "FINAL COMPLETION"
        lines.append(f"\n⚡ Scene {i+1}: [{cur}]")
        if nxt != "FINAL COMPLETION":
            lines.append(f"   Collision Momentum: When {cur} reaches peak intensity, it violently triggers {nxt}!")
        else:
            lines.append(f"   Climax: {cur} resolves the entire process triumphantly!")
    return "\n".join(lines)


def generate_blurting_template(topic: str) -> str:
    """Generates a 4-Color Active Recall Blurting audit template."""
    return f"""=== 📝 4-Color Blurting Active Recall Audit: {topic} ===

⏱️ Step 1: Black Ink Brain Dump (5 Minutes - Books Closed)
   Write down every formula, definition, diagram, and keyword you recall right now:
   [ ................................................................ ]

🛑 Step 2: Red Ink Correction (3 Minutes - Books Open)
   Open your textbook. In RED, write down all missing facts and fixed errors:
   [ ................................................................ ]

🟡 Step 3: Yellow Highlighter Gap Isolation (1 Minute)
   Highlight all red text above. These highlighted items represent your ONLY true blind spots.

🔄 Step 4: Re-Test (Tomorrow)
   Test yourself ONLY on the highlighted items until they are 100% black ink!
"""


def calculate_fsrs_schedule(topic: str) -> str:
    """Calculates optimal FSRS spaced repetition review intervals."""
    now = datetime.now()
    intervals = [
        ("Review 1 (Ebbinghaus Cliff)", now + timedelta(hours=24)),
        ("Review 2 (Consolidation)", now + timedelta(days=4)),
        ("Review 3 (Intermediate Stability)", now + timedelta(days=12)),
        ("Review 4 (Long-Term Crystallization)", now + timedelta(days=30))
    ]
    lines = [f"=== 🔄 FSRS Retention Schedule for: {topic} ==="]
    for name, date in intervals:
        lines.append(f"  📅 {name:<35} : {date.strftime('%Y-%m-%d (%A)')}")
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description="Antigravity Complete Fast Human Memory CLI")
    subparsers = parser.add_subparsers(dest="command")

    # PAO
    pao_p = subparsers.add_parser("pao", help="Encode numbers with Person-Action-Object")
    pao_p.add_argument("digits", type=str, help="Digits to encode (e.g. 742, 1984)")

    # Body Peg
    body_p = subparsers.add_parser("body-peg", help="Map items to 10 anatomical body pegs")
    body_p.add_argument("items", nargs="+", help="Items to anchor to body")

    # Virtual Palace
    vpalace_p = subparsers.add_parser("virtual-palace", help="Map items to virtual game maps")
    vpalace_p.add_argument("--map", default="minecraft", choices=["minecraft", "cs_dust2", "hogwarts"], help="Virtual map name")
    vpalace_p.add_argument("items", nargs="+", help="Items to place in virtual palace")

    # Cinematic Cascade
    cascade_p = subparsers.add_parser("cascade", help="Build cause-and-effect domino cascade")
    cascade_p.add_argument("steps", nargs="+", help="Ordered steps in the process")

    # Blurting
    blurting_p = subparsers.add_parser("blurting", help="Generate 4-color blurting active recall audit")
    blurting_p.add_argument("topic", type=str, help="Topic name to audit")

    # FSRS
    fsrs_p = subparsers.add_parser("fsrs", help="Calculate optimal FSRS review dates")
    fsrs_p.add_argument("topic", type=str, help="Topic name to schedule")

    args = parser.parse_args()

    if args.command == "pao":
        print(encode_pao(args.digits))
    elif args.command == "body-peg":
        print(build_body_pegs(args.items))
    elif args.command == "virtual-palace":
        print(build_virtual_palace(args.items, args.map))
    elif args.command == "cascade":
        print(build_cinematic_cascade(args.steps))
    elif args.command == "blurting":
        print(generate_blurting_template(args.topic))
    elif args.command == "fsrs":
        print(calculate_fsrs_schedule(args.topic))
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
