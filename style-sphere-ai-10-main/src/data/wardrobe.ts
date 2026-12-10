export const categories = [
  "All",
  "Upper Wear",
  "Bottom Wear",
  "Footwear",
  "Accessories",
  "Outerwear",
] as const;

export const itemCategories = categories.filter((c) => c !== "All");

export const seasons = ["All Season", "Summer", "Winter", "Autumn", "Spring"] as const;

export const swatches = [
  { name: "Off White", value: "oklch(0.96 0.01 90)" },
  { name: "Cream", value: "oklch(0.92 0.03 85)" },
  { name: "Sand", value: "oklch(0.86 0.04 78)" },
  { name: "Taupe", value: "oklch(0.7 0.03 70)" },
  { name: "Olive", value: "oklch(0.55 0.06 120)" },
  { name: "Navy", value: "oklch(0.35 0.07 260)" },
  { name: "Denim", value: "oklch(0.5 0.06 250)" },
  { name: "Black", value: "oklch(0.24 0.01 280)" },
  { name: "Grey", value: "oklch(0.7 0.01 260)" },
  { name: "Gold", value: "oklch(0.82 0.11 85)" },
];
