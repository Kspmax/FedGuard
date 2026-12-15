import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-200 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-[#0a234a] via-[#0d3b75] to-[#0284c7] dark:from-[#0284c7] dark:via-[#0ea5e9] dark:to-[#38bdf8] text-white dark:text-[#041021] font-semibold hover:brightness-110 shadow-[0_2px_10px_rgba(14,165,233,0.24)]',
        primary:
          'bg-gradient-to-r from-[#0a234a] via-[#0d3b75] to-[#0284c7] dark:from-[#0284c7] dark:via-[#0ea5e9] dark:to-[#38bdf8] text-white dark:text-[#041021] font-semibold hover:brightness-110 shadow-[0_2px_10px_rgba(14,165,233,0.24)]',
        destructive:
          'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/80',
        danger:
          'bg-red-600/15 text-red-600 dark:text-red-400 border border-red-500/30 hover:bg-red-600/25',
        success:
          'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/25',
        outline:
          'border bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground hover:border-sky-500/45 dark:hover:border-sky-400/45',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border hover:border-sky-500/40',
        ghost:
          'text-foreground hover:bg-accent hover:text-accent-foreground',
        link: 'text-sky-600 dark:text-sky-400 underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        xs: 'h-7 rounded-md gap-1 px-2.5 text-xs',
        sm: 'h-8 rounded-md gap-1.5 px-3 text-xs has-[>svg]:px-2.5',
        md: 'h-9 px-4 py-2 text-sm',
        lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
        icon: 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  type = 'button',
  ...props
}) {
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      type={asChild ? undefined : type}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
