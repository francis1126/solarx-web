import { useState, useTransition, useOptimistic, useEffect } from 'react';
import { toast } from 'sonner';
import { executeAIAnalysisAction, fetchHistoricalYieldAction } from '@/actions/ai-analysis';
import { resolveAlert } from '@/actions/alerts';
import { MaintenanceAlert } from '@/lib/generated/prisma';
import { AnalysisResult, HistoricalYieldPoint } from '@/lib/analysis-service';

interface UseAnalysisClientProps {
  projectId: string;
  alerts: MaintenanceAlert[];
}

export function useAnalysisClient({ projectId, alerts }: UseAnalysisClientProps) {
  const [isPending, startTransition] = useTransition();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<AnalysisResult | null>(null);

  // Historical chart state
  const [window, setWindow] = useState<'24h' | '7d' | '30d'>('24h');
  const [chartData, setChartData] = useState<HistoricalYieldPoint[]>([]);
  const [isChartPending, startChartTransition] = useTransition();

  // Fetch historical yield data on mount / parameter changes
  useEffect(() => {
    startChartTransition(async () => {
      try {
        const res = await fetchHistoricalYieldAction(projectId, window);
        if (!res.success) {
          toast.error(res.error);
          setChartData([]);
        } else {
          setChartData(res.data);
        }
      } catch (e) {
        toast.error("Failed to fetch historical yield data");
        setChartData([]);
      }
    });
  }, [projectId, window]);

  // Optimistically remove resolved alerts
  const [optimisticAlerts, removeOptimisticAlert] = useOptimistic(
    alerts,
    (state, resolvedId: string) => state.filter(a => a.id !== resolvedId)
  );

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    startTransition(async () => {
      try {
        const res = await executeAIAnalysisAction(projectId);
        if (!res.success) {
          toast.error(res.error);
        } else {
          toast.success("AI Analysis completed successfully");
          setLastAnalysis(res.data);
        }
      } catch (e) {
        toast.error("Failed to run analysis");
      } finally {
        setIsAnalyzing(false);
      }
    });
  };

  const handleResolve = async (id: string) => {
    startTransition(async () => {
      removeOptimisticAlert(id);
      try {
        const res = await resolveAlert(id);
        if (!res.success) {
          toast.error(res.error);
        } else {
          toast.success("Alert marked as resolved");
        }
      } catch (e) {
        toast.error("An unexpected error occurred");
      }
    });
  };

  // Calculate health score: 100 - (10 * active alerts)
  const healthScore = Math.max(0, 100 - (optimisticAlerts.length * 10));
  const healthBadgeColor = healthScore > 90 ? 'bg-state-success/20 text-state-success' : healthScore > 75 ? 'bg-state-warning/20 text-state-warning' : 'bg-state-error/20 text-state-error';

  const currentEfficiency = lastAnalysis ? lastAnalysis.efficiency.toFixed(1) : 'N/A';
  const efficiencyBadgeColor = lastAnalysis && lastAnalysis.efficiency > 90
    ? 'bg-state-success/20 text-state-success'
    : lastAnalysis && lastAnalysis.efficiency > 75
      ? 'bg-state-warning/20 text-state-warning'
      : 'bg-state-error/20 text-state-error';

  // Statistics Computations
  const bucketHours = window === '24h' ? 0.5 : window === '7d' ? 6 : 24;
  const totalEnergyWh = chartData.reduce((sum, p) => sum + p.actual * bucketHours, 0);
  const totalEnergyKWh = totalEnergyWh / 1000;
  const totalEnergyFormatted = totalEnergyKWh.toFixed(2);

  const peakPower = chartData.length > 0 ? Math.max(...chartData.map(p => p.actual)) : 0;
  const peakPowerFormatted = Math.round(peakPower).toString();

  const validBuckets = chartData.filter(p => p.expected > 0);
  const avgEfficiency = validBuckets.length > 0
    ? (validBuckets.reduce((sum, p) => sum + (p.actual / p.expected), 0) / validBuckets.length) * 100
    : 0;
  const avgEfficiencyFormatted = avgEfficiency.toFixed(1);

  return {
    isPending,
    isAnalyzing,
    lastAnalysis,
    window,
    setWindow,
    chartData,
    isChartPending,
    optimisticAlerts,
    healthScore,
    healthBadgeColor,
    currentEfficiency,
    efficiencyBadgeColor,
    totalEnergyFormatted,
    peakPowerFormatted,
    avgEfficiencyFormatted,
    handleRunAnalysis,
    handleResolve
  };
}
