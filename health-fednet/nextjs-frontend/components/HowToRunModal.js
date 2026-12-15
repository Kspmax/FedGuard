'use client';

import { useState } from 'react';
import Link from 'next/link';
import { HelpCircle, Play, Pause, Square, RotateCcw, Terminal } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

export function HowToRunButton({ size = 'sm', variant = 'outline' }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)}>
        <HelpCircle className="h-3.5 w-3.5" />
        How to Run
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="How to Run FedGuard"
        subtitle="Quick start, training controls (Start / Pause / Stop), and local setup."
        footer={
          <>
            <Link href="/login?role=organization" onClick={() => setOpen(false)} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
              Sign In as Organization
            </Link>
            <Button variant="default" size="sm" onClick={() => setOpen(false)}>
              Got it
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="space-y-1.5 rounded-lg border bg-muted/20 p-3.5">
            <div className="font-semibold text-foreground">1. Start / Pause / Stop Training in the Browser</div>
            <p className="text-muted-foreground leading-relaxed">
              The app boots pre-trained at <strong>Round 5</strong>. To run more rounds, pause, stop, or reset:
            </p>
            <ol className="list-decimal space-y-1 pl-4 text-muted-foreground">
              <li>
                Open <strong>Sign In</strong> and click <strong>Quick fill: Organization</strong> at the bottom of the card.
                <span className="block text-[11px] opacity-80">(Doctor view shows the CAD Screener and hides Start/Stop controls by design.)</span>
              </li>
              <li>
                Go to <strong>Monitor</strong> (<code>/dashboard</code>) → <strong>Training Control → FL Controls</strong> or <strong>Admin</strong> (<code>/admin</code>).
              </li>
            </ol>
            <div className="flex flex-wrap gap-2 pt-1.5 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1 rounded border bg-background px-2 py-1"><Play className="h-3 w-3 text-emerald-500" /> +1 / +5 Rounds</span>
              <span className="inline-flex items-center gap-1 rounded border bg-background px-2 py-1"><Pause className="h-3 w-3 text-amber-500" /> Pause / Resume</span>
              <span className="inline-flex items-center gap-1 rounded border bg-background px-2 py-1"><Square className="h-3 w-3 text-red-500" /> Stop</span>
              <span className="inline-flex items-center gap-1 rounded border bg-background px-2 py-1"><RotateCcw className="h-3 w-3" /> Reset R0</span>
            </div>
          </div>

          <div className="space-y-1.5 rounded-lg border bg-muted/20 p-3.5">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <Terminal className="h-3.5 w-3.5" />
              2. Run Locally (2 Commands, No Python Needed)
            </div>
            <pre className="overflow-x-auto rounded-md border bg-background p-2.5 font-mono text-[11px] leading-relaxed">
{`npm run install:frontend   # first time only
npm run dev                # starts http://localhost:3000
# Press Ctrl + C in terminal to stop`}
            </pre>
          </div>

          <div className="space-y-1.5 rounded-lg border bg-muted/20 p-3.5">
            <div className="font-semibold text-foreground">3. Optional Python FastAPI Engine</div>
            <pre className="overflow-x-auto rounded-md border bg-background p-2.5 font-mono text-[11px] leading-relaxed">
{`cd health-fednet
pip install -r backend/requirements.txt
uvicorn backend.api.main:app --reload --port 8000`}
            </pre>
          </div>
        </div>
      </Modal>
    </>
  );
}
