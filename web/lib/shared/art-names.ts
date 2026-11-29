// Fun, art-themed display names for new accounts ("Cobalt Easel", "Velvet Fresco"). Users can't type their own
// name at sign-up: they accept a generated one or reroll as often as they like. The server only accepts names
// built from these lists (isArtName), so the field can't be used to type something else.

export const ADJECTIVES = [
  "Amber", "Azure", "Bold", "Burnt", "Cerulean", "Charcoal", "Cobalt", "Copper", "Crimson", "Dappled",
  "Dreamy", "Gilded", "Glazed", "Golden", "Hushed", "Indigo", "Ivory", "Jade", "Linen", "Lucid",
  "Luminous", "Marbled", "Misty", "Moonlit", "Mossy", "Ochre", "Olive", "Opal", "Painted", "Pastel",
  "Quiet", "Rustic", "Saffron", "Sage", "Sepia", "Sienna", "Silver", "Slate", "Smoky", "Sunlit",
  "Teal", "Tender", "Umber", "Velvet", "Verdant", "Violet", "Wandering", "Whimsical", "Wild", "Woven",
];

export const NOUNS = [
  "Brush", "Canvas", "Chisel", "Collage", "Contour", "Easel", "Etching", "Fresco", "Gesso", "Glaze",
  "Gouache", "Hue", "Inkwell", "Kiln", "Linocut", "Loom", "Lustre", "Mosaic", "Mural", "Muse",
  "Nib", "Palette", "Pastel", "Patina", "Pigment", "Plinth", "Portrait", "Print", "Quill", "Sculpt",
  "Sketch", "Spindle", "Stencil", "Still Life", "Stipple", "Stroke", "Studio", "Tapestry", "Tempera", "Texture",
  "Thread", "Tint", "Vase", "Vellum", "Vignette", "Watercolour", "Weave", "Woodcut", "Diptych", "Sonnet",
];

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** A new random name, different from `previous` if given. */
export function randomArtName(previous?: string): string {
  for (let i = 0; i < 10; i++) {
    const adj = pick(ADJECTIVES);
    const noun = pick(NOUNS);
    if (adj === noun) continue; // e.g. "Pastel Pastel"
    const name = `${adj} ${noun}`;
    if (name !== previous) return name;
  }
  return `${ADJECTIVES[0]} ${NOUNS[0]}`;
}

/** True if `name` is "<adjective> <noun>" from the lists above. */
export function isArtName(name: string): boolean {
  const adj = ADJECTIVES.find((a) => name.startsWith(`${a} `));
  return !!adj && NOUNS.includes(name.slice(adj.length + 1));
}
