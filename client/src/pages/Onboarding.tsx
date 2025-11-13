import { useState } from "react";
import { Button } from "@/components/ui/button";
import OnboardingCard from "@/components/OnboardingCard";
import { ArrowLeft } from "lucide-react";

export default function Onboarding() {
  const [step, setStep] = useState(1);
  const totalSteps = 4;

  const progressPercentage = (step / totalSteps) * 100;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="p-4">
        <div className="flex items-center gap-4 mb-6">
          {step > 1 && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setStep(step - 1)}
              className="rounded-full"
              data-testid="button-back"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          )}
          <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <div className="text-4xl mb-4">💪</div>
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Vad är det som får dig att röra på dig?
              </h1>
              <p className="text-muted-foreground">
                Vill du skapa ditt skräddarsydda program nu?
              </p>
            </div>

            <div className="space-y-4">
              <OnboardingCard
                icon="💪"
                title="Fitness"
                description="Komma i form och må bättre"
                illustration="💪"
                onClick={() => setStep(2)}
              />
              <OnboardingCard
                icon="⚽"
                title="Sport"
                description="Öka min förmåga i min favoritiport"
                illustration="⚽"
                onClick={() => setStep(2)}
              />
              <OnboardingCard
                icon="🏥"
                title="Hälsa och livsstil"
                description="Träna med ett program som passar mitt medicinska tillstånd"
                illustration="❤️"
                onClick={() => setStep(2)}
              />
            </div>

            <Button 
              variant="ghost" 
              className="w-full mt-6"
              onClick={() => console.log("Skip onboarding")}
              data-testid="button-skip"
            >
              JAG GÖR DET SENARE
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Vad är ditt mål?
              </h1>
            </div>

            <div className="space-y-3">
              {[
                { title: "Kom igång", desc: "Bli aktiv och känna dig friskare" },
                { title: "Evigt ung", desc: "Föryngra din kropp och må bättre" },
                { title: "Kondition & Form", desc: "Bli smal och förbättra definitionen" },
                { title: "Viktnedgång", desc: "Förbränna kalorier och öka ämnesomsättningen" },
                { title: "Mer styrka", desc: "Bygg muskler och öka din styrka" }
              ].map((goal, index) => (
                <div
                  key={index}
                  onClick={() => setStep(3)}
                  className="p-4 bg-card border border-card-border rounded-lg cursor-pointer hover-elevate active-elevate-2 transition-all"
                  data-testid={`option-goal-${index}`}
                >
                  <h3 className="font-semibold text-foreground mb-1">{goal.title}</h3>
                  <p className="text-sm text-muted-foreground">{goal.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Vad har du för träningserfarenhet?
              </h1>
            </div>

            <div className="space-y-3">
              {[
                { title: "Nybörjare", desc: "Jag börjar träna nu", icon: "🌱" },
                { title: "Medeltränad", desc: "Jag har tränat i cirka tre månader och kan en del", icon: "💪" },
                { title: "Avancerad", desc: "Träning är min grej. Jag har tränat regelbundet i över tre månader", icon: "🏋️" }
              ].map((level, index) => (
                <div
                  key={index}
                  onClick={() => setStep(4)}
                  className="p-4 bg-card border border-card-border rounded-lg cursor-pointer hover-elevate active-elevate-2 transition-all flex items-center gap-3"
                  data-testid={`option-level-${index}`}
                >
                  <div className="text-2xl">{level.icon}</div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">{level.title}</h3>
                    <p className="text-sm text-muted-foreground">{level.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Hur föredrar du att träna?
              </h1>
              <p className="text-muted-foreground text-sm">
                Välj om du vill träna med våra tränare eller individuellt
              </p>
            </div>

            <div className="space-y-4">
              <div
                onClick={() => console.log("Sessions selected")}
                className="p-6 bg-card border border-card-border rounded-xl cursor-pointer hover-elevate active-elevate-2 transition-all"
                data-testid="option-sessions"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                    <span className="text-xl">▶️</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-lg text-foreground">Sessions</span>
                    <div className="flex gap-1">
                      <span className="text-xs">🇬🇧</span>
                      <span className="w-4 h-4 bg-muted rounded-sm flex items-center justify-center text-[8px]">🔒</span>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  En videofilm med en tränare som följer med i träningspasset för att motivera och vägleda dig varje steg på vägen
                </p>
              </div>

              <div
                onClick={() => console.log("Routines selected")}
                className="p-6 bg-background border-2 border-primary rounded-xl cursor-pointer hover-elevate active-elevate-2 transition-all"
                data-testid="option-routines"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                    <span className="text-xl">🔄</span>
                  </div>
                  <span className="font-bold text-lg text-foreground">Rutiner</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Lista med övningar som du kan följa i din egen takt, med korta demovideo och valfri ljudguide
                </p>
              </div>
            </div>

            <Button 
              className="w-full h-12 text-base font-semibold mt-6"
              onClick={() => console.log("Continue to app")}
              data-testid="button-continue"
            >
              FORTSÄTT
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
