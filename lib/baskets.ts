import type { BasketDefinition } from "@/lib/types";

export const EQUITY_BASKETS: BasketDefinition[] = [
  {
    id: "technology",
    name: "Technology",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Large-cap software, platforms, hardware und broad tech exposure.",
    symbols: ["XLK", "VGT", "QQQ", "IYW", "FTEC"],
    benchmarkSymbols: ["SPY", "QQQ"]
  },
  {
    id: "healthcare",
    name: "Healthcare",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Healthcare services, pharma, medical devices und defensive growth.",
    symbols: ["XLV", "VHT", "IYH", "FHLC", "PTH"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "financials",
    name: "Financials",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Banks, insurance, capital markets und rate-sensitive financials.",
    symbols: ["XLF", "VFH", "KBE", "KRE", "IYF"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "industrials",
    name: "Industrials",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Aerospace, machinery, logistics und capex-sensitive cyclicals.",
    symbols: ["XLI", "VIS", "ITA", "IYT", "XAR"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "energy",
    name: "Energy",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Oil, gas, services und commodity-linked cash flow.",
    symbols: ["XLE", "VDE", "OIH", "XOP", "AMLP"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "consumer-discretionary",
    name: "Consumer Discretionary",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Retail, autos, travel, restaurants und consumer beta.",
    symbols: ["XLY", "VCR", "FDIS", "XRT", "CARZ"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "consumer-staples",
    name: "Consumer Staples",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Food, household products, discount retail und defensive consumption.",
    symbols: ["XLP", "VDC", "FSTA", "IYK", "PBJ"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "materials",
    name: "Materials",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Chemicals, metals, packaging, miners und basic materials exposure.",
    symbols: ["XLB", "VAW", "IYM", "PICK", "COPX"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "communications",
    name: "Communication Services",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Platforms, media, telecom und advertising-driven networks.",
    symbols: ["XLC", "VOX", "FCOM", "IYZ", "SOCL"],
    benchmarkSymbols: ["SPY", "QQQ"]
  },
  {
    id: "real-estate",
    name: "Real Estate",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "REITs, property income, residential real estate und rate-sensitive yield.",
    symbols: ["XLRE", "VNQ", "IYR", "SCHH", "REZ"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "utilities",
    name: "Utilities",
    kind: "sector",
    assetClass: "equity",
    group: "US Sectors",
    description: "Regulated utilities, power grids und defensive yield.",
    symbols: ["XLU", "VPU", "IDU", "FUTY", "RYU"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "semiconductors",
    name: "Semiconductors",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Semis, equipment, foundries und AI compute supply chain.",
    symbols: ["SMH", "SOXX", "PSI", "NVDA", "AVGO", "AMD", "TSM", "ASML", "MU"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "ai-infrastructure",
    name: "AI Infrastructure",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Robotics, automation, cloud AI und machine intelligence exposure.",
    symbols: ["BOTZ", "ROBO", "IRBO", "AIQ", "NVDA", "PLTR", "ANET", "VRT", "DELL", "TSM"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "cloud-software",
    name: "Cloud Software",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "SaaS, cloud platforms, workflow software und subscription growth.",
    symbols: ["SKYY", "CLOU", "WCLD", "IGV", "CRM", "NOW", "SNOW", "DDOG"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "cybersecurity",
    name: "Cybersecurity",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Security software, cloud defense und identity infrastructure.",
    symbols: ["CIBR", "HACK", "BUG", "CRWD", "PANW", "FTNT", "ZS", "TENB", "OKTA"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "quantum-computing",
    name: "Quantum Computing",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Quantum hardware, software, photonics und early-stage compute platforms.",
    symbols: ["QTUM", "IONQ", "RGTI", "QBTS", "QUBT", "ARQQ", "IBM", "HON"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "robotics-automation",
    name: "Robotics & Automation",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Industrial automation, robotics, surgical robots und autonomous workflows.",
    symbols: ["BOTZ", "ROBO", "IRBO", "ISRG", "TER", "ROK", "SYM", "PATH"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "space",
    name: "Space Economy",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Satellites, launch, defense aerospace und orbital infrastructure.",
    symbols: ["UFO", "ROKT", "ITA", "RKLB", "LUNR", "PL", "IRDM", "ASTS"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "defense-aerospace",
    name: "Defense & Aerospace",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Defense primes, aerospace suppliers, missiles, ships und security spending.",
    symbols: ["ITA", "XAR", "PPA", "LMT", "RTX", "NOC", "GD", "HII"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "infrastructure",
    name: "Infrastructure",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Roads, grid spend, construction equipment und industrial capex.",
    symbols: ["PAVE", "IFRA", "GRID", "XLI", "URI", "CAT", "VMC", "MLM"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "data-centers-power",
    name: "Data Centers & Power",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Data center landlords, power hardware, electrification und AI load growth.",
    symbols: ["DLR", "EQIX", "VRT", "ETN", "PWR", "CEG", "NEE", "GRID"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "water",
    name: "Water Infrastructure",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Water utilities, filtration, pumps und scarcity infrastructure.",
    symbols: ["PHO", "FIW", "CGW", "PIO", "XYL", "AWK", "AOS"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "agribusiness",
    name: "Agribusiness",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Fertilizer, equipment, farm inputs, food supply chains und grains.",
    symbols: ["MOO", "DBA", "VEGI", "DE", "ADM", "BG", "CF", "MOS"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "lithium-batteries",
    name: "Lithium & Batteries",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Battery metals, storage supply chains, EV batteries und grid storage.",
    symbols: ["LIT", "BATT", "ALB", "LAC", "QS", "FLNC", "TSLA", "ENPH"],
    benchmarkSymbols: ["SPY", "QQQ"]
  },
  {
    id: "copper-miners",
    name: "Copper & Electrification Metals",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Copper miners, metal demand, electrification und power-grid capex.",
    symbols: ["COPX", "CPER", "FCX", "SCCO", "TECK", "BHP", "RIO"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "uranium",
    name: "Uranium & Nuclear Fuel",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Uranium miners, nuclear fuel cycle und reactor demand.",
    symbols: ["URA", "URNM", "NLR", "CCJ", "UEC", "DNN", "LEU", "UUUU", "NXE"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "gold-silver-miners",
    name: "Gold & Silver Miners",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Precious metals, miners, royalty companies und real-rate hedges.",
    symbols: ["GDX", "GDXJ", "GLD", "SLV", "SIL", "NEM", "AEM", "WPM"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "clean-energy",
    name: "Clean Energy",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Solar, wind, grid hardware und energy transition beta.",
    symbols: ["ICLN", "TAN", "QCLN", "FSLR", "ENPH", "NXT", "BE", "PLUG"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "natural-gas-lng",
    name: "Natural Gas & LNG",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "Natural gas, LNG exporters, pipelines und power-demand exposure.",
    symbols: ["UNG", "LNG", "EQT", "CTRA", "KMI", "WMB", "ET"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "peptides",
    name: "Peptides & Metabolic Health",
    kind: "theme",
    assetClass: "equity",
    group: "Healthcare Themes",
    description: "GLP-1, metabolic disease, peptide platforms und obesity therapeutics.",
    symbols: ["LLY", "NVO", "VKTX", "GPCR", "ALT", "AMGN", "REGN"],
    benchmarkSymbols: ["XLV", "SPY"]
  },
  {
    id: "biotech",
    name: "Biotech",
    kind: "theme",
    assetClass: "equity",
    group: "Healthcare Themes",
    description: "Small/mid-cap biotech, drug discovery und clinical catalysts.",
    symbols: ["XBI", "IBB", "ARKG", "VRTX", "REGN", "MRNA", "CRSP", "BEAM"],
    benchmarkSymbols: ["XLV", "SPY"]
  },
  {
    id: "genomics",
    name: "Genomics & Gene Editing",
    kind: "theme",
    assetClass: "equity",
    group: "Healthcare Themes",
    description: "Gene editing, sequencing, precision medicine und synthetic biology.",
    symbols: ["ARKG", "IDNA", "CRSP", "BEAM", "NTLA", "EDIT", "ILMN", "TWST"],
    benchmarkSymbols: ["XLV", "SPY"]
  },
  {
    id: "medtech-devices",
    name: "MedTech & Devices",
    kind: "theme",
    assetClass: "equity",
    group: "Healthcare Themes",
    description: "Medical devices, diagnostics, life-science tools und surgical platforms.",
    symbols: ["IHI", "XHE", "ISRG", "SYK", "BSX", "TMO", "DHR", "DXCM"],
    benchmarkSymbols: ["XLV", "SPY"]
  },
  {
    id: "cannabis",
    name: "Cannabis",
    kind: "theme",
    assetClass: "equity",
    group: "Deep Themes",
    description: "US cannabis operators, growers, legalization beta und high-volatility risk.",
    symbols: ["MSOS", "YOLO", "TLRY", "CGC", "CRON", "SNDL"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "homebuilders",
    name: "Homebuilders",
    kind: "theme",
    assetClass: "equity",
    group: "Consumer & Housing",
    description: "Builders, housing demand, mortgage-rate sensitivity und building products.",
    symbols: ["XHB", "ITB", "DHI", "LEN", "PHM", "TOL", "NVR"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "travel-leisure",
    name: "Travel & Leisure",
    kind: "theme",
    assetClass: "equity",
    group: "Consumer & Housing",
    description: "Airlines, hotels, booking platforms, cruise lines und discretionary travel.",
    symbols: ["JETS", "PEJ", "AWAY", "ABNB", "BKNG", "MAR", "HLT", "CCL"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "gaming-esports",
    name: "Gaming & Esports",
    kind: "theme",
    assetClass: "equity",
    group: "Consumer & Housing",
    description: "Game publishers, platforms, esports ETFs und interactive entertainment.",
    symbols: ["ESPO", "HERO", "NERD", "RBLX", "TTWO", "EA", "NTDOY"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "fintech-payments",
    name: "FinTech & Payments",
    kind: "theme",
    assetClass: "equity",
    group: "Financial Themes",
    description: "Digital payments, financial software, brokers und fintech platforms.",
    symbols: ["FINX", "IPAY", "ARKF", "V", "MA", "PYPL", "SQ", "HOOD"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "regional-banks",
    name: "Regional Banks",
    kind: "theme",
    assetClass: "equity",
    group: "Financial Themes",
    description: "Regional lenders, rate sensitivity, deposit pressure und credit cycle risk.",
    symbols: ["KRE", "KBE", "IAT", "HBAN", "RF", "FITB", "CFG"],
    benchmarkSymbols: ["XLF", "SPY"]
  },
  {
    id: "insurance",
    name: "Insurance",
    kind: "theme",
    assetClass: "equity",
    group: "Financial Themes",
    description: "Property-casualty, brokers, life insurance und underwriting margins.",
    symbols: ["IAK", "KIE", "AON", "MMC", "CB", "PGR", "TRV"],
    benchmarkSymbols: ["XLF", "SPY"]
  },
  {
    id: "blockchain-equities",
    name: "Blockchain Equities",
    kind: "theme",
    assetClass: "equity",
    group: "Financial Themes",
    description: "Crypto exchanges, miners, treasury proxies und blockchain infrastructure stocks.",
    symbols: ["BLOK", "BKCH", "COIN", "MSTR", "MARA", "RIOT", "CLSK", "IREN"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "shipping-logistics",
    name: "Shipping & Logistics",
    kind: "theme",
    assetClass: "equity",
    group: "Consumer & Housing",
    description: "Freight, parcel networks, transport ETFs, shipping lines und trade flow.",
    symbols: ["IYT", "XTN", "FDX", "UPS", "ZIM", "MATX", "ODFL"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "ecommerce-retail",
    name: "E-Commerce & Retail",
    kind: "theme",
    assetClass: "equity",
    group: "Consumer & Housing",
    description: "Online marketplaces, retail platforms, broad retail ETFs und consumer spend.",
    symbols: ["XRT", "IBUY", "AMZN", "MELI", "SHOP", "WMT", "COST"],
    benchmarkSymbols: ["SPY", "QQQ"]
  },
  {
    id: "small-caps",
    name: "Small Caps",
    kind: "theme",
    assetClass: "equity",
    group: "Style & Macro",
    description: "US small-cap beta, domestic cyclicality und liquidity-sensitive equities.",
    symbols: ["IWM", "IJR", "VB", "SCHA", "SPSM"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "mega-cap-growth",
    name: "Mega Cap Growth",
    kind: "theme",
    assetClass: "equity",
    group: "Style & Macro",
    description: "Large growth, mega-cap platforms, AI leaders und duration-like equity beta.",
    symbols: ["MGK", "VUG", "QQQ", "SCHG", "IVW"],
    benchmarkSymbols: ["SPY", "QQQ"]
  },
  {
    id: "value-dividend",
    name: "Value & Dividend",
    kind: "theme",
    assetClass: "equity",
    group: "Style & Macro",
    description: "Value, dividends, shareholder yield und lower-duration equity exposure.",
    symbols: ["VTV", "IWD", "SCHD", "VYM", "DVY"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "quality-low-vol",
    name: "Quality & Low Volatility",
    kind: "theme",
    assetClass: "equity",
    group: "Style & Macro",
    description: "Quality factors, low-volatility exposure, moats und defensive compounding.",
    symbols: ["QUAL", "USMV", "SPLV", "MOAT", "VIG"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "innovation-high-beta",
    name: "Innovation High Beta",
    kind: "theme",
    assetClass: "equity",
    group: "Style & Macro",
    description: "Speculative growth, disruptive tech, high beta und liquidity-sensitive innovation.",
    symbols: ["ARKK", "ARKW", "IPO", "QQQJ", "SPHB"],
    benchmarkSymbols: ["QQQ", "SPY"]
  },
  {
    id: "long-duration-bonds",
    name: "Long Duration Bonds",
    kind: "theme",
    assetClass: "equity",
    group: "Style & Macro",
    description: "Long Treasuries and duration-sensitive bonds as macro rotation proxy.",
    symbols: ["TLT", "EDV", "ZROZ", "IEF", "GOVT"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "credit-markets",
    name: "Credit Markets",
    kind: "theme",
    assetClass: "equity",
    group: "Style & Macro",
    description: "High yield, investment-grade credit und risk appetite in bond ETFs.",
    symbols: ["HYG", "JNK", "LQD", "VCIT", "BKLN"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "broad-commodities",
    name: "Broad Commodities",
    kind: "theme",
    assetClass: "equity",
    group: "Style & Macro",
    description: "Broad commodity baskets, inflation sensitivity, energy and metals beta.",
    symbols: ["DBC", "PDBC", "COMT", "GSG", "BCI"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "emerging-markets",
    name: "Emerging Markets",
    kind: "theme",
    assetClass: "equity",
    group: "Regions",
    description: "Broad emerging-market equities, local growth, FX and global liquidity.",
    symbols: ["EEM", "VWO", "IEMG", "SCHE", "SPEM"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "india",
    name: "India",
    kind: "theme",
    assetClass: "equity",
    group: "Regions",
    description: "Indian equities, banks, IT services, domestic consumption und reform beta.",
    symbols: ["INDA", "EPI", "INDY", "FLIN", "INFY", "HDB"],
    benchmarkSymbols: ["EEM", "SPY"]
  },
  {
    id: "china",
    name: "China",
    kind: "theme",
    assetClass: "equity",
    group: "Regions",
    description: "Chinese large caps, internet platforms, A-shares und policy sensitivity.",
    symbols: ["FXI", "MCHI", "KWEB", "ASHR", "BABA", "JD", "PDD"],
    benchmarkSymbols: ["EEM", "SPY"]
  },
  {
    id: "japan",
    name: "Japan",
    kind: "theme",
    assetClass: "equity",
    group: "Regions",
    description: "Japanese equities, exporters, banks, governance reform und yen sensitivity.",
    symbols: ["EWJ", "DXJ", "FLJP", "TM", "SONY", "MUFG"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "europe",
    name: "Europe",
    kind: "theme",
    assetClass: "equity",
    group: "Regions",
    description: "European equities, banks, industrial exporters und regional factor rotation.",
    symbols: ["VGK", "EZU", "FEZ", "EWU", "EWQ", "EWG"],
    benchmarkSymbols: ["SPY"]
  },
  {
    id: "latin-america",
    name: "Latin America",
    kind: "theme",
    assetClass: "equity",
    group: "Regions",
    description: "Latin American equities, commodities, banks, rates and FX-sensitive beta.",
    symbols: ["ILF", "EWZ", "EWW", "ECH", "ARGT"],
    benchmarkSymbols: ["EEM", "SPY"]
  }
];

const EXPANDED_EQUITY_SYMBOLS: Record<string, string[]> = {
  technology: [
    "AAPL", "MSFT", "NVDA", "AVGO", "ORCL", "CRM", "AMD", "CSCO", "ACN", "ADBE",
    "NOW", "IBM", "TXN", "QCOM", "INTU", "AMAT", "PANW", "ADI", "LRCX", "MU",
    "KLAC", "SNPS", "CDNS", "CRWD", "ANET", "PLTR", "DELL", "HPE", "HPQ", "MCHP",
    "TEL", "GLW", "APH", "NXPI", "MRVL", "ON", "MPWR", "FTNT", "ADSK", "ROP"
  ],
  healthcare: [
    "UNH", "JNJ", "LLY", "ABBV", "MRK", "TMO", "ABT", "ISRG", "AMGN", "BSX",
    "SYK", "DHR", "PFE", "GILD", "VRTX", "REGN", "BMY", "MDT", "ELV", "CI",
    "HUM", "CVS", "HCA", "EW", "DXCM", "ZBH", "IDXX", "MCK", "COR", "RMD",
    "BIIB", "MRNA", "ZTS", "CAH", "IQV", "CNC", "HOLX", "PODD", "ALGN", "BAX"
  ],
  financials: [
    "JPM", "BAC", "WFC", "GS", "MS", "C", "SCHW", "BLK", "BX", "COF",
    "AXP", "V", "MA", "USB", "PNC", "TFC", "BK", "STT", "AIG", "MET",
    "PRU", "ALL", "CB", "TRV", "MMC", "AON", "PGR", "AFL", "HIG", "MTB",
    "FITB", "HBAN", "RF", "CFG", "KEY", "CMA", "BRO", "AJG", "WRB", "ACGL"
  ],
  industrials: [
    "GE", "CAT", "RTX", "HON", "UNP", "UPS", "BA", "LMT", "DE", "ETN",
    "MMM", "WM", "GD", "NOC", "ITW", "EMR", "PH", "CTAS", "PCAR", "CARR",
    "JCI", "LHX", "TDG", "ROK", "FDX", "ODFL", "URI", "TT", "TDY", "HWM",
    "XYL", "GWW", "CPRT", "PAYX", "CSX", "NSC", "PWR", "VRT", "J", "LII"
  ],
  energy: [
    "XOM", "CVX", "COP", "EOG", "SLB", "WMB", "KMI", "LNG", "MPC", "VLO",
    "PSX", "OKE", "HES", "FANG", "HAL", "BKR", "DVN", "CTRA", "EQT", "APA",
    "OXY", "AR", "ET", "PAA", "TRGP", "EPD", "RRC", "MRO", "TALO", "HP"
  ],
  "consumer-discretionary": [
    "AMZN", "TSLA", "HD", "MCD", "BKNG", "LOW", "TJX", "SBUX", "NKE", "ORLY",
    "AZO", "MAR", "RCL", "HLT", "GM", "F", "EBAY", "ETSY", "ROST", "CMG",
    "DRI", "YUM", "ABNB", "CCL", "NCLH", "LVS", "WYNN", "LEN", "DHI", "PHM",
    "TOL", "NVR", "ULTA", "DPZ", "BBY", "LULU", "KMX", "BURL", "DKS", "TPR"
  ],
  "consumer-staples": [
    "WMT", "COST", "PG", "KO", "PEP", "PM", "MO", "MDLZ", "CL", "KMB",
    "GIS", "KHC", "EL", "KR", "SYY", "ADM", "HSY", "TSN", "CAG", "MKC",
    "CHD", "CLX", "TAP", "STZ", "CPB", "LW", "HRL", "BG", "KVUE", "MNST"
  ],
  materials: [
    "LIN", "SHW", "APD", "ECL", "FCX", "NEM", "NUE", "DOW", "DD", "PPG",
    "VMC", "MLM", "ALB", "SCCO", "TECK", "BHP", "RIO", "MOS", "CF", "FMC",
    "IFF", "CE", "EMN", "IP", "PKG", "BALL", "CTVA", "STLD", "EXP", "AVY"
  ],
  communications: [
    "META", "GOOGL", "GOOG", "NFLX", "DIS", "CMCSA", "TMUS", "VZ", "T", "TTD",
    "EA", "TTWO", "RBLX", "SNAP", "PINS", "SPOT", "ROKU", "WBD", "FOXA", "PARA",
    "LYV", "MTCH", "CHTR", "OMC", "IPG", "NWSA", "FWONA", "LBRDK", "SIRI", "BILI"
  ],
  "real-estate": [
    "PLD", "AMT", "EQIX", "WELL", "SPG", "PSA", "O", "DLR", "CCI", "VICI",
    "CBRE", "EXR", "AVB", "EQR", "IRM", "WY", "SBAC", "ARE", "ESS", "MAA",
    "CPT", "INVH", "UDR", "HST", "REG", "FRT", "KIM", "BXP", "DOC", "CUBE"
  ],
  utilities: [
    "NEE", "SO", "DUK", "CEG", "SRE", "AEP", "D", "EXC", "XEL", "PEG",
    "ED", "WEC", "ETR", "PCG", "DTE", "FE", "AWK", "AEE", "CMS", "ES",
    "PPL", "NI", "LNT", "EVRG", "AES", "NRG", "CNP", "AGR", "OGE", "ATO"
  ],
  semiconductors: [
    "NVDA", "AVGO", "AMD", "TSM", "ASML", "INTC", "QCOM", "TXN", "AMAT", "LRCX",
    "MU", "KLAC", "ADI", "MRVL", "MCHP", "NXPI", "ON", "MPWR", "GFS", "TER",
    "COHR", "WDC", "STX", "ARM", "ACMR", "AEHR", "LSCC", "RMBS", "ALGM", "DIOD",
    "CRUS", "MTSI", "ACLS", "UMC", "ASX"
  ],
  "ai-infrastructure": [
    "NVDA", "AMD", "AVGO", "TSM", "ASML", "ANET", "VRT", "ETN", "DELL", "SMCI",
    "HPE", "IBM", "ORCL", "MSFT", "GOOGL", "AMZN", "META", "PLTR", "NOW", "SNOW",
    "DDOG", "MDB", "NET", "ESTC", "CEG", "PWR", "DLR", "EQIX", "ARM", "MRVL",
    "MU", "LRCX", "AMAT", "KLAC", "PANW"
  ],
  "cloud-software": [
    "CRM", "NOW", "SNOW", "DDOG", "MDB", "NET", "TEAM", "ZS", "CRWD", "PANW",
    "OKTA", "HUBS", "WDAY", "ADBE", "INTU", "ADSK", "SHOP", "BILL", "TWLO", "DOCU",
    "PATH", "GTLB", "ESTC", "CFLT", "DT", "PCOR", "MNDY", "APPF", "SMAR", "S"
  ],
  cybersecurity: [
    "CRWD", "PANW", "FTNT", "ZS", "OKTA", "TENB", "S", "CYBR", "RPD", "VRNS",
    "CHKP", "GEN", "QLYS", "AKAM", "NET", "DDOG", "CACI", "BAH", "SAIC", "PLTR"
  ],
  "quantum-computing": ["IONQ", "RGTI", "QBTS", "QUBT", "ARQQ", "IBM", "HON", "GOOGL", "MSFT", "NVDA", "AMAT", "LRCX", "TSM", "INTC"],
  "robotics-automation": [
    "ISRG", "TER", "ROK", "SYM", "PATH", "ZBRA", "CGNX", "AVAV", "DE", "CAT",
    "TRMB", "PTC", "NVDA", "TSLA", "MBLY", "AUR", "SERV", "IRBT", "HON", "EMR",
    "ABB", "FANUY", "HLX", "TDY"
  ],
  space: ["RKLB", "LUNR", "PL", "IRDM", "ASTS", "BA", "LMT", "NOC", "RTX", "GD", "HII", "KTOS", "VSAT", "GSAT", "SPCE", "LLAP", "AVAV", "TDY"],
  "defense-aerospace": [
    "LMT", "RTX", "NOC", "GD", "HII", "BA", "LHX", "TDG", "TXT", "HWM",
    "CW", "HEI", "KTOS", "MRCY", "AVAV", "LDOS", "CACI", "SAIC", "PLTR", "GE",
    "HON", "SPR", "AXON", "BWXT"
  ],
  infrastructure: [
    "CAT", "URI", "VMC", "MLM", "EXP", "J", "GVA", "ACM", "MTZ", "PWR",
    "ETN", "EMR", "JCI", "CARR", "TT", "GWW", "DE", "XYL", "WTS", "OC",
    "BLDR", "TREX", "LII", "FAST"
  ],
  "data-centers-power": [
    "DLR", "EQIX", "AMT", "CCI", "VRT", "ETN", "PWR", "CEG", "NEE", "SO",
    "DUK", "SMR", "OKLO", "GEV", "DELL", "HPE", "SMCI", "NVDA", "AMD", "AVGO",
    "ANET", "STX", "WDC", "IRM", "SBAC", "NRG", "GNRC"
  ],
  water: ["XYL", "AWK", "AOS", "WTS", "MWA", "PNR", "ECL", "DHR", "TTEK", "ITRI", "ROP", "BMI", "FELE"],
  agribusiness: ["DE", "ADM", "BG", "CF", "MOS", "NTR", "FMC", "CTVA", "TSN", "DAR", "AGCO", "ICL", "SMG", "CALM", "INGR"],
  "lithium-batteries": ["ALB", "LAC", "SQM", "PLL", "ALTM", "TSLA", "QS", "FLNC", "ENPH", "NIO", "LI", "XPEV", "RIVN", "LCID", "F", "GM", "MP"],
  "copper-miners": ["FCX", "SCCO", "TECK", "BHP", "RIO", "VALE", "HBM", "TGB", "ERO", "IVPAF"],
  uranium: ["CCJ", "UEC", "DNN", "LEU", "UUUU", "NXE", "UROY", "EU", "BWXT", "SMR", "OKLO"],
  "gold-silver-miners": ["NEM", "AEM", "WPM", "GOLD", "FNV", "KGC", "AU", "GFI", "HMY", "PAAS", "AG", "FSM", "HL", "CDE", "EXK", "MAG"],
  "clean-energy": ["FSLR", "ENPH", "SEDG", "NXT", "BE", "PLUG", "RUN", "NOVA", "SHLS", "ARRY", "FLNC", "CWEN", "NEE", "CEG", "GNRC", "ORA", "HASI", "STEM", "EVGO", "CHPT"],
  "natural-gas-lng": ["LNG", "EQT", "CTRA", "KMI", "WMB", "ET", "TRGP", "OKE", "EPD", "PAA", "AR", "RRC", "DVN", "FANG", "XOM", "CVX", "COP"],
  peptides: ["LLY", "NVO", "VKTX", "GPCR", "ALT", "AMGN", "REGN", "PFE", "MRK", "SNY", "AZN", "TERN", "MDGL", "AKRO", "NVS", "RHHBY"],
  biotech: [
    "VRTX", "REGN", "MRNA", "CRSP", "BEAM", "NTLA", "EDIT", "ILMN", "TWST", "BIIB",
    "GILD", "AMGN", "ALNY", "EXEL", "INCY", "BMRN", "NBIX", "HALO", "SRPT", "RARE",
    "BLUE", "FATE", "ARWR", "IONS"
  ],
  genomics: ["CRSP", "BEAM", "NTLA", "EDIT", "ILMN", "TWST", "PACB", "TXG", "DNA", "CDNA", "NTRA", "GH", "EXAS", "FATE", "BLUE", "ARWR", "VCYT"],
  "medtech-devices": ["ISRG", "SYK", "BSX", "TMO", "DHR", "DXCM", "MDT", "EW", "ABT", "PODD", "IDXX", "RMD", "HOLX", "ZBH", "ALGN", "MASI", "IART", "COO", "STE", "BDX"],
  cannabis: ["TLRY", "CGC", "CRON", "SNDL", "ACB", "OGI", "VFF", "GRWG", "HYFM", "IIPR", "MAPS", "CURLF", "TCNNF", "GTBIF"],
  homebuilders: ["DHI", "LEN", "PHM", "TOL", "NVR", "KBH", "MTH", "TPH", "CCS", "BZH", "HOV", "DFH", "HD", "LOW", "SHW", "OC", "BLDR", "TREX", "FBIN"],
  "travel-leisure": ["ABNB", "BKNG", "EXPE", "MAR", "HLT", "H", "WH", "RCL", "CCL", "NCLH", "DAL", "UAL", "AAL", "LUV", "ALK", "JBLU", "MGM", "LVS", "WYNN", "CZR", "DIS", "LYV", "TRIP", "UBER", "LYFT"],
  "gaming-esports": ["TTWO", "EA", "RBLX", "NTDOY", "SONY", "MSFT", "NVDA", "U", "DKNG", "RSI", "SE", "HUYA", "BILI"],
  "fintech-payments": ["V", "MA", "PYPL", "SQ", "HOOD", "COIN", "AFRM", "SOFI", "UPST", "GPN", "FIS", "FI", "ADYEY", "MELI", "SHOP", "INTU", "BILL", "FOUR", "MQ", "TOST"],
  "regional-banks": ["HBAN", "RF", "FITB", "CFG", "KEY", "CMA", "MTB", "ZION", "WAL", "FHN", "EWBC", "CBSH", "ONB", "SNV", "PNC", "TFC", "USB"],
  insurance: ["CB", "PGR", "TRV", "AIG", "MET", "PRU", "AFL", "ALL", "HIG", "WRB", "ACGL", "CINF", "L", "LNC", "RGA", "AIZ", "BRO", "MMC", "AON", "AJG", "GL", "RE", "CNA"],
  "blockchain-equities": ["COIN", "MSTR", "MARA", "RIOT", "CLSK", "IREN", "HUT", "BITF", "BTBT", "WULF", "CIFR", "CORZ", "HIVE", "HOOD", "SQ", "PYPL", "NVDA"],
  "shipping-logistics": ["FDX", "UPS", "ODFL", "XPO", "CHRW", "JBHT", "SAIA", "LSTR", "KNX", "WERN", "ZIM", "MATX", "DAC", "SBLK", "GNK", "GSL", "TRMD", "KEX", "CSX", "UNP", "NSC"],
  "ecommerce-retail": ["AMZN", "MELI", "SHOP", "WMT", "COST", "TGT", "EBAY", "ETSY", "BABA", "JD", "PDD", "SE", "CHWY", "W", "ROST", "TJX", "ORLY", "AZO", "ULTA", "FIVE", "DLTR", "DG"],
  "small-caps": ["IWM", "IJR", "VB", "SCHA", "SPSM", "SMCI", "CELH", "ELF", "CROX", "FIVE", "AAON", "DUOL", "ONTO", "TMDX", "HALO", "SAIA"],
  "mega-cap-growth": ["AAPL", "MSFT", "NVDA", "AMZN", "META", "GOOGL", "AVGO", "TSLA", "LLY", "COST", "NFLX", "AMD", "CRM", "ADBE", "ORCL"],
  "value-dividend": ["BRK.B", "JPM", "XOM", "CVX", "PG", "KO", "PEP", "WMT", "COST", "JNJ", "ABBV", "MRK", "HD", "BAC", "WFC"],
  "quality-low-vol": ["MSFT", "AAPL", "COST", "V", "MA", "ADP", "LIN", "ROP", "MMC", "AON", "PG", "KO", "PEP", "MCD", "WMT"],
  "innovation-high-beta": ["TSLA", "COIN", "MSTR", "PLTR", "RBLX", "ROKU", "U", "PATH", "IONQ", "RKLB", "SOFI", "AFRM", "UPST", "HOOD", "CRSP", "BEAM"],
  "emerging-markets": ["BABA", "PDD", "JD", "MELI", "SE", "TSM", "INFY", "HDB", "VALE", "BIDU", "NIO", "LI", "XPEV"],
  india: ["INFY", "HDB", "IBN", "WIT", "TTM", "RDY", "MMYT", "INDA", "EPI", "INDY", "FLIN"],
  china: ["BABA", "JD", "PDD", "BIDU", "NIO", "LI", "XPEV", "TME", "BILI", "YUMC", "BEKE", "ZTO", "KWEB", "FXI", "MCHI", "ASHR"],
  japan: ["TM", "SONY", "MUFG", "SMFG", "MFG", "TAK", "NMR", "HMC", "EWJ", "DXJ", "FLJP"],
  europe: ["ASML", "SAP", "NVO", "AZN", "SHEL", "BP", "HSBC", "UL", "DEO", "NVS", "SNY", "ERIC", "NOK", "VWAGY", "ADDYY"],
  "latin-america": ["MELI", "VALE", "PBR", "NU", "ITUB", "BBD", "BSBR", "AMX", "FMX", "GGB", "CX", "ILF", "EWZ", "EWW", "ECH", "ARGT"]
};

for (const basket of EQUITY_BASKETS) {
  const expandedSymbols = EXPANDED_EQUITY_SYMBOLS[basket.id];
  if (expandedSymbols?.length) {
    basket.symbols = Array.from(new Set([...(basket.symbols ?? []), ...expandedSymbols])).slice(0, 42);
  }
}

export const CRYPTO_BASKETS: BasketDefinition[] = [
  {
    id: "crypto-layer-1",
    name: "Crypto Layer 1",
    kind: "theme",
    assetClass: "crypto",
    group: "Crypto",
    description: "Base-layer networks, settlement assets und smart-contract platforms.",
    symbols: ["BTCUSDT", "ETHUSDT", "BNBUSDT", "XRPUSDT", "SOLUSDT", "ADAUSDT", "AVAXUSDT", "DOTUSDT"],
    coingeckoHints: ["layer 1", "smart contract", "proof of stake"],
    coingeckoCategoryIds: ["layer-1"],
    coingeckoCoinIds: ["bitcoin", "ethereum", "binancecoin", "ripple", "solana", "cardano", "avalanche-2", "the-open-network"]
  },
  {
    id: "crypto-layer-2",
    name: "Crypto Layer 2",
    kind: "theme",
    assetClass: "crypto",
    group: "Crypto",
    description: "Scaling networks, rollups, execution layers und transaction throughput.",
    symbols: ["ARBUSDT", "OPUSDT", "IMXUSDT", "MNTUSDT", "STRKUSDT", "POLUSDT", "LRCUSDT", "ZKUSDT"],
    coingeckoHints: ["layer 2", "rollup"],
    coingeckoCategoryIds: ["layer-2"],
    coingeckoCoinIds: ["arbitrum", "optimism", "immutable-x", "mantle", "starknet", "polygon-ecosystem-token", "loopring", "zksync"]
  },
  {
    id: "crypto-defi",
    name: "DeFi",
    kind: "theme",
    assetClass: "crypto",
    group: "Crypto",
    description: "Decentralized exchanges, lending, liquid staking und on-chain finance.",
    symbols: ["UNIUSDT", "AAVEUSDT", "MKRUSDT", "LDOUSDT", "PENDLEUSDT", "CRVUSDT", "COMPUSDT", "SNXUSDT"],
    coingeckoHints: ["decentralized finance", "defi"],
    coingeckoCategoryIds: ["decentralized-finance-defi"],
    coingeckoCoinIds: ["uniswap", "aave", "sky", "lido-dao", "pendle", "curve-dao-token", "compound-governance-token", "havven"]
  },
  {
    id: "crypto-ai",
    name: "AI Tokens",
    kind: "theme",
    assetClass: "crypto",
    group: "Crypto",
    description: "AI agents, decentralized compute, data networks und inference markets.",
    symbols: ["TAOUSDT", "NEARUSDT", "RENDERUSDT", "ICPUSDT", "GRTUSDT", "FETUSDT", "AKTUSDT", "ATHUSDT"],
    coingeckoHints: ["artificial intelligence", "ai agents", "ai"],
    coingeckoCategoryIds: ["artificial-intelligence"],
    coingeckoCoinIds: ["bittensor", "near", "render-token", "internet-computer", "the-graph", "akash-network", "fetch-ai", "aethir"]
  },
  {
    id: "crypto-depin",
    name: "DePIN",
    kind: "theme",
    assetClass: "crypto",
    group: "Crypto",
    description: "Decentralized physical infrastructure, storage, wireless, compute und sensors.",
    symbols: ["RENDERUSDT", "FILUSDT", "ARUSDT", "HNTUSDT", "AKTUSDT", "THETAUSDT", "LPTUSDT", "IOTXUSDT"],
    coingeckoHints: ["depin", "decentralized physical infrastructure"],
    coingeckoCategoryIds: ["depin"],
    coingeckoCoinIds: ["render-token", "filecoin", "arweave", "helium", "akash-network", "theta-token", "livepeer", "iotex"]
  },
  {
    id: "crypto-rwa",
    name: "Real World Assets",
    kind: "theme",
    assetClass: "crypto",
    group: "Crypto",
    description: "Tokenized treasuries, credit, oracle rails und real-world asset infrastructure.",
    symbols: ["LINKUSDT", "ONDOUSDT", "MKRUSDT", "PENDLEUSDT", "POLYXUSDT", "RSRUSDT", "TRUUSDT", "OMUSDT"],
    coingeckoHints: ["real world assets", "rwa"],
    coingeckoCategoryIds: ["real-world-assets-rwa"],
    coingeckoCoinIds: ["chainlink", "ondo-finance", "sky", "pendle", "centrifuge", "polymesh", "clearpool", "reserve-rights-token"]
  },
  {
    id: "crypto-gaming",
    name: "Gaming & Metaverse Tokens",
    kind: "theme",
    assetClass: "crypto",
    group: "Crypto",
    description: "On-chain gaming, metaverse worlds, game economies und creator assets.",
    symbols: ["IMXUSDT", "GALAUSDT", "SANDUSDT", "AXSUSDT", "RONINUSDT", "BEAMXUSDT", "ILVUSDT", "ENJUSDT"],
    coingeckoHints: ["gaming", "metaverse"],
    coingeckoCategoryIds: ["gaming"],
    coingeckoCoinIds: ["immutable-x", "gala", "the-sandbox", "axie-infinity", "ronin", "beam-2", "illuvium", "enjincoin"]
  },
  {
    id: "crypto-meme",
    name: "Meme Coins",
    kind: "theme",
    assetClass: "crypto",
    group: "Crypto",
    description: "High-beta meme assets, social liquidity, reflexive attention und speculative flows.",
    symbols: ["DOGEUSDT", "SHIBUSDT", "PEPEUSDT", "WIFUSDT", "BONKUSDT", "FLOKIUSDT", "TURBOUSDT", "MEMEUSDT"],
    coingeckoHints: ["meme"],
    coingeckoCategoryIds: ["meme-token"],
    coingeckoCoinIds: ["dogecoin", "shiba-inu", "pepe", "dogwifcoin", "bonk", "floki", "fartcoin", "mog-coin"]
  }
];

export const ALL_BASKETS = [...EQUITY_BASKETS, ...CRYPTO_BASKETS];
