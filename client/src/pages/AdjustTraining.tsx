import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Card } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { UserProfile } from "@shared/schema";

export default function AdjustTraining() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const totalSteps = 4;

  const [motivation, setMotivation] = useState<string>("");
  const [goalStrength, setGoalStrength] = useState(50);
  const [goalVolume, setGoalVolume] = useState(50);
  const [goalEndurance, setGoalEndurance] = useState(50);
  const [goalCardio, setGoalCardio] = useState(50);
  const [sessionsPerWeek, setSessionsPerWeek] = useState(3);
  const [sessionDuration, setSessionDuration] = useState(60);
  
  // 1RM values
  const [oneRmBench, setOneRmBench] = useState<number>(0);
  const [oneRmOhp, setOneRmOhp] = useState<number>(0);
  const [oneRmDeadlift, setOneRmDeadlift] = useState<number>(0);
  const [oneRmSquat, setOneRmSquat] = useState<number>(0);
  const [oneRmLatpull, setOneRmLatpull] = useState<number>(0);

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  // Förifyll befintliga värden när profilen laddas
  useEffect(() => {
    if (profile) {
      setMotivation(profile.trainingGoals || "");
      setGoalStrength(profile.goalStrength || 50);
      setGoalVolume(profile.goalVolume || 50);
      setGoalEndurance(profile.goalEndurance || 50);
      setGoalCardio(profile.goalCardio || 50);
      setSessionsPerWeek(profile.sessionsPerWeek || 3);
      setSessionDuration(profile.sessionDuration || 60);
      setOneRmBench(profile.oneRmBench || 0);
      setOneRmOhp(profile.oneRmOhp || 0);
      setOneRmDeadlift(profile.oneRmDeadlift || 0);
      setOneRmSquat(profile.oneRmSquat || 0);
      setOneRmLatpull(profile.oneRmLatpull || 0);
    }
  }, [profile]);

  const progressPercentage = (step / totalSteps) * 100;

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!motivation || sessionsPerWeek < 1 || sessionsPerWeek > 7 || sessionDuration < 15) {
        throw new Error("Vänligen fyll i alla fält korrekt");
      }

      const payload = {
        trainingGoals: motivation,
        goalStrength: Math.max(0, Math.min(100, goalStrength)),
        goalVolume: Math.max(0, Math.min(100, goalVolume)),
        goalEndurance: Math.max(0, Math.min(100, goalEndurance)),
        goalCardio: Math.max(0, Math.min(100, goalCardio)),
        sessionsPerWeek: Math.max(1, Math.min(7, sessionsPerWeek)),
        sessionDuration: Math.max(15, Math.min(180, sessionDuration)),
        oneRmBench: oneRmBench > 0 ? oneRmBench : undefined,
        oneRmOhp: oneRmOhp > 0 ? oneRmOhp : undefined,
        oneRmDeadlift: oneRmDeadlift > 0 ? oneRmDeadlift : undefined,
        oneRmSquat: oneRmSquat > 0 ? oneRmSquat : undefined,
        oneRmLatpull: oneRmLatpull > 0 ? oneRmLatpull : undefined,
      };

      return await apiRequest("PATCH", "/api/profile", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      toast({
        title: "Uppdaterat",
        description: "Dina träningsinställningar har uppdaterats",
      });
      setLocation("/profile");
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error.message || "Kunde inte uppdatera inställningar",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Laddar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
        <div className="flex items-center gap-4 p-4">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => step === 1 ? setLocation("/profile") : setStep(step - 1)}
            className="rounded-full"
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1 h-1 bg-muted rounded-full overflow-visible">
            <div
              className="h-full bg-primary transition-all duration-300 rounded-full"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      </div>

      <div className="p-4">
        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <div className="text-4xl mb-4">💪</div>
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Vad motiverar dig att träna?
              </h1>
              <p className="text-muted-foreground">
                Välj ditt primära träningsmål
              </p>
            </div>

            <div className="space-y-4">
              {[
                { value: "fitness", title: "Fitness", desc: "Komma i form och må bättre" },
                { value: "sport", title: "Sport", desc: "Förbättra prestationen i din sport" },
                { value: "health", title: "Hälsa & Livsstil", desc: "Träna med ett program som passar din situation" }
              ].map((option) => (
                <Card
                  key={option.value}
                  className={`p-6 cursor-pointer hover-elevate active-elevate-2 transition-all ${
                    motivation === option.value ? "border-primary border-2" : ""
                  }`}
                  onClick={() => setMotivation(option.value)}
                  data-testid={`option-motivation-${option.value}`}
                >
                  <h3 className="font-semibold text-foreground mb-1">{option.title}</h3>
                  <p className="text-sm text-muted-foreground">{option.desc}</p>
                </Card>
              ))}
            </div>

            <Button
              className="w-full h-12 text-base font-semibold mt-6"
              onClick={() => setStep(2)}
              disabled={!motivation}
              data-testid="button-continue-motivation"
            >
              Fortsätt
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Träningsmål
              </h1>
              <p className="text-muted-foreground text-sm">
                Justera reglagen för att ställa in ditt träningsfokus
              </p>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-foreground font-medium">
                    Styrka
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="5"
                    value={goalStrength}
                    onChange={(e) => setGoalStrength(Math.max(0, Math.min(100, parseInt(e.target.value) || 0)))}
                    className="w-16 h-8 px-2 text-sm text-foreground bg-card border border-card-border rounded-md text-center"
                    data-testid="input-goal-strength"
                  />
                </div>
                <Slider
                  value={[goalStrength]}
                  onValueChange={(value) => setGoalStrength(value[0])}
                  max={100}
                  step={5}
                  data-testid="slider-strength"
                />
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-foreground font-medium">Volym</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="5"
                    value={goalVolume}
                    onChange={(e) => setGoalVolume(Math.max(0, Math.min(100, parseInt(e.target.value) || 0)))}
                    className="w-16 h-8 px-2 text-sm text-foreground bg-card border border-card-border rounded-md text-center"
                    data-testid="input-goal-volume"
                  />
                </div>
                <Slider
                  value={[goalVolume]}
                  onValueChange={(value) => setGoalVolume(value[0])}
                  max={100}
                  step={5}
                  data-testid="slider-volume"
                />
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-foreground font-medium">
                    Uthållighet
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="5"
                    value={goalEndurance}
                    onChange={(e) => setGoalEndurance(Math.max(0, Math.min(100, parseInt(e.target.value) || 0)))}
                    className="w-16 h-8 px-2 text-sm text-foreground bg-card border border-card-border rounded-md text-center"
                    data-testid="input-goal-endurance"
                  />
                </div>
                <Slider
                  value={[goalEndurance]}
                  onValueChange={(value) => setGoalEndurance(value[0])}
                  max={100}
                  step={5}
                  data-testid="slider-endurance"
                />
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-foreground font-medium">Cardio</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="5"
                    value={goalCardio}
                    onChange={(e) => setGoalCardio(Math.max(0, Math.min(100, parseInt(e.target.value) || 0)))}
                    className="w-16 h-8 px-2 text-sm text-foreground bg-card border border-card-border rounded-md text-center"
                    data-testid="input-goal-cardio"
                  />
                </div>
                <Slider
                  value={[goalCardio]}
                  onValueChange={(value) => setGoalCardio(value[0])}
                  max={100}
                  step={5}
                  data-testid="slider-cardio"
                />
              </div>
            </div>

            <Button
              className="w-full h-12 text-base font-semibold mt-6"
              onClick={() => setStep(3)}
              data-testid="button-continue-goals"
            >
              Fortsätt
            </Button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Träningsschema
              </h1>
              <p className="text-muted-foreground text-sm">
                Hur ofta och hur länge vill du träna?
              </p>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-foreground font-medium">
                  Pass per vecka
                </label>
                <div className="grid grid-cols-7 gap-2">
                  {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                    <button
                      key={num}
                      onClick={() => setSessionsPerWeek(num)}
                      className={`h-12 rounded-md border transition-all hover-elevate active-elevate-2 ${
                        sessionsPerWeek === num
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card border-card-border text-foreground"
                      }`}
                      data-testid={`button-sessions-${num}`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-foreground font-medium">
                  Passlängd (minuter)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[30, 45, 60, 90].map((duration) => (
                    <button
                      key={duration}
                      onClick={() => setSessionDuration(duration)}
                      className={`h-12 rounded-md border transition-all hover-elevate active-elevate-2 ${
                        sessionDuration === duration
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card border-card-border text-foreground"
                      }`}
                      data-testid={`button-duration-${duration}`}
                    >
                      {duration}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Button
              className="w-full h-12 text-base font-semibold mt-6"
              onClick={() => setStep(4)}
              data-testid="button-continue-schedule"
            >
              Fortsätt
            </Button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-foreground mb-2">
                1RM-värden (valfritt)
              </h1>
              <p className="text-muted-foreground text-sm">
                Ange dina one-rep max för bättre viktförslag under träning
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-foreground font-medium text-sm">
                  Bänkpress (kg)
                </label>
                <input
                  type="number"
                  min="0"
                  value={oneRmBench || ""}
                  onChange={(e) => setOneRmBench(parseInt(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full h-12 px-4 text-foreground bg-card border border-card-border rounded-md"
                  data-testid="input-1rm-bench"
                />
              </div>

              <div className="space-y-2">
                <label className="text-foreground font-medium text-sm">
                  Axelpress (kg)
                </label>
                <input
                  type="number"
                  min="0"
                  value={oneRmOhp || ""}
                  onChange={(e) => setOneRmOhp(parseInt(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full h-12 px-4 text-foreground bg-card border border-card-border rounded-md"
                  data-testid="input-1rm-ohp"
                />
              </div>

              <div className="space-y-2">
                <label className="text-foreground font-medium text-sm">
                  Marklyft (kg)
                </label>
                <input
                  type="number"
                  min="0"
                  value={oneRmDeadlift || ""}
                  onChange={(e) => setOneRmDeadlift(parseInt(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full h-12 px-4 text-foreground bg-card border border-card-border rounded-md"
                  data-testid="input-1rm-deadlift"
                />
              </div>

              <div className="space-y-2">
                <label className="text-foreground font-medium text-sm">
                  Knäböj (kg)
                </label>
                <input
                  type="number"
                  min="0"
                  value={oneRmSquat || ""}
                  onChange={(e) => setOneRmSquat(parseInt(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full h-12 px-4 text-foreground bg-card border border-card-border rounded-md"
                  data-testid="input-1rm-squat"
                />
              </div>

              <div className="space-y-2">
                <label className="text-foreground font-medium text-sm">
                  Latsdrag (kg)
                </label>
                <input
                  type="number"
                  min="0"
                  value={oneRmLatpull || ""}
                  onChange={(e) => setOneRmLatpull(parseInt(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full h-12 px-4 text-foreground bg-card border border-card-border rounded-md"
                  data-testid="input-1rm-latpull"
                />
              </div>
            </div>

            <p className="text-xs text-muted-foreground italic">
              💡 Vet du inte ditt 1RM? Lämna tomt så får du AI-baserade förslag istället.
            </p>

            <Button
              className="w-full h-12 text-base font-semibold mt-6"
              onClick={() => updateMutation.mutate()}
              disabled={updateMutation.isPending}
              data-testid="button-save-training"
            >
              {updateMutation.isPending ? "Sparar..." : "Spara ändringar"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
