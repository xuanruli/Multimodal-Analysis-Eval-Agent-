'use client';

import { ChartRendering } from '@/types';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface ChartBlockProps {
  rendering: ChartRendering;
  path?: number[];
}

// Colors for chart series
const CHART_COLORS = [
  '#6366f1', // indigo-500
  '#8b5cf6', // violet-500
  '#ec4899', // pink-500
  '#f59e0b', // amber-500
  '#10b981', // emerald-500
  '#3b82f6', // blue-500
];

export function ChartBlock({ rendering }: ChartBlockProps) {
  const { chartType, data, title, xLabel, yLabel } = rendering;

  const chartData = data.map((point) => {
    const item: Record<string, string | number> = {
      name: point.name,
      value: point.value,
    };
    if (point.series) {
      Object.entries(point.series).forEach(([key, val]) => {
        item[key] = val;
      });
    }
    return item;
  });

  const numericKeys = new Set<string>();
  chartData.forEach((item) => {
    Object.entries(item).forEach(([key, val]) => {
      if (key !== 'name' && typeof val === 'number') {
        numericKeys.add(key);
      }
    });
  });
  const dataKeys = Array.from(numericKeys);

  const renderChart = () => {
    const commonProps = {
      data: chartData,
      margin: { top: 20, right: 30, left: 20, bottom: 20 },
    };

    if (chartType === 'bar') {
      return (
        <BarChart {...commonProps}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis 
            dataKey="name" 
            tick={{ fontSize: 12, fill: '#64748b' }}
            tickLine={{ stroke: '#cbd5e1' }}
            axisLine={{ stroke: '#cbd5e1' }}
            label={xLabel ? { value: xLabel, position: 'bottom', offset: 0, fontSize: 12, fill: '#64748b' } : undefined}
          />
          <YAxis 
            tick={{ fontSize: 12, fill: '#64748b' }}
            tickLine={{ stroke: '#cbd5e1' }}
            axisLine={{ stroke: '#cbd5e1' }}
            label={yLabel ? { value: yLabel, angle: -90, position: 'insideLeft', fontSize: 12, fill: '#64748b' } : undefined}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'white', 
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            }}
          />
          {dataKeys.length > 1 && <Legend />}
          {dataKeys.map((key, idx) => (
            <Bar 
              key={key}
              dataKey={key} 
              fill={CHART_COLORS[idx % CHART_COLORS.length]}
              radius={[4, 4, 0, 0]}
            />
          ))}
        </BarChart>
      );
    }

    if (chartType === 'line') {
      return (
        <LineChart {...commonProps}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis 
            dataKey="name" 
            tick={{ fontSize: 12, fill: '#64748b' }}
            tickLine={{ stroke: '#cbd5e1' }}
            axisLine={{ stroke: '#cbd5e1' }}
            label={xLabel ? { value: xLabel, position: 'bottom', offset: 0, fontSize: 12, fill: '#64748b' } : undefined}
          />
          <YAxis 
            tick={{ fontSize: 12, fill: '#64748b' }}
            tickLine={{ stroke: '#cbd5e1' }}
            axisLine={{ stroke: '#cbd5e1' }}
            label={yLabel ? { value: yLabel, angle: -90, position: 'insideLeft', fontSize: 12, fill: '#64748b' } : undefined}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'white', 
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            }}
          />
          {dataKeys.length > 1 && <Legend />}
          {dataKeys.map((key, idx) => (
            <Line 
              key={key}
              type="monotone"
              dataKey={key} 
              stroke={CHART_COLORS[idx % CHART_COLORS.length]}
              strokeWidth={2}
              dot={{ fill: CHART_COLORS[idx % CHART_COLORS.length], strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, strokeWidth: 2 }}
            />
          ))}
        </LineChart>
      );
    }

    return null;
  };

  return (
    <div className="my-4">
      {title && (
        <h4 className="text-lg font-semibold text-slate-800 mb-3">
          {title}
        </h4>
      )}
      
      <div className="bg-white rounded-xl border border-slate-100 p-4">
        <ResponsiveContainer width="100%" height={300}>
          {renderChart() || <div>Unsupported chart type</div>}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

