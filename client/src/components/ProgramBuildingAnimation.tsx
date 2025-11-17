import { useEffect, useState } from "react";
import { Dumbbell, Sparkles, Target, Calendar } from "lucide-react";

const buildingSteps = [
  { text: "Analyserar dina mål...", icon: Target },
  { text: "Väljer övningar...", icon: Dumbbell },
  { text: "Optimerar schema...", icon: Calendar },
  { text: "Bygger ditt träningsprogram...", icon: Sparkles },
];

export default function ProgramBuildingAnimation() {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % buildingSteps.length);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const currentStep = buildingSteps[stepIndex];
  const Icon = currentStep.icon;

  return (
    <div className="flex flex-col items-center justify-center gap-6 p-8">
      <div className="relative">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center animate-pulse">
          <Icon className="w-10 h-10 text-primary animate-bounce" />
        </div>
        <div className="absolute -top-1 -right-1">
          <Sparkles className="w-6 h-6 text-primary animate-spin" style={{ animationDuration: '3s' }} />
        </div>
      </div>

      <div className="text-center space-y-2">
        <p className="text-lg font-semibold text-foreground animate-pulse">
          {currentStep.text}
        </p>
        <p className="text-sm text-muted-foreground">
          Detta kan ta upp till 2 minuter. Ha lite tålamod...
        </p>
        <div className="flex gap-2 justify-center">
          {buildingSteps.map((_, idx) => (
            <div
              key={idx}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                idx === stepIndex ? 'bg-primary w-6' : 'bg-muted-foreground/30'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
