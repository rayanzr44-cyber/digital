import './globals.css';

export const metadata = {
  title: 'Star Services — Digital Subscriptions & Gaming Store',
  description:
    'Official-grade access to streaming, creative tools, AI plans, and PC/console games with live in-app order chat and instant seller fulfillment.',
  icons: {
    icon: '/star-services-logo.webp',
    shortcut: '/star-services-logo.webp',
    apple: '/star-services-logo.webp',
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('obsidian-store-theme');
    var theme = (saved === 'light' || saved === 'dark') ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.documentElement.classList.add('dark');
  }
  try {
    var savedLang = localStorage.getItem('star-services-locale');
    var lang = (savedLang === 'ar' || savedLang === 'fr' || savedLang === 'en') ? savedLang : 'en';
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  } catch (e) {
    document.documentElement.setAttribute('lang', 'en');
    document.documentElement.setAttribute('dir', 'ltr');
  }
})();
`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      dir="ltr"
      data-theme="dark"
      className="dark overflow-x-hidden"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen w-full overflow-x-hidden bg-canvas font-sans text-ink-primary antialiased">
        {children}
      </body>
    </html>
  );
}
