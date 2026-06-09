import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ShieldAlert, Loader2 } from 'lucide-react';
import { MaintenanceAlert } from '@/lib/generated/prisma';

interface MaintenanceFeedProps {
  optimisticAlerts: MaintenanceAlert[];
  isPending: boolean;
  handleResolve: (id: string) => void;
}

export function MaintenanceFeed({
  optimisticAlerts,
  isPending,
  handleResolve
}: MaintenanceFeedProps) {
  return (
    <Card className="bg-bg-surface border-border-default">
      <CardHeader>
        <CardTitle className="text-text-primary">Maintenance Feed</CardTitle>
        <CardDescription className="text-text-muted">Actionable recommendations based on AI analysis.</CardDescription>
      </CardHeader>
      <CardContent>
        {optimisticAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckCircle2 className="h-12 w-12 text-state-success mb-4" />
            <p className="text-text-primary font-medium">All systems operational</p>
            <p className="text-text-muted text-sm">No maintenance alerts currently active.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {optimisticAlerts.map((alert) => (
              <div key={alert.id} className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 p-4 rounded-lg border border-border-default bg-bg-base">
                <div className="flex items-start gap-4">
                  <ShieldAlert className="h-5 w-5 text-state-error mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-text-primary">{alert.type.replace('_', ' ')}</span>
                      <Badge variant="outline" className={alert.severity === 'CRITICAL' ? 'border-state-error text-state-error' : alert.severity === 'WARNING' ? 'border-state-warning text-state-warning' : 'border-accent-primary text-accent-primary'}>
                        {alert.severity}
                      </Badge>
                    </div>
                    <p className="text-sm text-text-muted">{alert.message}</p>
                    <p className="text-xs text-text-muted mt-2">{new Date(alert.createdAt).toLocaleString()}</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleResolve(alert.id)}
                  disabled={isPending}
                  className="w-full sm:w-auto shrink-0 border-border-default text-text-primary hover:bg-bg-surface"
                >
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Mark Resolved"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
