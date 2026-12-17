import './globals.css';
import CookieBanner from '../components/CookieBanner';
import EntryLoader from '../components/EntryLoader';

export const metadata = {
  title: 'FedGuard — Real-Time Federated Cardiac AI',
  description:
    'Privacy-preserving real-time Coronary Artery Disease screening and federated clinical telemetry across Indian ABDM HFR cardiac centers with Rényi DP and DPDP Act 2023 compliance.',
  keywords:
    'FedGuard, federated learning, healthcare AI, differential privacy, homomorphic encryption, ICMR, ABDM HFR',
};

const themeScript = `
  (function() {
    try {
      var saved = localStorage.getItem('hfn-theme');
      var theme = saved === 'light' ? 'light' : 'dark';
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
  })();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased" suppressHydrationWarning>
        <EntryLoader />
        {children}
        <CookieBanner />
      </body>
    </html>
  );
}
