import { useEffect, useState } from "react";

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

  const radius = 70;
  const circumference = Math.PI * radius;
  const strokeWidth = 12;
  
  const activityDashoffset = circumference - (animatedActivity / 100) * circumference;
  const recoveryDashoffset = circumference - (animatedRecovery / 100) * circumference;
  
  // Activity: 0% = -90° (left), 100% = +90° (right)
  const activityAngle = -90 + (animatedActivity / 100) * 180;
  // Recovery: 0% = +90° (right), 100% = -90° (left) - REVERSED
  const recoveryAngle = 90 - (animatedRecovery / 100) * 180;

  return (
    <div className="flex flex-col items-center gap-4 py-4">
      {/* Activity Gauge */}
      <div className="relative flex flex-col items-center">
        <svg width="180" height="100" viewBox="0 0 180 100" className="overflow-visible">
          <defs>
            <linearGradient id="activityGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="50%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
          </defs>
          
          <path
            d={`M 20 90 A ${radius} ${radius} 0 0 1 160 90`}
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          
          <path
            d={`M 20 90 A ${radius} ${radius} 0 0 1 160 90`}
            fill="none"
            stroke="url(#activityGradient)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={activityDashoffset}
            style={{
              transition: "stroke-dashoffset 1s ease-out",
            }}
          />
          
          <g transform={`translate(90, 90) rotate(${activityAngle})`}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2={-radius + 10}
              stroke="hsl(var(--foreground))"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="0" cy="0" r="4" fill="hsl(var(--foreground))" />
          </g>
          
          <text x="15" y="98" className="text-[10px] fill-muted-foreground font-medium">
            0%
          </text>
          <text x="155" y="98" className="text-[10px] fill-muted-foreground font-medium" textAnchor="end">
            100%
          </text>
        </svg>
        
        <div className="text-center -mt-2">
          <div className="text-lg font-bold text-foreground tracking-wide">
            AKTIVITET
          </div>
          <div className="text-2xl font-bold text-primary mt-0.5">
            {Math.round(animatedActivity)}%
          </div>
        </div>
      </div>

      {/* Recovery Gauge (Reversed) */}
      <div className="relative flex flex-col items-center">
        <svg width="180" height="100" viewBox="0 0 180 100" className="overflow-visible">
          <defs>
            <linearGradient id="recoveryGradient" x1="100%" y1="0%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
          </defs>
          
          <path
            d={`M 20 90 A ${radius} ${radius} 0 0 1 160 90`}
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          
          <path
            d={`M 160 90 A ${radius} ${radius} 0 1 0 20 90`}
            fill="none"
            stroke="url(#recoveryGradient)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={recoveryDashoffset}
            style={{
              transition: "stroke-dashoffset 1s ease-out",
            }}
          />
          
          <g transform={`translate(90, 90) rotate(${recoveryAngle})`}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2={-radius + 10}
              stroke="hsl(var(--foreground))"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="0" cy="0" r="4" fill="hsl(var(--foreground))" />
          </g>
          
          <text x="15" y="98" className="text-[10px] fill-muted-foreground font-medium">
            0%
          </text>
          <text x="155" y="98" className="text-[10px] fill-muted-foreground font-medium" textAnchor="end">
            100%
          </text>
        </svg>
        
        <div className="text-center -mt-2">
          <div className="text-lg font-bold text-foreground tracking-wide">
            ÅTERHÄMTNING
          </div>
          <div className="text-2xl font-bold text-blue-500 mt-0.5">
            {Math.round(animatedRecovery)}%
          </div>
        </div>
      </div>
    </div>
  );
}
