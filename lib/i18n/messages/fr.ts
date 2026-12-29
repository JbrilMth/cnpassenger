import type { PublicMessages } from "@/lib/i18n/messages/en";

export const FR_MESSAGES: PublicMessages = {
  brand: {
    name: "CNPassengers",
    wordmarkAlt: "CNPassengers",
  },
  switcher: {
    groupLabel: "Langue",
    enLabel: "English",
    frLabel: "Français",
    enShort: "EN",
    frShort: "FR",
  },
  nav: {
    primaryLabel: "Navigation principale",
    mobileLabel: "Navigation mobile",
    footerLabel: "Pied de page",
    sendAnItem: "Envoyer un colis",
    forTravelers: "Pour les voyageurs",
    exchangeRmb: "Échanger des yuans",
    signIn: "Se connecter",
    myAccount: "Mon compte",
    privacyNotice: "Confidentialité",
    supportPrefix: "Assistance :",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    backToHomepage: "Retour à l’accueil",
  },
  seo: {
    home: {
      title:
        "CNPassengers | Envoyer un colis, proposer des kilos et échanger des yuans",
      description:
        "Envoyez un colis avec un voyageur à destination ou au départ de la Chine, proposez de la place dans votre valise ou demandez un taux de change RMB privé.",
      ogImageAlt:
        "Mains rangeant des pulls pliés dans une valise cabine avec un pèse-bagage à côté",
    },
    sendAnItem: {
      title: "Envoyer un colis depuis ou vers la Chine | CNPassengers",
      description:
        "Vérifiez votre trajet et faites une demande d’envoi depuis ou vers la Chine. Si un voyageur correspond, nous vous contactons en privé avec le prix et les modalités de remise.",
    },
    forTravelers: {
      title:
        "Rentabilisez vos kilos disponibles sur vos vols Chine | CNPassengers",
      description:
        "Vous voyagez depuis ou vers la Chine ? Proposez vos kilos disponibles, fixez votre prix en RMB et choisissez ce que vous acceptez de transporter.",
    },
    currencyExchange: {
      title: "Demander un taux de change en yuan chinois (RMB) | CNPassengers",
      description:
        "Demandez un taux privé pour échanger des yuans chinois. Indiquez le montant dont vous disposez ou le montant souhaité. Sans inscription.",
    },
    privacy: {
      title: "Politique de confidentialité | CNPassengers",
      description:
        "Comment CNPassengers collecte, utilise et garde vos coordonnées privées pour coordonner les envois, les trajets et les demandes de change RMB.",
    },
    signIn: {
      title: "Se connecter | CNPassengers",
      description:
        "Connectez-vous à CNPassengers avec un code de vérification envoyé par e-mail.",
    },
    register: {
      title: "Créer un compte | CNPassengers",
      description:
        "Créez votre compte client ou voyageur CNPassengers avec vérification par e-mail.",
    },
    onboarding: {
      title: "Compléter votre profil | CNPassengers",
      description:
        "Ajoutez vos coordonnées privées pour que l’équipe CNPassengers puisse vous contacter.",
    },
  },
  home: {
    heroHeading: "Un colis à envoyer depuis ou vers la Chine\u00A0?",
    heroBody:
      "Dites-nous de quoi il s’agit et où il doit aller. Nous cherchons un voyageur ayant de la place dans sa valise et nous vous envoyons le prix avant que vous ne décidiez.",
    primaryCta: "Envoyer un colis",
    secondaryCta: "Gagner en voyageant",
    exchangeTextLink: "Besoin d’échanger des RMB ?",
    conversation: {
      figureAriaLabel:
        "Illustration d’un client demandant à CNPassengers comment envoyer une veste.",
      listAriaLabel: "Messages de la conversation",
      customerSpeaker: "Client",
      brandSpeaker: "CNPassengers",
      messages: [
        "Salut, il reste quelques kilos sur un vol Shanghai–Paris ?",
        "Oui, quelqu’un part dans trois jours. Tu veux envoyer quoi ?",
        "Juste une veste pour mon frère. Elle pèse environ un kilo.",
        "Ça marche. Je vérifie s’il reste de la place et je te redis pour le prix.",
      ],
    },
    exchange: {
      panoramaAlt:
        "Vue panoramique de jour sur le Bund de Shanghai et la skyline de Pudong de l’autre côté du fleuve Huangpu",
      heading: "Échanger des yuans chinois",
      description:
        "Choisissez vos devises et votre montant. Nous vous envoyons un taux en privé.",
      supportingLine:
        "Sans inscription. Nous faisons notre possible pour vous répondre en 5 à 10 minutes.",
      pausedHeading:
        "Les demandes de change de devises sont momentanément en pause.",
      loading: "Chargement des devises disponibles…",
      iHave: "J’ai",
      iWant: "Je souhaite recevoir",
      selectCurrency: "Choisir une devise",
      swapAriaLabel: "Inverser les devises",
      swapDisabledTitle: "Sélectionnez les deux devises pour inverser",
      amountModeAriaLabel: "Type de montant",
      amountIHave: "Montant dont je dispose",
      amountIWant: "Montant souhaité",
      enterAmountPlaceholder: "Saisissez votre montant",
      cta: "Demander mon taux de change",
      loadErrorTitle:
        "Impossible de charger les devises disponibles pour le moment.",
      loadErrorBody:
        "Veuillez réessayer ou ouvrir directement le formulaire de change.",
      retry: "Réessayer",
      loadingRetry: "Chargement…",
      amountClearedNotice:
        "Montant effacé : saisissez votre nouveau montant pour cette sélection.",
      errors: {
        selectSource: "Choisissez la devise dont vous disposez.",
        selectTarget: "Choisissez la devise que vous souhaitez recevoir.",
        invalidAmount:
          "Saisissez un montant positif (2 décimales maximum).",
      },
    },
    traveler: {
      imageAlt:
        "Mains rangeant des pulls pliés dans une valise cabine avec un pèse-bagage à côté",
      heading: "Des kilos disponibles sur votre prochain vol\u00A0?",
      body: "Si vous voyagez depuis ou vers la Chine, vous pouvez arrondir vos frais de voyage en transportant un colis sur votre trajet. Vous choisissez l’espace que vous proposez et fixez votre prix au kilo.",
      supportingLine:
        "Nous vous indiquons ce que contient le colis avant que vous ne décidiez.",
      cta: "Proposer de la place dans ma valise",
    },
    faq: {
      heading: "Avant d’envoyer ou de voyager",
      items: {
        routeQuestion: "Pouvez-vous couvrir mon trajet ?",
        routeAnswerBeforeLink:
          "Chaque trajet part de Chine ou y arrive.",
        routeAnswerLinkText: "Vérifiez les deux pays",
        routeAnswerAfterLink:
          "sur notre page Envoyer un colis pour savoir si vous pouvez faire une demande.",
        costQuestion: "Combien coûtera l’envoi de mon colis ?",
        costAnswer:
          "Les voyageurs fixent leur prix au kilo. Si nous trouvons quelqu’un pour votre colis, nous vous communiquons le total avant votre accord.",
        findTravelerQuestion: "Dois-je trouver un voyageur moi-même ?",
        findTravelerAnswer:
          "Non. Indiquez-nous ce que vous souhaitez envoyer. Nous recherchons un voyageur sur votre trajet et vous contactons en privé si nous trouvons une correspondance.",
        chooseCarryQuestion: "Puis-je choisir ce que je transporte ?",
        chooseCarryAnswer:
          "Oui. Vous pouvez définir vos conditions lorsque vous ajoutez votre trajet. Nous vous transmettons toujours les détails du colis afin que vous puissiez décider.",
        accountQuoteQuestion:
          "Faut-il un compte pour demander un taux de change ?",
        accountQuoteAnswer:
          "Non. Choisissez vos devises et laissez vos coordonnées. Nous vous répondrons en privé.",
      },
    },
  },
  sendAnItem: {
    heading: "Que souhaitez-vous envoyer\u00A0?",
    body: "Une veste oubliée. Un cadeau pour un proche resté au pays. Dites-nous où le colis doit aller et nous chercherons un voyageur qui fait ce trajet.",
    supportingLine:
      "Si nous trouvons un voyageur, vous connaîtrez le prix avant de décider.",
    selectorHeading: "Où va votre colis ?",
    loadingCountries: "Chargement des pays disponibles…",
    loadError: "Impossible de charger la liste des pays. Réessayez.",
    retry: "Réessayer",
    loadingRetry: "Chargement…",
    paused: "Les demandes d’envoi sont momentanément en pause.",
    fromLabel: "Départ",
    toLabel: "Destination",
    chooseCountry: "Choisir un pays",
    validRouteFeedback: "Vous pouvez demander ce trajet.",
    continueButton: "Continuer avec ce trajet",
    guestHelper: "Vous vous connecterez ensuite pour finaliser votre demande.",
    onboardingHelper:
      "Complétez vos coordonnées à l’étape suivante pour envoyer votre demande.",
    signedInPrefix: "Connecté",
    signedInAs: "en tant que",
    viewMyRequests: "Voir mes demandes",
    travelerSignedInPrefix: "Vous êtes connecté avec un compte voyageur",
    adminSignedInPrefix: "Vous êtes connecté",
    deliveryUsesCustomerAccount:
      "Les demandes d’envoi nécessitent un compte client.",
    goToMyTrips: "Accéder à mes trajets",
    myAccount: "Mon compte",
    whatToHaveReadyHeading: "À préparer",
    whatToHaveReadyBody:
      "Les adresses d’enlèvement et de livraison, une courte description du colis et son poids en kilos.",
    whatHappensNextHeading: "Et ensuite ?",
    whatHappensNextBody:
      "Si nous trouvons un voyageur disponible, nous vous contactons en privé pour confirmer le prix et la remise. Vous restez libre d’accepter ou non.",
    bottomPrompt: "Vous voyagez bientôt ?",
    bottomLink: "Proposer de la place dans ma valise.",
  },
  forTravelers: {
    heading: "De la place libre dans votre valise\u00A0?",
    body: "Vous voyagez depuis ou vers la Chine ? Indiquez combien de kilos vous pouvez proposer et le tarif souhaité par kilo. Nous vous contactons si un colis correspond à votre vol.",
    supportingLine:
      "Nous vous indiquons ce que contient le colis avant que vous ne décidiez.",
    cta: "Ajouter mon trajet",
    guestHelper:
      "Connectez-vous pour enregistrer votre vol et gérer votre trajet.",
    onboardingHelper:
      "Complétez vos coordonnées à l’étape suivante pour accéder directement au formulaire.",
    signedInAs: "Connecté en tant que",
    viewMyTrips: "Voir mes trajets",
    viewMyRequests: "Voir mes demandes",
    beforeYesHeading: "Que saurai-je avant d’accepter ?",
    beforeYesBody:
      "Nous vous précisons la nature du colis, son poids et sa destination. Vous pouvez poser vos questions et décider si cela convient à votre voyage.",
    haveHandyHeading: "À avoir sous la main",
    haveHandyItems: [
      "Les détails de votre vol",
      "Les kilos disponibles et votre tarif en RMB par kilo",
      "La date limite pour recevoir les colis",
      "Vos éventuelles conditions sur ce que vous acceptez de transporter",
    ],
    bottomPrompt: "Vous souhaitez plutôt envoyer un colis ?",
    bottomLink: "Envoyer un colis.",
    wrongRole: {
      signedInAsAdminPrefix: "Vous êtes connecté en tant que",
      signedInWithRolePrefix: "Vous êtes connecté avec un",
      roleTraveler: "compte voyageur",
      roleCustomer: "compte client",
      deliveryUsesCustomer:
        "Les demandes d’envoi utilisent un compte client.",
      tripsUseTraveler:
        "L’ajout de trajets utilise un compte voyageur.",
      switchAccountSuffixCustomer:
        "Ouvrez votre espace actuel ci-dessous ou déconnectez-vous pour utiliser un compte client.",
      switchAccountSuffixTraveler:
        "Ouvrez votre espace actuel ci-dessous ou déconnectez-vous pour utiliser un compte voyageur.",
      goToMyTrips: "Accéder à mes trajets",
      goToMyRequests: "Accéder à mes demandes",
      myAccount: "Mon compte",
    },
  },
  exchangePage: {
    heading: "Demander un taux de change RMB",
    body: "Indiquez le montant dont vous disposez ou le montant souhaité. Nous vous répondrons en privé avec un taux.",
    supportingLine:
      "Sans inscription. Nous faisons notre possible pour vous répondre en 5 à 10 minutes.",
    loadingCurrencies: "Chargement des devises disponibles…",
    loadErrorTitle:
      "Impossible de charger les devises disponibles pour le moment.",
    loadErrorBody:
      "La connexion ou la liste des devises n’a pas répondu. Essayez de recharger ci-dessous.",
    retry: "Réessayer",
    loadingRetry: "Chargement…",
    pausedBanner:
      "Les demandes de change de devises sont momentanément en pause.",
    iHave: "J’ai",
    iWant: "Je souhaite recevoir",
    temporarilyUnavailable: "Momentanément indisponible",
    selectCurrencyPlaceholder: "Choisir une devise…",
    selectIHaveFirst: "Choisissez d’abord « J’ai »",
    selectTargetPlaceholder: "Choisir la devise à recevoir…",
    receivesBaseHelperTemplate: "Devise reçue : {currency}.",
    whichAmountLegend: "Quel montant connaissez-vous ?",
    amountIHave: "Montant dont je dispose",
    amountIWant: "Montant souhaité",
    enterAmountPlaceholder: "Saisissez votre montant",
    amountClearedPrompt:
      "Montant effacé : veuillez saisir le montant correspondant à cette sélection.",
    wantAmountHelperWithCode:
      "Indiquez le montant en {code} que vous souhaitez recevoir. Nous vous enverrons un taux en privé.",
    wantAmountHelperNoCode:
      "Indiquez le montant que vous souhaitez recevoir. Nous vous enverrons un taux en privé.",
    haveAmountHelperWithCode:
      "Indiquez le montant en {code} que vous souhaitez échanger. Nous vous enverrons un taux en privé.",
    haveAmountHelperNoCode:
      "Indiquez le montant dont vous disposez. Nous vous enverrons un taux en privé.",
    contactHeading: "Comment pouvons-nous vous joindre ?",
    wechatLabel: "Identifiant WeChat",
    wechatPlaceholder: "Votre identifiant WeChat",
    whatsappLabel: "Numéro WhatsApp",
    whatsappCallingCodeLabel: "Indicatif WhatsApp",
    whatsappPlaceholder: "Numéro WhatsApp",
    callingCodeHelper:
      "Sélectionnez ou saisissez n’importe quel indicatif téléphonique.",
    phoneSameCheckbox:
      "Utiliser mon numéro WhatsApp comme numéro de téléphone.",
    phoneLabel: "Numéro de téléphone",
    phoneCallingCodeLabel: "Indicatif téléphonique",
    phonePlaceholder: "Numéro de téléphone",
    submitButton: "Demander mon taux de change",
    submittingButton: "Envoi de la demande…",
    successHeading: "Demande reçue",
    successBody: "Nous vous contacterons en privé avec votre taux.",
    submitAnotherButton: "Faire une autre demande",
    summaryHasPrefix: "Dispose de",
    summaryWantsConnector: "Souhaite",
    summaryWantsPrefix: "Souhaite",
    summaryPaysInConnector: "Règle en",
    shortcutNotices: {
      targetDisabledKeepRmb:
        "La devise {code} n’est plus disponible. Nous avons conservé votre montant en yuan chinois (RMB) : choisissez une autre devise dans « Je souhaite recevoir ».",
      targetDisabledKeepSelection:
        "La devise {code} n’est plus disponible. Votre sélection en yuan chinois (RMB) a été conservée : choisissez une autre devise dans « Je souhaite recevoir ».",
      targetMissingKeepRmb:
        "Votre sélection en yuan chinois (RMB) a été conservée : choisissez une devise dans « Je souhaite recevoir ».",
      sourceDisabledKeepRmb:
        "La devise {code} n’est plus disponible. Nous avons conservé votre montant en yuan chinois (RMB) : choisissez une autre devise dans « J’ai ».",
      sourceDisabledSelectOther:
        "La devise {code} n’est plus disponible. Choisissez une autre devise disponible dans « J’ai ».",
      sourceMissing: "Veuillez choisir une devise disponible dans « J’ai ».",
      bothPartners:
        "Chaque échange associe le yuan chinois (RMB) à une devise disponible. Veuillez choisir vos devises.",
      chooseAvailablePair:
        "Veuillez choisir une devise disponible associée au yuan chinois (RMB).",
    },
    errors: {
      selectSource: "Sélectionnez une devise valide.",
      selectTarget: "Sélectionnez une devise valide.",
      invalidAmount:
        "Le montant doit être un nombre positif avec 2 décimales maximum.",
      amountPositive: "Le montant doit être supérieur à 0.",
      wechatRequired: "L’identifiant WeChat est obligatoire.",
      wechatTooLong:
        "L’identifiant WeChat ne doit pas dépasser 64 caractères.",
      wechatNoSpaces:
        "L’identifiant WeChat ne peut pas contenir d’espaces.",
      whatsappCodeInvalid:
        "L’indicatif WhatsApp doit contenir entre 1 et 4 chiffres.",
      whatsappNumberInvalid:
        "Le numéro WhatsApp doit contenir entre 5 et 15 chiffres.",
      phoneCodeInvalid:
        "L’indicatif téléphonique doit contenir entre 1 et 4 chiffres.",
      phoneNumberInvalid:
        "Le numéro de téléphone doit contenir entre 5 et 15 chiffres.",
      networkError:
        "Erreur réseau lors de l’enregistrement. Vos informations sont conservées : veuillez réessayer.",
      genericSubmitError:
        "Impossible d’envoyer votre demande de change.",
      rateLimitError:
        "Trop de demandes de change depuis cette connexion. Veuillez patienter quelques minutes avant de réessayer.",
      idempotencyConflict:
        "Conflit d’envoi. Veuillez actualiser la page et réessayer.",
      invalidPair:
        "Veuillez choisir une devise disponible associée au yuan chinois (RMB).",
      fixHighlightedFields: "Veuillez corriger les champs signalés.",
    },
  },
  callingCodePicker: {
    codePlaceholder: "+ind.",
    browseAriaPrefix: "Parcourir les pays pour",
    searchAriaPrefix: "Rechercher un pays ou",
    searchPlaceholder: "Rechercher un pays ou +indicatif",
    listboxAriaPrefix: "Pays et",
    noMatches:
      "Aucun pays trouvé. Saisissez directement n’importe quel +indicatif ci-dessus.",
  },
  phoneFieldGroup: {
    phoneLabel: "Numéro de téléphone (avec indicatif pays)",
    phoneCallingCodeAria: "Indicatif téléphonique du pays",
    phoneExamples:
      "Exemples : +86 pour la Chine, +33 pour la France, +212 pour le Maroc, +1 pour les États-Unis/Canada, +44 pour le Royaume-Uni.",
    whatsappLabel: "Numéro WhatsApp (avec indicatif pays)",
    sameAsPhone: "Identique au numéro de téléphone",
    whatsappCallingCodeAria: "Indicatif WhatsApp du pays",
  },
  privacy: {
    eyebrow: "Politique de confidentialité",
    heading: "Comment vos informations sont utilisées",
    intro:
      "CNPassengers ne publie aucun annuaire public de voyageurs et ne partage jamais votre numéro de téléphone, votre numéro WhatsApp ou votre identifiant WeChat avec d’autres visiteurs.",
    collectHeading: "Informations collectées",
    collectBody:
      "Pour les demandes d’envoi et les trajets voyageurs, nous collectons votre adresse e-mail (utilisée pour les codes de connexion), votre nom d’utilisateur, vos coordonnées (téléphone, WhatsApp, identifiant WeChat) ainsi que le trajet, le poids du colis, les dates et les indications tarifaires que vous saisissez. Pour les demandes de change RMB, nous collectons les devises choisies, le montant saisi et vos coordonnées WeChat, WhatsApp ou téléphoniques.",
    coordinatorsHeading: "Utilisation par nos coordinateurs",
    coordinatorsBody:
      "Les coordinateurs autorisés de CNPassengers examinent votre demande et vous contactent en privé pour confirmer les tarifs, les horaires ou le taux de change. Les coordonnées liées à un envoi ne sont échangées entre client et voyageur qu’après confirmation des deux parties.",
    manageHeading: "Gérer ou modifier vos coordonnées",
    manageBodyBeforeLink:
      "Les clients et voyageurs inscrits peuvent mettre à jour leurs coordonnées enregistrées après connexion dans",
    contactProfileLink: "Profil de contact",
    manageBodyAfterLink: ".",
    questionsBeforeEmail:
      "Pour toute question ou demande de suppression, écrivez à",
    questionsAfterEmail: ".",
  },
  auth: {
    stepsNavLabel: "Étapes de création de compte",
    steps: {
      email: "E-mail",
      verifyCode: "Vérification",
      profile: "Profil",
    },
    destinations: {
      deliveryWithRoutePrefix: "Poursuivre votre demande d’envoi",
      delivery: "Poursuivre votre demande d’envoi",
      addTrip: "Poursuivre l’ajout de votre trajet",
      myRequests: "Accéder à Mes demandes",
      myTrips: "Accéder à Mes trajets",
      contactProfile: "Accéder au Profil de contact",
    },
    signIn: {
      loading: "Chargement de la connexion…",
      eyebrow: "Connexion",
      heading: "Se connecter à CNPassengers",
      subtitle:
        "Saisissez votre adresse e-mail pour recevoir un code de connexion à usage unique.",
      switchPrompt: "Nouveau sur CNPassengers ?",
      switchLink: "Créer un compte",
    },
    register: {
      loading: "Chargement de l’inscription…",
      eyebrow: "Inscription",
      heading: "Créer votre compte",
      subtitle:
        "Vérifiez votre adresse e-mail avec un code à usage unique, puis renseignez vos coordonnées privées.",
      accountRoleLabel: "Type de compte",
      preselectedBadge: "Présélectionné",
      travelerTitle: "Voyageur",
      travelerSubtitle: "Proposer des kilos",
      customerTitle: "Client",
      customerSubtitle: "Envoyer un colis",
      switchPrompt: "Vous avez déjà un compte ?",
      switchLink: "Se connecter",
    },
    continuingAsPrefix: "Poursuite en tant que",
    roleWordTraveler: "voyageur",
    roleWordCustomer: "client",
    authUnavailableBanner:
      "L’authentification est momentanément indisponible dans cet environnement. Veuillez réessayer plus tard.",
    emailLabel: "Adresse e-mail",
    emailPlaceholder: "nom@exemple.com",
    sendCodeButton: "Envoyer le code de vérification",
    sendingCodeButton: "Envoi du code…",
    otpLabel: "Code de vérification par e-mail",
    changeEmailButton: "Modifier l’e-mail",
    otpPlaceholder: "Saisissez le code à 6 chiffres",
    verifyButton: "Vérifier et continuer",
    verifyingButton: "Vérification…",
    resendButton: "Renvoyer le code de vérification",
    resendingButton: "Envoi d’un nouveau code…",
    codeSentPrefix: "Nous avons envoyé un code à 6 chiffres à",
    newCodeSentPrefix: "Un nouveau code de vérification a été envoyé à",
    signOut: "Se déconnecter",
    signingOut: "Déconnexion…",
    openingDeliveryRequest: "Ouverture de votre demande d’envoi…",
    openingTravelerApplication: "Ouverture de votre espace voyageur…",
    errors: {
      deactivatedAccount:
        "Votre compte a été désactivé. Contactez l’équipe CNPassengers si vous souhaitez rétablir votre accès.",
      chooseRoleBeforeContinuing:
        "Veuillez choisir Voyageur ou Client avant de continuer.",
      emailRequired: "L’adresse e-mail est obligatoire.",
      couldNotSendCode: "Impossible d’envoyer le code de vérification.",
      authServiceUnreachable:
        "Impossible de joindre le service d’authentification. Veuillez réessayer.",
      otpRequired: "Saisissez le code de vérification reçu par e-mail.",
      otpExpired:
        "Ce code de vérification a expiré. Demandez un nouveau code ci-dessous.",
      otpInvalid:
        "Ce code de vérification ne correspond pas. Vérifiez le dernier e-mail reçu ou demandez un nouveau code.",
      otpFallback:
        "Code de vérification invalide ou expiré. Veuillez réessayer ou demander un nouveau code.",
      verificationFailed: "La vérification a échoué. Veuillez réessayer.",
      couldNotResendCode:
        "Impossible de renvoyer le code de vérification. Veuillez réessayer.",
    },
  },
  onboarding: {
    loading: "Chargement du profil…",
    eyebrow: "Finaliser le profil",
    heading: "Vos coordonnées privées",
    verifiedEmailPrefix: "E-mail vérifié :",
    coordinatorOnlyNote:
      "Seul le coordinateur CNPassengers a accès à ces informations.",
    nextStepPrefix: "Étape suivante :",
    accountTypeLabel: "Type de compte",
    travelerSummary: "Voyageur — Proposer de la place dans ma valise",
    customerSummary: "Client — Envoyer un colis",
    changeRole: "Changer de rôle",
    travelerOptionSubtitle: "Proposer des kilos disponibles",
    customerOptionSubtitle: "Envoyer un colis",
    usernameLabel: "Nom d’utilisateur",
    usernamePlaceholder: "ex. : amina.voyage",
    usernameHelper:
      "Identifiant unique (lettres, chiffres, points, tirets bas, tirets).",
    fullNameLabel: "Nom complet",
    fullNamePlaceholder: "Votre nom et prénom",
    wechatLabel: "Identifiant WeChat",
    wechatPlaceholder: "Votre identifiant WeChat (sans espaces)",
    saveButton: "Enregistrer et continuer",
    savingButton: "Enregistrement du profil…",
    errors: {
      couldNotSave: "Impossible d’enregistrer le profil.",
      networkError:
        "Erreur réseau lors de l’enregistrement de votre profil. Veuillez réessayer.",
      usernameTaken:
        "Ce nom d’utilisateur est déjà pris. Veuillez en choisir un autre.",
      usernameTooShort:
        "Le nom d’utilisateur doit contenir au moins 3 caractères.",
      usernameTooLong:
        "Le nom d’utilisateur ne doit pas dépasser 32 caractères.",
      usernamePattern:
        "Le nom d’utilisateur ne peut contenir que des lettres, chiffres, points, tirets bas et tirets.",
      fullNameRequired: "Le nom complet est obligatoire.",
      fullNameTooLong: "Le nom complet est trop long.",
      phoneCodeInvalid:
        "L’indicatif téléphonique doit contenir entre 1 et 4 chiffres.",
      phoneNumberInvalid:
        "Le numéro de téléphone doit contenir entre 5 et 15 chiffres.",
      whatsappCodeInvalid:
        "L’indicatif WhatsApp doit contenir entre 1 et 4 chiffres.",
      whatsappNumberInvalid:
        "Le numéro WhatsApp doit contenir entre 5 et 15 chiffres.",
      wechatRequired: "L’identifiant WeChat est obligatoire.",
      wechatTooLong:
        "L’identifiant WeChat ne doit pas dépasser 64 caractères.",
      wechatNoSpaces:
        "L’identifiant WeChat ne peut pas contenir d’espaces.",
      emailNotVerified:
        "Veuillez vérifier votre adresse e-mail avant de finaliser votre inscription.",
      validationFailed: "Veuillez vérifier les champs signalés.",
    },
  },
  errorsPage: {
    notFoundEyebrow: "Page introuvable",
    notFoundHeading: "Cette page est introuvable",
    notFoundBody:
      "Le lien est peut-être expiré ou l’adresse comporte une erreur. Vous pouvez revenir à l’accueil ou accéder à l’un de nos services ci-dessous.",
    backHome: "Retour à l’accueil",
    sendAnItem: "Envoyer un colis",
    exchangeRmb: "Échanger des yuans",
    errorEyebrow: "Une erreur est survenue",
    errorHeading: "Impossible d’afficher cette page",
    errorBody:
      "Une erreur inattendue a interrompu le chargement de cette page. Vous pouvez réessayer ou revenir à l’accueil.",
    tryAgain: "Réessayer",
  },
};
