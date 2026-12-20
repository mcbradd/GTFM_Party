import type { Inherit } from "./lexicon";
import type { Traits } from "./words";

// Register a serving as one pickup. A slice keeps the food's effects,
// while its container changes the drawing and never becomes extra cargo.
export function addPortions(nouns: Map<string, Traits>, servings: Map<string, string>) {
  function portion(food: string, name: string, dish?: Traits["dish"]) {
    const base = nouns.get(food);
    if (!base) throw Error("Missing food: " + food);
    if (!nouns.has(name)) {
      const item: Traits = { ...base, dish: base.dish ?? dish, concept: "food" };
      if (dish) {
        item.w = dish === "plate" ? 62 : 50;
        item.h = dish === "plate" ? 32 : 40;
        // Soup in a mug is drunk. A bowl is eaten with a spoon.
        if (item.vessel === "mug") {
          item.dish = "soup";
          item.vessel = undefined;
          item.drinkable = false;
          const meat = food === "chicken soup";
          item.lure = meat ? "meat" : "produce";
          item.flavor = meat ? "meat" : "vegetable";
          if (food === "tomato soup") item.color = "#e84a30";
        }
      }
      nouns.set(name, item);
    }
    servings.set(name, food);
  }
  function serve(names: string, kinds: string) {
    for (const food of names.split("|")) {
      for (const kind of kinds.split("|")) {
        const dish = kind === "bowl" || kind === "plate" ? kind : undefined;
        portion(food, kind + " of " + food, dish);
        if (kind === "slice" || kind === "wedge") portion(food, food + " " + kind);
      }
    }
  }
  serve(
    "pizza|cheese pizza|pepperoni pizza|bread|white bread|wheat bread|rye bread|garlic bread|sourdough|toast|buttered toast|french toast|cake|birthday cake|chocolate cake|wedding cake|pound cake|sponge cake|fruitcake|cheesecake|pie|apple pie|pumpkin pie|cherry pie|tart|lasagna|meatloaf",
    "slice|piece|plate",
  );
  serve(
    "cheese|cheddar|swiss cheese|gouda|brie|blue cheese|cheddar cheese|mozzarella|parmesan",
    "slice|piece|wedge|wheel",
  );
  serve("bread|white bread|wheat bread|rye bread|garlic bread|sourdough", "loaf");
  serve(
    "apple|green apple|red apple|pear|banana|peach|plum|orange|lemon|lime|grapefruit|watermelon|melon|pineapple|mango|kiwi|avocado|tomato|cucumber|carrot",
    "slice|piece",
  );
  serve(
    "soup|tomato soup|chicken soup|broth|stew|chowder|chili|curry|pho|cereal|breakfast cereal|corn flakes|granola|oats|oatmeal|muesli|popcorn|yogurt|yoghurt|custard|pudding|fruit|fruit salad|mixed nuts|trail mix|cat food|dog food|kibble",
    "bowl",
  );
  serve("ice cream|sorbet|gelato|frozen yogurt", "bowl|scoop");
  serve(
    "rice|white rice|brown rice|pasta|spaghetti|macaroni|mac and cheese|macaroni and cheese|noodles|ramen|ravioli|gnocchi|chips|fries|french fries|potato chips|nachos|salad|coleslaw|mashed potatoes|food",
    "bowl|plate",
  );
  serve(
    "steak|roast beef|fried chicken|grilled chicken|fried fish|grilled fish|bacon|fish and chips|hash browns|tater tots",
    "plate|piece",
  );
  for (const [name, food] of [
    ["loaf", "bread"],
    ["cheese wheel", "cheese"],
    ["cheese block", "cheese"],
    ["piece of fruit", "fruit"],
  ])
    servings.set(name, food);
}

export function kitchen(inherit: Inherit) {
  inherit("apple", "pineapple", { color: "#f6b738", flavor: "fruit" });
  inherit(
    "block",
    "stove|oven|range cooker|gas stove|electric stove|stovetop|pizza oven|wood fired oven|cooker|barbecue|barbeque|bbq|grill|smoker|kiln",
    {
      kitchen: "oven",
      material: "metal",
      w: 82,
      h: 72,
      cookRange: 110,
      color: "#da5941",
    },
  );
  inherit(
    "stove",
    "toaster|toaster oven|microwave|microwave oven|air fryer|deep fryer|waffle iron|hot plate|griddle|panini press|rice cooker|pressure cooker|slow cooker|crock pot|popcorn maker",
    {
      w: 56,
      h: 38,
      cookRange: 82,
      color: "#95baca",
    },
  );
  inherit(
    "block",
    "chef|cook|sous chef|head chef|line cook|short order cook|grill cook|pizza chef|master chef|culinary artist",
    {
      kitchen: "chef",
      w: 42,
      h: 76,
      speed: 68,
      cookRange: 95,
      color: "#fcf7dd",
    },
  );
  inherit(
    "chef",
    "baker|pastry chef|chocolatier|pastry cook|bread maker|bread baker|confectioner|cake decorator",
    { color: "#f8bca9", speed: 43 },
  );
  // Each stage uses the same footprint so a recipe can finish on a crowded platform.
  inherit(
    "block",
    "bread|slice of bread|bread slice|loaf|loaf of bread|white bread|wheat bread|rye bread|sourdough|garlic bread|brioche|baguette|bagel|bun|bread roll|english muffin|pita|flatbread|naan|tortilla|cornbread|pretzel|croissant",
    {
      kitchen: "loaf",
      w: 54,
      h: 30,
      lure: "produce",
      cooksTo: "toast",
      color: "#ffdb88",
    },
  );
  inherit(
    "bread",
    "toast|buttered toast|french toast|crouton|cracker|breadstick|rusk|rice cake|waffle|pancake|flapjack|crepe|biscuit",
    {
      cooksTo: undefined,
      color: "#bc7133",
    },
  );
  inherit(
    "bread",
    "dough|bread dough|sourdough starter|batter|flour|wheat flour|cornmeal|wheat|oats|barley|oatmeal",
    { color: "#fff3ca", cooksTo: "bread" },
  );
  inherit("dough", "cookie dough|gingerbread dough|shortbread dough", { cooksTo: "cookie" });
  inherit(
    "toast",
    "cookie|chocolate chip cookie|gingerbread|gingerbread man|shortbread|oatmeal cookie|brownie|chocolate bar|chocolate|fudge|candy bar|granola bar|granola",
    {
      kitchen: "cookie",
      flavor: "sweet",
      color: "#e99e50",
    },
  );
  inherit("dough", "cake batter|cake mix|muffin mix", { cooksTo: "cake" });
  inherit(
    "toast",
    "cake|birthday cake|chocolate cake|wedding cake|pound cake|fruitcake|sponge cake|cupcake|muffin|cheesecake|pastry|donut|doughnut|eclair|macaron|pie|apple pie|pumpkin pie|cherry pie|tart|pudding|custard",
    {
      kitchen: "layers",
      flavor: "sweet",
      color: "#fa92a7",
      bouncy: true,
    },
  );
  inherit("toast", "corn kernel|popcorn kernel|unpopped popcorn", {
    kitchen: "cookie",
    color: "#ffcb3d",
    cooksTo: "popcorn",
    w: 49,
    h: 24,
  });
  inherit(
    "toast",
    "popcorn|kettle corn|caramel corn|puffed rice|cotton candy|candy floss|fairy floss|marshmallow|meringue|whipped cream",
    {
      kitchen: "puffs",
      color: "#fff1ba",
      bouncy: true,
      floating: true,
      w: 49,
      h: 24,
    },
  );
  inherit(
    "toast",
    "sandwich|grilled cheese|cheese sandwich|grilled cheese sandwich|pizza|pizza slice|slice of pizza|cheese pizza|pepperoni pizza|quesadilla|nachos|lasagna|mac and cheese|macaroni and cheese|cheese toast|cheese pizza slice",
    {
      kitchen: "layers",
      lure: "cheese",
      color: "#ffb42e",
    },
  );
  inherit("dough", "pizza dough|raw pizza|uncooked pizza", { cooksTo: "pizza" });
  inherit(
    "sandwich",
    "hamburger|burger|cheeseburger|bacon cheeseburger|hot dog|corn dog|chili dog|sausage roll|sub sandwich|club sandwich|ham sandwich|taco|burrito|kebab|kebob|shawarma|meatball sub|meat pie|chicken sandwich",
    {
      lure: "meat",
      color: "#974524",
    },
  );
  inherit(
    "sandwich",
    "veggie burger|vegetable sandwich|salad|fruit salad|coleslaw|veggie wrap|falafel|avocado toast|peanut butter sandwich|peanut butter and jelly sandwich",
    { lure: "produce", color: "#74bf48" },
  );
  inherit(
    "meat",
    "cooked steak|roast|roast beef|roast chicken|fried chicken|grilled chicken|barbecue ribs|ribs|meatball|meatloaf|jerky|fried bacon|cooked meat|brisket|pulled pork|salami|pepperoni|prosciutto|pastrami",
    { kitchen: "cookie", color: "#a75036" },
  );
  inherit(
    "meat",
    "raw meat|raw steak|raw beef|raw chicken|raw pork|raw bacon|ground beef|minced meat|burger patty|pork belly|chicken breast",
    { cooksTo: "cooked meat" },
  );
  inherit(
    "meat",
    "cooked fish|grilled fish|fried fish|fish taco|fish sandwich|tuna sandwich|fish and chips|smoked salmon|salmon fillet|crab cake",
    { kitchen: "layers", lure: "fish", color: "#fa9468" },
  );
  inherit(
    "toast",
    "ice cream|ice cream cone|ice cream sandwich|gelato|sorbet|frozen yogurt|popsicle|ice pop|ice lolly|snow cone|sundae",
    {
      kitchen: "puffs",
      cold: true,
      flavor: "sweet",
      color: "#ffbcd0",
    },
  );
  inherit("ice cream", "milkshake|chocolate shake|strawberry shake|vanilla shake|malt shake", {
    drinkable: true,
  });
  inherit("toast", "canister", {
    kitchen: "jar",
    lure: undefined,
    material: "glass",
    fragile: true,
    w: 35,
    h: 45,
    color: "#b4e8e9",
  });
  inherit(
    "canister",
    "peanut butter|peanut butter jar|nut butter|almond butter|honey|maple syrup|syrup|molasses|caramel|mustard|marmalade|cooking oil|olive oil|vegetable oil",
    { lure: "produce", color: "#df952c" },
  );
  inherit(
    "peanut butter",
    "jam|jelly|jello|fruit preserves|strawberry jam|raspberry jam|grape jelly|ketchup|tomato sauce|salsa|hot sauce|barbecue sauce",
    { color: "#e24262" },
  );
  inherit(
    "peanut butter",
    "yogurt|yoghurt|cream|sour cream|butter|mayonnaise|mayo|sugar|salt|sea salt|rice|white rice|brown rice",
    { color: "#fffce6" },
  );
  inherit(
    "yogurt",
    "milk|coconut milk|almond milk|rice milk|oat milk|soy milk|soymilk|skim milk|whole milk|glass of milk|buttermilk|goat milk",
    { drinkable: true },
  );
  inherit(
    "toast",
    "pasta|spaghetti|macaroni|noodles|ramen|ravioli|dumpling|gnocchi|chips|crisps|fries|french fries|potato chips|baked potato|roast potato|mashed potatoes|hash browns|tater tots",
    { kitchen: "puffs", color: "#ffd470" },
  );

  inherit(
    "block",
    "kettle|tea kettle|teakettle|tea pot|teapot|coffee pot|coffeepot|percolator|camping kettle|water kettle|stovetop kettle|boiler|steam boiler|samovar|cauldron|stockpot|stock pot|saucepan|cooking pot|soup pot",
    {
      vessel: "kettle",
      w: 68,
      h: 53,
      metal: true,
      cooksTo: "whistling kettle",
      color: "#e76349",
    },
  );
  inherit(
    "kettle",
    "electric kettle|hot water dispenser|electric teapot|electric boiler|water heater",
    {
      needsPower: true,
      cooksTo: "wired whistling kettle",
      color: "#61bfd5",
    },
  );
  inherit(
    "kettle",
    "whistling kettle|boiling kettle|steaming kettle|steam whistle|steam horn|whistling teapot",
    {
      cooksTo: undefined,
      instrument: "flute",
      noise: 203,
    },
  );
  inherit(
    "kettle",
    "coffee maker|coffee machine|espresso machine|coffee brewer|espresso maker|cappuccino machine|french press|coffee press",
    {
      needsPower: true,
      cooksTo: "fresh coffee",
      color: "#785450",
    },
  );
  inherit("kettle", "fresh coffee|pot of coffee|brewed coffee", {
    cooksTo: undefined,
    drinkable: true,
    caffeinated: true,
    color: "#a46340",
  });
  inherit(
    "mug",
    "coffee|cup of coffee|coffee mug|coffee cup|travel mug|cup of joe|espresso|espresso cup|double espresso|cappuccino|latte|caffe latte|iced latte|coffee drink|americano|flat white|mocha|macchiato|iced coffee|cold brew|black coffee|cafe au lait|energy drink|energy shot",
    {
      vessel: "mug",
      drinkable: true,
      art: undefined,
      caffeinated: true,
      w: 43,
      h: 35,
      color: "#955e44",
    },
  );
  inherit(
    "coffee",
    "tea|cup of tea|black tea|green tea|white tea|earl grey|oolong|chai|chai latte|matcha|bubble tea|boba|boba tea|iced tea|sweet tea|milk tea|cola|diet cola",
    {
      color: "#74bb66",
    },
  );
  inherit(
    "coffee",
    "ristretto|lungo|cortado|doppio|espresso shot|shot of espresso|filter coffee|drip coffee|coffee with milk|iced americano|iced mocha|iced cappuccino|iced espresso|iced macchiato|iced coffee drink|vanilla latte|caramel latte|pumpkin spice latte|cafe latte|hot coffee|strong coffee|dark roast|black espresso|cold brew coffee|turkish coffee|instant espresso|coffee shake",
  );
  inherit(
    "tea",
    "breakfast tea|english breakfast tea|jasmine tea|masala chai|chai tea|matcha latte|green tea latte|darjeeling|oolong tea|thai tea|iced green tea|lemon tea|peach tea|iced lemon tea|peach iced tea|boba milk tea|taro milk tea|pearl milk tea|tea with milk|pot of tea|hot tea|sweet iced tea|chilled tea",
  );
  inherit("coffee", "caffeine|coffee bean|coffee beans|coffee grounds|instant coffee", {
    drinkable: false,
  });
  inherit("tea", "tea bag|teabag|tea leaves|tea leaf", { drinkable: false });
  inherit(
    "coffee",
    "hot chocolate|cocoa|hot cocoa|chocolate milk|strawberry milk|warm milk|milk drink|eggnog|herbal tea|mint tea|peppermint tea|chamomile tea|decaf|cider|apple cider|broth|soup|tomato soup|chicken soup",
    {
      caffeinated: false,
      color: "#cb8057",
    },
  );
  inherit(
    "hot chocolate",
    "decaf coffee|decaffeinated coffee|decaf latte|decaf espresso|decaf tea|ginger tea|hibiscus tea|fruit tea|rooibos|rooibos tea|herbal infusion|lemon ginger tea|steamed milk|cup of cocoa|cup of hot chocolate|hot milk|vanilla milk|golden milk|spiced cider|hot apple cider",
  );
  inherit("soup", "stew|gravy|chowder", { drinkable: false });
  inherit(
    "hot chocolate",
    "juice|fruit juice|orange juice|apple juice|grape juice|pineapple juice|cranberry juice|tomato juice|lemonade|pink lemonade|limeade|soda|soft drink|pop|soda pop|soda can|root beer|ginger ale|fizzy drink|punch|fruit punch|smoothie|fruit smoothie|protein shake|sports drink|drink|beverage|water bottle|bottled water|cup of water|glass of water|sparkling water|mineral water|coconut water|seltzer|soda water|club soda|tonic water|iced water|ice water|flavored water|flavoured water|mango juice|peach juice|carrot juice|pomegranate juice|pear juice|grapefruit juice|green juice|grape soda|orange soda|cream soda|cherry soda|berry smoothie|banana smoothie|strawberry smoothie|mango smoothie|green smoothie|lassi|mango lassi|horchata|agua fresca|lemon squash|cordial|nectar drink|mocktail|slushie|slushy drink",
    {
      vessel: "glass",
      color: "#ffa841",
      lure: "produce",
    },
  );
  inherit(
    "juice",
    "juice box|juice pouch|juice carton|fruit drink|tropical juice|watermelon juice|cherry juice|lemon juice|lime juice|passion fruit juice|guava juice|papaya juice|kiwi juice|vegetable juice|beet juice|celery juice|pear nectar|orange drink|glass of juice|cup of juice|glass of orange juice|cup of lemonade|iced lemonade|strawberry lemonade|raspberry lemonade|sparkling lemonade|fruit cocktail|fruit cooler|fruit squash|orange squash",
  );
  inherit(
    "juice",
    "sparkling drink|fruit soda|lemon soda|lemon lime soda|orange pop|cherry pop|soda fountain drink|ginger beer|birch beer|root beer float|sparkling cider|grape pop|fizzy pop|cola float|lemon lime drink|cherry limeade",
    { color: "#ef8271" },
  );
  inherit(
    "juice",
    "bottle of water|water flask|water canteen|sports bottle|sports water bottle|drinking bottle|water jug|bottle of juice|bottle of soda|bottle of lemonade|electrolyte drink|energy water|isotonic drink|fitness drink|fruit water|lemon water|cucumber water|filtered water|purified water|chilled water|cold water|still water|distilled water|fizzy water|sparkling mineral water|seltzer water",
    { vessel: "bottle", w: 31, h: 52, color: "#53c8ec" },
  );
}
