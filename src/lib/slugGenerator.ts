const ADJECTIVES = [
  "amber", "autumn", "breezy", "bright", "brisk", "calm", "clear", "clever",
  "cobalt", "cool", "coral", "cozy", "crisp", "dawn", "eager", "early",
  "easy", "fair", "fine", "fresh", "gentle", "gold", "golden", "good",
  "grand", "green", "happy", "kind", "light", "lively", "lucky", "mellow",
  "merry", "mild", "mint", "neat", "nice", "open", "warm", "plain",
  "prime", "pure", "quiet", "quick", "radiant", "ready", "silver", "simple",
  "soft", "solid", "steady", "sunny", "sweet", "swift", "tender", "tidy",
  "true", "vivid", "wild", "wise",
];

const NOUNS = [
  "acorn", "apple", "apricot", "bamboo", "bark", "bay", "beach", "bean",
  "berry", "birch", "bird", "bloom", "boat", "book", "branch", "bread",
  "breeze", "bridge", "brook", "brush", "cabin", "candle", "canoe", "canyon",
  "cedar", "chalk", "cherry", "cliff", "cloud", "clover", "coast", "coffee",
  "cove", "creek", "daisy", "desk", "dock", "dove", "dream", "dune",
  "eagle", "earth", "ember", "fern", "field", "fig", "flame", "flower",
  "forest", "fox", "garden", "glade", "glen", "grain", "grape", "grass",
  "grove", "harbor", "haven", "hawk", "hazel", "hill", "honey", "island",
  "ivy", "jasmine", "kettle", "kite", "lagoon", "lake", "lamp", "lantern",
  "lark", "leaf", "lemon", "lily", "linden", "lotus", "mango", "maple",
  "meadow", "melon", "moon", "moss", "mountain", "nest", "oak", "oasis",
  "ocean", "olive", "orange", "orchid", "otter", "owl", "palm", "panda",
  "paper", "park", "path", "peach", "peak", "pearl", "pebble", "petal",
  "pine", "plum", "pond", "poppy", "rain", "reed", "ridge", "river",
  "road", "robin", "rock", "rose", "sage", "sail", "sand", "sea",
  "seed", "shell", "shore", "sky", "snow", "song", "spark", "spring",
  "spruce", "star", "stone", "stream", "sugar", "summer", "sun", "sunset",
  "swan", "tea", "tide", "tiger", "timber", "trail", "tree", "tulip",
  "valley", "vine", "violet", "wave", "whale", "wheat", "willow", "wind",
  "window", "winter", "wood", "wren",
];

function pickRandom<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Generates a natural, easy-to-spell workspace slug using three everyday words
 * (e.g. `sunny-maple-brook`, or `notes-warm-coffee-cup` when prefixed).
 */
export function generateSlug(prefix?: string): string {
  const adj = pickRandom(ADJECTIVES);
  const nounA = pickRandom(NOUNS);
  let nounB = pickRandom(NOUNS);
  while (nounB === nounA) {
    nounB = pickRandom(NOUNS);
  }

  const base = `${adj}-${nounA}-${nounB}`;
  if (prefix) {
    const cleanPrefix = prefix.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 14);
    return cleanPrefix ? `${cleanPrefix}-${base}` : base;
  }
  return base;
}
