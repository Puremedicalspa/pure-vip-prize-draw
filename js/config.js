/*
  PURE Medical Spa  |  Early Access VIP Giveaway  |  SITE CONFIG
  ---------------------------------------------------------------
  This is the ONE file to edit for prizes, wording, dates, links and the form endpoint.
  The code generator (generator/generate-codes.js) reads this same file, so the counts
  set here are exactly what gets printed into each location's code batch.

  After changing prize ids or counts you MUST rerun the generator (with --fresh) so
  js/codes-data.js and output/codes.csv match. Changing wording or links needs no rerun.
*/
window.PURE_CONFIG = {
  campaign: {
    eyebrow: "A gift from PURE",
    saleDates: "",
    headlineTotal: "Your gift is waiting in the bowl",
    // Shown under every coupon. A prize can override it with its own "expiry" (the three tickets do).
    couponExpiry: "Redeem by February 28, 2027",
    couponFine: "No cash value. Not combinable with other offers.",
    redeemLine: "One coupon per guest. Redeem at the location shown above.",
    // Main instruction on the result screen.
    howToRedeem: "Schedule an appointment and present this coupon at check in."
  },

  /*
    Each location has its own bowl. prefix is the first 3 letters of every code for that
    location, so the code itself tells the game which bowl to use.
    bookingUrl: paste each center's Zenoti webstore booking link here (open the online
      booking page for that center and copy the address, usually
      "https://YOURBRAND.zenoti.com/webstoreNew/..."). Leave "" and the
      Book Appointment button calls the location instead.
  */
  locations: [
    { id: "meridian", prefix: "MER", name: "Meridian",      full: "Meridian (Boise)",       address: "3969 E. Overland Rd., Meridian, ID 83642",            phone: "(208) 853-7873", tel: "+12088537873", bookingUrl: "https://puremedicalspa.zenoti.com/webstoreNew/services/9eaf2014-ac21-4ca8-8f71-e457d1865625" },
    { id: "hailey",   prefix: "HAI", name: "Hailey",        full: "Hailey (Sun Valley)",    address: "400 S. Main Street, Suite 103, Hailey, ID 83333",     phone: "(208) 788-4747", tel: "+12087884747", bookingUrl: "https://puremedicalspa.zenoti.com/webstoreNew/services/cb00f172-f28b-487d-808a-1e1e1b947c8d" },
    { id: "cda",      prefix: "CDA", name: "Coeur d'Alene", full: "Coeur d'Alene (Hayden)", address: "8191 N Loch Haven Dr, Hayden, ID 83835",              phone: "(208) 762-1133", tel: "+12087621133", bookingUrl: "https://puremedicalspa.zenoti.com/webstoreNew/services/88a8f9a6-6126-45ee-93d1-4f33b1e191d9" }
  ],

  /*
    PRIZE BOWL, PER LOCATION (same set as Dysport Day / Botox Day). 78 per location, 234 total.
    tier: ivory | bronze | silver | gold  (coupon color and celebration size)
    perLocation: exact number of codes per location that win this prize.
    id: short, lowercase, no spaces, max 20 characters. Never rename ids mid campaign.
    key: short capital letters and numbers. Used in the Zenoti campaign codes below and in
      voucher file names (input/vouchers/MER_HELIX.csv).
  */
  prizes: [
    { id: "helix",        key: "HELIX",    tier: "gold",   tag: "Golden Ticket",  main: "FREE",     sub: "Helix Fusion",                list: "Free Helix Fusion",                      perLocation: 1, expiry: "Redeem by March 31, 2027" },
    { id: "sculptra",     key: "SCULPTRA", tier: "silver", tag: "Silver Ticket",  main: "FREE",     sub: "Vial of Sculptra",            list: "Free Vial of Sculptra",                  perLocation: 1, expiry: "Redeem by March 31, 2027" },
    { id: "dysport",      key: "DYSPORT",  tier: "bronze", tag: "Bronze Ticket",  main: "FREE",     sub: "Dysport Treatment",           list: "Free Dysport Treatment",                 perLocation: 1, expiry: "Redeem by March 31, 2027" },
    { id: "coolpeel200",  key: "PEEL200",  tier: "ivory",  tag: "Your Prize",     main: "$200 OFF", sub: "CoolPeel Face, Neck & Chest", list: "$200 off CoolPeel Face, Neck and Chest", perLocation: 5 },
    { id: "lip100",       key: "LIP100",   tier: "ivory",  tag: "Your Prize",     main: "$100 OFF", sub: "Lip Filler",                  list: "$100 off Lip Filler",                    perLocation: 5 },
    { id: "facial50",     key: "FACIAL50", tier: "ivory",  tag: "Your Prize",     main: "$50 OFF",  sub: "Any Facial",                  list: "$50 off Any Facial",                     perLocation: 5 },
    { id: "coolpeelhand", key: "PEELHAND", tier: "ivory",  tag: "Your Prize",     main: "COOLPEEL", sub: "Hand Treatment",              list: "CoolPeel Hand Treatment",                perLocation: 5 },
    { id: "anfisa50",     key: "GLOSS50",  tier: "ivory",  tag: "Your Prize",     main: "50% OFF",  sub: "Anfisa Lip Gloss",            list: "50% off Anfisa Lip Gloss",               perLocation: 5 },
    { id: "referral2x",   key: "REFER2X",  tier: "ivory",  tag: "Share the Love", main: "DOUBLE",   sub: "Referral Credit",             list: "Double Referral Credit",                 perLocation: 10 },
    { id: "gc25",         key: "GC25",     tier: "ivory",  tag: "PURE Gift Card", main: "$25",      sub: "Gift Card",                   list: "$25 PURE Gift Card",                     perLocation: 10 },
    { id: "vitamin",      key: "VITAMIN",  tier: "ivory",  tag: "Complimentary",  main: "FREE",     sub: "Vitamin Cocktail",            list: "Free Vitamin Cocktail",                  perLocation: 10 },
    { id: "travel",       key: "TRAVEL",   tier: "ivory",  tag: "Complimentary",  main: "FREE",     sub: "Travel Size Product",         list: "Free Travel Size Product",               perLocation: 20 }
  ],

  /*
    ZENOTI CODES. The code the front desk types into Coupon# / Campaign code at POS.
    One Zenoti Media campaign per prize per center (see README "Zenoti setup").
    Letters and numbers only. Edit any code here to match what you create in Zenoti;
    no rerun needed.
    UPGRADE: if you drop Zenoti Discount Voucher exports into input/vouchers/ and rerun
    the generator, each winner sees their own unique voucher code instead of these.
  */
  zenotiCodes: {
  // Meridian
  MER: {
    helix:        "BFMERHELIX",
    sculptra:     "BFMERSCULPTRA",
    dysport:      "BFMERDYSPORT",
    coolpeel200:  "BFMERPEEL200",
    lip100:       "BFMERLIP100",
    facial50:     "BFMERFACIAL50",
    coolpeelhand: "BFMERPEELHAND",
    anfisa50:     "BFMERGLOSS50",
    referral2x:   "BFMERREFER2X",
    gc25:         "BFMERGC25",
    vitamin:      "BFMERVITAMIN",
    travel:       "BFMERTRAVEL"
  },
  // Hailey
  HAI: {
    helix:        "BFHAIHELIX",
    sculptra:     "BFHAISCULPTRA",
    dysport:      "BFHAIDYSPORT",
    coolpeel200:  "BFHAIPEEL200",
    lip100:       "BFHAILIP100",
    facial50:     "BFHAIFACIAL50",
    coolpeelhand: "BFHAIPEELHAND",
    anfisa50:     "BFHAIGLOSS50",
    referral2x:   "BFHAIREFER2X",
    gc25:         "BFHAIGC25",
    vitamin:      "BFHAIVITAMIN",
    travel:       "BFHAITRAVEL"
  },
  // Coeur d'Alene
  CDA: {
    helix:        "BFCDAHELIX",
    sculptra:     "BFCDASCULPTRA",
    dysport:      "BFCDADYSPORT",
    coolpeel200:  "BFCDAPEEL200",
    lip100:       "BFCDALIP100",
    facial50:     "BFCDAFACIAL50",
    coolpeelhand: "BFCDAPEELHAND",
    anfisa50:     "BFCDAGLOSS50",
    referral2x:   "BFCDAREFER2X",
    gc25:         "BFCDAGC25",
    vitamin:      "BFCDAVITAMIN",
    travel:       "BFCDATRAVEL"
  }
  },

  /*
    OVERFLOW: if a location sells more than 78 gift cards, run
      node generator/generate-codes.js --overflow 20 --location MER
    to append extra codes that all win this prize. Existing codes keep working.
  */
  overflowPrizeId: "travel",

  /*
    FORM ENDPOINT. See README "Connect the form endpoint".
    mode: "none"        keeps entries on the device only (preview / testing)
          "googleForm"  posts to a Google Form formResponse URL (rows land in the linked Sheet)
          "webhook"     posts JSON to any webhook (Aesthetix / HighLevel inbound webhook, Zapier, Make)
  */
  submit: {
    mode: "webhook",
    googleForm: {
      action: "https://docs.google.com/forms/d/e/YOUR_FORM_ID/formResponse",
      fields: {
        name: "entry.1000000001",
        phone: "entry.1000000002",
        email: "entry.1000000003",
        location: "entry.1000000004",
        prize: "entry.1000000005",
        code: "entry.1000000006"
      }
    },
    webhook: { url: "https://script.google.com/macros/s/AKfycbxVF97EWq9dK5QBvc9jH4b0vf9uveDuPBMLXgStrGnkVnARHIxuoVoADDKXhIOdg873FQ/exec" }
  },

  links: {
    rules: "rules.html",
    freeEntry: "",
    // What people share (never their personal code link).
    shareUrl: "https://puremedicalspaidaho.com/",
    shareText: "I just drew my prize from the PURE Medical Spa bowl.",
    instagram: "https://www.instagram.com/puremedicalspaidaho/",
    facebook: "https://facebook.com/puremedicalspaidaho",
    referralSms: "I just drew my prize from the PURE Medical Spa bowl: https://puremedicalspaidaho.com/"
  },

  soundOnByDefault: false
};
