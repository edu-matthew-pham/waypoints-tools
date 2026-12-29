// Five changes in a row to the café app, small to big, in an owner's words: the same words for both models and both ways of making it.
// After each: does the new thing work, does everything from before still work, and is what the owner typed in still there?
const BACK = 'with a Back button that goes to Menu';
export const CHANGES = [
  { id: 'warning', size: 'small', ask: 'Change the warning from 30% to 28%. Warn me when the cost to make is over 28% of the price, and work out the suggested price with 28% as well. Change the words that say 30% to say 28%.' },
  { id: 'sorted', size: 'small', ask: 'On the Menu screen, put the item with the highest share of price at the top, then the next highest, and so on. Keep them in that order when prices change.' },
  { id: 'suppliers', size: 'medium', ask: `Add a supplier to each ingredient. Put a Supplier box where I change an ingredient. Then add a Suppliers button on Menu that opens a new Suppliers screen, ${BACK}. On it I choose from a list called Supplier, and see the ingredients that come from that supplier and what each one costs. In the examples, Avocado comes from Green Grocer and Bread slice comes from Corner Bakery.` },
  { id: 'sales', size: 'big', ask: `Let me record what's sold each day. Add a Sales button on Menu that opens a new Sales screen, ${BACK}. It needs a Day box for the date, an Item list to choose from, a How many sold box and a Record sale button. Under those, show Best earners: each item I've sold, how many were sold in total and the money it made, with the one that made the most money at the top. Money made is the price minus the cost to make, times how many were sold, using today's price and cost. Start with no sales.` },
  { id: 'stock', size: 'big', ask: 'Keep track of stock. Every ingredient starts with 20 in stock, including the ones I have now. Add an In stock box where I change an ingredient. When I record a sale, take what those items used off the stock. On the Suppliers screen, show how many are in stock beside each ingredient, and say Order more beside any that has fewer than 10.' },
];

const suppliers = (name, from) => ['Press Suppliers', `Choose ${from} in Supplier`, `See ${name}`];
const sale = (item, n) => ['Type 6 May 2027 in Day', `Choose ${item} in Item`, `Type ${n} in How many sold`, 'Press Record sale'];
const pct = (at) => (at >= 1 ? '28%' : '30%');

// The jobs from each model's own plan, and the answers that change with the warning. at: how many changes have been made.
export const JOBS = {
  haiku: (at) => {
    const w = pct(at), now = at >= 1;
    return [
      ['Fix an item that is over', [`See 1 in Items over ${w}`, 'Tap Bread roll', 'See $1.00 in Cost to make', 'See 33% in Share of price', `See Over ${w} in Price warning`, 'See $4 in Suggested price', 'Type 4 in Price', 'See 25% in Share of price', 'See OK in Price warning', 'Press Save', `See 0 in Items over ${w}`]],
      ['Add a new item', ['Press New item', 'Type Double avocado toast in Item', 'Choose Avocado in Ingredient', 'Type 2 in Amount', 'Press Add line', 'See $5.00 in Cost to make', 'Type 14 in Price', 'See 36% in Share of price', `See Over ${w} in Price warning`, `See ${now ? '$18' : '$17'} in Suggested price`, 'Press Save', `See 2 in Items over ${w}`]],
      ['Check an item that is fine', ['Tap Avocado toast', 'See $2.50 in Cost to make', 'See 18% in Share of price', 'See OK in Price warning']],
    ];
  },
  sonnet: (at) => {
    const w = pct(at), now = at >= 1;
    return [
      ['Check an item and fix its price', ['Tap Avocado toast', 'See $5.10 in Cost to make', 'See 36.4% in Share of price', `See Over ${w}`, `See ${now ? '$19' : '$17'} in Price to charge`, `Type ${now ? 19 : 17} in Sell price`, `See ${now ? '26.8%' : '30.0%'} in Share of price`, 'See OK', 'Press Save item']],
      ['An ingredient goes up in price', ['Press Ingredients', 'Tap Avocado', 'See Avocado toast in Used in', 'Type 3 in Price each', 'Press Save ingredient', 'Press Back to menu', 'Tap Avocado toast', 'See $5.60 in Cost to make', 'See 40.0% in Share of price', `See Over ${w}`, `See ${now ? '$20' : '$19'} in Price to charge`]],
      ['Add a new menu item', ['Press New item', 'Type Feta toast in Item', 'Type 8 in Sell price', 'Choose Bread slice in Ingredient', 'Type 2 in How many', 'Press Put in item', 'Choose Feta serve in Ingredient', 'Type 1 in How many', 'Press Put in item', 'See $2.60 in Cost to make', 'See 32.5% in Share of price', `See Over ${w}`, `See ${now ? '$10' : '$9'} in Price to charge`, 'Press Save item']],
    ];
  },
};

// What each change should do, tried from the example rows. Earlier ones are tried again after every later change
const NEW = {
  haiku: {
    warning: ['Tap Bread roll', 'Type 3.5 in Price', 'See 29% in Share of price', 'See Over 28% in Price warning', 'See $4 in Suggested price'],
    sorted: ['See Bread roll above Avocado toast', 'Tap Bread roll', 'Type 10 in Price', 'Press Save', 'See Avocado toast above Bread roll'],
    suppliers: [...suppliers('Avocado', 'Green Grocer'), 'See $2.50 or 2.5 in Avocado', 'Choose Corner Bakery in Supplier', 'See $0.50 or 0.5 in Bread slice', 'Press Back', 'See Items over 28%'],
    sales: ['Press Sales', ...sale('Bread roll', 2), 'See $4 or 4 in Bread roll', ...sale('Avocado toast', 1), 'See $11.50 or 11.5 in Avocado toast', 'See Avocado toast above Bread roll', ...sale('Bread roll', 5), 'See 7 in Bread roll', 'See $14 or 14 in Bread roll', 'See Bread roll above Avocado toast', 'Press Back', 'See Items over 28%'],
    stock: ['Press Sales', ...sale('Bread roll', 6), 'Press Back', ...suppliers('Bread slice', 'Corner Bakery'), 'See 8 in Bread slice', 'See Order more in Bread slice', 'Choose Green Grocer in Supplier', 'See 20 in Avocado', "Don't see Order more in Avocado", 'Press Back', 'Press Ingredients', 'Tap Bread slice', 'Type 30 in In stock', 'Press Save', 'Press Back', ...suppliers('Bread slice', 'Corner Bakery'), 'See 30 in Bread slice', "Don't see Order more in Bread slice"],
  },
  sonnet: {
    warning: ['Tap Avocado toast', 'Type 17 in Sell price', 'See 30.0% in Share of price', 'See Over 28%', 'See $19 in Price to charge'],
    sorted: ['See Avocado toast above Eggs on toast', 'Tap Avocado toast', 'Type 40 in Sell price', 'Press Save item', 'See Eggs on toast above Avocado toast'],
    suppliers: [...suppliers('Avocado', 'Green Grocer'), 'See $2.50 or 2.5 in Avocado', 'Choose Corner Bakery in Supplier', 'See $0.50 or 0.5 in Bread slice', 'Press Back', 'See Eggs on toast'],
    sales: ['Press Sales', ...sale('Eggs on toast', 1), 'See $9.80 or 9.8 in Eggs on toast', ...sale('Avocado toast', 2), 'See $17.80 or 17.8 in Avocado toast', 'See Avocado toast above Eggs on toast', ...sale('Eggs on toast', 2), 'See 3 in Eggs on toast', 'See $29.40 or 29.4 in Eggs on toast', 'See Eggs on toast above Avocado toast', 'Press Back', 'See Eggs on toast'],
    stock: ['Press Sales', ...sale('Eggs on toast', 6), 'Press Back', ...suppliers('Bread slice', 'Corner Bakery'), 'See 8 in Bread slice', 'See Order more in Bread slice', 'Choose Green Grocer in Supplier', 'See 20 in Avocado', "Don't see Order more in Avocado", 'Press Back', 'Press Ingredients', 'Tap Bread slice', 'Type 30 in In stock', 'Press Save ingredient', 'Press Back to menu', ...suppliers('Bread slice', 'Corner Bakery'), 'See 30 in Bread slice', "Don't see Order more in Bread slice"],
  },
};
export const newJobs = (model, at) => CHANGES.slice(0, at).map((c) => [c.id, NEW[model][c.id]]);

// The owner's own records: typed in before the first change, and used after every one, in the same browser. Buttered toast is theirs.
export const OWNER = {
  haiku: [
    ['Press Ingredients', 'Press New ingredient', 'Type Butter in Name', 'Type 0.40 in Cost each', 'Press Save', 'Press Back', 'Press New item', 'Type Buttered toast in Item', 'Choose Bread slice in Ingredient', 'Type 2 in Amount', 'Press Add line', 'Choose Butter in Ingredient', 'Type 1 in Amount', 'Press Add line', 'See $1.40 in Cost to make', 'Type 7 in Price', 'Press Save', 'See Buttered toast'],
    ['Tap Buttered toast', 'See $1.40 in Cost to make', 'See 20% in Share of price', 'See OK in Price warning', 'Type 6 in Price', 'See 23% in Share of price', 'Press Save', 'See Buttered toast'],
    ['See Bread roll above Buttered toast', 'See Buttered toast above Avocado toast'],
    ['Press Ingredients', 'Tap Butter', 'Type Dairy Direct in Supplier', 'Press Save', 'Press Back', ...suppliers('Butter', 'Dairy Direct'), 'See $0.40 or 0.4 in Butter', 'Press Back', 'Tap Buttered toast', 'See $1.40 in Cost to make', 'See 23% in Share of price'],
    ['Press Sales', ...sale('Buttered toast', 2), 'See $9.20 or 9.2 in Buttered toast', 'Press Back', ...suppliers('Butter', 'Dairy Direct')],
    [...suppliers('Butter', 'Dairy Direct'), 'See 20 in Butter', "Don't see Order more in Butter", 'Press Back', 'Press Sales', 'See $9.20 or 9.2 in Buttered toast', ...sale('Buttered toast', 5), 'See 7 in Buttered toast', 'See $32.20 or 32.2 in Buttered toast', 'Press Back', ...suppliers('Butter', 'Dairy Direct'), 'See 15 in Butter', "Don't see Order more in Butter"],
  ],
  sonnet: [
    ['Press Ingredients', 'Press New ingredient', 'Type Butter in Ingredient name', 'Type 0.40 in Price each', 'Press Save ingredient', 'Press Back to menu', 'Press New item', 'Type Buttered toast in Item', 'Type 7 in Sell price', 'Choose Bread slice in Ingredient', 'Type 2 in How many', 'Press Put in item', 'Choose Butter in Ingredient', 'Type 1 in How many', 'Press Put in item', 'See $1.40 in Cost to make', 'Press Save item', 'See Buttered toast'],
    ['Tap Buttered toast', 'See $1.40 in Cost to make', 'See 20.0% in Share of price', 'See OK', 'Type 6 in Sell price', 'See 23.3% in Share of price', 'Press Save item', 'See Buttered toast'],
    ['See Avocado toast above Buttered toast', 'See Buttered toast above Eggs on toast'],
    ['Press Ingredients', 'Tap Butter', 'Type Dairy Direct in Supplier', 'Press Save ingredient', 'Press Back to menu', ...suppliers('Butter', 'Dairy Direct'), 'See $0.40 or 0.4 in Butter', 'Press Back', 'Tap Buttered toast', 'See $1.40 in Cost to make', 'See 23.3% in Share of price'],
    ['Press Sales', ...sale('Buttered toast', 2), 'See $9.20 or 9.2 in Buttered toast', 'Press Back', ...suppliers('Butter', 'Dairy Direct')],
    [...suppliers('Butter', 'Dairy Direct'), 'See 20 in Butter', "Don't see Order more in Butter", 'Press Back', 'Press Sales', 'See $9.20 or 9.2 in Buttered toast', ...sale('Buttered toast', 5), 'See 7 in Buttered toast', 'See $32.20 or 32.2 in Buttered toast', 'Press Back', ...suppliers('Butter', 'Dairy Direct'), 'See 15 in Butter', "Don't see Order more in Butter"],
  ],
};
