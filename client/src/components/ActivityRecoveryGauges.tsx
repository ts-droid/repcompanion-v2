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

  // Activity gauge (LARGE, dominant)
  const activityRadius = 140;
  const activityStroke = 24;
  const activityCircumference = Math.PI * activityRadius;
  const activityViewBox = { width: 320, height: 200 };
  const activityCenter = { x: activityViewBox.width / 2, y: activityViewBox.height - 30 };
  
  // Recovery gauge (smaller but visible)
  const recoveryRadius = 90;
  const recoveryStroke = 16;
  const recoveryCircumference = Math.PI * recoveryRadius;
  const recoveryViewBox = { width: 220, height: 130 };
  const recoveryCenter = { x: recoveryViewBox.width / 2, y: recoveryViewBox.height - 20 };
  
  const activityDashoffset = activityCircumference - (animatedActivity / 100) * activityCircumference;
  const recoveryDashoffset = recoveryCircumference - (animatedRecovery / 100) * recoveryCircumference;
  
  // Activity: 0% = -90° (left), 100% = +90° (right)
  const activityAngle = -90 + (animatedActivity / 100) * 180;
  // Recovery: 0% = +90° (right), 100% = -90° (left) - REVERSED
  const recoveryAngle = 90 - (animatedRecovery / 100) * 180;

  return (
    <div className="flex flex-col items-center gap-1 py-4">
      {/* Activity Gauge - LARGE & DOMINANT */}
      <div className="relative flex flex-col items-center z-0">
        <div className="text-center mb-2">
          <div className="text-2xl font-bold text-foreground tracking-wider">
            AKTIVITET
          </div>
        </div>
        
        <svg 
          width={activityViewBox.width} 
          height={activityViewBox.height} 
          viewBox={`0 0 ${activityViewBox.width} ${activityViewBox.height}`} 
          className="overflow-visible"
        >
          <defs>
            <linearGradient id="activityGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="25%" stopColor="#fb923c" />
              <stop offset="60%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
            <linearGradient id="activityGradientDim" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.3" />
              <stop offset="25%" stopColor="#fb923c" stopOpacity="0.3" />
              <stop offset="60%" stopColor="#eab308" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#22c55e" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          
          {/* Background arc with dim gradient */}
          <path
            d={`M ${activityCenter.x - activityRadius} ${activityCenter.y} A ${activityRadius} ${activityRadius} 0 0 1 ${activityCenter.x + activityRadius} ${activityCenter.y}`}
            fill="none"
            stroke="url(#activityGradientDim)"
            strokeWidth={activityStroke}
            strokeLinecap="round"
          />
          
          {/* Progress arc with full gradient (highlights over dim background) */}
          <path
            d={`M ${activityCenter.x - activityRadius} ${activityCenter.y} A ${activityRadius} ${activityRadius} 0 0 1 ${activityCenter.x + activityRadius} ${activityCenter.y}`}
            fill="none"
            stroke="url(#activityGradient)"
            strokeWidth={activityStroke}
            strokeLinecap="round"
            strokeDasharray={activityCircumference}
            strokeDashoffset={activityDashoffset}
            style={{
              transition: "stroke-dashoffset 1s ease-out",
            }}
          />
          
          {/* Needle - THICKER */}
          <g transform={`translate(${activityCenter.x}, ${activityCenter.y}) rotate(${activityAngle})`}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2={-activityRadius + 20}
              stroke="hsl(var(--foreground))"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle cx="0" cy="0" r="9" fill="hsl(var(--foreground))" />
          </g>
          
          {/* Labels at arc endpoints */}
          <text 
            x={activityCenter.x - activityRadius - 5} 
            y={activityCenter.y + 20} 
            className="text-sm fill-muted-foreground font-medium"
          >
            0%
          </text>
          <text 
            x={activityCenter.x + activityRadius + 5} 
            y={activityCenter.y + 20} 
            className="text-sm fill-muted-foreground font-medium" 
            textAnchor="end"
          >
            100%
          </text>
        </svg>
      </div>

      {/* Recovery Gauge - SMALLER but visible, OVERLAPPING */}
      <div className="relative flex flex-col items-center -mt-20 z-10">
        <svg 
          width={recoveryViewBox.width} 
          height={recoveryViewBox.height} 
          viewBox={`0 0 ${recoveryViewBox.width} ${recoveryViewBox.height}`} 
          className="overflow-visible"
        >
          <defs>
            <linearGradient id="recoveryGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="40%" stopColor="#06b6d4" />
              <stop offset="75%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#fb923c" />
            </linearGradient>
            <linearGradient id="recoveryGradientDim" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.3" />
              <stop offset="40%" stopColor="#06b6d4" stopOpacity="0.3" />
              <stop offset="75%" stopColor="#eab308" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#fb923c" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          
          {/* Background arc with dim gradient */}
          <path
            d={`M ${recoveryCenter.x - recoveryRadius} ${recoveryCenter.y} A ${recoveryRadius} ${recoveryRadius} 0 0 1 ${recoveryCenter.x + recoveryRadius} ${recoveryCenter.y}`}
            fill="none"
            stroke="url(#recoveryGradientDim)"
            strokeWidth={recoveryStroke}
            strokeLinecap="round"
          />
          
          {/* Progress arc with full gradient (REVERSED, highlights over dim background) */}
          <path
            d={`M ${recoveryCenter.x + recoveryRadius} ${recoveryCenter.y} A ${recoveryRadius} ${recoveryRadius} 0 1 0 ${recoveryCenter.x - recoveryRadius} ${recoveryCenter.y}`}
            fill="none"
            stroke="url(#recoveryGradient)"
            strokeWidth={recoveryStroke}
            strokeLinecap="round"
            strokeDasharray={recoveryCircumference}
            strokeDashoffset={recoveryDashoffset}
            style={{
              transition: "stroke-dashoffset 1s ease-out",
            }}
          />
          
          {/* Needle - THICKER */}
          <g transform={`translate(${recoveryCenter.x}, ${recoveryCenter.y}) rotate(${recoveryAngle})`}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2={-recoveryRadius + 12}
              stroke="hsl(var(--foreground))"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <circle cx="0" cy="0" r="7" fill="hsl(var(--foreground))" />
          </g>
          
          {/* Labels at arc endpoints (REVERSED) */}
          <text 
            x={recoveryCenter.x + recoveryRadius + 5} 
            y={recoveryCenter.y + 15} 
            className="text-xs fill-muted-foreground font-medium" 
            textAnchor="end"
          >
            0%
          </text>
          <text 
            x={recoveryCenter.x - recoveryRadius - 5} 
            y={recoveryCenter.y + 15} 
            className="text-xs fill-muted-foreground font-medium"
          >
            100%
          </text>
        </svg>
        
        <div className="text-center mt-1">
          <div className="text-lg font-bold text-foreground tracking-wider">
            ÅTERHÄMTNING
          </div>
        </div>
      </div>
    </div>
  );
}
