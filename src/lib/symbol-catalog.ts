export interface CatalogSymbol {
  symbol: string;
  /** A plain name, shown beside the ticker and searchable ("gold" finds XAUUSD). */
  name: string;
}

export interface SymbolGroup {
  group: string;
  symbols: CatalogSymbol[];
}

const pair = (symbol: string, name = symbol): CatalogSymbol => ({ symbol, name });

/** Ready-made symbols, grouped like the folders in MetaTrader's symbol list. */
export const SYMBOL_CATALOG: SymbolGroup[] = [
  {
    group: "Indices & futures",
    symbols: [
      pair("NQ", "Nasdaq futures"),
      pair("MNQ", "Micro Nasdaq futures"),
      pair("ES", "S&P 500 futures"),
      pair("MES", "Micro S&P 500 futures"),
      pair("YM", "Dow futures"),
      pair("MYM", "Micro Dow futures"),
      pair("RTY", "Russell 2000 futures"),
      pair("US30", "Dow Jones"),
      pair("US100", "Nasdaq 100"),
      pair("SPX500", "S&P 500"),
      pair("GER40", "DAX"),
      pair("UK100", "FTSE 100"),
      pair("JP225", "Nikkei 225"),
    ],
  },
  {
    group: "Metals",
    symbols: [
      pair("XAUUSD", "Gold"),
      pair("XAGUSD", "Silver"),
      pair("GC", "Gold futures"),
      pair("SI", "Silver futures"),
    ],
  },
  {
    group: "Energies",
    symbols: [
      pair("USOIL", "WTI crude oil"),
      pair("UKOIL", "Brent crude oil"),
      pair("CL", "Crude oil futures"),
      pair("NG", "Natural gas"),
    ],
  },
  {
    group: "Forex",
    symbols: [
      "EURUSD,GBPUSD,USDJPY,USDCHF,AUDUSD,NZDUSD,USDCAD,EURGBP,EURJPY,GBPJPY,AUDJPY,CADJPY,EURAUD,EURCHF,GBPCHF,GBPAUD",
    ]
      .flatMap((list) => list.split(","))
      .map((s) => pair(s)),
  },
  {
    group: "Crypto",
    symbols: [
      pair("BTCUSD", "Bitcoin"),
      pair("ETHUSD", "Ethereum"),
      pair("SOLUSD", "Solana"),
      pair("XRPUSD", "XRP"),
    ],
  },
];

export const CATALOG_TICKERS = new Set(
  SYMBOL_CATALOG.flatMap((g) => g.symbols.map((s) => s.symbol)),
);
