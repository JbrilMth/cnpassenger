export interface IsoCurrency {
  code: string;
  name: string;
  shortLabel: string;
  displayLabel: string;
}

export const BASE_CURRENCY_CODE = "CNY";
export const BASE_CURRENCY_SHORT = "RMB";

export const EXCHANGE_AMOUNT_SIDES = ["have", "want"] as const;

export const EXCHANGE_STATUSES = [
  "New",
  "Contacted",
  "Completed",
  "Cancelled",
] as const;

export const ISO_CURRENCIES: IsoCurrency[] = [
  {
    "code": "AFN",
    "name": "Afghan Afghani",
    "shortLabel": "AFN",
    "displayLabel": "Afghan Afghani (AFN)"
  },
  {
    "code": "ALL",
    "name": "Albanian Lek",
    "shortLabel": "ALL",
    "displayLabel": "Albanian Lek (ALL)"
  },
  {
    "code": "DZD",
    "name": "Algerian Dinar",
    "shortLabel": "DZD",
    "displayLabel": "Algerian Dinar (DZD)"
  },
  {
    "code": "AOA",
    "name": "Angolan Kwanza",
    "shortLabel": "AOA",
    "displayLabel": "Angolan Kwanza (AOA)"
  },
  {
    "code": "ARS",
    "name": "Argentine Peso",
    "shortLabel": "ARS",
    "displayLabel": "Argentine Peso (ARS)"
  },
  {
    "code": "AMD",
    "name": "Armenian Dram",
    "shortLabel": "AMD",
    "displayLabel": "Armenian Dram (AMD)"
  },
  {
    "code": "AWG",
    "name": "Aruban Florin",
    "shortLabel": "AWG",
    "displayLabel": "Aruban Florin (AWG)"
  },
  {
    "code": "AUD",
    "name": "Australian Dollar",
    "shortLabel": "AUD",
    "displayLabel": "Australian Dollar (AUD)"
  },
  {
    "code": "AZN",
    "name": "Azerbaijani Manat",
    "shortLabel": "AZN",
    "displayLabel": "Azerbaijani Manat (AZN)"
  },
  {
    "code": "BSD",
    "name": "Bahamian Dollar",
    "shortLabel": "BSD",
    "displayLabel": "Bahamian Dollar (BSD)"
  },
  {
    "code": "BHD",
    "name": "Bahraini Dinar",
    "shortLabel": "BHD",
    "displayLabel": "Bahraini Dinar (BHD)"
  },
  {
    "code": "BDT",
    "name": "Bangladeshi Taka",
    "shortLabel": "BDT",
    "displayLabel": "Bangladeshi Taka (BDT)"
  },
  {
    "code": "BBD",
    "name": "Barbadian Dollar",
    "shortLabel": "BBD",
    "displayLabel": "Barbadian Dollar (BBD)"
  },
  {
    "code": "BYN",
    "name": "Belarusian Ruble",
    "shortLabel": "BYN",
    "displayLabel": "Belarusian Ruble (BYN)"
  },
  {
    "code": "BZD",
    "name": "Belize Dollar",
    "shortLabel": "BZD",
    "displayLabel": "Belize Dollar (BZD)"
  },
  {
    "code": "BMD",
    "name": "Bermudan Dollar",
    "shortLabel": "BMD",
    "displayLabel": "Bermudan Dollar (BMD)"
  },
  {
    "code": "BTN",
    "name": "Bhutanese Ngultrum",
    "shortLabel": "BTN",
    "displayLabel": "Bhutanese Ngultrum (BTN)"
  },
  {
    "code": "BOB",
    "name": "Bolivian Boliviano",
    "shortLabel": "BOB",
    "displayLabel": "Bolivian Boliviano (BOB)"
  },
  {
    "code": "BAM",
    "name": "Bosnia-Herzegovina Convertible Mark",
    "shortLabel": "BAM",
    "displayLabel": "Bosnia-Herzegovina Convertible Mark (BAM)"
  },
  {
    "code": "BWP",
    "name": "Botswanan Pula",
    "shortLabel": "BWP",
    "displayLabel": "Botswanan Pula (BWP)"
  },
  {
    "code": "BRL",
    "name": "Brazilian Real",
    "shortLabel": "BRL",
    "displayLabel": "Brazilian Real (BRL)"
  },
  {
    "code": "GBP",
    "name": "British Pound",
    "shortLabel": "GBP",
    "displayLabel": "British Pound (GBP)"
  },
  {
    "code": "BND",
    "name": "Brunei Dollar",
    "shortLabel": "BND",
    "displayLabel": "Brunei Dollar (BND)"
  },
  {
    "code": "BGN",
    "name": "Bulgarian Lev",
    "shortLabel": "BGN",
    "displayLabel": "Bulgarian Lev (BGN)"
  },
  {
    "code": "BIF",
    "name": "Burundian Franc",
    "shortLabel": "BIF",
    "displayLabel": "Burundian Franc (BIF)"
  },
  {
    "code": "KHR",
    "name": "Cambodian Riel",
    "shortLabel": "KHR",
    "displayLabel": "Cambodian Riel (KHR)"
  },
  {
    "code": "CAD",
    "name": "Canadian Dollar",
    "shortLabel": "CAD",
    "displayLabel": "Canadian Dollar (CAD)"
  },
  {
    "code": "CVE",
    "name": "Cape Verdean Escudo",
    "shortLabel": "CVE",
    "displayLabel": "Cape Verdean Escudo (CVE)"
  },
  {
    "code": "XCG",
    "name": "Caribbean guilder",
    "shortLabel": "XCG",
    "displayLabel": "Caribbean guilder (XCG)"
  },
  {
    "code": "KYD",
    "name": "Cayman Islands Dollar",
    "shortLabel": "KYD",
    "displayLabel": "Cayman Islands Dollar (KYD)"
  },
  {
    "code": "XAF",
    "name": "Central African CFA Franc",
    "shortLabel": "XAF",
    "displayLabel": "Central African CFA Franc (XAF)"
  },
  {
    "code": "XPF",
    "name": "CFP Franc",
    "shortLabel": "XPF",
    "displayLabel": "CFP Franc (XPF)"
  },
  {
    "code": "CLP",
    "name": "Chilean Peso",
    "shortLabel": "CLP",
    "displayLabel": "Chilean Peso (CLP)"
  },
  {
    "code": "CNY",
    "name": "Chinese yuan",
    "shortLabel": "RMB",
    "displayLabel": "Chinese yuan (RMB)"
  },
  {
    "code": "COP",
    "name": "Colombian Peso",
    "shortLabel": "COP",
    "displayLabel": "Colombian Peso (COP)"
  },
  {
    "code": "KMF",
    "name": "Comorian Franc",
    "shortLabel": "KMF",
    "displayLabel": "Comorian Franc (KMF)"
  },
  {
    "code": "CDF",
    "name": "Congolese Franc",
    "shortLabel": "CDF",
    "displayLabel": "Congolese Franc (CDF)"
  },
  {
    "code": "CRC",
    "name": "Costa Rican Colón",
    "shortLabel": "CRC",
    "displayLabel": "Costa Rican Colón (CRC)"
  },
  {
    "code": "HRK",
    "name": "Croatian Kuna",
    "shortLabel": "HRK",
    "displayLabel": "Croatian Kuna (HRK)"
  },
  {
    "code": "CUC",
    "name": "Cuban Convertible Peso",
    "shortLabel": "CUC",
    "displayLabel": "Cuban Convertible Peso (CUC)"
  },
  {
    "code": "CUP",
    "name": "Cuban Peso",
    "shortLabel": "CUP",
    "displayLabel": "Cuban Peso (CUP)"
  },
  {
    "code": "CZK",
    "name": "Czech Koruna",
    "shortLabel": "CZK",
    "displayLabel": "Czech Koruna (CZK)"
  },
  {
    "code": "DKK",
    "name": "Danish Krone",
    "shortLabel": "DKK",
    "displayLabel": "Danish Krone (DKK)"
  },
  {
    "code": "DJF",
    "name": "Djiboutian Franc",
    "shortLabel": "DJF",
    "displayLabel": "Djiboutian Franc (DJF)"
  },
  {
    "code": "DOP",
    "name": "Dominican Peso",
    "shortLabel": "DOP",
    "displayLabel": "Dominican Peso (DOP)"
  },
  {
    "code": "XCD",
    "name": "East Caribbean Dollar",
    "shortLabel": "XCD",
    "displayLabel": "East Caribbean Dollar (XCD)"
  },
  {
    "code": "EGP",
    "name": "Egyptian Pound",
    "shortLabel": "EGP",
    "displayLabel": "Egyptian Pound (EGP)"
  },
  {
    "code": "ERN",
    "name": "Eritrean Nakfa",
    "shortLabel": "ERN",
    "displayLabel": "Eritrean Nakfa (ERN)"
  },
  {
    "code": "ETB",
    "name": "Ethiopian Birr",
    "shortLabel": "ETB",
    "displayLabel": "Ethiopian Birr (ETB)"
  },
  {
    "code": "EUR",
    "name": "Euro",
    "shortLabel": "EUR",
    "displayLabel": "Euro (EUR)"
  },
  {
    "code": "FKP",
    "name": "Falkland Islands Pound",
    "shortLabel": "FKP",
    "displayLabel": "Falkland Islands Pound (FKP)"
  },
  {
    "code": "FJD",
    "name": "Fijian Dollar",
    "shortLabel": "FJD",
    "displayLabel": "Fijian Dollar (FJD)"
  },
  {
    "code": "GMD",
    "name": "Gambian Dalasi",
    "shortLabel": "GMD",
    "displayLabel": "Gambian Dalasi (GMD)"
  },
  {
    "code": "GEL",
    "name": "Georgian Lari",
    "shortLabel": "GEL",
    "displayLabel": "Georgian Lari (GEL)"
  },
  {
    "code": "GHS",
    "name": "Ghanaian Cedi",
    "shortLabel": "GHS",
    "displayLabel": "Ghanaian Cedi (GHS)"
  },
  {
    "code": "GIP",
    "name": "Gibraltar Pound",
    "shortLabel": "GIP",
    "displayLabel": "Gibraltar Pound (GIP)"
  },
  {
    "code": "GTQ",
    "name": "Guatemalan Quetzal",
    "shortLabel": "GTQ",
    "displayLabel": "Guatemalan Quetzal (GTQ)"
  },
  {
    "code": "GNF",
    "name": "Guinean Franc",
    "shortLabel": "GNF",
    "displayLabel": "Guinean Franc (GNF)"
  },
  {
    "code": "GYD",
    "name": "Guyanaese Dollar",
    "shortLabel": "GYD",
    "displayLabel": "Guyanaese Dollar (GYD)"
  },
  {
    "code": "HTG",
    "name": "Haitian Gourde",
    "shortLabel": "HTG",
    "displayLabel": "Haitian Gourde (HTG)"
  },
  {
    "code": "HNL",
    "name": "Honduran Lempira",
    "shortLabel": "HNL",
    "displayLabel": "Honduran Lempira (HNL)"
  },
  {
    "code": "HKD",
    "name": "Hong Kong Dollar",
    "shortLabel": "HKD",
    "displayLabel": "Hong Kong Dollar (HKD)"
  },
  {
    "code": "HUF",
    "name": "Hungarian Forint",
    "shortLabel": "HUF",
    "displayLabel": "Hungarian Forint (HUF)"
  },
  {
    "code": "ISK",
    "name": "Icelandic Króna",
    "shortLabel": "ISK",
    "displayLabel": "Icelandic Króna (ISK)"
  },
  {
    "code": "INR",
    "name": "Indian Rupee",
    "shortLabel": "INR",
    "displayLabel": "Indian Rupee (INR)"
  },
  {
    "code": "IDR",
    "name": "Indonesian Rupiah",
    "shortLabel": "IDR",
    "displayLabel": "Indonesian Rupiah (IDR)"
  },
  {
    "code": "IRR",
    "name": "Iranian Rial",
    "shortLabel": "IRR",
    "displayLabel": "Iranian Rial (IRR)"
  },
  {
    "code": "IQD",
    "name": "Iraqi Dinar",
    "shortLabel": "IQD",
    "displayLabel": "Iraqi Dinar (IQD)"
  },
  {
    "code": "ILS",
    "name": "Israeli New Shekel",
    "shortLabel": "ILS",
    "displayLabel": "Israeli New Shekel (ILS)"
  },
  {
    "code": "JMD",
    "name": "Jamaican Dollar",
    "shortLabel": "JMD",
    "displayLabel": "Jamaican Dollar (JMD)"
  },
  {
    "code": "JPY",
    "name": "Japanese Yen",
    "shortLabel": "JPY",
    "displayLabel": "Japanese Yen (JPY)"
  },
  {
    "code": "JOD",
    "name": "Jordanian Dinar",
    "shortLabel": "JOD",
    "displayLabel": "Jordanian Dinar (JOD)"
  },
  {
    "code": "KZT",
    "name": "Kazakhstani Tenge",
    "shortLabel": "KZT",
    "displayLabel": "Kazakhstani Tenge (KZT)"
  },
  {
    "code": "KES",
    "name": "Kenyan Shilling",
    "shortLabel": "KES",
    "displayLabel": "Kenyan Shilling (KES)"
  },
  {
    "code": "KWD",
    "name": "Kuwaiti Dinar",
    "shortLabel": "KWD",
    "displayLabel": "Kuwaiti Dinar (KWD)"
  },
  {
    "code": "KGS",
    "name": "Kyrgystani Som",
    "shortLabel": "KGS",
    "displayLabel": "Kyrgystani Som (KGS)"
  },
  {
    "code": "LAK",
    "name": "Laotian Kip",
    "shortLabel": "LAK",
    "displayLabel": "Laotian Kip (LAK)"
  },
  {
    "code": "LBP",
    "name": "Lebanese Pound",
    "shortLabel": "LBP",
    "displayLabel": "Lebanese Pound (LBP)"
  },
  {
    "code": "LSL",
    "name": "Lesotho Loti",
    "shortLabel": "LSL",
    "displayLabel": "Lesotho Loti (LSL)"
  },
  {
    "code": "LRD",
    "name": "Liberian Dollar",
    "shortLabel": "LRD",
    "displayLabel": "Liberian Dollar (LRD)"
  },
  {
    "code": "LYD",
    "name": "Libyan Dinar",
    "shortLabel": "LYD",
    "displayLabel": "Libyan Dinar (LYD)"
  },
  {
    "code": "MOP",
    "name": "Macanese Pataca",
    "shortLabel": "MOP",
    "displayLabel": "Macanese Pataca (MOP)"
  },
  {
    "code": "MKD",
    "name": "Macedonian Denar",
    "shortLabel": "MKD",
    "displayLabel": "Macedonian Denar (MKD)"
  },
  {
    "code": "MGA",
    "name": "Malagasy Ariary",
    "shortLabel": "MGA",
    "displayLabel": "Malagasy Ariary (MGA)"
  },
  {
    "code": "MWK",
    "name": "Malawian Kwacha",
    "shortLabel": "MWK",
    "displayLabel": "Malawian Kwacha (MWK)"
  },
  {
    "code": "MYR",
    "name": "Malaysian Ringgit",
    "shortLabel": "MYR",
    "displayLabel": "Malaysian Ringgit (MYR)"
  },
  {
    "code": "MVR",
    "name": "Maldivian Rufiyaa",
    "shortLabel": "MVR",
    "displayLabel": "Maldivian Rufiyaa (MVR)"
  },
  {
    "code": "MRU",
    "name": "Mauritanian Ouguiya",
    "shortLabel": "MRU",
    "displayLabel": "Mauritanian Ouguiya (MRU)"
  },
  {
    "code": "MUR",
    "name": "Mauritian Rupee",
    "shortLabel": "MUR",
    "displayLabel": "Mauritian Rupee (MUR)"
  },
  {
    "code": "MXN",
    "name": "Mexican Peso",
    "shortLabel": "MXN",
    "displayLabel": "Mexican Peso (MXN)"
  },
  {
    "code": "MDL",
    "name": "Moldovan Leu",
    "shortLabel": "MDL",
    "displayLabel": "Moldovan Leu (MDL)"
  },
  {
    "code": "MNT",
    "name": "Mongolian Tugrik",
    "shortLabel": "MNT",
    "displayLabel": "Mongolian Tugrik (MNT)"
  },
  {
    "code": "MAD",
    "name": "Moroccan dirham",
    "shortLabel": "MAD",
    "displayLabel": "Moroccan dirham (MAD)"
  },
  {
    "code": "MZN",
    "name": "Mozambican Metical",
    "shortLabel": "MZN",
    "displayLabel": "Mozambican Metical (MZN)"
  },
  {
    "code": "MMK",
    "name": "Myanmar Kyat",
    "shortLabel": "MMK",
    "displayLabel": "Myanmar Kyat (MMK)"
  },
  {
    "code": "NAD",
    "name": "Namibian Dollar",
    "shortLabel": "NAD",
    "displayLabel": "Namibian Dollar (NAD)"
  },
  {
    "code": "NPR",
    "name": "Nepalese Rupee",
    "shortLabel": "NPR",
    "displayLabel": "Nepalese Rupee (NPR)"
  },
  {
    "code": "ANG",
    "name": "Netherlands Antillean Guilder",
    "shortLabel": "ANG",
    "displayLabel": "Netherlands Antillean Guilder (ANG)"
  },
  {
    "code": "TWD",
    "name": "New Taiwan Dollar",
    "shortLabel": "TWD",
    "displayLabel": "New Taiwan Dollar (TWD)"
  },
  {
    "code": "NZD",
    "name": "New Zealand Dollar",
    "shortLabel": "NZD",
    "displayLabel": "New Zealand Dollar (NZD)"
  },
  {
    "code": "NIO",
    "name": "Nicaraguan Córdoba",
    "shortLabel": "NIO",
    "displayLabel": "Nicaraguan Córdoba (NIO)"
  },
  {
    "code": "NGN",
    "name": "Nigerian Naira",
    "shortLabel": "NGN",
    "displayLabel": "Nigerian Naira (NGN)"
  },
  {
    "code": "KPW",
    "name": "North Korean Won",
    "shortLabel": "KPW",
    "displayLabel": "North Korean Won (KPW)"
  },
  {
    "code": "NOK",
    "name": "Norwegian Krone",
    "shortLabel": "NOK",
    "displayLabel": "Norwegian Krone (NOK)"
  },
  {
    "code": "OMR",
    "name": "Omani Rial",
    "shortLabel": "OMR",
    "displayLabel": "Omani Rial (OMR)"
  },
  {
    "code": "PKR",
    "name": "Pakistani Rupee",
    "shortLabel": "PKR",
    "displayLabel": "Pakistani Rupee (PKR)"
  },
  {
    "code": "PAB",
    "name": "Panamanian Balboa",
    "shortLabel": "PAB",
    "displayLabel": "Panamanian Balboa (PAB)"
  },
  {
    "code": "PGK",
    "name": "Papua New Guinean Kina",
    "shortLabel": "PGK",
    "displayLabel": "Papua New Guinean Kina (PGK)"
  },
  {
    "code": "PYG",
    "name": "Paraguayan Guarani",
    "shortLabel": "PYG",
    "displayLabel": "Paraguayan Guarani (PYG)"
  },
  {
    "code": "PEN",
    "name": "Peruvian Sol",
    "shortLabel": "PEN",
    "displayLabel": "Peruvian Sol (PEN)"
  },
  {
    "code": "PHP",
    "name": "Philippine Peso",
    "shortLabel": "PHP",
    "displayLabel": "Philippine Peso (PHP)"
  },
  {
    "code": "PLN",
    "name": "Polish Zloty",
    "shortLabel": "PLN",
    "displayLabel": "Polish Zloty (PLN)"
  },
  {
    "code": "QAR",
    "name": "Qatari Riyal",
    "shortLabel": "QAR",
    "displayLabel": "Qatari Riyal (QAR)"
  },
  {
    "code": "RON",
    "name": "Romanian Leu",
    "shortLabel": "RON",
    "displayLabel": "Romanian Leu (RON)"
  },
  {
    "code": "RUB",
    "name": "Russian Ruble",
    "shortLabel": "RUB",
    "displayLabel": "Russian Ruble (RUB)"
  },
  {
    "code": "RWF",
    "name": "Rwandan Franc",
    "shortLabel": "RWF",
    "displayLabel": "Rwandan Franc (RWF)"
  },
  {
    "code": "SVC",
    "name": "Salvadoran Colón",
    "shortLabel": "SVC",
    "displayLabel": "Salvadoran Colón (SVC)"
  },
  {
    "code": "WST",
    "name": "Samoan Tala",
    "shortLabel": "WST",
    "displayLabel": "Samoan Tala (WST)"
  },
  {
    "code": "STN",
    "name": "São Tomé & Príncipe Dobra",
    "shortLabel": "STN",
    "displayLabel": "São Tomé & Príncipe Dobra (STN)"
  },
  {
    "code": "SAR",
    "name": "Saudi Riyal",
    "shortLabel": "SAR",
    "displayLabel": "Saudi Riyal (SAR)"
  },
  {
    "code": "RSD",
    "name": "Serbian Dinar",
    "shortLabel": "RSD",
    "displayLabel": "Serbian Dinar (RSD)"
  },
  {
    "code": "SCR",
    "name": "Seychellois Rupee",
    "shortLabel": "SCR",
    "displayLabel": "Seychellois Rupee (SCR)"
  },
  {
    "code": "SLE",
    "name": "Sierra Leonean Leone",
    "shortLabel": "SLE",
    "displayLabel": "Sierra Leonean Leone (SLE)"
  },
  {
    "code": "SLL",
    "name": "Sierra Leonean Leone (1964—2022)",
    "shortLabel": "SLL",
    "displayLabel": "Sierra Leonean Leone (1964—2022) (SLL)"
  },
  {
    "code": "SGD",
    "name": "Singapore Dollar",
    "shortLabel": "SGD",
    "displayLabel": "Singapore Dollar (SGD)"
  },
  {
    "code": "SBD",
    "name": "Solomon Islands Dollar",
    "shortLabel": "SBD",
    "displayLabel": "Solomon Islands Dollar (SBD)"
  },
  {
    "code": "SOS",
    "name": "Somali Shilling",
    "shortLabel": "SOS",
    "displayLabel": "Somali Shilling (SOS)"
  },
  {
    "code": "ZAR",
    "name": "South African Rand",
    "shortLabel": "ZAR",
    "displayLabel": "South African Rand (ZAR)"
  },
  {
    "code": "KRW",
    "name": "South Korean Won",
    "shortLabel": "KRW",
    "displayLabel": "South Korean Won (KRW)"
  },
  {
    "code": "SSP",
    "name": "South Sudanese Pound",
    "shortLabel": "SSP",
    "displayLabel": "South Sudanese Pound (SSP)"
  },
  {
    "code": "XDR",
    "name": "Special Drawing Rights",
    "shortLabel": "XDR",
    "displayLabel": "Special Drawing Rights (XDR)"
  },
  {
    "code": "LKR",
    "name": "Sri Lankan Rupee",
    "shortLabel": "LKR",
    "displayLabel": "Sri Lankan Rupee (LKR)"
  },
  {
    "code": "SHP",
    "name": "St. Helena Pound",
    "shortLabel": "SHP",
    "displayLabel": "St. Helena Pound (SHP)"
  },
  {
    "code": "XSU",
    "name": "Sucre",
    "shortLabel": "XSU",
    "displayLabel": "Sucre (XSU)"
  },
  {
    "code": "SDG",
    "name": "Sudanese Pound",
    "shortLabel": "SDG",
    "displayLabel": "Sudanese Pound (SDG)"
  },
  {
    "code": "SRD",
    "name": "Surinamese Dollar",
    "shortLabel": "SRD",
    "displayLabel": "Surinamese Dollar (SRD)"
  },
  {
    "code": "SZL",
    "name": "Swazi Lilangeni",
    "shortLabel": "SZL",
    "displayLabel": "Swazi Lilangeni (SZL)"
  },
  {
    "code": "SEK",
    "name": "Swedish Krona",
    "shortLabel": "SEK",
    "displayLabel": "Swedish Krona (SEK)"
  },
  {
    "code": "CHF",
    "name": "Swiss Franc",
    "shortLabel": "CHF",
    "displayLabel": "Swiss Franc (CHF)"
  },
  {
    "code": "SYP",
    "name": "Syrian Pound",
    "shortLabel": "SYP",
    "displayLabel": "Syrian Pound (SYP)"
  },
  {
    "code": "TJS",
    "name": "Tajikistani Somoni",
    "shortLabel": "TJS",
    "displayLabel": "Tajikistani Somoni (TJS)"
  },
  {
    "code": "TZS",
    "name": "Tanzanian Shilling",
    "shortLabel": "TZS",
    "displayLabel": "Tanzanian Shilling (TZS)"
  },
  {
    "code": "THB",
    "name": "Thai Baht",
    "shortLabel": "THB",
    "displayLabel": "Thai Baht (THB)"
  },
  {
    "code": "TOP",
    "name": "Tongan Paʻanga",
    "shortLabel": "TOP",
    "displayLabel": "Tongan Paʻanga (TOP)"
  },
  {
    "code": "TTD",
    "name": "Trinidad & Tobago Dollar",
    "shortLabel": "TTD",
    "displayLabel": "Trinidad & Tobago Dollar (TTD)"
  },
  {
    "code": "TND",
    "name": "Tunisian Dinar",
    "shortLabel": "TND",
    "displayLabel": "Tunisian Dinar (TND)"
  },
  {
    "code": "TRY",
    "name": "Turkish Lira",
    "shortLabel": "TRY",
    "displayLabel": "Turkish Lira (TRY)"
  },
  {
    "code": "TMT",
    "name": "Turkmenistani Manat",
    "shortLabel": "TMT",
    "displayLabel": "Turkmenistani Manat (TMT)"
  },
  {
    "code": "UGX",
    "name": "Ugandan Shilling",
    "shortLabel": "UGX",
    "displayLabel": "Ugandan Shilling (UGX)"
  },
  {
    "code": "UAH",
    "name": "Ukrainian Hryvnia",
    "shortLabel": "UAH",
    "displayLabel": "Ukrainian Hryvnia (UAH)"
  },
  {
    "code": "AED",
    "name": "United Arab Emirates Dirham",
    "shortLabel": "AED",
    "displayLabel": "United Arab Emirates Dirham (AED)"
  },
  {
    "code": "UYU",
    "name": "Uruguayan Peso",
    "shortLabel": "UYU",
    "displayLabel": "Uruguayan Peso (UYU)"
  },
  {
    "code": "USD",
    "name": "US Dollar",
    "shortLabel": "USD",
    "displayLabel": "US Dollar (USD)"
  },
  {
    "code": "UZS",
    "name": "Uzbekistani Som",
    "shortLabel": "UZS",
    "displayLabel": "Uzbekistani Som (UZS)"
  },
  {
    "code": "VUV",
    "name": "Vanuatu Vatu",
    "shortLabel": "VUV",
    "displayLabel": "Vanuatu Vatu (VUV)"
  },
  {
    "code": "VES",
    "name": "Venezuelan Bolívar",
    "shortLabel": "VES",
    "displayLabel": "Venezuelan Bolívar (VES)"
  },
  {
    "code": "VND",
    "name": "Vietnamese Dong",
    "shortLabel": "VND",
    "displayLabel": "Vietnamese Dong (VND)"
  },
  {
    "code": "XOF",
    "name": "West African CFA Franc",
    "shortLabel": "XOF",
    "displayLabel": "West African CFA Franc (XOF)"
  },
  {
    "code": "YER",
    "name": "Yemeni Rial",
    "shortLabel": "YER",
    "displayLabel": "Yemeni Rial (YER)"
  },
  {
    "code": "ZMW",
    "name": "Zambian Kwacha",
    "shortLabel": "ZMW",
    "displayLabel": "Zambian Kwacha (ZMW)"
  },
  {
    "code": "ZWL",
    "name": "Zimbabwean Dollar (2009–2024)",
    "shortLabel": "ZWL",
    "displayLabel": "Zimbabwean Dollar (2009–2024) (ZWL)"
  },
  {
    "code": "ZWG",
    "name": "Zimbabwean Gold",
    "shortLabel": "ZWG",
    "displayLabel": "Zimbabwean Gold (ZWG)"
  }
];

export const ISO_CURRENCIES_BY_CODE = new Map<string, IsoCurrency>(
  ISO_CURRENCIES.map((c) => [c.code, c])
);

export const DEFAULT_SEEDED_CURRENCIES: IsoCurrency[] = [
  {
    "code": "CNY",
    "name": "Chinese yuan",
    "shortLabel": "RMB",
    "displayLabel": "Chinese yuan (RMB)"
  },
  {
    "code": "MAD",
    "name": "Moroccan dirham",
    "shortLabel": "MAD",
    "displayLabel": "Moroccan dirham (MAD)"
  },
  {
    "code": "USD",
    "name": "US Dollar",
    "shortLabel": "USD",
    "displayLabel": "US Dollar (USD)"
  },
  {
    "code": "EUR",
    "name": "Euro",
    "shortLabel": "EUR",
    "displayLabel": "Euro (EUR)"
  },
  {
    "code": "GBP",
    "name": "British Pound",
    "shortLabel": "GBP",
    "displayLabel": "British Pound (GBP)"
  },
  {
    "code": "AED",
    "name": "United Arab Emirates Dirham",
    "shortLabel": "AED",
    "displayLabel": "United Arab Emirates Dirham (AED)"
  },
  {
    "code": "CAD",
    "name": "Canadian Dollar",
    "shortLabel": "CAD",
    "displayLabel": "Canadian Dollar (CAD)"
  },
  {
    "code": "SAR",
    "name": "Saudi Riyal",
    "shortLabel": "SAR",
    "displayLabel": "Saudi Riyal (SAR)"
  },
  {
    "code": "JPY",
    "name": "Japanese Yen",
    "shortLabel": "JPY",
    "displayLabel": "Japanese Yen (JPY)"
  },
  {
    "code": "KRW",
    "name": "South Korean Won",
    "shortLabel": "KRW",
    "displayLabel": "South Korean Won (KRW)"
  },
  {
    "code": "SGD",
    "name": "Singapore Dollar",
    "shortLabel": "SGD",
    "displayLabel": "Singapore Dollar (SGD)"
  },
  {
    "code": "AUD",
    "name": "Australian Dollar",
    "shortLabel": "AUD",
    "displayLabel": "Australian Dollar (AUD)"
  },
  {
    "code": "TRY",
    "name": "Turkish Lira",
    "shortLabel": "TRY",
    "displayLabel": "Turkish Lira (TRY)"
  }
];
