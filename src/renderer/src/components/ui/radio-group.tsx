import * as React from 'react'
import * as RadioGroupPrimitive from 'radix-ui/radio-group'
import { cva, type VariantProps } from 'class-variance-authority'
import { Circle } from 'lucide-react'
import { cn } from '@/lib/utils'

const radioGroupVariants = cva('', {
  variants: {
    layout: {
      default: 'grid gap-2',
      cards: 'grid gap-3 md:grid-cols-2',
      inline: 'flex flex-wrap items-center gap-2.5',
      // Decision-card choice list: rows sit tight inside one tinted panel.
      stack: 'grid gap-0.5'
    }
  },
  defaultVariants: { layout: 'default' }
})

const radioGroupItemVariants = cva(
  'shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'size-4 rounded-full border border-input text-primary',
        card: 'size-auto overflow-hidden rounded-xl border border-border p-3 text-left text-foreground transition-colors hover:bg-accent/60 data-[state=checked]:border-foreground/60 data-[state=checked]:bg-accent',
        // Preview tile above a caption; children read the checked state via group-data-[state=checked].
        media:
          'group flex size-auto flex-col overflow-hidden rounded-xl border border-border bg-card text-left text-foreground transition-colors hover:border-foreground/30 data-[state=checked]:border-foreground/50 data-[state=checked]:ring-[3px] data-[state=checked]:ring-ring/25',
        // Borderless choice row on a tinted panel; the chosen row lifts onto the card surface.
        row: 'group flex size-auto w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-foreground transition-[background-color,box-shadow] duration-150 ease-out hover:bg-card/60 data-[state=checked]:bg-card data-[state=checked]:shadow-xs motion-reduce:transition-none',
        pill: 'inline-flex h-6 items-center gap-1.5 rounded-full border border-border px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent/60 data-[state=checked]:border-foreground/60 data-[state=checked]:bg-accent'
      }
    },
    defaultVariants: { variant: 'default' }
  }
)

function RadioGroup({
  className,
  layout = 'default',
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root> &
  VariantProps<typeof radioGroupVariants>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      data-layout={layout}
      className={cn(radioGroupVariants({ layout }), className)}
      {...props}
    />
  )
}

function RadioGroupItem({
  className,
  children,
  variant = 'default',
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item> &
  VariantProps<typeof radioGroupItemVariants>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      data-variant={variant}
      className={cn(radioGroupItemVariants({ variant }), className)}
      {...props}
    >
      {children ?? (
        <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
          <Circle className="size-2 fill-current" />
        </RadioGroupPrimitive.Indicator>
      )}
    </RadioGroupPrimitive.Item>
  )
}

export { RadioGroup, RadioGroupItem }
