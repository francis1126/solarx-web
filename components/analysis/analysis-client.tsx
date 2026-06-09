'use client';

import { Button } from '@/components/ui/button';
import { BrainCircuit, Loader2 } from 'lucide-react';
import { MaintenanceAlert } from '@/lib/generated/prisma';

import { useAnalysisClient } from './use-analysis-client';
import { AnalysisSummaryCards } from './analysis-summary-cards';
import { YieldAnalysisChart } from './yield-analysis-chart';
import { MaintenanceFeed } from './maintenance-feed';

interface AnalysisClientProps {
  projectId: string;
  alerts: MaintenanceAlert[];
}

export function AnalysisClient({ projectId, alerts }: AnalysisClientProps) {
  const {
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
  } = useAnalysisClient({ projectId, alerts });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-text-primary">AI Maintenance Analysis</h2>
          <p className="text-text-muted">Predictive insights and system health based on real-time physics simulation.</p>
        </div>
        <Button onClick={handleRunAnalysis} disabled={isAnalyzing || isPending} className="bg-accent-primary text-black hover:bg-accent-primary/90">
          {isAnalyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <BrainCircuit className="mr-2 h-4 w-4" />}
          {isAnalyzing ? "Analyzing..." : "Run AI Analysis"}
        </Button>
      </div>

      <AnalysisSummaryCards
        healthScore={healthScore}
        healthBadgeColor={healthBadgeColor}
        optimisticAlertsCount={optimisticAlerts.length}
        currentEfficiency={currentEfficiency}
        efficiencyBadgeColor={efficiencyBadgeColor}
        lastAnalysis={lastAnalysis}
      />

      <YieldAnalysisChart
        window={window}
        setWindow={setWindow}
        chartData={chartData}
        isChartPending={isChartPending}
        totalEnergyFormatted={totalEnergyFormatted}
        peakPowerFormatted={peakPowerFormatted}
        avgEfficiencyFormatted={avgEfficiencyFormatted}
      />

      <MaintenanceFeed
        optimisticAlerts={optimisticAlerts}
        isPending={isPending}
        handleResolve={handleResolve}
      />
    </div>
  );
}
