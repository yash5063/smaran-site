const groups = [
  [
    "person",
    "Personal details",
    [
      ["title", "Card heading", "અંતિમ યાત્રા"],
      ["full", "Full name", "સ્વ. શારદાબેન રમણભાઈ પટેલ"],
      ["date", "Date of passing", "૨૮-૧૨-૨૦૨૬"],
      ["relation", "Relationship", "અમારાં પૂજ્ય માતુશ્રી"],
    ],
  ],
  [
    "message",
    "Announcement",
    [
      ["intro", "Opening line", "દિલગીરી સાથે જણાવવાનું કે"],
      [
        "body",
        "Message",
        "{relation} {name}\nતા. {date} ના રોજ અક્ષરવાસી થયાં છે.\nભગવાન તેમના દિવ્ય આત્માને શાંતિ અર્પે એ જ અમારી પ્રાર્થના.",
        5,
      ],
    ],
  ],
  [
    "pin",
    "Funeral details",
    [
      ["event", "Section heading", "સ્મશાન યાત્રા"],
      ["when", "Date and time", "તા. ૨૮-૧૨-૨૦૨૬ ના રોજ સાંજે ૪ વાગ્યે"],
      [
        "address",
        "Departure location and route",
        "અમારા નિવાસસ્થાનેથી, ૧૨, શાંતિ સોસાયટી,\nસેટેલાઇટ, અમદાવાદથી નીકળશે.",
        4,
      ],
    ],
  ],
  [
    "family",
    "Family names",
    [
      ["sign", "Closing heading", "લિ."],
      [
        "names",
        "Names, one per line",
        "મહેશભાઈ રમણભાઈ પટેલ\nનરેશભાઈ રમણભાઈ પટેલ\nહેતલબેન સંજયભાઈ શાહ\nતથા સમસ્ત પટેલ પરિવાર",
        6,
      ],
    ],
  ],
];
const themes = [
  [
    "Classic Gold",
    "assets/templates/frame.png",
    "#722421",
    "#49291a",
    "#79412d",
    "#fff6dc",
    "#a87730",
  ],
  [
    "Silver Lily",
    "assets/templates/silver.png",
    "#293949",
    "#293037",
    "#405362",
    "#ffffff",
    "#788993",
  ],
  [
    "Midnight Lotus",
    "assets/templates/lotus.png",
    "#ffda87",
    "#fff8e5",
    "#f9dfaa",
    "#202742",
    "#dbb363",
  ],
];
const formats = [
  ["9:16", 1920],
  ["3:4", 1440],
  ["4:5", 1350],
  ["1:1", 1080],
];
export { groups, themes, formats };
