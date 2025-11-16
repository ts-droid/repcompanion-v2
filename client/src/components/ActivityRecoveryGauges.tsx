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

  const radius = 120;
  const circumference = Math.PI * radius;
  const strokeWidth = 20;
  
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
        <svg width="280" height="160" viewBox="0 0 280 160" className="overflow-visible">
          <defs>
            <linearGradient id="activityGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="25%" stopColor="#fb923c" />
              <stop offset="60%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
          </defs>
          
          <path
            d={`M 30 140 A ${radius} ${radius} 0 0 1 250 140`}
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          
          <path
            d={`M 30 140 A ${radius} ${radius} 0 0 1 250 140`}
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
          
          <g transform={`translate(140, 140) rotate(${activityAngle})`}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2={-radius + 15}
              stroke="hsl(var(--foreground))"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="0" cy="0" r="6" fill="hsl(var(--foreground))" />
          </g>
          
          <text x="20" y="155" className="text-sm fill-muted-foreground font-medium">
            0%
          </text>
          <text x="260" y="155" className="text-sm fill-muted-foreground font-medium" textAnchor="end">
            100%
          </text>
        </svg>
        
        <div className="text-center -mt-4">
          <div className="text-xl font-bold text-foreground tracking-wider">
            AKTIVITET
          </div>
        </div>
      </div>

      {/* Recovery Gauge (Reversed) */}
      <div className="relative flex flex-col items-center">
        <svg width="280" height="160" viewBox="0 0 280 160" className="overflow-visible">
          <defs>
            <linearGradient id="recoveryGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="40%" stopColor="#06b6d4" />
              <stop offset="75%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#fb923c" />
            </linearGradient>
          </defs>
          
          <path
            d={`M 30 140 A ${radius} ${radius} 0 0 1 250 140`}
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          
          <path
            d={`M 250 140 A ${radius} ${radius} 0 1 0 30 140`}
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
          
          <g transform={`translate(140, 140) rotate(${recoveryAngle})`}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2={-radius + 15}
              stroke="hsl(var(--foreground))"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="0" cy="0" r="6" fill="hsl(var(--foreground))" />
          </g>
          
          <text x="260" y="155" className="text-sm fill-muted-foreground font-medium" textAnchor="end">
            0%
          </text>
          <text x="20" y="155" className="text-sm fill-muted-foreground font-medium">
            100%
          </text>
        </svg>
        
        <div className="text-center -mt-4">
          <div className="text-xl font-bold text-foreground tracking-wider">
            ÅTERHÄMTNING
          </div>
        </div>
      </div>
    </div>
  );
}
