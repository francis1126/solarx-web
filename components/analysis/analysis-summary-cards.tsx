import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Zap } from 'lucide-react';
import { AnalysisResult } from '@/lib/analysis-service';

interface AnalysisSummaryCardsProps {
  healthScore: number;
  healthBadgeColor: string;
  optimisticAlertsCount: number;
  currentEfficiency: string;
  efficiencyBadgeColor: string;
  lastAnalysis: AnalysisResult | null;
}

export function AnalysisSummaryCards({
  healthScore,
  healthBadgeColor,
  optimisticAlertsCount,
  currentEfficiency,
  efficiencyBadgeColor,
  lastAnalysis
}: AnalysisSummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4">
      <Card className="bg-bg-surface border-border-default">
        <CardHeader className="flex flex-row items-center justify-between p-3 sm:p-6 pb-2 sm:pb-2">
          <CardTitle className="text-xs sm:text-sm font-medium text-text-muted truncate">System Health</CardTitle>
          <Activity className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-text-muted shrink-0" />
        </CardHeader>
        <CardContent className="p-3 sm:p-6 pt-0 sm:pt-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-0">
            <div className="text-xl sm:text-3xl font-bold text-text-primary">{healthScore}%</div>
            <Badge className={`${healthBadgeColor} text-[10px] sm:text-xs py-0 px-1.5 sm:py-0.5 sm:px-2.5 w-fit`} variant="outline">
              {healthScore > 90 ? "Optimal" : healthScore > 75 ? "Attention" : "Critical"}
            </Badge>
          </div>
          <p className="text-[10px] sm:text-xs text-text-muted mt-1 sm:mt-2">{optimisticAlertsCount} active alerts.</p>
        </CardContent>
      </Card>

      <Card className="bg-bg-surface border-border-default">
        <CardHeader className="flex flex-row items-center justify-between p-3 sm:p-6 pb-2 sm:pb-2">
          <CardTitle className="text-xs sm:text-sm font-medium text-text-muted truncate">Efficiency</CardTitle>
          <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-text-muted shrink-0" />
        </CardHeader>
        <CardContent className="p-3 sm:p-6 pt-0 sm:pt-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-0">
            <div className="text-xl sm:text-3xl font-bold text-text-primary">{currentEfficiency}{currentEfficiency !== 'N/A' ? '%' : ''}</div>
            {lastAnalysis && (
              <Badge className={`${efficiencyBadgeColor} text-[10px] sm:text-xs py-0 px-1.5 sm:py-0.5 sm:px-2.5 w-fit`} variant="outline">
                Live
              </Badge>
            )}
          </div>
          <p className="text-[10px] sm:text-xs text-text-muted mt-1 sm:mt-2 truncate">
            {lastAnalysis ? `Exp: ${Math.round(lastAnalysis.expectedWatts)}W | Act: ${Math.round(lastAnalysis.actualWatts)}W` : 'Run analysis.'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
