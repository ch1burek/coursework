"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

export type OrdersByDay = {
  label: string;
  orders: number;
};

const chartConfig = {
  orders: {
    label: "Замовлення",
    color: "var(--brand)",
  },
} satisfies ChartConfig;

export function DashboardChart({ data }: { data: OrdersByDay[] }) {
  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-auto h-64 w-full"
    >
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
        <CartesianGrid vertical={false} strokeDasharray="4 6" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
        />
        <YAxis
          allowDecimals={false}
          tickLine={false}
          axisLine={false}
          width={28}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar
          dataKey="orders"
          fill="var(--color-orders)"
          radius={[8, 8, 0, 0]}
          maxBarSize={44}
        />
      </BarChart>
    </ChartContainer>
  );
}
