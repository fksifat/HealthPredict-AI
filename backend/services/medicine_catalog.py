"""Single-ingredient reference entries. Brand variants are deliberately not aliases."""

from backend.models import Medicine

SQUARE = "https://www.squarepharma.com.bd/product-details.php?pid="
DAILYMED = "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid="

# Brand links identify specific products, not interchangeable formulations.
CATALOG = {
    "Paracetamol": {
        "brands": {
            "Ace": SQUARE + "147",
            "Napa": "https://medex.com.bd/brands/10452/napa-500-mg-tablet",
            "Tylenol": DAILYMED + "1622f694-4d63-4c56-8737-fae31f0ecfb7",
        },
        "aliases": ["Acetaminophen"],
        "category": "Pain and fever relief",
        "uses": "Used for pain such as headache and to reduce fever.",
        "effects": "Side effects are uncommon. Too much can damage the liver.",
        "caution": "Check cold and flu products for the same ingredient. Discuss kidney or liver problems and warfarin with a pharmacist.",
        "topics": ["Fever", "Headache"],
    },
    "Ibuprofen": {
        "brands": {
            "Flamex": "https://www.aci-bd.com/Generic/Ibuprofen.pdf",
            "Advil": DAILYMED + "1a665e64-9f30-be37-4a83-38789f1f1e89",
        },
        "category": "Anti-inflammatory painkiller (NSAID)",
        "uses": "Used for pain and inflammation, including headaches.",
        "effects": "May cause indigestion or stomach pain. Serious risks include bleeding in the stomach.",
        "caution": "Ask about ulcers, asthma, pregnancy, kidney problems and blood thinners. Do not combine with naproxen.",
        "topics": ["Headache"],
    },
    "Naproxen": {
        "brands": {"Sonap": SQUARE + "210"},
        "category": "Anti-inflammatory painkiller (NSAID)",
        "uses": "Used for pain and inflammation affecting muscles or joints.",
        "effects": "May cause dizziness or stomach irritation. Stomach bleeding is a serious risk.",
        "caution": "Check with a clinician about previous ulcers, kidney conditions and blood thinners. Do not combine with ibuprofen.",
    },
    "Cetirizine": {
        "brands": {"Alatrol": SQUARE + "31"},
        "category": "Antihistamine",
        "uses": "Relieves allergy symptoms such as sneezing from hay fever.",
        "effects": "May cause drowsiness, dizziness or a headache.",
        "caution": "Ask about kidney problems or medicines that cause sleepiness. Avoid driving if sleepy.",
        "topics": ["Hay fever"],
    },
    "Omeprazole": {
        "brands": {"Seclo": SQUARE + "10"},
        "category": "Proton pump inhibitor",
        "uses": "Reduces stomach acid and is used for heartburn and reflux.",
        "effects": "May cause stomach pain, headache or diarrhoea.",
        "caution": "Ask about kidney or liver conditions and interactions with warfarin or clopidogrel.",
        "topics": ["Heartburn"],
    },
    "Metformin": {
        "brands": {
            "Comet": SQUARE + "41",
            "Glucophage": DAILYMED + "4a0166c7-7097-4e4a-9036-6c9a60d08fc6",
        },
        "category": "Diabetes medicine",
        "uses": "Helps manage blood sugar in type 2 diabetes.",
        "effects": "Nausea and diarrhoea can occur.",
        "caution": "Kidney and liver problems need clinical review. Ask your prescriber what to do during illness.",
    },
    "Amlodipine": {
        "brands": {"Camlodin": SQUARE + "99"},
        "category": "Calcium channel blocker",
        "uses": "Used for high blood pressure and to prevent angina.",
        "effects": "May cause swollen ankles, headache or dizziness.",
        "caution": "Tell the prescriber about low blood pressure or liver problems.",
    },
    "Atorvastatin": {
        "brands": {
            "Anzitor": SQUARE + "196",
            "Lipitor": DAILYMED + "a60cc18b-0631-4cf0-b021-9f52224ece65",
        },
        "category": "Statin",
        "uses": "Lowers cholesterol and helps reduce cardiovascular risk.",
        "effects": "Headaches and digestive symptoms can occur.",
        "caution": "Discuss liver or kidney problems, pregnancy and warfarin with the prescriber.",
    },
    "Warfarin": {
        "brands": {"Warin": "https://inceptapharma.com/product-details.php?pid=133"},
        "category": "Anticoagulant",
        "uses": "Used to prevent and treat blood clots.",
        "effects": "Bleeding and bruising can occur.",
        "caution": "Requires blood monitoring. Check new medicines, supplements and major diet changes with the anticoagulation team.",
    },
}


def seed_catalog(db):
    for name, entry in CATALOG.items():
        slug = name.lower() + (
            "-for-adults" if name in {"Paracetamol", "Ibuprofen"} else ""
        )
        db.merge(
            Medicine(
                generic=name,
                info={
                    **entry,
                    "source": f"https://www.nhs.uk/medicines/{slug}/",
                    "checked": "2026-12-21",
                },
            )
        )
