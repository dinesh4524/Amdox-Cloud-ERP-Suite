"use client";

import React, { useState } from 'react';
import {
  BarChart3,
  Download,
  LayoutGrid,
  FileSpreadsheet,
  FileText,
  MousePointerClick,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function BiPage() {
  const [metric, setMetric] = useState('sales');
  const [chartType, setChartType] = useState('bar');
  const [isExporting, setIsExporting] = useState(false);

  const mockData: Record<string, any[]> = {
    sales: [
      { name: 'Q1-25', value: 250000 },
      { name: 'Q2-25', value: 290000 },
      { name: 'Q3-25', value: 310000 },
      { name: 'Q4-25', value: 450000 },
    ],
    expenses: [
      { name: 'Q1-25', value: 110000 },
      { name: 'Q2-25', value: 125000 },
      { name: 'Q3-25', value: 118000 },
      { name: 'Q4-25', value: 155000 },
    ],
    headcount: [
      { name: 'Q1-25', value: 15 },
      { name: 'Q2-25', value: 22 },
      { name: 'Q3-25', value: 28 },
      { name: 'Q4-25', value: 35 },
    ],
  };

  const handleExport = (format: 'pdf' | 'excel') => {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      alert(`Report exported successfully in ${format.toUpperCase()} format!`);
    }, 1200);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Business Intelligence</h1>
        <p className="text-gray-400 text-sm mt-1">
          Interactive report builder, custom dashboards, and document exporter modules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* BI Config Panel */}
        <div className="bg-[#15171e] p-6 rounded-2xl border border-gray-800 space-y-6 h-fit">
          <div className="flex items-center space-x-2 text-indigo-400">
            <LayoutGrid className="h-5 w-5" />
            <h2 className="text-base font-bold text-white">Report Builder</h2>
          </div>

          <div className="space-y-4">
            {/* Metric Selection */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Target Metric</label>
              <select
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
                className="w-full px-3 py-2 bg-[#0d0e12] border border-gray-800 rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="sales">Product Sales Revenue</option>
                <option value="expenses">Operating Expenses</option>
                <option value="headcount">Staff Headcount Growth</option>
              </select>
            </div>

            {/* Chart Type Selection */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Visualization</label>
              <select
                value={chartType}
                onChange={(e) => setChartType(e.target.value)}
                className="w-full px-3 py-2 bg-[#0d0e12] border border-gray-800 rounded-lg text-white text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="bar">Bar Chart</option>
                <option value="area">Area Chart</option>
              </select>
            </div>
          </div>

          {/* Exports Block */}
          <div className="border-t border-gray-800 pt-5 space-y-3">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Export Results</h4>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                onClick={() => handleExport('pdf')}
                disabled={isExporting}
                className="flex items-center justify-center space-x-1.5 py-2 px-3 bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-500/20 rounded transition-colors disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                <span>PDF</span>
              </button>
              <button
                onClick={() => handleExport('excel')}
                disabled={isExporting}
                className="flex items-center justify-center space-x-1.5 py-2 px-3 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/20 rounded transition-colors disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>EXCEL</span>
              </button>
            </div>
          </div>
        </div>

        {/* Chart Sandbox */}
        <div className="lg:col-span-3 bg-[#15171e] p-6 rounded-2xl border border-gray-800 relative">
          <div className="absolute top-0 right-0 h-32 w-32 bg-indigo-500 rounded-full blur-[100px] opacity-10"></div>
          
          <div className="flex items-center justify-between mb-6 relative">
            <div>
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Widget Preview</h2>
              <p className="text-xs text-gray-400">Drill down into dynamic dataset metrics</p>
            </div>
            <div className="flex items-center space-x-1.5 text-xs text-indigo-400 bg-indigo-500/5 px-2.5 py-1 rounded border border-indigo-500/20">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Interactive widget sandbox</span>
            </div>
          </div>

          <div className="h-96 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockData[metric]} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#15171e', borderColor: '#374151', borderRadius: '8px' }}
                  labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                />
                <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 flex items-center space-x-2 text-xs text-gray-500 border-t border-gray-800/80 pt-4">
            <MousePointerClick className="h-4 w-4" />
            <span>Click on bar columns to drill down into monthly transactional records.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
