/**
 * Menu data — Eat On, by The Food Table Ltd.
 *
 * Transcribed from the shop's price list (December 2026). Descriptions stay
 * close to the original wording so the site and the menu agree.
 *
 * Shape mirrors the reference platform:
 *
 *   category  →  item  →  sizes[]        (the size carries the price)
 *                      →  modifierGroups[]
 *
 * "MAKE IT A MEAL" is deliberately a *size*, not a modifier: the board prices
 * it as +£2.49 on the item, and a size keeps the basket line to a single
 * priced selection.
 *
 * `orderTypes` on an item restricts where it can be sold. Items that omit it
 * are available on every order type.
 */

/** "MAKE IT A MEAL — £2.49" (fries and a can). */
export const MEAL_UPCHARGE = 2.49;

const round2 = (value) => Math.round(value * 100) / 100;

/** The two-size meal-upgrade pattern used by every main. */
function mealSizes(single) {
  return [
    { id: 'single', name: 'On its own', price: single },
    {
      id: 'meal',
      name: 'Make it a meal',
      price: round2(single + MEAL_UPCHARGE),
      note: `Adds fries and a drink (+£${MEAL_UPCHARGE.toFixed(2)})`,
    },
  ];
}

function one(name, price) {
  return [{ id: 'std', name, price }];
}

/** Nuggets and poppers: three portion sizes, each with or without the meal. */
function pieceSizes() {
  return [
    [6, 3.99],
    [8, 4.99],
    [10, 5.99],
  ].flatMap(([pieces, price]) => [
    { id: `${pieces}pc`, name: `${pieces} pcs`, price },
    {
      id: `${pieces}pc-meal`,
      name: `${pieces} pcs meal`,
      price: round2(price + MEAL_UPCHARGE),
      note: `Adds fries and a drink (+£${MEAL_UPCHARGE.toFixed(2)})`,
    },
  ]);
}

function category(id, name, displayOrder, emoji, description) {
  return { id, name, displayOrder, emoji, description, imageId: null };
}

function item(id, categoryId, name, emoji, sizes, modifierGroups, description, extra = {}) {
  return { id, categoryId, name, description, emoji, imageId: null, sizes, modifierGroups, ...extra };
}

export const seedCategories = [
  // Ids are permanent (photos and past orders point at them), so a few are
  // older than the heading now printed on the menu.
  category('beef-burgers', 'UFO', 1, '🍔', 'Freshly ground meat patties and nicely seasoned meat.'),
  category('chicken-burgers', 'Crispy Crunch', 2, '🍗', 'Freshly ground meat patties and nicely battered meat.'),
  category('kids-meal', 'Kids Meal', 3, '🧒', 'Nutritious finger food.'),
  category('add-ons', 'Add Ons', 4, '🧀', ''),
  category('cheesy-rascal', 'Fries', 5, '🍟', 'Give kick to your meal.'),
  category('beverages', 'Beverages', 6, '🥤', 'End up your meal.'),
  category('flavoured-rice', 'Chinese: Flavoured Rice', 7, '🍚', 'Indo-Pak fusion.'),
  category('gravies', "Chinese: Gravy's", 8, '🍛', 'Indo-Pak fusion.'),
  category('flaky-bites', 'Flaky Bites', 9, '🥙', ''),
  category('wraps', 'Wraps', 10, '🌯', ''),
];

/**
 * Option groups, derived from the choices the menu actually offers.
 */
export const seedModifierGroups = {
  sauceChoice: {
    id: 'sauceChoice',
    name: 'Choose your sauce',
    min: 1,
    max: 1,
    options: [
      { id: 'ketchup', name: 'Ketchup', price: 0 },
      { id: 'chilli', name: 'Chilli', price: 0 },
      { id: 'algerian', name: 'Algerian Sauce', price: 0 },
      { id: 'mayonnaise', name: 'Mayonnaise', price: 0 },
    ],
  },

  // The Crispy Crunch has no chilli sauce; the Firey one does.
  crispySauce: {
    id: 'crispySauce',
    name: 'Choose your sauce',
    min: 1,
    max: 1,
    options: [
      { id: 'ketchup', name: 'Tomato Ketchup', price: 0 },
      { id: 'algerian', name: 'Algerian Sauce', price: 0 },
      { id: 'mayonnaise', name: 'Mayonnaise', price: 0 },
    ],
  },

  wrapSauce: {
    id: 'wrapSauce',
    name: 'Choose your sauce',
    min: 1,
    max: 1,
    options: [
      { id: 'green-chutney', name: 'Green Chutney', price: 0 },
      { id: 'garlic-mayo', name: 'Garlic Mayo', price: 0 },
    ],
  },

  /*
   * Optional by necessity: "Make it a meal" is a size, and the configurator
   * cannot yet show a group for one size only. Left at min 0 so it never
   * blocks Add to basket for someone ordering the item on its own.
   */
  mealDrink: {
    id: 'mealDrink',
    name: 'Meal drink — if you are making it a meal',
    min: 0,
    max: 1,
    options: [
      { id: 'coke', name: 'Coca-Cola', price: 0 },
      { id: 'diet-coke', name: 'Diet Coke', price: 0 },
      { id: 'pepsi', name: 'Pepsi', price: 0 },
      { id: 'fanta', name: 'Fanta', price: 0 },
      { id: '7up', name: '7up', price: 0 },
      { id: 'water', name: 'Water', price: 0 },
      { id: 'juice', name: 'Orange Juice', price: 0 },
    ],
  },

  extraDips: {
    id: 'extraDips',
    name: 'Give a kick to your fries',
    min: 0,
    max: 1,
    options: [{ id: 'peri-salt', name: 'Peri Peri Salt', price: 0.5 }],
  },

  extraSauce: {
    id: 'extraSauce',
    name: 'Extra sauce',
    min: 0,
    max: 7,
    options: [
      { id: 'mayo-garlic', name: 'Mayo Garlic Sauce', price: 1 },
      { id: 'chilli-garlic', name: 'Chilli Garlic Sauce', price: 1 },
      { id: 'ketchup', name: 'Tomato Ketchup', price: 1 },
      { id: 'green-chutney', name: 'Green Chutney', price: 1 },
      { id: 'algerian', name: 'Algerian Sauce', price: 1 },
      { id: 'bbq', name: 'BBQ Sauce', price: 1 },
      { id: 'peri-peri', name: 'Peri Peri Sauce', price: 1 },
    ],
  },

  softDrinkChoice: {
    id: 'softDrinkChoice',
    name: 'Which drink?',
    min: 1,
    max: 1,
    options: [
      { id: 'coke', name: 'Coca-Cola', price: 0 },
      { id: 'diet-coke', name: 'Diet Coke', price: 0 },
      { id: 'pepsi', name: 'Pepsi', price: 0 },
      { id: 'fanta', name: 'Fanta', price: 0 },
      { id: '7up', name: '7up', price: 0 },
    ],
  },
};

export const seedMenuItems = [
  // ── UFO ──────────────────────────────────────────────────────────────────
  item('holy-smash', 'beef-burgers', 'Holy Smash', '🍔', mealSizes(6.99), ['sauceChoice', 'mealDrink'],
    'Marinated organic Angus beef patty, topped with caramelised onions, lettuce and a slice of cheese, with your choice of ketchup, chilli sauce, Algerian sauce or mayonnaise, served in a freshly toasted brioche bun.',
    { popular: true }),
  item('bbq-royale', 'beef-burgers', 'BBQ Royale', '🍔', mealSizes(6.99), ['sauceChoice', 'mealDrink'],
    'Marinated organic Angus beef patty with a hint of BBQ sauce, topped with caramelised onions, lettuce and a slice of cheese, with your choice of ketchup, chilli sauce, Algerian sauce or mayonnaise, served in a freshly toasted brioche bun.'),

  // ── Crispy Crunch ────────────────────────────────────────────────────────
  item('crispy-crunch', 'chicken-burgers', 'The Crispy Crunch', '🍔', mealSizes(5.99), ['crispySauce', 'mealDrink'],
    'Freshly fried battered chicken fillet in a freshly toasted seeded burger bun with lettuce, served with your choice of tomato ketchup, Algerian sauce or mayonnaise.',
    { popular: true }),
  item('firey-crispy-crunch', 'chicken-burgers', 'Firey Crispy Crunch', '🌶️', mealSizes(5.99), ['sauceChoice', 'mealDrink'],
    'Freshly fried battered chicken fillet in a freshly toasted seeded burger bun with lettuce, served with your choice of tomato ketchup, chilli sauce, Algerian sauce or mayonnaise.'),

  // ── Kids Meal ────────────────────────────────────────────────────────────
  item('chicken-nuggets', 'kids-meal', 'Chicken Nuggets', '🍗', pieceSizes(), ['mealDrink'], ''),
  item('chicken-poppers', 'kids-meal', 'Chicken Poppers', '🍗', pieceSizes(), ['mealDrink'], ''),

  // ── Add Ons ──────────────────────────────────────────────────────────────
  item('hash-brown', 'add-ons', 'Hash Browns', '🥔', one('5 pcs', 3.99), [], ''),
  item('chilli-cheese-bites', 'add-ons', 'Chilli Cheese Bites', '🧀', one('5 pcs', 3.99), [], ''),
  item('chilli-cheese-nuggets', 'add-ons', 'Chilli & Cheese Nuggets', '🌶️', one('5 pcs', 3.99), [], ''),
  item('mozzarella-sticks', 'add-ons', 'Mozzarella Sticks', '🧀', one('5 pcs', 3.99), [], ''),

  // ── Fries ────────────────────────────────────────────────────────────────
  item('cheesy-rascal', 'cheesy-rascal', 'Cheesy Rascal', '🧀', one('Serve', 6.99), [],
    'Freshly fried fries loaded with marinated chicken chunks, pizza sauce, jalapenos, capsicum, and topped with mozzarella cheese, mayonnaise and chilli garlic.',
    { popular: true }),
  item('fries', 'cheesy-rascal', 'Plain Fries', '🍟', one('Serve', 3.99), ['extraDips', 'extraSauce'], '',
    { popular: true }),

  // ── Beverages ────────────────────────────────────────────────────────────
  item('soft-drinks', 'beverages', 'Fizzy Drinks', '🥤', one('Can', 1.29), ['softDrinkChoice'], ''),
  item('juice', 'beverages', 'Juice', '🧃', one('Bottle', 1.29), [], ''),
  item('water', 'beverages', 'Water', '💧', one('Bottle', 1.0), [], ''),

  // ── Chinese: Flavoured Rice ──────────────────────────────────────────────
  item('chicken-fried-rice', 'flavoured-rice', 'Chicken Fried Rice', '🍚', one('Serve', 6.99), [],
    'Fragrant long-grain rice, high-heat wok stir fried with freshly battered flavoured chicken chunks and freshly cut vegetables.'),
  item('mushroom-fried-rice', 'flavoured-rice', 'Mushroom Fried Rice', '🍄', one('Serve', 4.99), [],
    'Fragrant long-grain rice, high-heat wok stir fried with mushrooms and soy seasoning sauce.'),
  item('egg-fried-rice', 'flavoured-rice', 'Egg Fried Rice', '🍳', one('Serve', 5.99), [],
    'Fragrant long-grain rice, high-heat wok tossed with scrambled eggs and freshly cut vegetables.'),

  // ── Chinese: Gravy's ─────────────────────────────────────────────────────
  item('chicken-schezwan', 'gravies', 'Spicy Chicken Schezwan', '🍛', one('Serve', 5.99), [],
    'Authentic Indo-Pak Chinese flavours with a kick.'),
  item('chicken-manchurian', 'gravies', 'Sweet & Sour Chicken Manchurian', '🍛', one('Serve', 5.99), [],
    'Perfect harmony of sweet & tangy.'),

  // ── Flaky Bites ──────────────────────────────────────────────────────────
  item('cheesy-bbq-pockets', 'flaky-bites', 'Cheesy BBQ Creamy Chicken Pockets', '🥙', one('Serve', 6.99), [],
    'Rou-Jia-Mo filled with hand marinated creamy chicken cubes, chopped jalapenos, capsicum & onions, cheese, Algerian sauce and mayo garlic.'),
  item('spicy-bbq-pockets', 'flaky-bites', 'Spicy BBQ Chicken Pockets', '🥙', one('Serve', 6.99), [],
    'Rou-Jia-Mo filled with hand marinated spicy BBQ chicken cubes, chopped jalapenos, capsicum & chopped onions, cheese, Algerian sauce and mayo garlic.'),

  // ── Wraps ────────────────────────────────────────────────────────────────
  item('malai-boti-wrap', 'wraps', 'Chicken Malai Boti', '🌯', one('Serve', 5.99), ['wrapSauce'],
    'Tortilla filled with hand marinated creamy BBQ chicken cubes, sliced onions, and green chutney or garlic mayo.'),
  item('bihari-boti-wrap', 'wraps', 'Chicken Bihari Boti', '🌯', one('Serve', 5.99), ['wrapSauce'],
    'Tortilla filled with hand marinated spicy BBQ chicken cubes, sliced onions, and green chutney or garlic mayo.'),
];

// ── Pure helpers ───────────────────────────────────────────────────────────
// These take the data they need so they work against either the seeds or the
// live catalog from the repository.

/** Cheapest size price — what the menu card advertises. */
export function fromPrice(item) {
  return Math.min(...item.sizes.map((size) => size.price));
}

/** An item with no `orderTypes` is sold on every order type. */
export function isItemAvailableFor(item, orderType) {
  if (!item?.orderTypes) return true;
  return item.orderTypes.includes(orderType);
}

/** Resolve an item's modifier-group ids against a group map. */
export function resolveModifierGroups(item, groups) {
  return (item?.modifierGroups ?? []).map((id) => groups[id]).filter(Boolean);
}

export function sortByDisplayOrder(list) {
  return [...list].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
}

/** An item is on the menu unless it has been explicitly unpublished. */
export function isPublished(item) {
  return item.isPublished !== false;
}

/**
 * Plain-English summary of a group's selection rule.
 *
 * Shared by the item modal and the admin editor so a rule can never be
 * described one way to the customer and another to the shop.
 */
export function describeGroupRule(group) {
  const min = group?.min ?? 0;
  const max = group?.max ?? 1;

  if (min === 0) {
    return max === 1 ? 'Optional · choose 1' : `Optional · up to ${max}`;
  }
  if (min === max) {
    return min === 1 ? 'Required · choose 1' : `Required · choose exactly ${min}`;
  }
  return `Required · choose ${min}–${max}`;
}
