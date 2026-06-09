import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Loader2 } from 'lucide-react';
import { HistoricalYieldPoint } from '@/lib/analysis-service';

interface YieldAnalysisChartProps {
  window: '24h' | '7d' | '30d';
  setWindow: (w: '24h' | '7d' | '30d') => void;
  chartData: HistoricalYieldPoint[];
  isChartPending: boolean;
  totalEnergyFormatted: string;
  peakPowerFormatted: string;
  avgEfficiencyFormatted: string;
}

export function YieldAnalysisChart({
  window,
  setWindow,
  chartData,
  isChartPending,
  totalEnergyFormatted,
  peakPowerFormatted,
  avgEfficiencyFormatted
}: YieldAnalysisChartProps) {
  // X-Axis formatting
  const formatXAxis = (timeStr: string) => {
    try {
      const date = new Date(timeStr);
      if (isNaN(date.getTime())) return '';
      if (window === '24h') {
        return date.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        });
      } else {
        return date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
      }
    } catch {
      return '';
    }
  };

  return (
    <Card className="bg-bg-surface border-border-default">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-text-primary">Yield Analysis ({window === '24h' ? '24h' : window === '7d' ? '7d' : '30d'})</CardTitle>
          <CardDescription className="text-text-muted">Expected vs Actual Power Generation</CardDescription>
        </div>
        <div className="flex gap-2">
          {(['24h', '7d', '30d'] as const).map((w) => (
            <Button
              key={w}
              variant={window === w ? 'default' : 'outline'}
              size="sm"
              onClick={() => setWindow(w)}
              disabled={isChartPending}
              className={window === w ? 'bg-accent-primary text-black hover:bg-accent-primary/90' : 'border-border-default text-text-primary hover:bg-bg-surface'}
            >
              {w === '24h' ? '24 h' : w === '7d' ? '7 d' : '30 d'}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Stat chips row */}
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[120px] p-3 rounded-lg border border-border-default bg-bg-base">
            <div className="text-xs text-text-muted font-medium mb-1">Total Energy</div>
            <div className="font-mono text-lg font-bold text-text-primary">
              {isChartPending ? "—" : totalEnergyFormatted}
              <span className="text-xs font-normal text-text-muted ml-1">kWh</span>
            </div>
          </div>
          <div className="flex-1 min-w-[120px] p-3 rounded-lg border border-border-default bg-bg-base">
            <div className="text-xs text-text-muted font-medium mb-1">Peak Power</div>
            <div className="font-mono text-lg font-bold text-text-primary">
              {isChartPending ? "—" : peakPowerFormatted}
              <span className="text-xs font-normal text-text-muted ml-1">W</span>
            </div>
          </div>
          <div className="flex-1 min-w-[120px] p-3 rounded-lg border border-border-default bg-bg-base">
            <div className="text-xs text-text-muted font-medium mb-1">Avg Efficiency</div>
            <div className="font-mono text-lg font-bold text-text-primary">
              {isChartPending ? "—" : avgEfficiencyFormatted}
              <span className="text-xs font-normal text-text-muted ml-1">%</span>
            </div>
          </div>
        </div>

        {/* Chart area */}
        <div className="relative h-[300px] w-full">
          {isChartPending && (
            <div className="absolute inset-0 flex items-center justify-center bg-bg-surface/30 z-10 rounded-lg">
              <Loader2 className="h-8 w-8 animate-spin text-accent-primary" />
            </div>
          )}
          {chartData.length === 0 && !isChartPending ? (
            <div className="flex items-center justify-center h-full border border-dashed border-border-default rounded-lg">
              <p className="text-text-muted text-sm text-center py-12">
                No telemetry data available for this period.
              </p>
            </div>
          ) : (
            <div className={isChartPending ? "opacity-50 h-full w-full" : "h-full w-full"}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorExpected" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8884d8" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#facc15" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#facc15" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" vertical={false} />
                  <XAxis 
                    dataKey="time" 
                    stroke="var(--text-muted)" 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                    tickFormatter={formatXAxis}
                  />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '8px' }}
                    itemStyle={{ color: 'var(--text-primary)' }}
                    labelFormatter={(label) => {
                      try {
                        const date = new Date(label as string);
                        if (isNaN(date.getTime())) return String(label);
                        return date.toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                        });
                      } catch {
                        return String(label);
                      }
                    }}
                  />
                  <Area type="monotone" dataKey="expected" stroke="#8884d8" fillOpacity={1} fill="url(#colorExpected)" name="Expected (W)" />
                  <Area type="monotone" dataKey="actual" stroke="#facc15" fillOpacity={1} fill="url(#colorActual)" name="Actual (W)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
