export const SUPPORTED_LOCALES = ['en', 'fr', 'ar'];
export const DEFAULT_LOCALE = 'en';

export const LOCALE_OPTIONS = [
  { code: 'en', shortLabel: 'EN', label: 'English', dir: 'ltr' },
  { code: 'fr', shortLabel: 'FR', label: 'Français', dir: 'ltr' },
  { code: 'ar', shortLabel: 'AR', label: 'العربية', dir: 'rtl' },
];

export function normalizeLocale(value) {
  const lower = String(value || '').trim().toLowerCase();
  if (SUPPORTED_LOCALES.includes(lower)) return lower;
  return DEFAULT_LOCALE;
}

export function getLocaleDir(locale) {
  return normalizeLocale(locale) === 'ar' ? 'rtl' : 'ltr';
}

export function getLocalizedField(entity, baseKey, locale = 'en') {
  if (!entity) return '';
  const lang = normalizeLocale(locale);
  const suffix = lang === 'ar' ? 'Ar' : lang === 'fr' ? 'Fr' : 'En';
  const primary = entity[`${baseKey}${suffix}`];
  if (typeof primary === 'string' && primary.trim().length > 0) {
    return primary;
  }
  const fallback = entity[`${baseKey}En`];
  if (typeof fallback === 'string' && fallback.trim().length > 0) {
    return fallback;
  }
  return '';
}

export const TRANSLATIONS = {
  en: {
    brand: {
      subtitle: 'DIGITAL STORE',
      logoAlt: 'Star Services logo',
    },
    nav: {
      categoriesAria: 'Store categories',
      all: 'All',
      search: 'Search',
      searchPlaceholder: 'Search Netflix, Spotify, Canva, games...',
      searchAria: 'Search products',
      openSearchAria: 'Open product search',
      clearSearchAria: 'Clear or close search',
      admin: 'Admin',
      adminTitle: 'Admin Panel',
      switchToLight: 'Switch to light mode',
      switchToDark: 'Switch to dark mode',
      cart: 'Cart',
      openCartAria: 'Open shopping cart',
      itemsUnit: 'items',
      toggleMenuAria: 'Toggle category menu',
      languageLabel: 'Language',
      switchLanguageAria: 'Change language',
    },
    hero: {
      sectionAria: 'App showcase and store categories',
      appBarAria: 'Supported digital platforms',
      categoryTabsAria: 'Product categories',
      all: 'All',
    },
    catalog: {
      eyebrow: 'DIGITAL CATALOG',
      heading: 'Subscriptions & Gaming Accounts',
      syncInventory: 'Sync Inventory',
      syncInventoryAria: 'Sync live inventory',
      showing: 'Showing',
      productSingular: 'product',
      productPlural: 'products',
      queryLabel: 'Query:',
      clearQueryAria: 'Clear search query',
      sortLabel: 'Sort:',
      sortAria: 'Sort products',
      sortOptions: {
        featured: 'Best Sellers',
        'price-asc': 'Price: Low to High',
        'price-desc': 'Price: High to Low',
        newest: 'Newest Arrivals',
      },
      emptyTitle: 'No matching products found',
      emptyDescription:
        'Adjust your search query or reset active category filters to browse all Star Services subscriptions and gaming accounts.',
      resetFilters: 'Reset All Filters',
    },
    product: {
      fallbackCategory: 'Digital Access',
      fallbackDescription:
        'Verified digital access with instant in-app order chat and live seller activation.',
      inStockSuffix: 'in stock',
      unavailable: 'Unavailable',
      instantAccess: 'Instant Access',
      addToCart: 'Add to Cart',
      added: 'Added',
      soldOut: 'Sold Out',
      inCart: 'In Cart',
      addMore: 'Add',
      badges: {
        new: 'New',
        inStock: 'In Stock',
        soldOut: 'Sold Out',
      },
    },
    cart: {
      drawerAria: 'Shopping cart drawer',
      backToCartAria: 'Back to cart items',
      closeCartAria: 'Close shopping cart',
      titles: {
        cart: 'Shopping Cart',
        checkout: 'Direct Order Checkout',
      },
      itemSingular: 'item',
      itemPlural: 'items',
      selectedSuffix: 'selected',
      emptyTitle: 'Your cart is empty',
      emptyDescription:
        'Select products from the catalog to place an order and open a direct live chat with a seller.',
      exploreCatalog: 'Explore Catalog',
      removeItemAria: 'Remove from cart',
      decreaseQtyAria: 'Decrease quantity',
      increaseQtyAria: 'Increase quantity',
      eachShort: 'ea',
      subtotal: 'Subtotal',
      orderChannel: 'Fulfillment',
      channelValue: 'Live Order Chat',
      total: 'Total',
      proceedCheckout: 'Proceed to Order',
      continueShopping: 'Continue Shopping',
      clearCart: 'Clear Cart',
      form: {
        nameLabel: 'Client Full Name *',
        namePlaceholder: 'Alex Mercer',
        phoneLabel: 'Phone Number *',
        phonePlaceholder: '+213 555 12 34 56',
        emailLabel: 'Email Address (Optional)',
        emailPlaceholder: 'you@domain.com',
        noticeTitle: 'Direct In-App Order Chat',
        noticeBody:
          'No online payment is required. Submitting your order opens your dedicated order page where a live chat unlocks automatically as soon as a seller accepts your order.',
        placeOrder: 'Submit Order & Open Chat',
        placingOrder: 'Submitting Order...',
        validationMissingFields:
          'Please provide your full name and phone number.',
        validationEmptyCart: 'Your cart is empty.',
        submitFailed: 'Order submission failed. Please try again.',
      },
    },
    orderChat: {
      backToStore: 'Back to Store',
      loadingOrder: 'Loading your order...',
      notFoundTitle: 'Order Not Found',
      notFoundBody:
        'We could not find an order matching this link. Please check the URL or return to the store.',
      orderTicket: 'ORDER TICKET',
      orderSummary: 'Order Summary',
      client: 'Client',
      assignedSeller: 'Assigned Seller',
      awaitingSeller: 'Waiting for seller',
      itemsHeading: 'Ordered Items',
      totalLabel: 'Order Total',
      downloadReceipt: 'Download PDF Receipt',
      liveSyncNote: 'Syncing live every 3s',
      statusLabels: {
        PENDING: 'Pending Acceptance',
        ACCEPTED: 'Live Chat Active',
        COMPLETED: 'Order Completed',
        CANCELLED: 'Order Cancelled',
      },
      pendingTitle: 'Waiting for a Seller',
      pendingMessage:
        'Your order has been received and is waiting for a seller to accept it. The chat will open automatically once accepted.',
      pendingLockedBadge: 'Chat Locked Until Accepted',
      chatHeaderTitle: 'Order Support Chat',
      chatWithSeller: 'Connected with',
      emptyChatTitle: 'Chat is now open',
      emptyChatBody:
        'Send a message below to coordinate delivery and activation with your assigned seller.',
      messagePlaceholder: 'Type your message to the seller...',
      send: 'Send',
      sending: 'Sending...',
      completedBanner:
        'This order has been marked as completed. The conversation below is read-only.',
      cancelledBanner:
        'This order has been cancelled. Messaging is closed.',
      roleClient: 'You',
      roleSeller: 'Seller',
      sendError: 'Could not send message. Please try again.',
    },
    footer: {
      statement:
        'All orders are handled directly through our live in-app order chat for fast, verified fulfillment.',
      statusActive: 'Live Seller Support Active',
      socialAria: {
        source: 'Source Repository',
        portal: 'Store Catalog',
        status: 'Global Status',
        support: 'Direct Support',
      },
      categoriesHeading: 'Categories',
      allProducts: 'All Products',
      guaranteesHeading: 'Store Guarantees',
      guarantees: [
        'Instant Digital Delivery',
        'Full Period Warranty',
        'Live In-App Order Chat',
        'Verified Digital Access',
      ],
      dealsHeading: 'Deals & Restocks',
      dealsDescription:
        'Get notified on new gaming accounts, subscription drops, and limited-time DZD offers.',
      emailPlaceholder: 'you@email.com',
      emailAria: 'Email for store alerts',
      subscribe: 'Subscribe',
      subscribed: 'Subscribed',
      rightsReserved: 'All rights reserved.',
      verifiedChecksums: 'Verified Digital Access',
      directSupport: 'Live In-App Order Chat',
    },
  },
  fr: {
    brand: {
      subtitle: 'BOUTIQUE DIGITALE',
      logoAlt: 'Logo Star Services',
    },
    nav: {
      categoriesAria: 'Catégories de la boutique',
      all: 'Tout',
      search: 'Rechercher',
      searchPlaceholder: 'Rechercher Netflix, Spotify, Canva, jeux...',
      searchAria: 'Rechercher des produits',
      openSearchAria: 'Ouvrir la recherche',
      clearSearchAria: 'Effacer ou fermer la recherche',
      admin: 'Admin',
      adminTitle: 'Panneau Admin',
      switchToLight: 'Passer en mode clair',
      switchToDark: 'Passer en mode sombre',
      cart: 'Panier',
      openCartAria: 'Ouvrir le panier',
      itemsUnit: 'articles',
      toggleMenuAria: 'Afficher le menu des catégories',
      languageLabel: 'Langue',
      switchLanguageAria: 'Changer de langue',
    },
    hero: {
      sectionAria: 'Applications et catégories de la boutique',
      appBarAria: 'Plateformes numériques disponibles',
      categoryTabsAria: 'Catégories de produits',
      all: 'Tout',
    },
    catalog: {
      eyebrow: 'CATALOGUE NUMÉRIQUE',
      heading: 'Abonnements & Comptes Gaming',
      syncInventory: 'Actualiser le stock',
      syncInventoryAria: 'Actualiser le stock en direct',
      showing: 'Affichage de',
      productSingular: 'produit',
      productPlural: 'produits',
      queryLabel: 'Recherche :',
      clearQueryAria: 'Effacer la recherche',
      sortLabel: 'Trier :',
      sortAria: 'Trier les produits',
      sortOptions: {
        featured: 'Meilleures ventes',
        'price-asc': 'Prix : croissant',
        'price-desc': 'Prix : décroissant',
        newest: 'Nouveautés',
      },
      emptyTitle: 'Aucun produit correspondant',
      emptyDescription:
        'Modifiez votre recherche ou réinitialisez les filtres pour parcourir tous les abonnements et comptes gaming Star Services.',
      resetFilters: 'Réinitialiser les filtres',
    },
    product: {
      fallbackCategory: 'Accès Numérique',
      fallbackDescription:
        'Accès numérique vérifié avec chat de commande en direct et activation rapide.',
      inStockSuffix: 'en stock',
      unavailable: 'Indisponible',
      instantAccess: 'Accès Instantané',
      addToCart: 'Ajouter au panier',
      added: 'Ajouté',
      soldOut: 'Rupture',
      inCart: 'Dans le panier',
      addMore: 'Ajouter',
      badges: {
        new: 'Nouveau',
        inStock: 'En stock',
        soldOut: 'Rupture',
      },
    },
    cart: {
      drawerAria: 'Panier d’achat',
      backToCartAria: 'Retour au panier',
      closeCartAria: 'Fermer le panier',
      titles: {
        cart: 'Votre Panier',
        checkout: 'Validation de Commande',
      },
      itemSingular: 'article',
      itemPlural: 'articles',
      selectedSuffix: 'sélectionné(s)',
      emptyTitle: 'Votre panier est vide',
      emptyDescription:
        'Sélectionnez des produits du catalogue pour passer commande et discuter en direct avec un vendeur.',
      exploreCatalog: 'Parcourir le catalogue',
      removeItemAria: 'Retirer du panier',
      decreaseQtyAria: 'Diminuer la quantité',
      increaseQtyAria: 'Augmenter la quantité',
      eachShort: '/u',
      subtotal: 'Sous-total',
      orderChannel: 'Traitement',
      channelValue: 'Chat Commande Direct',
      total: 'Total',
      proceedCheckout: 'Passer la commande',
      continueShopping: 'Continuer les achats',
      clearCart: 'Vider le panier',
      form: {
        nameLabel: 'Nom complet du client *',
        namePlaceholder: 'Karim Benali',
        phoneLabel: 'Numéro de téléphone *',
        phonePlaceholder: '+213 555 12 34 56',
        emailLabel: 'Adresse e-mail (Optionnel)',
        emailPlaceholder: 'vous@domaine.com',
        noticeTitle: 'Chat de Commande Intégré',
        noticeBody:
          'Aucun paiement en ligne n’est requis. Après validation, vous êtes redirigé vers votre page de suivi où le chat s’ouvre automatiquement dès qu’un vendeur accepte votre commande.',
        placeOrder: 'Valider & Ouvrir le Chat',
        placingOrder: 'Envoi de la commande...',
        validationMissingFields:
          'Veuillez renseigner votre nom complet et votre numéro de téléphone.',
        validationEmptyCart: 'Votre panier est vide.',
        submitFailed: 'Échec de l’envoi de la commande. Veuillez réessayer.',
      },
    },
    orderChat: {
      backToStore: 'Retour à la boutique',
      loadingOrder: 'Chargement de votre commande...',
      notFoundTitle: 'Commande introuvable',
      notFoundBody:
        'Impossible de trouver une commande correspondant à ce lien. Vérifiez l’adresse ou retournez à la boutique.',
      orderTicket: 'TICKET DE COMMANDE',
      orderSummary: 'Résumé de la commande',
      client: 'Client',
      assignedSeller: 'Vendeur assigné',
      awaitingSeller: 'En attente d’un vendeur',
      itemsHeading: 'Articles commandés',
      totalLabel: 'Total de la commande',
      downloadReceipt: 'Télécharger le reçu PDF',
      liveSyncNote: 'Actualisation auto toutes les 3s',
      statusLabels: {
        PENDING: 'En attente',
        ACCEPTED: 'Chat en direct actif',
        COMPLETED: 'Commande terminée',
        CANCELLED: 'Commande annulée',
      },
      pendingTitle: 'En attente d’un vendeur',
      pendingMessage:
        'Votre commande a bien été reçue et attend qu’un vendeur l’accepte. Le chat s’ouvrira automatiquement dès qu’elle sera acceptée.',
      pendingLockedBadge: 'Chat verrouillé jusqu’à acceptation',
      chatHeaderTitle: 'Chat de commande en direct',
      chatWithSeller: 'Connecté avec',
      emptyChatTitle: 'Le chat est maintenant ouvert',
      emptyChatBody:
        'Envoyez un message ci-dessous pour finaliser la livraison et l’activation avec votre vendeur.',
      messagePlaceholder: 'Écrivez votre message au vendeur...',
      send: 'Envoyer',
      sending: 'Envoi...',
      completedBanner:
        'Cette commande est terminée. L’historique du chat ci-dessous est en lecture seule.',
      cancelledBanner:
        'Cette commande a été annulée. La messagerie est fermée.',
      roleClient: 'Vous',
      roleSeller: 'Vendeur',
      sendError: 'Impossible d’envoyer le message. Veuillez réessayer.',
    },
    footer: {
      statement:
        'Toutes les commandes sont traitées directement via notre chat intégré en direct pour une livraison rapide et vérifiée.',
      statusActive: 'Support Vendeur en Direct Actif',
      socialAria: {
        source: 'Dépôt source',
        portal: 'Catalogue boutique',
        status: 'Statut global',
        support: 'Support direct',
      },
      categoriesHeading: 'Catégories',
      allProducts: 'Tous les produits',
      guaranteesHeading: 'Garanties Boutique',
      guarantees: [
        'Livraison Numérique Instantanée',
        'Garantie sur Toute la Durée',
        'Chat de Commande en Direct',
        'Accès Numériques Vérifiés',
      ],
      dealsHeading: 'Offres & Réassorts',
      dealsDescription:
        'Recevez nos alertes sur les nouveaux comptes gaming, abonnements et offres exclusives en DZD.',
      emailPlaceholder: 'vous@email.com',
      emailAria: 'E-mail pour les alertes boutique',
      subscribe: 'S’abonner',
      subscribed: 'Abonné',
      rightsReserved: 'Tous droits réservés.',
      verifiedChecksums: 'Accès Numériques Vérifiés',
      directSupport: 'Chat de Commande en Direct',
    },
  },
  ar: {
    brand: {
      subtitle: 'المتجر الرقمي',
      logoAlt: 'شعار Star Services',
    },
    nav: {
      categoriesAria: 'أقسام المتجر',
      all: 'الكل',
      search: 'بحث',
      searchPlaceholder: 'ابحث عن نتفليكس، سبوتيفاي، كانفا، ألعاب...',
      searchAria: 'البحث في المنتجات',
      openSearchAria: 'فتح البحث عن المنتجات',
      clearSearchAria: 'مسح أو إغلاق البحث',
      admin: 'الإدارة',
      adminTitle: 'لوحة التحكم',
      switchToLight: 'التبديل إلى الوضع الفاتح',
      switchToDark: 'التبديل إلى الوضع الداكن',
      cart: 'السلة',
      openCartAria: 'فتح سلة التسوق',
      itemsUnit: 'منتجات',
      toggleMenuAria: 'فتح قائمة الأقسام',
      languageLabel: 'اللغة',
      switchLanguageAria: 'تغيير اللغة',
    },
    hero: {
      sectionAria: 'المنصات المتوفرة وأقسام المتجر',
      appBarAria: 'المنصات الرقمية المدعومة',
      categoryTabsAria: 'تصنيفات المنتجات',
      all: 'الكل',
    },
    catalog: {
      eyebrow: 'الكتالوج الرقمي',
      heading: 'الاشتراكات وحسابات الألعاب',
      syncInventory: 'تحديث المخزون',
      syncInventoryAria: 'تحديث المخزون المباشر',
      showing: 'عرض',
      productSingular: 'منتج',
      productPlural: 'منتجات',
      queryLabel: 'البحث:',
      clearQueryAria: 'مسح البحث',
      sortLabel: 'الترتيب:',
      sortAria: 'ترتيب المنتجات',
      sortOptions: {
        featured: 'الأكثر مبيعاً',
        'price-asc': 'السعر: من الأقل إلى الأعلى',
        'price-desc': 'السعر: من الأعلى إلى الأقل',
        newest: 'الأحدث وصولاً',
      },
      emptyTitle: 'لم يتم العثور على منتجات مطابقة',
      emptyDescription:
        'قم بتعديل عبارة البحث أو إعادة ضبط التصنيفات لاستعراض جميع اشتراكات وحسابات ألعاب Star Services.',
      resetFilters: 'إعادة ضبط الفلاتر',
    },
    product: {
      fallbackCategory: 'وصول رقمي',
      fallbackDescription:
        'اشتراك رقمي موثق مع محادثة طلب مباشرة وتفعيل فوري مع البائع.',
      inStockSuffix: 'متوفر',
      unavailable: 'غير متوفر',
      instantAccess: 'تسليم فوري',
      addToCart: 'أضف إلى السلة',
      added: 'تمت الإضافة',
      soldOut: 'نفذت الكمية',
      inCart: 'في السلة',
      addMore: 'إضافة',
      badges: {
        new: 'جديد',
        inStock: 'متوفر',
        soldOut: 'نفذت الكمية',
      },
    },
    cart: {
      drawerAria: 'سلة التسوق',
      backToCartAria: 'العودة إلى السلة',
      closeCartAria: 'إغلاق السلة',
      titles: {
        cart: 'سلة التسوق',
        checkout: 'تأكيد الطلب المباشر',
      },
      itemSingular: 'منتج',
      itemPlural: 'منتجات',
      selectedSuffix: 'مختارة',
      emptyTitle: 'سلة التسوق فارغة',
      emptyDescription:
        'اختر المنتجات من الكتالوج لإرسال طلبك وفتح محادثة مباشرة مع البائع.',
      exploreCatalog: 'تصفح المنتجات',
      removeItemAria: 'حذف من السلة',
      decreaseQtyAria: 'تقليل الكمية',
      increaseQtyAria: 'زيادة الكمية',
      eachShort: 'للقطعة',
      subtotal: 'المجموع الفرعي',
      orderChannel: 'طريقة التنفيذ',
      channelValue: 'محادثة طلب مباشرة',
      total: 'الإجمالي',
      proceedCheckout: 'متابعة الطلب',
      continueShopping: 'مواصلة التسوق',
      clearCart: 'إفراغ السلة',
      form: {
        nameLabel: 'الاسم الكامل للعميل *',
        namePlaceholder: 'أمين بن علي',
        phoneLabel: 'رقم الهاتف *',
        phonePlaceholder: '+213 555 12 34 56',
        emailLabel: 'البريد الإلكتروني (اختياري)',
        emailPlaceholder: 'you@domain.com',
        noticeTitle: 'محادثة الطلب المباشرة داخل المتجر',
        noticeBody:
          'لا يتطلب الدفع عبر الإنترنت. بعد إرسال الطلب سيتم تحويلك إلى صفحة الطلب الخاصة بك وستفتح المحادثة تلقائياً فور قبول البائع للطلب.',
        placeOrder: 'تأكيد الطلب وفتح المحادثة',
        placingOrder: 'جاري إرسال الطلب...',
        validationMissingFields: 'يرجى إدخال الاسم الكامل ورقم الهاتف.',
        validationEmptyCart: 'سلة التسوق فارغة.',
        submitFailed: 'تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.',
      },
    },
    orderChat: {
      backToStore: 'العودة إلى المتجر',
      loadingOrder: 'جاري تحميل تفاصيل الطلب...',
      notFoundTitle: 'الطلب غير موجود',
      notFoundBody:
        'لم نتمكن من العثور على طلب مطابق لهذا الرابط. يرجى التحقق من الرابط أو العودة إلى المتجر.',
      orderTicket: 'تذكرة الطلب',
      orderSummary: 'ملخص الطلب',
      client: 'العميل',
      assignedSeller: 'البائع المسؤول',
      awaitingSeller: 'بانتظار قبول البائع',
      itemsHeading: 'المنتجات المطلوبة',
      totalLabel: 'إجمالي الطلب',
      downloadReceipt: 'تحميل إيصال PDF',
      liveSyncNote: 'تحديث تلقائي كل 3 ثوانٍ',
      statusLabels: {
        PENDING: 'قيد الانتظار',
        ACCEPTED: 'المحادثة مفتوحة',
        COMPLETED: 'تم إكمال الطلب',
        CANCELLED: 'تم إلغاء الطلب',
      },
      pendingTitle: 'بانتظار قبول البائع',
      pendingMessage:
        'تم استلام طلبك وهو بانتظار قبول أحد البائعين. ستفتح المحادثة تلقائياً فور القبول.',
      pendingLockedBadge: 'المحادثة مغلقة حتى قبول الطلب',
      chatHeaderTitle: 'محادثة تنفيذ الطلب',
      chatWithSeller: 'متصل مع',
      emptyChatTitle: 'المحادثة مفتوحة الآن',
      emptyChatBody:
        'أرسل رسالة أدناه للتواصل مباشرة مع البائع المسؤول وإتمام التفعيل والتسليم.',
      messagePlaceholder: 'اكتب رسالتك إلى البائع...',
      send: 'إرسال',
      sending: 'جاري الإرسال...',
      completedBanner:
        'تم إكمال هذا الطلب. سجل المحادثة أدناه للقراءة فقط.',
      cancelledBanner: 'تم إلغاء هذا الطلب. المحادثة مغلقة.',
      roleClient: 'أنت',
      roleSeller: 'البائع',
      sendError: 'تعذر إرسال الرسالة. يرجى المحاولة مرة أخرى.',
    },
    footer: {
      statement:
        'تتم معالجة جميع الطلبات مباشرة عبر محادثة الطلب الحية داخل المتجر لضمان تسليم سريع وموثق.',
      statusActive: 'دعم البائعين المباشر مفعل',
      socialAria: {
        source: 'المستودع',
        portal: 'كتالوج المتجر',
        status: 'حالة الخدمة',
        support: 'الدعم المباشر',
      },
      categoriesHeading: 'الأقسام',
      allProducts: 'جميع المنتجات',
      guaranteesHeading: 'ضمانات المتجر',
      guarantees: [
        'تسليم رقمي فوري',
        'ضمان كامل طوال المدة',
        'محادثة طلب مباشرة',
        'اشتراكات رقمية موثقة',
      ],
      dealsHeading: 'العروض والتجديدات',
      dealsDescription:
        'اشترك لتصلك إشعارات حسابات الألعاب الجديدة والاشتراكات وعروض الدينار الجزائري الحصرية.',
      emailPlaceholder: 'you@email.com',
      emailAria: 'البريد الإلكتروني للإشعارات',
      subscribe: 'اشتراك',
      subscribed: 'تم الاشتراك',
      rightsReserved: 'جميع الحقوق محفوظة.',
      verifiedChecksums: 'اشتراكات رقمية موثقة',
      directSupport: 'محادثة طلب مباشرة',
    },
  },
};

export function getDictionary(locale) {
  return TRANSLATIONS[normalizeLocale(locale)] || TRANSLATIONS[DEFAULT_LOCALE];
}
