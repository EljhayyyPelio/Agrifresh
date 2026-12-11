// Photo-less products get a friendly emoji on a category-tinted background. Pure functions, so
// the server-rendered catalog and the client cards always draw the same thing.
const BY_NAME = [
  ["sweet potato", "🍠"], ["potato", "🥔"], ["spring onion", "🌱"], ["onion", "🧅"], ["garlic", "🧄"],
  ["ginger", "🌿"], ["cassava", "🌰"], ["taro", "🌰"], ["carrot", "🥕"], ["radish", "🌱"],
  ["pechay", "🥬"], ["kangkong", "🥬"], ["lettuce", "🥬"], ["cabbage", "🥬"], ["mustard", "🥬"],
  ["spinach", "🥬"], ["banana", "🍌"], ["mango", "🥭"], ["papaya", "🍈"], ["pineapple", "🍍"],
  ["watermelon", "🍉"], ["calamansi", "🍊"], ["pomelo", "🍋"], ["avocado", "🥑"], ["basil", "🌿"],
  ["mint", "🌿"], ["lemongrass", "🌾"], ["coriander", "🌿"], ["string beans", "🌱"],
  ["mongo", "🥜"], ["eggplant", "🍆"], ["squash", "🎃"], ["bitter gourd", "🥒"],
  ["bottle gourd", "🥒"], ["chayote", "🍐"], ["okra", "🥒"], ["cucumber", "🥒"],
  ["bell pepper", "🌶️"], ["tomato", "🍅"], ["corn", "🌽"],
];
const BY_CATEGORY = { 1: "🥬", 2: "🥕", 3: "🍎", 4: "🌿", 5: "🌱", 6: "🎃" };
const TINTS = {
  1: ["#e3f3d3", "#c4e5a8"],
  2: ["#fde8cf", "#f9cd9c"],
  3: ["#fde0d9", "#f8bfb2"],
  4: ["#dff3e6", "#b7e3c8"],
  5: ["#f3efcf", "#e4dc9c"],
  6: ["#fdeec2", "#f6d98a"],
};

export function productArt(name = "", categoryId) {
  const n = String(name).toLowerCase();
  const hit = BY_NAME.find(([word]) => n.includes(word));
  const [a, b] = TINTS[categoryId] ?? ["#e8f1e2", "#cfe3c4"];
  return {
    emoji: hit ? hit[1] : (BY_CATEGORY[categoryId] ?? "🥬"),
    background: `linear-gradient(145deg, ${a}, ${b})`,
  };
}

export const categoryEmoji = (id) => BY_CATEGORY[id] ?? "🧺";
