import type { StandardConcept } from "@/types/wiki";

/**
 * The ready-made starter set for "Standard concepts" (ICT / price action). Short on purpose: the
 * user edits them into their own words. Importing skips titles the library already has.
 */
export const STANDARD_CONCEPTS: readonly StandardConcept[] = [
  {
    title: "Fair Value Gap (FVG)",
    category: "PD Arrays",
    content:
      "A three-candle imbalance: the wicks of candle 1 and candle 3 do not overlap, leaving a gap across the body of candle 2. Price often returns to rebalance it before continuing.",
    keyRules: [
      "The middle candle is a strong displacement candle",
      "A visible gap between candle 1 and candle 3",
      "Trade it in the direction of the higher timeframe bias",
      "Enter on the retrace into the gap, ideally near its 50%",
    ],
    bestSession: "London Open, NY Open",
    timeframe: "1m to 15m, bias from 1H to 4H",
  },
  {
    title: "Order Block (OB)",
    category: "PD Arrays",
    content:
      "The last opposing candle before a displacement move that breaks structure. Price often reacts when it trades back into that candle's range.",
    keyRules: [
      "Bullish OB: the last down candle before a strong move up",
      "The move after it must break structure",
      "Prefer longs from discount and shorts from premium",
      "Stop beyond the block, entry at its open or 50%",
    ],
    bestSession: "London Open, NY Open",
    timeframe: "5m to 1H",
  },
  {
    title: "Breaker Block",
    category: "PD Arrays",
    content:
      "A failed order block. After price takes liquidity and breaks structure through an order block, that block flips and can act as support or resistance on the retest.",
    keyRules: [
      "Liquidity is taken first",
      "Structure breaks through the old order block",
      "Enter on the retest of the flipped block",
    ],
    bestSession: "NY Open",
    timeframe: "5m to 15m",
  },
  {
    title: "Balanced Price Range (BPR)",
    category: "PD Arrays",
    content:
      "The overlap of a bullish and a bearish fair value gap. The overlapping zone is where price was traded both ways, and it often reacts when revisited.",
    keyRules: [
      "Two opposite FVGs that overlap",
      "The overlap is the zone, not the full gaps",
      "Use it as support or resistance in the bias direction",
    ],
    bestSession: "NY Open",
    timeframe: "5m to 1H",
  },
  {
    title: "Premium and Discount",
    category: "PD Arrays",
    content:
      "A dealing range split at its 50% equilibrium. Above is premium (look to sell), below is discount (look to buy).",
    keyRules: [
      "Mark the range from the swing low to the swing high",
      "Buy in discount, sell in premium, in line with the bias",
      "The 50% level is the reference for fair price",
    ],
    bestSession: "",
    timeframe: "15m to 4H",
  },
  {
    title: "Break of Structure (BOS)",
    category: "Market Structure",
    content:
      "A candle body closing beyond the previous swing high (uptrend) or swing low (downtrend). It confirms the trend continues.",
    keyRules: [
      "Use closes, not wicks",
      "Break a swing that matters, not noise",
      "Look for entries on the pullback after it",
    ],
    bestSession: "",
    timeframe: "5m to 1H",
  },
  {
    title: "Market Structure Shift (MSS)",
    category: "Market Structure",
    content:
      "The first break of a swing against the prior trend after a liquidity sweep, made with displacement. It signals a possible reversal.",
    keyRules: [
      "Liquidity is swept before the shift",
      "The break is made with displacement",
      "It usually leaves a fair value gap to trade back into",
    ],
    bestSession: "London Open, NY Open",
    timeframe: "1m to 15m",
  },
  {
    title: "Buy-side and Sell-side Liquidity",
    category: "Market Structure",
    content:
      "Resting orders above swing highs (buy-side) and below swing lows (sell-side): equal highs and lows, previous day, week and session extremes. Price is drawn to them.",
    keyRules: [
      "Mark equal highs and lows and the previous day / week high and low",
      "Ask which side is more likely to be taken next",
      "A swept level is a signal to look for the reaction, not to chase",
    ],
    bestSession: "",
    timeframe: "15m to Daily",
  },
  {
    title: "Liquidity Sweep",
    category: "Market Structure",
    content:
      "Price trades beyond a liquidity level, then closes back inside the range. It takes the stops and gives the reversal setup its fuel.",
    keyRules: [
      "Wick beyond an obvious high or low",
      "Candle closes back inside the range",
      "Wait for a structure shift before entering",
    ],
    bestSession: "London Open, NY Open",
    timeframe: "1m to 15m",
  },
  {
    title: "Displacement",
    category: "Market Structure",
    content:
      "A strong, one-sided move of large-bodied candles with little overlap. It leaves imbalances and shows who is in control.",
    keyRules: [
      "Large bodies and small wicks",
      "Leaves one or more fair value gaps",
      "Breaks structure when it matters",
    ],
    bestSession: "",
    timeframe: "1m to 15m",
  },
  {
    title: "Killzone",
    category: "Terminology",
    content:
      "A time window of higher activity and cleaner moves. The usual ones (New York time) are the London open, 2:00 to 5:00 AM, and the New York open, 7:00 to 10:00 AM.",
    keyRules: [
      "Plan entries inside the window, not after it",
      "Expect liquidity sweeps early in the window",
      "Convert the window to your own time zone once and write it down",
    ],
    bestSession: "London, New York",
    timeframe: "",
  },
  {
    title: "Power of 3 (AMD)",
    category: "Terminology",
    content:
      "Accumulation, Manipulation, Distribution: a range builds, price fakes a move one way to take liquidity, then delivers the real move the other way.",
    keyRules: [
      "Mark the accumulation range first",
      "The manipulation sweeps one side of that range",
      "Trade the distribution after a structure shift",
    ],
    bestSession: "Any session",
    timeframe: "5m to 1H",
  },
  {
    title: "Judas Swing",
    category: "Terminology",
    content:
      "A false move right after a session opens that sweeps liquidity before the real move starts, often against the day's bias.",
    keyRules: [
      "Happens around a session open",
      "Goes against the higher timeframe bias first",
      "Enter only after the reversal shows (MSS)",
    ],
    bestSession: "London Open, NY Open",
    timeframe: "1m to 5m",
  },
  {
    title: "Draw on Liquidity",
    category: "Terminology",
    content:
      "The level price is being pulled toward. Naming it first gives the day a direction and a target.",
    keyRules: [
      "Name the target before the session starts",
      "Trade only in the direction of the draw",
      "Take profit into the level, not past it",
    ],
    bestSession: "",
    timeframe: "1H to Daily",
  },
  {
    title: "Inducement",
    category: "Terminology",
    content:
      "A minor liquidity pool that baits early entries. Price takes it first, then moves to the real level.",
    keyRules: [
      "A small high or low just before the real point of interest",
      "Wait for it to be taken before entering",
    ],
    bestSession: "",
    timeframe: "1m to 15m",
  },
  {
    title: "Optimal Trade Entry (OTE)",
    category: "Execution Models",
    content:
      "After a structure shift, enter on the retrace into the 62% to 79% Fibonacci zone of the impulse leg, in the direction of the new move.",
    keyRules: [
      "A clear impulse leg after a structure shift",
      "Fibonacci from the start to the end of the leg",
      "Entry inside 62% to 79%, stop beyond the leg",
      "Better when an FVG or order block sits in the zone",
    ],
    bestSession: "London Open, NY Open",
    timeframe: "1m to 15m",
  },
  {
    title: "Silver Bullet",
    category: "Execution Models",
    content:
      "A one-hour model: inside a set hour, take the fair value gap that forms after a sweep and trade toward the next liquidity.",
    keyRules: [
      "Windows (New York time): 3 to 4 AM, 10 to 11 AM, 2 to 3 PM",
      "Name the liquidity target first",
      "Enter on the first clean FVG in the direction of the target",
      "Stand aside outside the hour",
    ],
    bestSession: "London, NY AM, NY PM",
    timeframe: "1m to 5m",
  },
];
