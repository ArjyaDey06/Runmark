import React from "react";
import { cn } from "@/lib/utils";

export interface OrbitingCirclesProps
  extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  children?: React.ReactNode;
  reverse?: boolean;
  duration?: number;
  delay?: number;
  radius?: number;
  path?: boolean;
  iconSize?: number;
  speed?: number;
  pathClassName?: string;
}

export function OrbitingCircles({
  className,
  children,
  reverse,
  duration = 20,
  radius = 160,
  path = true,
  iconSize = 30,
  speed = 1,
  pathClassName,
  ...props
}: OrbitingCirclesProps) {
  const calculatedDuration = duration / speed;
  const count = React.Children.count(children);

  return (
    <>
      {path && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          version="1.1"
          className="pointer-events-none absolute inset-0 size-full"
        >
          <circle
            className={cn(
              "stroke-black/10 stroke-1 dark:stroke-white/10",
              pathClassName
            )}
            cx="50%"
            cy="50%"
            r={radius}
            fill="none"
          />
        </svg>
      )}
      {React.Children.map(children, (child, index) => {
        const angle = (360 / count) * index;
        return (
          <div
            style={
              {
                "--duration": calculatedDuration,
                "--radius": radius,
                "--angle": angle,
                "--icon-size": `${iconSize}px`,
              } as React.CSSProperties
            }
            className={cn(
              "animate-orbit absolute flex size-[var(--icon-size)] transform-gpu items-center justify-center rounded-full",
              { "[animation-direction:reverse]": reverse },
              className
            )}
            {...props}
          >
            {child}
          </div>
        );
      })}
    </>
  );
}

export interface EllipticalOrbitProps {
  children?: React.ReactNode;
  rx?: number;
  ry?: number;
  tilt?: number;
  size?: number;
  duration?: number;
  speed?: number;
  reverse?: boolean;
  startOffset?: number;
  path?: boolean;
  pathClassName?: string;
  className?: string;
}

export function EllipticalOrbit({
  children,
  rx = 164,
  ry = 86,
  tilt = 42,
  size = 360,
  duration = 24,
  speed = 1,
  reverse = false,
  startOffset = 0,
  path = true,
  pathClassName,
  className,
}: EllipticalOrbitProps) {
  const calculatedDuration = duration / speed;
  const count = Math.max(React.Children.count(children), 1);
  const half = size / 2;
  const startX = half - rx;
  const endX = half + rx;
  const pathD = `M ${startX} ${half} A ${rx} ${ry} 0 1 0 ${endX} ${half} A ${rx} ${ry} 0 1 0 ${startX} ${half} Z`;

  return (
    <div
      style={{ transform: `rotate(${tilt}deg)` }}
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      {path && (
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="absolute inset-0 size-full"
        >
          <path
            d={pathD}
            fill="none"
            className={cn(
              "stroke-black/15 stroke-[1.25] dark:stroke-white/15",
              pathClassName
            )}
          />
        </svg>
      )}
      {React.Children.map(children, (child, index) => {
        const phase = ((startOffset / 100) + index / count) * calculatedDuration;
        return (
          <div
            key={index}
            style={
              {
                offsetPath: `path("${pathD}")`,
                offsetRotate: "0deg",
                "--orbit-duration": `${calculatedDuration}s`,
                animationDelay: `${-phase}s`,
                animationDirection: reverse ? "reverse" : "normal",
              } as React.CSSProperties
            }
            className="animate-orbit-ellipse pointer-events-auto absolute top-0 left-0 flex items-center justify-center"
          >
            <div style={{ transform: `rotate(${-tilt}deg)` }}>{child}</div>
          </div>
        );
      })}
    </div>
  );
}
