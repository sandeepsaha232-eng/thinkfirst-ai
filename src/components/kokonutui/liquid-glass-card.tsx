"use client";

/**
 * @author: @dorianbaffier
 * @description: Liquid glass card and button primitives
 * @version: 2.0.0
 * @date: 2026-10-14
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { cva, type VariantProps } from "class-variance-authority";
import React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Glass primitives, kept for existing installs; the glass is now opt-in.    */
/* -------------------------------------------------------------------------- */

const GLASS_SHADOW_LIGHT =
  "shadow-[0_0_6px_rgba(0,0,0,0.03),0_2px_6px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3px_rgba(0,0,0,0.9),inset_-3px_-3px_0.5px_-3px_rgba(0,0,0,0.85),inset_1px_1px_1px_-0.5px_rgba(0,0,0,0.6),inset_-1px_-1px_1px_-0.5px_rgba(0,0,0,0.6),inset_0_0_6px_6px_rgba(0,0,0,0.12),inset_0_0_2px_2px_rgba(0,0,0,0.06),0_0_12px_rgba(255,255,255,0.15)]";

const GLASS_SHADOW_DARK =
  "dark:shadow-[0_0_8px_rgba(0,0,0,0.03),0_2px_6px_rgba(0,0,0,0.08),inset_3px_3px_0.5px_-3.5px_rgba(255,255,255,0.09),inset_-3px_-3px_0.5px_-3.5px_rgba(255,255,255,0.85),inset_1px_1px_1px_-0.5px_rgba(255,255,255,0.6),inset_-1px_-1px_1px_-0.5px_rgba(255,255,255,0.6),inset_0_0_6px_6px_rgba(255,255,255,0.12),inset_0_0_2px_2px_rgba(255,255,255,0.06),0_0_12px_rgba(0,0,0,0.15)]";

const GLASS_SHADOW = `${GLASS_SHADOW_LIGHT} ${GLASS_SHADOW_DARK}`;

const DEFAULT_GLASS_FILTER_SCALE = 30;
const BUTTON_GLASS_FILTER_SCALE = 70;

interface GlassFilterProps {
  id: string;
  scale?: number;
}

const GlassFilter = React.memo(
  ({ id, scale = DEFAULT_GLASS_FILTER_SCALE }: GlassFilterProps) => (
    <svg aria-hidden="true" className="hidden" focusable={false}>
      <defs>
        <filter
          colorInterpolationFilters="sRGB"
          height="200%"
          id={id}
          width="200%"
          x="-50%"
          y="-50%"
        >
          <feTurbulence
            baseFrequency="0.05 0.05"
            numOctaves="1"
            result="turbulence"
            seed="1"
            type="fractalNoise"
          />
          <feGaussianBlur
            in="turbulence"
            result="blurredNoise"
            stdDeviation="2"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="blurredNoise"
            result="displaced"
            scale={scale}
            xChannelSelector="R"
            yChannelSelector="B"
          />
          <feGaussianBlur in="displaced" stdDeviation="4" />
        </filter>
      </defs>
    </svg>
  )
);
GlassFilter.displayName = "GlassFilter";

// Press feedback is colour only: no hover or press scale.
const liquidButtonVariants = cva(
  "relative transition-colors duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
  {
    variants: {
      liquidVariant: {
        default: "",
        none: "",
      },
    },
    defaultVariants: {
      liquidVariant: "default",
    },
  }
);

// No `asChild`: the glass layers are extra children, which Slot rejects.
export type LiquidButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "asChild"
> &
  VariantProps<typeof liquidButtonVariants> & {
    /** Adds the inset glass shadow and SVG refraction (Chromium only). */
    glassEffect?: boolean;
  };

function LiquidButton({
  className,
  liquidVariant = "default",
  glassEffect = false,
  children,
  ...props
}: LiquidButtonProps) {
  const filterId = React.useId();

  return (
    <>
      <Button
        className={cn(liquidButtonVariants({ liquidVariant }), className)}
        {...props}
      >
        {glassEffect && (
          <>
            <span
              className={cn(
                "pointer-events-none absolute inset-0 rounded-[inherit]",
                GLASS_SHADOW
              )}
            />
            {/* backdrop-filter: url() only renders in Chromium. */}
            <span
              className="pointer-events-none absolute inset-0 isolate -z-10 overflow-hidden rounded-[inherit]"
              style={{ backdropFilter: `url("#${filterId}")` }}
            />
          </>
        )}
        <span className="relative z-10 inline-flex items-center justify-center">
          {children}
        </span>
      </Button>
      {glassEffect && (
        <GlassFilter id={filterId} scale={BUTTON_GLASS_FILTER_SCALE} />
      )}
    </>
  );
}

const liquidGlassCardVariants = cva("relative overflow-hidden", {
  variants: {
    glassSize: {
      sm: "p-4",
      default: "p-6",
      lg: "p-8",
    },
  },
  defaultVariants: {
    glassSize: "default",
  },
});

export type LiquidGlassCardProps = React.HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof liquidGlassCardVariants> & {
    /** Adds the inset glass shadow and SVG refraction (Chromium only). */
    glassEffect?: boolean;
  };

function LiquidGlassCard({
  className,
  glassSize,
  glassEffect = false,
  children,
  ...props
}: LiquidGlassCardProps) {
  const filterId = React.useId();

  return (
    <Card
      className={cn(
        liquidGlassCardVariants({ glassSize }),
        glassEffect && "bg-white/40 backdrop-blur-[2px] dark:bg-zinc-950/40",
        className
      )}
      {...props}
    >
      {glassEffect && (
        <>
          <div
            className={cn(
              "pointer-events-none absolute inset-0 rounded-[inherit]",
              GLASS_SHADOW
            )}
          />
          {/* backdrop-filter: url() only renders in Chromium. */}
          <div
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]"
            style={{ backdropFilter: `url("#${filterId}")` }}
          />
          <GlassFilter id={filterId} scale={DEFAULT_GLASS_FILTER_SCALE} />
        </>
      )}
      <div className="relative z-10">{children}</div>
    </Card>
  );
}


export { LiquidGlassCard, LiquidButton };
