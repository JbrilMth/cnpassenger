export interface PublicMessages {
  brand: {
    name: string;
    wordmarkAlt: string;
  };
  switcher: {
    groupLabel: string;
    enLabel: string;
    frLabel: string;
    enShort: string;
    frShort: string;
  };
  nav: {
    primaryLabel: string;
    mobileLabel: string;
    footerLabel: string;
    sendAnItem: string;
    forTravelers: string;
    exchangeRmb: string;
    signIn: string;
    myAccount: string;
    privacyNotice: string;
    supportPrefix: string;
    openMenu: string;
    closeMenu: string;
    backToHomepage: string;
  };
  seo: {
    home: { title: string; description: string; ogImageAlt: string };
    sendAnItem: { title: string; description: string };
    forTravelers: { title: string; description: string };
    currencyExchange: { title: string; description: string };
    privacy: { title: string; description: string };
    signIn: { title: string; description: string };
    register: { title: string; description: string };
    onboarding: { title: string; description: string };
  };
  home: {
    heroHeading: string;
    heroBody: string;
    primaryCta: string;
    secondaryCta: string;
    exchangeTextLink: string;
    conversation: {
      figureAriaLabel: string;
      listAriaLabel: string;
      customerSpeaker: string;
      brandSpeaker: string;
      messages: readonly [string, string, string, string];
    };
    exchange: {
      panoramaAlt: string;
      heading: string;
      description: string;
      supportingLine: string;
      pausedHeading: string;
      loading: string;
      iHave: string;
      iWant: string;
      selectCurrency: string;
      swapAriaLabel: string;
      swapDisabledTitle: string;
      amountModeAriaLabel: string;
      amountIHave: string;
      amountIWant: string;
      enterAmountPlaceholder: string;
      cta: string;
      loadErrorTitle: string;
      loadErrorBody: string;
      retry: string;
      loadingRetry: string;
      amountClearedNotice: string;
      errors: {
        selectSource: string;
        selectTarget: string;
        invalidAmount: string;
      };
    };
    traveler: {
      imageAlt: string;
      heading: string;
      body: string;
      supportingLine: string;
      cta: string;
    };
    faq: {
      heading: string;
      items: {
        routeQuestion: string;
        routeAnswerBeforeLink: string;
        routeAnswerLinkText: string;
        routeAnswerAfterLink: string;
        costQuestion: string;
        costAnswer: string;
        findTravelerQuestion: string;
        findTravelerAnswer: string;
        chooseCarryQuestion: string;
        chooseCarryAnswer: string;
        accountQuoteQuestion: string;
        accountQuoteAnswer: string;
      };
    };
  };
  sendAnItem: {
    heading: string;
    body: string;
    supportingLine: string;
    selectorHeading: string;
    loadingCountries: string;
    loadError: string;
    retry: string;
    loadingRetry: string;
    paused: string;
    fromLabel: string;
    toLabel: string;
    chooseCountry: string;
    validRouteFeedback: string;
    continueButton: string;
    guestHelper: string;
    onboardingHelper: string;
    signedInPrefix: string;
    signedInAs: string;
    viewMyRequests: string;
    travelerSignedInPrefix: string;
    adminSignedInPrefix: string;
    deliveryUsesCustomerAccount: string;
    goToMyTrips: string;
    myAccount: string;
    whatToHaveReadyHeading: string;
    whatToHaveReadyBody: string;
    whatHappensNextHeading: string;
    whatHappensNextBody: string;
    bottomPrompt: string;
    bottomLink: string;
  };
  forTravelers: {
    heading: string;
    body: string;
    supportingLine: string;
    cta: string;
    guestHelper: string;
    onboardingHelper: string;
    signedInAs: string;
    viewMyTrips: string;
    viewMyRequests: string;
    beforeYesHeading: string;
    beforeYesBody: string;
    haveHandyHeading: string;
    haveHandyItems: readonly [string, string, string, string];
    bottomPrompt: string;
    bottomLink: string;
    wrongRole: {
      signedInAsAdminPrefix: string;
      signedInWithRolePrefix: string;
      roleTraveler: string;
      roleCustomer: string;
      deliveryUsesCustomer: string;
      tripsUseTraveler: string;
      switchAccountSuffixCustomer: string;
      switchAccountSuffixTraveler: string;
      goToMyTrips: string;
      goToMyRequests: string;
      myAccount: string;
    };
  };
  exchangePage: {
    heading: string;
    body: string;
    supportingLine: string;
    loadingCurrencies: string;
    loadErrorTitle: string;
    loadErrorBody: string;
    retry: string;
    loadingRetry: string;
    pausedBanner: string;
    iHave: string;
    iWant: string;
    temporarilyUnavailable: string;
    selectCurrencyPlaceholder: string;
    selectIHaveFirst: string;
    selectTargetPlaceholder: string;
    receivesBaseHelperTemplate: string;
    whichAmountLegend: string;
    amountIHave: string;
    amountIWant: string;
    enterAmountPlaceholder: string;
    amountClearedPrompt: string;
    wantAmountHelperWithCode: string;
    wantAmountHelperNoCode: string;
    haveAmountHelperWithCode: string;
    haveAmountHelperNoCode: string;
    contactHeading: string;
    wechatLabel: string;
    wechatPlaceholder: string;
    whatsappLabel: string;
    whatsappCallingCodeLabel: string;
    whatsappPlaceholder: string;
    callingCodeHelper: string;
    phoneSameCheckbox: string;
    phoneLabel: string;
    phoneCallingCodeLabel: string;
    phonePlaceholder: string;
    submitButton: string;
    submittingButton: string;
    successHeading: string;
    successBody: string;
    submitAnotherButton: string;
    summaryHasPrefix: string;
    summaryWantsConnector: string;
    summaryWantsPrefix: string;
    summaryPaysInConnector: string;
    shortcutNotices: {
      targetDisabledKeepRmb: string;
      targetDisabledKeepSelection: string;
      targetMissingKeepRmb: string;
      sourceDisabledKeepRmb: string;
      sourceDisabledSelectOther: string;
      sourceMissing: string;
      bothPartners: string;
      chooseAvailablePair: string;
    };
    errors: {
      selectSource: string;
      selectTarget: string;
      invalidAmount: string;
      amountPositive: string;
      wechatRequired: string;
      wechatTooLong: string;
      wechatNoSpaces: string;
      whatsappCodeInvalid: string;
      whatsappNumberInvalid: string;
      phoneCodeInvalid: string;
      phoneNumberInvalid: string;
      networkError: string;
      genericSubmitError: string;
      rateLimitError: string;
      idempotencyConflict: string;
      invalidPair: string;
      fixHighlightedFields: string;
    };
  };
  callingCodePicker: {
    codePlaceholder: string;
    browseAriaPrefix: string;
    searchAriaPrefix: string;
    searchPlaceholder: string;
    listboxAriaPrefix: string;
    noMatches: string;
  };
  phoneFieldGroup: {
    phoneLabel: string;
    phoneCallingCodeAria: string;
    phoneExamples: string;
    whatsappLabel: string;
    sameAsPhone: string;
    whatsappCallingCodeAria: string;
  };
  privacy: {
    eyebrow: string;
    heading: string;
    intro: string;
    collectHeading: string;
    collectBody: string;
    coordinatorsHeading: string;
    coordinatorsBody: string;
    manageHeading: string;
    manageBodyBeforeLink: string;
    contactProfileLink: string;
    manageBodyAfterLink: string;
    questionsBeforeEmail: string;
    questionsAfterEmail: string;
  };
  auth: {
    stepsNavLabel: string;
    steps: {
      email: string;
      verifyCode: string;
      profile: string;
    };
    destinations: {
      deliveryWithRoutePrefix: string;
      delivery: string;
      addTrip: string;
      myRequests: string;
      myTrips: string;
      contactProfile: string;
    };
    signIn: {
      loading: string;
      eyebrow: string;
      heading: string;
      subtitle: string;
      switchPrompt: string;
      switchLink: string;
    };
    register: {
      loading: string;
      eyebrow: string;
      heading: string;
      subtitle: string;
      accountRoleLabel: string;
      preselectedBadge: string;
      travelerTitle: string;
      travelerSubtitle: string;
      customerTitle: string;
      customerSubtitle: string;
      switchPrompt: string;
      switchLink: string;
    };
    continuingAsPrefix: string;
    roleWordTraveler: string;
    roleWordCustomer: string;
    authUnavailableBanner: string;
    emailLabel: string;
    emailPlaceholder: string;
    sendCodeButton: string;
    sendingCodeButton: string;
    otpLabel: string;
    changeEmailButton: string;
    otpPlaceholder: string;
    verifyButton: string;
    verifyingButton: string;
    resendButton: string;
    resendingButton: string;
    codeSentPrefix: string;
    newCodeSentPrefix: string;
    signOut: string;
    signingOut: string;
    openingDeliveryRequest: string;
    openingTravelerApplication: string;
    errors: {
      deactivatedAccount: string;
      chooseRoleBeforeContinuing: string;
      emailRequired: string;
      couldNotSendCode: string;
      authServiceUnreachable: string;
      otpRequired: string;
      otpExpired: string;
      otpInvalid: string;
      otpFallback: string;
      verificationFailed: string;
      couldNotResendCode: string;
    };
  };
  onboarding: {
    loading: string;
    eyebrow: string;
    heading: string;
    verifiedEmailPrefix: string;
    coordinatorOnlyNote: string;
    nextStepPrefix: string;
    accountTypeLabel: string;
    travelerSummary: string;
    customerSummary: string;
    changeRole: string;
    travelerOptionSubtitle: string;
    customerOptionSubtitle: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    usernameHelper: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    wechatLabel: string;
    wechatPlaceholder: string;
    saveButton: string;
    savingButton: string;
    errors: {
      couldNotSave: string;
      networkError: string;
      usernameTaken: string;
      usernameTooShort: string;
      usernameTooLong: string;
      usernamePattern: string;
      fullNameRequired: string;
      fullNameTooLong: string;
      phoneCodeInvalid: string;
      phoneNumberInvalid: string;
      whatsappCodeInvalid: string;
      whatsappNumberInvalid: string;
      wechatRequired: string;
      wechatTooLong: string;
      wechatNoSpaces: string;
      emailNotVerified: string;
      validationFailed: string;
    };
  };
  errorsPage: {
    notFoundEyebrow: string;
    notFoundHeading: string;
    notFoundBody: string;
    backHome: string;
    sendAnItem: string;
    exchangeRmb: string;
    errorEyebrow: string;
    errorHeading: string;
    errorBody: string;
    tryAgain: string;
  };
}

export const EN_MESSAGES: PublicMessages = {
  brand: {
    name: "CNPassengers",
    wordmarkAlt: "CNPassengers",
  },
  switcher: {
    groupLabel: "Language",
    enLabel: "English",
    frLabel: "Français",
    enShort: "EN",
    frShort: "FR",
  },
  nav: {
    primaryLabel: "Primary",
    mobileLabel: "Mobile navigation",
    footerLabel: "Footer",
    sendAnItem: "Send an item",
    forTravelers: "For travelers",
    exchangeRmb: "Exchange RMB",
    signIn: "Sign in",
    myAccount: "My account",
    privacyNotice: "Privacy notice",
    supportPrefix: "Support:",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    backToHomepage: "Back to homepage",
  },
  seo: {
    home: {
      title: "CNPassengers | Send Items, Offer Luggage Space & Exchange RMB",
      description:
        "Send an item with a traveler flying to or from China, offer space on your next flight, or ask CNPassengers for a private RMB exchange quote.",
      ogImageAlt:
        "Packing folded clothing into a suitcase with a luggage scale nearby",
    },
    sendAnItem: {
      title: "Send an Item to or from China | CNPassengers",
      description:
        "Check your route and request a delivery to or from China. If we find a suitable traveler, we’ll contact you with the price and handover details.",
    },
    forTravelers: {
      title: "Earn from Spare Luggage Space on China Flights | CNPassengers",
      description:
        "Flying to or from China? Offer your spare kilos, set your price in RMB, and choose what you’re comfortable carrying.",
    },
    currencyExchange: {
      title: "Chinese Yuan (RMB) Exchange Quotes | CNPassengers",
      description:
        "Request a private quote to exchange Chinese yuan. Enter the amount you have or want to receive. No account needed.",
    },
    privacy: {
      title: "Privacy Notice | CNPassengers",
      description:
        "How CNPassengers collects, uses, and keeps contact details private when coordinating deliveries, flights, and RMB exchange quotes.",
    },
    signIn: {
      title: "Sign In | CNPassengers",
      description:
        "Sign in to CNPassengers with a one-time email verification code.",
    },
    register: {
      title: "Create Account | CNPassengers",
      description:
        "Create a CNPassengers customer or traveler account with email verification.",
    },
    onboarding: {
      title: "Complete Profile | CNPassengers",
      description:
        "Add your private contact details so CNPassengers coordinators can reach you.",
    },
  },
  home: {
    heroHeading: "Sending something to or from China?",
    heroBody:
      "Tell us what it is and where it’s going. We’ll look for a traveler with room in their suitcase and message you the price before you decide.",
    primaryCta: "Send an item",
    secondaryCta: "Earn while traveling",
    exchangeTextLink: "Looking to exchange RMB?",
    conversation: {
      figureAriaLabel:
        "Illustration of a customer asking CNPassengers about sending a jacket.",
      listAriaLabel: "Conversation messages",
      customerSpeaker: "Customer",
      brandSpeaker: "CNPassengers",
      messages: [
        "Yo bro, any extra kilos from Shanghai to Paris?",
        "Yeah bro, I’ve got someone flying in 3 days. What do you need to send?",
        "Just a jacket for my brother. About 1 kg.",
        "Got you. I’ll check if they’ve got room and message you the price.",
      ],
    },
    exchange: {
      panoramaAlt:
        "Panoramic daytime view of the Shanghai Bund waterfront and Pudong skyline across the Huangpu River",
      heading: "Exchange Chinese yuan",
      description:
        "Choose your currencies and amount. We’ll message you a rate.",
      supportingLine: "No account needed. We aim to reply in 5–10 minutes.",
      pausedHeading: "Currency exchange requests are currently paused.",
      loading: "Loading available currencies…",
      iHave: "I have",
      iWant: "I want",
      selectCurrency: "Select currency",
      swapAriaLabel: "Swap currencies",
      swapDisabledTitle: "Select both currencies to swap",
      amountModeAriaLabel: "Amount mode",
      amountIHave: "Amount I have",
      amountIWant: "Amount I want",
      enterAmountPlaceholder: "Enter your amount",
      cta: "Get my exchange quote",
      loadErrorTitle: "We couldn’t load available currencies right now.",
      loadErrorBody:
        "Please try again, or open the exchange form directly.",
      retry: "Try again",
      loadingRetry: "Loading…",
      amountClearedNotice:
        "Amount cleared—enter your new amount for this selection.",
      errors: {
        selectSource: "Select the currency you have.",
        selectTarget: "Select the currency you want.",
        invalidAmount: "Enter a positive amount (up to 2 decimal places).",
      },
    },
    traveler: {
      imageAlt:
        "Hands packing folded sweaters into a carry-on suitcase with a luggage scale nearby",
      heading: "Got spare kilos on your next flight?",
      body: "If you’re flying to or from China, you can earn a little extra by carrying an item along your route. You choose how much space to offer and set your price per kilo.",
      supportingLine: "We’ll tell you what the item is before you decide.",
      cta: "Offer suitcase space",
    },
    faq: {
      heading: "Before you send or travel",
      items: {
        routeQuestion: "Can you help with my route?",
        routeAnswerBeforeLink: "Every trip starts or ends in China.",
        routeAnswerLinkText: "Check the two countries",
        routeAnswerAfterLink:
          "on our Send an item page to see whether you can make a request.",
        costQuestion: "How much will it cost to send my item?",
        costAnswer:
          "Travelers set a price per kilo. If we find someone for your item, we’ll tell you the total before you agree.",
        findTravelerQuestion: "Do I need to find a traveler myself?",
        findTravelerAnswer:
          "No. Tell us what you’d like to send. We’ll look for someone flying your way and contact you privately if we find a fit.",
        chooseCarryQuestion: "Can I choose what I carry?",
        chooseCarryAnswer:
          "Yes. You can set limits when you add your trip. We’ll share the item details with you so you can decide.",
        accountQuoteQuestion: "Do I need an account for a currency quote?",
        accountQuoteAnswer:
          "No. Choose your currencies and leave your contact details. We’ll reply to you privately.",
      },
    },
  },
  sendAnItem: {
    heading: "What would you like to send?",
    body: "A jacket you left behind. A gift for someone back home. Tell us where it needs to go and we’ll look for a traveler heading that way.",
    supportingLine:
      "If we find a match, you’ll know the price before you decide.",
    selectorHeading: "Where’s it going?",
    loadingCountries: "Loading available countries…",
    loadError: "We couldn’t load the countries. Try again.",
    retry: "Try again",
    loadingRetry: "Loading…",
    paused: "Delivery requests are currently paused.",
    fromLabel: "From",
    toLabel: "To",
    chooseCountry: "Choose a country",
    validRouteFeedback: "You can request this route.",
    continueButton: "Continue with this route",
    guestHelper: "You’ll sign in to finish your request.",
    onboardingHelper:
      "Finish your contact details next to submit your request.",
    signedInPrefix: "Signed in",
    signedInAs: "as",
    viewMyRequests: "View my requests",
    travelerSignedInPrefix: "You’re signed in with a traveler account",
    adminSignedInPrefix: "You’re signed in",
    deliveryUsesCustomerAccount: "Delivery requests use a customer account.",
    goToMyTrips: "Go to My Trips",
    myAccount: "My account",
    whatToHaveReadyHeading: "What to have ready",
    whatToHaveReadyBody:
      "The pickup and delivery addresses, a short description of the item, and its weight in kilos.",
    whatHappensNextHeading: "What happens next?",
    whatHappensNextBody:
      "If we find a suitable traveler, we’ll contact you privately to discuss the price and handover. You decide whether to go ahead.",
    bottomPrompt: "Flying yourself?",
    bottomLink: "Offer suitcase space.",
  },
  forTravelers: {
    heading: "Got room in your suitcase?",
    body: "Flying to or from China? Tell us how many kilos you can spare and what you’d like to earn per kilo. We’ll get in touch if someone has an item that fits your trip.",
    supportingLine: "We’ll tell you what the item is before you decide.",
    cta: "Add my trip",
    guestHelper: "Sign in to add your flight and manage your trip.",
    onboardingHelper:
      "Finish your contact details next, then go straight to the form.",
    signedInAs: "Signed in as",
    viewMyTrips: "View my trips",
    viewMyRequests: "View my requests",
    beforeYesHeading: "What will I know before I say yes?",
    beforeYesBody:
      "We’ll tell you what the item is, how much it weighs, and where it needs to go. You can ask questions and decide whether it works for your trip.",
    haveHandyHeading: "Have these handy",
    haveHandyItems: [
      "Your flight details",
      "The kilos you can spare and your price in RMB per kilo",
      "The last day you can receive items",
      "Any limits on what you’ll carry",
    ],
    bottomPrompt: "Sending something instead?",
    bottomLink: "Send an item.",
    wrongRole: {
      signedInAsAdminPrefix: "You’re signed in as",
      signedInWithRolePrefix: "You’re signed in with a",
      roleTraveler: "traveler account",
      roleCustomer: "customer account",
      deliveryUsesCustomer: "Delivery requests use a customer account.",
      tripsUseTraveler: "Trips use a traveler account.",
      switchAccountSuffixCustomer:
        "Open your current workspace below, or sign out to use a customer account.",
      switchAccountSuffixTraveler:
        "Open your current workspace below, or sign out to use a traveler account.",
      goToMyTrips: "Go to My Trips",
      goToMyRequests: "Go to My Requests",
      myAccount: "My account",
    },
  },
  exchangePage: {
    heading: "Get an RMB exchange quote",
    body: "Tell us the amount you have or the amount you need. We’ll reply privately with a rate.",
    supportingLine: "No sign-up needed. We aim to reply in 5–10 minutes.",
    loadingCurrencies: "Loading available currencies…",
    loadErrorTitle: "We couldn’t load available currencies right now.",
    loadErrorBody:
      "Your connection or our currency list didn’t respond. Try reloading the list below.",
    retry: "Try again",
    loadingRetry: "Loading…",
    pausedBanner: "Currency exchange requests are currently paused.",
    iHave: "I have",
    iWant: "I want",
    temporarilyUnavailable: "Temporarily unavailable",
    selectCurrencyPlaceholder: "Select currency…",
    selectIHaveFirst: "Select “I have” first",
    selectTargetPlaceholder: "Select currency to receive…",
    receivesBaseHelperTemplate: "This exchange receives {currency}.",
    whichAmountLegend: "Which amount do you know?",
    amountIHave: "Amount I have",
    amountIWant: "Amount I want",
    enterAmountPlaceholder: "Enter your amount",
    amountClearedPrompt:
      "Amount cleared—please enter the amount for this selection.",
    wantAmountHelperWithCode:
      "Enter how much {code} to receive. We’ll message you privately with a rate.",
    wantAmountHelperNoCode:
      "Enter how much you’d like to receive. We’ll message you privately with a rate.",
    haveAmountHelperWithCode:
      "Enter how much {code} to exchange. We’ll message you privately with a rate.",
    haveAmountHelperNoCode:
      "Enter how much you have to exchange. We’ll message you privately with a rate.",
    contactHeading: "How can we reach you?",
    wechatLabel: "WeChat ID",
    wechatPlaceholder: "Your WeChat ID (no spaces)",
    whatsappLabel: "WhatsApp number",
    whatsappCallingCodeLabel: "WhatsApp calling code",
    whatsappPlaceholder: "Your WhatsApp number",
    callingCodeHelper: "Select or type any country calling code.",
    phoneSameCheckbox: "Use my WhatsApp number as my phone number.",
    phoneLabel: "Phone number",
    phoneCallingCodeLabel: "Phone calling code",
    phonePlaceholder: "Your phone number",
    submitButton: "Request my quote",
    submittingButton: "Sending request…",
    successHeading: "Request received",
    successBody: "We’ll contact you privately with your quote.",
    submitAnotherButton: "Submit another request",
    summaryHasPrefix: "Has",
    summaryWantsConnector: "Wants",
    summaryWantsPrefix: "Wants",
    summaryPaysInConnector: "Pays in",
    shortcutNotices: {
      targetDisabledKeepRmb:
        "{code} is no longer available. We kept your Chinese yuan (RMB) amount—please select another currency for “I want”.",
      targetDisabledKeepSelection:
        "{code} is no longer available. Your Chinese yuan (RMB) selection was kept—please select another currency for “I want”.",
      targetMissingKeepRmb:
        "Your Chinese yuan (RMB) selection was kept—please select a currency for “I want”.",
      sourceDisabledKeepRmb:
        "{code} is no longer available. We kept your Chinese yuan (RMB) amount—please select another currency for “I have”.",
      sourceDisabledSelectOther:
        "{code} is no longer available. Please select another available currency for “I have”.",
      sourceMissing: "Please select an available currency for “I have”.",
      bothPartners:
        "Every exchange pairs Chinese yuan (RMB) with one available currency. Please choose your currencies.",
      chooseAvailablePair:
        "Please choose an available currency paired with Chinese yuan (RMB).",
    },
    errors: {
      selectSource: "Select a valid currency.",
      selectTarget: "Select a valid currency.",
      invalidAmount:
        "Amount must be a positive number with up to 2 decimal places.",
      amountPositive: "Amount must be greater than 0.",
      wechatRequired: "WeChat ID is required.",
      wechatTooLong: "WeChat ID must be at most 64 characters.",
      wechatNoSpaces: "WeChat ID cannot contain spaces.",
      whatsappCodeInvalid: "WhatsApp calling code must be 1 to 4 digits.",
      whatsappNumberInvalid: "WhatsApp number must contain 5 to 15 digits.",
      phoneCodeInvalid: "Phone calling code must be 1 to 4 digits.",
      phoneNumberInvalid: "Phone number must contain 5 to 15 digits.",
      networkError:
        "Network error while saving your request. Your entered values have been kept—please try again.",
      genericSubmitError:
        "Could not submit your currency exchange request.",
      rateLimitError:
        "Too many exchange requests from this connection. Please wait a few minutes and try again.",
      idempotencyConflict:
        "Submission conflict. Please refresh and try again.",
      invalidPair:
        "Please choose an enabled currency paired with Chinese yuan (RMB).",
      fixHighlightedFields: "Please correct the highlighted fields.",
    },
  },
  callingCodePicker: {
    codePlaceholder: "+code",
    browseAriaPrefix: "Browse countries for",
    searchAriaPrefix: "Search country or",
    searchPlaceholder: "Search country or +code",
    listboxAriaPrefix: "Countries and",
    noMatches: "No matching countries. Type any +code directly above.",
  },
  phoneFieldGroup: {
    phoneLabel: "Phone number (with country calling code)",
    phoneCallingCodeAria: "Phone country calling code",
    phoneExamples:
      "Examples: +86 for China, +1 for US/Canada, +44 for UK, +33 for France, +212 for Morocco.",
    whatsappLabel: "WhatsApp number (with country calling code)",
    sameAsPhone: "Same as phone number",
    whatsappCallingCodeAria: "WhatsApp country calling code",
  },
  privacy: {
    eyebrow: "Privacy notice",
    heading: "How your information is used",
    intro:
      "CNPassengers does not publish public traveler directories or share your phone number, WhatsApp number, or WeChat ID with other site visitors.",
    collectHeading: "Information we collect",
    collectBody:
      "For delivery requests and traveler trips, we collect your account email address (used for sign-in codes), display username, contact details (phone, WhatsApp, WeChat ID), and the route, item weight, dates, and pricing notes you enter. For RMB currency exchange requests, we collect your selected currency pair, entered amount, and WeChat, WhatsApp, or phone contact details.",
    coordinatorsHeading: "How coordinators use it",
    coordinatorsBody:
      "Authorized CNPassengers coordinators review your submission and contact you privately to confirm prices, schedules, or exchange quotes. Details for a matched shipment are shared between a customer and traveler only after both sides confirm.",
    manageHeading: "Managing or updating your details",
    manageBodyBeforeLink:
      "Registered customers and travelers can update saved contact details after signing in under",
    contactProfileLink: "Contact profile",
    manageBodyAfterLink: ".",
    questionsBeforeEmail: "For questions or removal requests, write to",
    questionsAfterEmail: ".",
  },
  auth: {
    stepsNavLabel: "Account setup progress",
    steps: {
      email: "Email",
      verifyCode: "Verify code",
      profile: "Profile",
    },
    destinations: {
      deliveryWithRoutePrefix: "Continue to your delivery request",
      delivery: "Continue to your delivery request",
      addTrip: "Continue to add your trip",
      myRequests: "Continue to My requests",
      myTrips: "Continue to My trips",
      contactProfile: "Continue to Contact profile",
    },
    signIn: {
      loading: "Loading sign-in…",
      eyebrow: "Sign in",
      heading: "Sign in to CNPassengers",
      subtitle:
        "Enter your email address to receive a one-time sign-in code.",
      switchPrompt: "New to CNPassengers?",
      switchLink: "Create an account",
    },
    register: {
      loading: "Loading registration…",
      eyebrow: "Registration",
      heading: "Create your account",
      subtitle:
        "Verify your email with a one-time code, then add your private contact details.",
      accountRoleLabel: "Account role",
      preselectedBadge: "Pre-selected",
      travelerTitle: "Traveler",
      travelerSubtitle: "Offer spare kilos",
      customerTitle: "Customer",
      customerSubtitle: "Send an item",
      switchPrompt: "Already have an account?",
      switchLink: "Sign in",
    },
    continuingAsPrefix: "Continuing as",
    roleWordTraveler: "traveler",
    roleWordCustomer: "customer",
    authUnavailableBanner:
      "Authentication is temporarily unavailable in this environment. Please try again later.",
    emailLabel: "Email address",
    emailPlaceholder: "name@example.com",
    sendCodeButton: "Send verification code",
    sendingCodeButton: "Sending code…",
    otpLabel: "Email verification code",
    changeEmailButton: "Change email",
    otpPlaceholder: "Enter 6-digit code",
    verifyButton: "Verify and continue",
    verifyingButton: "Verifying…",
    resendButton: "Resend verification code",
    resendingButton: "Sending a new code…",
    codeSentPrefix: "We sent a 6-digit verification code to",
    newCodeSentPrefix: "A new verification code has been sent to",
    signOut: "Sign out",
    signingOut: "Signing out…",
    openingDeliveryRequest: "Opening delivery request…",
    openingTravelerApplication: "Opening traveler application…",
    errors: {
      deactivatedAccount:
        "Your account has been deactivated. Contact CNPassengers support if you need access restored.",
      chooseRoleBeforeContinuing:
        "Please choose Traveler or Customer before continuing.",
      emailRequired: "Email address is required.",
      couldNotSendCode: "Could not send verification code.",
      authServiceUnreachable:
        "Unable to reach the authentication service. Please try again.",
      otpRequired: "Enter the verification code sent to your email.",
      otpExpired:
        "This verification code has expired. Request a new code below.",
      otpInvalid:
        "That verification code doesn’t match. Check the latest email or request a new code.",
      otpFallback:
        "Invalid or expired verification code. Please try again or request a new code.",
      verificationFailed: "Verification failed. Please try again.",
      couldNotResendCode:
        "Could not resend verification code. Please try again.",
    },
  },
  onboarding: {
    loading: "Loading profile setup…",
    eyebrow: "Complete profile",
    heading: "Your private contact details",
    verifiedEmailPrefix: "Verified email:",
    coordinatorOnlyNote:
      "Only the CNPassengers coordinator sees these details.",
    nextStepPrefix: "Next step:",
    accountTypeLabel: "Account type",
    travelerSummary: "Traveler — Offer suitcase space",
    customerSummary: "Customer — Send an item",
    changeRole: "Change role",
    travelerOptionSubtitle: "Offer spare suitcase kilos",
    customerOptionSubtitle: "Send an item",
    usernameLabel: "Username",
    usernamePlaceholder: "e.g., amina.travel",
    usernameHelper: "Unique identifier (letters, numbers, ., _, -).",
    fullNameLabel: "Full name",
    fullNamePlaceholder: "Your legal or preferred full name",
    wechatLabel: "WeChat ID",
    wechatPlaceholder: "Your WeChat ID (no spaces)",
    saveButton: "Save and continue",
    savingButton: "Saving profile…",
    errors: {
      couldNotSave: "Could not save profile.",
      networkError:
        "Network error while saving your profile. Please try again.",
      usernameTaken:
        "That username is already taken. Please choose another.",
      usernameTooShort: "Username must be at least 3 characters.",
      usernameTooLong: "Username must be at most 32 characters.",
      usernamePattern:
        "Username can only contain letters, numbers, dots, underscores, and hyphens.",
      fullNameRequired: "Full name is required.",
      fullNameTooLong: "Full name is too long.",
      phoneCodeInvalid: "Phone calling code must be 1 to 4 digits.",
      phoneNumberInvalid: "Phone number must contain 5 to 15 digits.",
      whatsappCodeInvalid: "WhatsApp calling code must be 1 to 4 digits.",
      whatsappNumberInvalid: "WhatsApp number must contain 5 to 15 digits.",
      wechatRequired: "WeChat ID is required.",
      wechatTooLong: "WeChat ID must be at most 64 characters.",
      wechatNoSpaces: "WeChat ID cannot contain spaces.",
      emailNotVerified:
        "Please verify your email address before completing registration.",
      validationFailed: "Please check the highlighted fields.",
    },
  },
  errorsPage: {
    notFoundEyebrow: "Page not found",
    notFoundHeading: "We couldn’t find that page",
    notFoundBody:
      "The link may be outdated or the address may be misspelled. You can return to the homepage or open one of our services below.",
    backHome: "Back to homepage",
    sendAnItem: "Send an item",
    exchangeRmb: "Exchange RMB",
    errorEyebrow: "Something went wrong",
    errorHeading: "We couldn’t load this page",
    errorBody:
      "An unexpected error interrupted this page. Try loading it again, or return to the homepage.",
    tryAgain: "Try again",
  },
};
