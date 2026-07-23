"use client"

import * as React from "react"
import { ResponsiveContainer } from "recharts"

interface ChartContainerProps {
  children: React.ReactElement;
  height?: number | string;
  minHeight?: number;
  className?: string;
}

export function ChartContainer({
  children,
  height = 300,
  minHeight = 250,
  className,
}: ChartContainerProps) {
  return (
    <div className={className} style={{ width: "100%", height, minHeight }}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  )
}
