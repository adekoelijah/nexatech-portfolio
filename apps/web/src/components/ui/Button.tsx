import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

export const buttonStyles = cva(
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-pill border px-5 text-sm font-semibold transition-[opacity,transform] duration-200 hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'border-lime bg-lime text-bg',
        academy: 'border-violet bg-violet text-bg',
        secondary: 'border-lineStrong text-textSoft',
      },
      block: { true: 'w-full' },
    },
    defaultVariants: { variant: 'primary' },
  },
);

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonStyles> & { asChild?: boolean };

export function Button({ className, variant, block, asChild, type, ...props }: ButtonProps) {
  const Component = asChild ? Slot : 'button';
  return (
    <Component
      className={cn(buttonStyles({ variant, block }), className)}
      {...(!asChild && { type: type ?? 'button' })}
      {...props}
    />
  );
}
