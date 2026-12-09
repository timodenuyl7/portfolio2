export const PRODUCTS = {
  pils: { name: "Grolsch Pils", short: "PILS", kind: "drink", glass: "Pilsenerglas", glassShape: "pils", color: 0xf2bd3d },
  blond: { name: "Grolsch Blond", short: "BLOND", kind: "drink", glass: "Speciaalbierglas", glassShape: "tulip", color: 0xf0cd69 },
  weizen: { name: "Grolsch Weizen", short: "WEIZEN", kind: "drink", glass: "Weizenglas", glassShape: "weizen", color: 0xe9a332 },
  tripel: { name: "Grimbergen Tripel", short: "TRIPEL", kind: "drink", glass: "Kelkglas", glassShape: "chalice", color: 0xd8902b },
  stroh: { name: "Stroh 80", short: "STROH", kind: "drink", glass: "Shotglas", glassShape: "shot", color: 0xf3d07a },
  frikandel: { name: "Broodje frikandel", short: "FRIKA", kind: "snack", color: 0xc98b43 },
  kroket: { name: "Broodje kroket", short: "KROKET", kind: "snack", color: 0xb8793c },
  kaassouffle: { name: "Kaassouffle", short: "KAAS", kind: "snack", color: 0xe9bd55 }
};

export const LEVELS = [
  {
    title: "Pils & praat",
    subtitle: "Rustig inkomen met de eerste tap",
    theme: "classic",
    drinks: ["pils"],
    snacks: [],
    customers: 6,
    startingOrders: 3,
    maxActiveOrders: 4,
    orderDelay: [12, 22],
    orderMin: 1,
    orderSize: 1,
    goal: 20
  },
  {
    title: "Happy Hour",
    subtitle: "Hele ronden pils — pak dat bierblad!",
    theme: "happy_hour",
    drinks: ["pils"],
    snacks: [],
    customers: 7,
    startingOrders: 2,
    maxActiveOrders: 3,
    orderDelay: [9, 15],
    orderMin: 3,
    orderSize: 4,
    goal: 20
  },
  {
    title: "Speciaalbieravond",
    subtitle: "Vier glazen en drukte pal voor de bar",
    theme: "speciaalbier",
    drinks: ["pils", "blond", "weizen", "tripel"],
    snacks: [],
    customers: 6,
    startingOrders: 2,
    maxActiveOrders: 3,
    orderDelay: [9, 16],
    orderMin: 1,
    orderSize: 2,
    goal: 20
  },
  {
    title: "Blond schuim",
    subtitle: "Twee taps, twee glazen & zelf de bar indelen",
    theme: "classic",
    drinks: ["pils", "blond"],
    snacks: [],
    customers: 1,
    startingOrders: 1,
    maxActiveOrders: 4,
    orderDelay: [8, 15],
    orderMin: 1,
    orderSize: 1,
    goal: 20
  },
  {
    title: "Bittergarnituur & bier",
    subtitle: "De frituur gaat aan naast het tappen",
    theme: "snacks",
    drinks: ["pils", "blond", "stroh"],
    snacks: ["frikandel", "kroket"],
    customers: 8,
    startingOrders: 3,
    maxActiveOrders: 3,
    orderDelay: [8, 14],
    orderMin: 1,
    orderSize: 2,
    goal: 20
  },
  {
    title: "Vrijmibo met frituur",
    subtitle: "Volle kroeg met bier, Stroh en snacks",
    theme: "vrijmibo",
    drinks: ["pils", "blond", "weizen", "stroh"],
    snacks: ["frikandel", "kroket", "kaassouffle"],
    customers: 10,
    startingOrders: 3,
    maxActiveOrders: 4,
    orderDelay: [6, 12],
    orderMin: 1,
    orderSize: 3,
    goal: 20
  },
  {
    title: "Dispuutsdrukte",
    subtitle: "Alles open: taps, shotjes en gloeiende frituur",
    theme: "dispuut",
    drinks: ["pils", "blond", "weizen", "tripel", "stroh"],
    snacks: ["frikandel", "kroket", "kaassouffle"],
    customers: 12,
    startingOrders: 4,
    maxActiveOrders: 4,
    orderDelay: [5, 10],
    orderMin: 2,
    orderSize: 3,
    goal: 20
  }
];

export const PUZZLE_GOAL = 20;