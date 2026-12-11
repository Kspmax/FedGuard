'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { cn } from '@/lib/utils';

export function Modal({ open, onClose, title, subtitle, footer, className, children }) {
  return (
    <Dialog open={!!open} onOpenChange={(isOpen) => !isOpen && onClose?.()}>
      <DialogContent className={cn('max-h-[85vh]', className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {subtitle && <DialogDescription>{subtitle}</DialogDescription>}
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-3">
          <div>{children}</div>
        </ScrollArea>

        {footer && <DialogFooter>{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
