import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[2px] border-[3px] border-ink font-sans font-bold whitespace-nowrap select-none cursor-pointer shadow-[4px_4px_0_0_#12302B] transition-all duration-100 hover:-translate-y-0.5 hover:shadow-[5px_6px_0_0_#12302B] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:pointer-events-none disabled:opacity-50 disabled:shadow-[2px_2px_0_0_#12302B] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-coral-dark text-white hover:bg-coral",
        secondary: "bg-pine text-white hover:bg-pine/90",
        outline: "bg-cream text-ink hover:bg-sage",
        ghost:
          "border-transparent shadow-none hover:bg-cream/70 hover:shadow-none hover:translate-y-0 active:translate-x-0 active:translate-y-0",
        destructive: "bg-coral-dark text-white hover:bg-coral",
        link: "border-transparent shadow-none text-ink underline-offset-4 hover:underline hover:translate-y-0 hover:shadow-none",
      },
      size: {
        default: "h-10 gap-2 px-4 text-sm",
        sm: "h-8 gap-1.5 px-3 text-xs",
        lg: "h-12 gap-2.5 px-6 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
