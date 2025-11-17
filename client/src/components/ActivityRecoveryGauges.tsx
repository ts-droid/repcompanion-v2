import { useEffect, useState } from "react";
import { Activity, Heart } from "lucide-react";

interface ActivityRecoveryGaugesProps {
  activityPercent: number;
  recoveryPercent: number;
}

export default function ActivityRecoveryGauges({ 
  activityPercent, 
  recoveryPercent 
}: ActivityRecoveryGaugesProps) {
  const [animatedActivity, setAnimatedActivity] = useState(0);
  const [animatedRecovery, setAnimatedRecovery] = useState(0);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedActivity(activityPercent);
      setAnimatedRecovery(recoveryPercent);
    }, 100);
    return () => clearTimeout(timer);
  }, [activityPercent, recoveryPercent]);

  // Circular progress calculation
  const radius = 60;
  const strokeWidth = 10;
  const normalizedRadius = radius - strokeWidth / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  
  const activityStrokeDashoffset = circumference - (animatedActivity / 100) * circumference;
  const recoveryStrokeDashoffset = circumference - (animatedRecovery / 100) * circumference;

  return (
    <div className="grid grid-cols-2 gap-6 py-6 px-4">
      {/* Activity Meter */}
      <div 
        className="flex flex-col items-center justify-center bg-card/50 backdrop-blur-sm border border-card-border rounded-2xl p-6"
        data-testid="gauge-activity"
      >
        <div className="text-sm font-semibold text-muted-foreground mb-4 tracking-wider uppercase">
          Aktivitet
        </div>
        
        <div className="relative w-32 h-32">
          <svg
            height={radius * 2}
            width={radius * 2}
            className="transform -rotate-90"
          >
            {/* Background circle */}
            <circle
              stroke="hsl(var(--muted) / 0.3)"
              fill="transparent"
              strokeWidth={strokeWidth}
              r={normalizedRadius}
              cx={radius}
              cy={radius}
            />
            {/* Progress circle with gradient */}
            <circle
              stroke="hsl(var(--primary))"
              fill="transparent"
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={activityStrokeDashoffset}
              strokeLinecap="round"
              r={normalizedRadius}
              cx={radius}
              cy={radius}
              style={{
                transition: 'stroke-dashoffset 1.5s ease-in-out',
              }}
            />
          </svg>
          
          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Activity className="w-6 h-6 text-primary mb-1" data-testid="icon-activity" />
            <div className="text-2xl font-bold text-foreground" data-testid="text-activity-percent">
              {Math.round(animatedActivity)}%
            </div>
            <div className="text-xs text-muted-foreground mt-0.5" data-testid="text-activity-label">
              av mål
            </div>
          </div>
        </div>
      </div>

      {/* Recovery Meter */}
      <div 
        className="flex flex-col items-center justify-center bg-card/50 backdrop-blur-sm border border-card-border rounded-2xl p-6"
        data-testid="gauge-recovery"
      >
        <div className="text-sm font-semibold text-muted-foreground mb-4 tracking-wider uppercase">
          Återhämtning
        </div>
        
        <div className="relative w-32 h-32">
          <svg
            height={radius * 2}
            width={radius * 2}
            className="transform -rotate-90"
          >
            {/* Background circle */}
            <circle
              stroke="hsl(var(--muted) / 0.3)"
              fill="transparent"
              strokeWidth={strokeWidth}
              r={normalizedRadius}
              cx={radius}
              cy={radius}
            />
            {/* Progress circle with gradient */}
            <circle
              stroke="hsl(var(--accent))"
              fill="transparent"
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={recoveryStrokeDashoffset}
              strokeLinecap="round"
              r={normalizedRadius}
              cx={radius}
              cy={radius}
              style={{
                transition: 'stroke-dashoffset 1.5s ease-in-out',
              }}
            />
          </svg>
          
          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Heart className="w-6 h-6 text-accent mb-1" data-testid="icon-recovery" />
            <div className="text-2xl font-bold text-foreground" data-testid="text-recovery-percent">
              {Math.round(animatedRecovery)}%
            </div>
            <div className="text-xs text-muted-foreground mt-0.5" data-testid="text-recovery-label">
              optimal
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
