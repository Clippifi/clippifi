import * as React from 'react';

import {
  Progress as ProgressPrimitive,
  ProgressIndicator as ProgressIndicatorPrimitive,
  type ProgressProps as ProgressPrimitiveProps,
} from '@/components/animate-ui/primitives/radix/progress';
import { cn } from '@/lib/utils';

// tone: "brand" for money (a campaign's budget paid out); "neutral" (default) for steps and loading.
type ProgressProps = ProgressPrimitiveProps & { tone?: 'brand' | 'neutral' };

// Animate UI progress, styled with depth: a recessed track and a rounded, lit brand fill
// that springs up from empty on load.
function Progress({ className, tone = 'neutral', ...props }: ProgressProps) {
  return (
    <ProgressPrimitive
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-full bg-muted shadow-[inset_0_1px_2px_rgb(0_0_0/0.16)]',
        className,
      )}
      {...props}
    >
      <ProgressIndicatorPrimitive
        initial={{ x: '-100%' }}
        className={cn('h-full w-full flex-1 rounded-full', tone === 'brand' ? 'bg-brand-500 dark:bg-brand' : 'bg-foreground')}
      />
    </ProgressPrimitive>
  );
}

export { Progress, type ProgressProps };
