import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import ResetConsentButton from '@/components/ResetConsentButton';
import ThemeToggle from '@/components/ThemeToggle';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { buttonVariants } from '@/components/ui/Button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';

export const metadata = {
  title: 'Cookie & Privacy Policy — FedGuard',
  description:
    'FedGuard cookie and privacy policy: how we use essential session cookies in our privacy-preserving federated learning portal.',
};

function Section({ id, title, children }) {
  return (
    <Card id={id}>
      <CardHeader className="border-b">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
        {children}
      </CardContent>
    </Card>
  );
}

export default function CookiePolicyPage() {
  const lastUpdated = '15 December 2026';

  const toc = [
    { id: 'overview', label: '1. Overview' },
    { id: 'types', label: '2. Types of Cookies' },
    { id: 'third-party', label: '3. Third-Party Services' },
    { id: 'control', label: '4. Your Controls' },
    { id: 'hipaa', label: '5. DPDP / HIPAA Compliance' },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-foreground no-underline">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <svg className="h-4 w-4" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <path d="M16 6v20M6 16h20" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-sm font-bold tracking-tight">FedGuard</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
          </div>
        </div>
        <div className="clinical-divider" aria-hidden="true" />
      </header>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4">
        <aside className="lg:col-span-1">
          <Card className="sticky top-24 py-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">Contents</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 px-3 py-0">
              {toc.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="block rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground no-underline"
                >
                  {item.label}
                </a>
              ))}
            </CardContent>
          </Card>
        </aside>

        <main className="space-y-6 lg:col-span-3" id="main-content">
          <Card>
            <CardContent className="space-y-2">
              <Badge variant="outline">Legal &amp; Privacy</Badge>
              <h1 className="text-2xl font-bold tracking-tight">Cookie &amp; Privacy Policy</h1>
              <p className="text-xs text-muted-foreground">
                Last updated: <strong className="text-foreground">{lastUpdated}</strong> · Effective immediately
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                This Cookie Policy explains how <strong className="text-foreground">FedGuard</strong> uses essential cookies and browser storage on our federated learning portal.
              </p>
            </CardContent>
          </Card>

          <div className="clinical-divider" aria-hidden="true" />

          <Section id="overview" title="1. Overview">
            <p>
              FedGuard is a <strong className="text-foreground">privacy-preserving federated learning platform</strong> engineered for India&apos;s healthcare consortiums. We do not use advertising cookies, cross-site tracking cookies, or sell any personal data.
            </p>
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-700 dark:text-emerald-300">
              Raw patient data and medical records are <strong>never transmitted</strong> through the portal. Clinical data never leaves hospital infrastructure.
            </div>
          </Section>

          <Section id="types" title="2. Types of Cookies We Use">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Duration</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell><Badge variant="success">Essential</Badge></TableCell>
                  <TableCell className="font-mono">sb-*-auth-token</TableCell>
                  <TableCell>Supabase authentication session</TableCell>
                  <TableCell>Session / 7 days</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell><Badge variant="success">Essential</Badge></TableCell>
                  <TableCell className="font-mono">hfn_cookie_consent</TableCell>
                  <TableCell>Stores cookie consent preference</TableCell>
                  <TableCell>1 year (localStorage)</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell><Badge variant="info">Functional</Badge></TableCell>
                  <TableCell className="font-mono">healthfednet_user</TableCell>
                  <TableCell>Role &amp; display name cache</TableCell>
                  <TableCell>Session (localStorage)</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Section>

          <Section id="third-party" title="3. Third-Party Services">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { name: 'Supabase', purpose: 'PostgreSQL + Auth', region: 'ap-northeast-1' },
                { name: 'Vercel', purpose: 'Hosting & Edge Delivery', region: 'Global CDN' },
                { name: 'Google Fonts', purpose: 'Inter & JetBrains Mono', region: 'Global CDN' },
              ].map((s) => (
                <div key={s.name} className="rounded-lg border bg-muted/20 p-3 text-xs space-y-1">
                  <div className="font-semibold text-foreground">{s.name}</div>
                  <div>{s.purpose}</div>
                  <div className="font-mono text-[11px]">{s.region}</div>
                </div>
              ))}
            </div>
          </Section>

          <Section id="control" title="4. Your Controls">
            <p>You can accept or decline non-essential cookies, clear browser storage, or reset your consent preference below.</p>
            <ResetConsentButton />
          </Section>

          <Section id="hipaa" title="5. DPDP Act 2023 &amp; HIPAA Compliance">
            <p>
              No patient health information (PHI) is processed through portal cookies. All clinical data remains inside hospital-owned infrastructure, with role-based access enforced via Supabase Row-Level Security (RLS).
            </p>
          </Section>
        </main>
      </div>
    </div>
  );
}
