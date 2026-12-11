const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const DEFAULT_ROLE_PERMISSIONS = {
  OWNER: [
    'VIEW_DASHBOARD',
    'VIEW_CATEGORIES',
    'MANAGE_CATEGORIES',
    'VIEW_PRODUCTS',
    'MANAGE_PRODUCTS',
    'VIEW_ORDERS',
    'MANAGE_ORDERS',
    'VIEW_SETTINGS',
    'MANAGE_SETTINGS',
    'MANAGE_USERS',
  ],
  CO_OWNER: [
    'VIEW_DASHBOARD',
    'VIEW_CATEGORIES',
    'MANAGE_CATEGORIES',
    'VIEW_PRODUCTS',
    'MANAGE_PRODUCTS',
    'VIEW_ORDERS',
    'MANAGE_ORDERS',
    'VIEW_SETTINGS',
    'MANAGE_SETTINGS',
  ],
  CATALOG_MANAGER: [
    'VIEW_DASHBOARD',
    'VIEW_CATEGORIES',
    'MANAGE_CATEGORIES',
    'VIEW_PRODUCTS',
    'MANAGE_PRODUCTS',
  ],
  EMPLOYEE: [
    'VIEW_DASHBOARD',
    'VIEW_CATEGORIES',
    'VIEW_PRODUCTS',
    'VIEW_ORDERS',
  ],
};

async function main() {
  const hashedPassword = bcrypt.hashSync('z3ta2006', 10);

  await prisma.user.upsert({
    where: { email: 'rayanzr44@gmail.com' },
    update: {
      name: 'Admin',
      password: hashedPassword,
      role: 'OWNER',
    },
    create: {
      name: 'Admin',
      email: 'rayanzr44@gmail.com',
      password: hashedPassword,
      role: 'OWNER',
    },
  });

  for (const [role, permissions] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
    await prisma.rolePermission.upsert({
      where: { role },
      update: {},
      create: {
        role,
        permissions: JSON.stringify(permissions),
      },
    });
  }

  // Ensure brand name and DZD currency are configured while preserving saved WhatsApp numbers
  await prisma.setting.upsert({
    where: { key: 'store_name' },
    update: { value: 'Star Services' },
    create: { key: 'store_name', value: 'Star Services' },
  });

  await prisma.setting.upsert({
    where: { key: 'currency' },
    update: { value: 'DZD' },
    create: { key: 'currency', value: 'DZD' },
  });

  for (const setting of [
    { key: 'whatsapp_number', value: '' },
    { key: 'whatsapp_webhook_url', value: '' },
  ]) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  // Remove legacy developer placeholder categories if no orders reference them
  const legacyCategoryIds = [
    'cat-software',
    'cat-ebooks',
    'cat-courses',
    'cat-design',
  ];
  for (const legacyId of legacyCategoryIds) {
    try {
      await prisma.category.deleteMany({ where: { id: legacyId } });
    } catch {
      // Skip if referenced by historical orders
    }
  }

  const categories = [
    {
      id: 'cat-streaming',
      nameEn: 'Streaming',
      nameAr: 'البث والترفيه',
      nameFr: 'Streaming',
      descriptionEn: 'Official-grade 4K streaming and music subscriptions with private profiles and full warranty.',
      descriptionAr: 'اشتراكات بث 4K وموسيقى بملفات خاصة وضمان كامل.',
      descriptionFr: 'Abonnements streaming 4K et musique avec profils privés et garantie complète.',
      image: '',
    },
    {
      id: 'cat-creative-ai',
      nameEn: 'Creative & AI',
      nameAr: 'التصميم والذكاء الاصطناعي',
      nameFr: 'Création & IA',
      descriptionEn: 'Pro design tools, video editors, and advanced AI subscriptions for creators and teams.',
      descriptionAr: 'أدوات التصميم والمونتاج واشتراكات الذكاء الاصطناعي للمبدعين والفرق.',
      descriptionFr: 'Outils de design, montage vidéo et abonnements IA pour créateurs et équipes.',
      image: '',
    },
    {
      id: 'cat-social-apps',
      nameEn: 'Social & Apps',
      nameAr: 'التطبيقات الاجتماعية',
      nameFr: 'Réseaux & Apps',
      descriptionEn: 'Premium social platform upgrades with exclusive customization and instant activation.',
      descriptionAr: 'ترقيات مميزة للتطبيقات الاجتماعية مع تفعيل فوري.',
      descriptionFr: 'Abonnements premium pour applications sociales avec activation instantanée.',
      image: '',
    },
    {
      id: 'cat-gaming',
      nameEn: 'Gaming',
      nameAr: 'الألعاب',
      nameFr: 'Gaming',
      descriptionEn: 'Verified PC and console digital game accounts for Steam, PS5, and Xbox.',
      descriptionAr: 'حسابات ألعاب رقمية موثقة لأجهزة الكمبيوتر وPS5 وXbox.',
      descriptionFr: 'Comptes de jeux numériques vérifiés pour Steam, PS5 et Xbox.',
      image: '',
    },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: {
        nameEn: category.nameEn,
        nameAr: category.nameAr,
        nameFr: category.nameFr,
        descriptionEn: category.descriptionEn,
        descriptionAr: category.descriptionAr,
        descriptionFr: category.descriptionFr,
        image: category.image,
      },
      create: category,
    });
  }

  const products = [
    {
      nameEn: 'Netflix Premium 4K (1 Month)',
      nameAr: 'نتفليكس بريميوم 4K (شهر واحد)',
      nameFr: 'Netflix Premium 4K (1 Mois)',
      descriptionEn:
        'Ultra HD 4K streaming with private profile access, full warranty, and instant activation via WhatsApp.',
      descriptionAr:
        'بث فائق الدقة 4K مع ملف شخصي خاص وضمان كامل وتفعيل فوري عبر واتساب.',
      descriptionFr:
        'Streaming Ultra HD 4K avec profil privé, garantie complète et activation instantanée via WhatsApp.',
      price: 950,
      quantity: 120,
      image: '',
      categoryId: 'cat-streaming',
    },
    {
      nameEn: 'Spotify Premium Individual',
      nameAr: 'سبوتيفاي بريميوم فردي',
      nameFr: 'Spotify Premium Individuel',
      descriptionEn:
        'Ad-free high-quality music streaming with offline downloads and direct activation on your account.',
      descriptionAr:
        'استماع للموسيقى بجودة عالية بدون إعلانات مع التحميل للاستماع دون إنترنت.',
      descriptionFr:
        'Musique sans publicité en haute qualité avec téléchargements hors ligne et activation directe.',
      price: 650,
      quantity: 150,
      image: '',
      categoryId: 'cat-streaming',
    },
    {
      nameEn: 'Canva Pro (1 Year)',
      nameAr: 'كانفا برو (سنة كاملة)',
      nameFr: 'Canva Pro (1 An)',
      descriptionEn:
        'Full 12-month Canva Pro access with Magic Studio AI, Brand Kit, and 100M+ premium assets.',
      descriptionAr:
        'اشتراك كانفا برو لمدة سنة كاملة مع أدوات الذكاء الاصطناعي ومكتبة العناصر الاحترافية.',
      descriptionFr:
        'Accès Canva Pro complet pendant 12 mois avec Magic Studio IA, Brand Kit et 100M+ ressources.',
      price: 1200,
      quantity: 200,
      image: '',
      categoryId: 'cat-creative-ai',
    },
    {
      nameEn: 'CapCut Pro (1 Month)',
      nameAr: 'كاب كت برو (شهر واحد)',
      nameFr: 'CapCut Pro (1 Mois)',
      descriptionEn:
        'Unlock all Pro video effects, AI auto-captions, 4K exports, and cloud sync on desktop and mobile.',
      descriptionAr:
        'فتح جميع مؤثرات المونتاج الاحترافية والترجمة بالذكاء الاصطناعي والتصدير بدقة 4K.',
      descriptionFr:
        'Débloquez tous les effets Pro, sous-titres IA, exports 4K et synchronisation sur mobile et PC.',
      price: 1100,
      quantity: 140,
      image: '',
      categoryId: 'cat-creative-ai',
    },
    {
      nameEn: 'Google AI Pro Subscription',
      nameAr: 'اشتراك Google AI Pro',
      nameFr: 'Abonnement Google AI Pro',
      descriptionEn:
        'Official-grade access to advanced Google AI models, priority workspace tools, and 2 TB cloud storage.',
      descriptionAr:
        'وصول احترافي لنماذج الذكاء الاصطناعي المتقدمة من Google مع مساحة تخزين سحابية 2 تيرابايت.',
      descriptionFr:
        'Accès aux modèles IA avancés de Google, outils Workspace prioritaires et 2 To de stockage cloud.',
      price: 2400,
      quantity: 90,
      image: '',
      categoryId: 'cat-creative-ai',
    },
    {
      nameEn: 'Snapchat+ Subscription',
      nameAr: 'اشتراك سناب شات بلس',
      nameFr: 'Abonnement Snapchat+',
      descriptionEn:
        'Exclusive Snapchat+ features including story rewatch indicators, custom app icons, and priority replies.',
      descriptionAr:
        'مزايا سناب شات بلس الحصرية مع إحصائيات إعادة مشاهدة القصص وتخصيص التطبيق.',
      descriptionFr:
        'Fonctionnalités exclusives Snapchat+ dont les indicateurs de revisionnage et icônes personnalisées.',
      price: 900,
      quantity: 160,
      image: '',
      categoryId: 'cat-social-apps',
    },
    {
      nameEn: 'PS5 / Xbox Game Account',
      nameAr: 'حساب ألعاب PS5 / Xbox',
      nameFr: 'Compte Jeu PS5 / Xbox',
      descriptionEn:
        'Verified console digital game account with instant credentials, installation guide, and full warranty.',
      descriptionAr:
        'حساب ألعاب رقمي موثق لأجهزة PS5 وXbox مع تسليم فوري ودليل التثبيت وضمان كامل.',
      descriptionFr:
        'Compte de jeu console vérifié pour PS5 et Xbox avec livraison instantanée et garantie complète.',
      price: 4500,
      quantity: 65,
      image: '',
      categoryId: 'cat-gaming',
    },
    {
      nameEn: 'Steam PC Game Account',
      nameAr: 'حساب ألعاب Steam للكمبيوتر',
      nameFr: 'Compte Jeu PC Steam',
      descriptionEn:
        'Instant-delivery Steam PC game account with full download access and direct WhatsApp activation support.',
      descriptionAr:
        'حساب ألعاب Steam للكمبيوتر بتسليم فوري ودعم مباشر عبر واتساب.',
      descriptionFr:
        'Compte de jeu PC Steam livré instantanément avec téléchargement complet et support WhatsApp.',
      price: 3200,
      quantity: 85,
      image: '',
      categoryId: 'cat-gaming',
    },
  ];

  for (const product of products) {
    const existing = await prisma.product.findFirst({
      where: {
        nameEn: product.nameEn,
        categoryId: product.categoryId,
      },
    });

    if (!existing) {
      await prisma.product.create({
        data: product,
      });
    }
  }

  console.log('Star Services database seeded successfully (DZD).');
}

main()
  .catch((error) => {
    console.error('Error seeding database:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
