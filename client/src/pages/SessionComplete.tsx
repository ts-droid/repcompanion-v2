import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Trophy, Clock, Dumbbell, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { PromoCard } from "@/components/PromoCard";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { WorkoutSession, ExerciseLog, ProgramTemplate, ProgramTemplateExercise } from "@shared/schema";

type TemplateWithExercises = ProgramTemplate & {
  exercises: ProgramTemplateExercise[];
};

export default function SessionComplete() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [notes, setNotes] = useState("");
  const [showConfetti, setShowConfetti] = useState(true);

  const searchParams = new URLSearchParams(window.location.search);
  const sessionId = searchParams.get("id");

  const { data: session } = useQuery<WorkoutSession>({
    queryKey: ["/api/sessions", sessionId],
    enabled: !!sessionId,
  });

  const { data: exercises } = useQuery<ExerciseLog[]>({
    queryKey: ["/api/sessions", sessionId, "exercises"],
    enabled: !!sessionId,
  });

  const { data: program, isError: programError, isLoading: programLoading } = useQuery<TemplateWithExercises>({
    queryKey: ["/api/program", session?.templateId],
    enabled: !!session?.templateId,
  });

  // Validate that all planned exercises and sets are completed
  const validateCompletion = (
    currentSession: WorkoutSession,
    currentExercises: ExerciseLog[]
  ) => {
    // If session has no template, it's always complete (free-form workout)
    if (!currentSession.templateId) {
      return { isComplete: true, missingExercises: [] };
    }

    // If template fetch failed (deleted template), allow completion with existing logs
    if (programError) {
      return { isComplete: true, missingExercises: [], templateDeleted: true };
    }

    // If we're still loading template data, wait for it
    if (programLoading || !program) {
      return { isComplete: false, missingExercises: [], isLoading: true };
    }

    const missingExercises: Array<{ title: string; plannedSets: number; completedSets: number }> = [];

    program.exercises.forEach((plannedEx: ProgramTemplateExercise) => {
      const completedLogs = currentExercises.filter(
        log => log.exerciseTitle === plannedEx.exerciseName && log.completed === true
      );
      const completedSets = completedLogs.length;
      const plannedSets = plannedEx.targetSets;

      if (completedSets < plannedSets) {
        missingExercises.push({
          title: plannedEx.exerciseName,
          plannedSets,
          completedSets,
        });
      }
    });

    return {
      isComplete: missingExercises.length === 0,
      missingExercises,
    };
  };

  const completeSessionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/sessions/${sessionId}/complete`, { notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sessions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sessions", sessionId] });
      queryClient.invalidateQueries({ queryKey: ["/api/sessions", sessionId, "exercises"] });
      queryClient.invalidateQueries({ queryKey: ["/api/program/templates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/program/next"] });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/sessions/active"] });
      toast({
        title: "Bra jobbat!",
        description: "Ditt träningspass är sparat",
      });
      setTimeout(() => setLocation("/"), 2000);
    },
    onError: (error: Error) => {
      toast({
        title: "Fel vid sparning",
        description: error.message || "Kunde inte slutföra träningspasset. Försök igen.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (!sessionId) {
      setLocation("/");
      return;
    }

    setTimeout(() => setShowConfetti(false), 3000);
  }, [sessionId]);

  if (!session || !exercises) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Laddar resultat...</p>
        </div>
      </div>
    );
  }

  // Run validation after loading guard ensures session and exercises exist
  const validation = validateCompletion(session, exercises);

  const totalExercises = new Set(exercises.map(e => e.exerciseTitle)).size;
  const totalSets = exercises.length;
  const totalReps = exercises.reduce((sum, e) => sum + (e.reps || 0), 0);
  const totalWeight = exercises.reduce((sum, e) => sum + (e.weight || 0) * (e.reps || 0), 0);
  
  const sessionStart = new Date(session.startedAt);
  const sessionEnd = session.completedAt ? new Date(session.completedAt) : new Date();
  const duration = Math.floor((sessionEnd.getTime() - sessionStart.getTime()) / 1000 / 60);

  return (
    <div className="min-h-screen bg-background pb-8">
      {showConfetti && validation.isComplete && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
          <div className="text-9xl animate-bounce">🎉</div>
        </div>
      )}

      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="p-4 text-center">
          {validation.isLoading ? (
            <>
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <h1 className="text-2xl font-bold text-foreground">Validerar...</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Kontrollerar att alla övningar är genomförda
              </p>
            </>
          ) : validation.isComplete ? (
            <>
              <Trophy className="w-12 h-12 text-primary mx-auto mb-2" />
              <h1 className="text-2xl font-bold text-foreground">Bra jobbat!</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Du har genomfört ditt träningspass
              </p>
            </>
          ) : (
            <>
              <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-2" />
              <h1 className="text-2xl font-bold text-foreground">Passet är inte klart</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Det finns övningar som inte är genomförda
              </p>
            </>
          )}
        </div>
      </div>

      <div className="px-4 pt-6 space-y-4">
        <Card data-testid="card-session-stats">
          <CardHeader>
            <CardTitle className="text-lg">Sammanfattning</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{duration}</p>
                  <p className="text-xs text-muted-foreground">minuter</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Dumbbell className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{totalExercises}</p>
                  <p className="text-xs text-muted-foreground">övningar</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{totalSets}</p>
                  <p className="text-xs text-muted-foreground">set</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{totalWeight.toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground">kg total</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {!validation.isComplete && !validation.isLoading && (
          <Card data-testid="card-missing-exercises" className="border-destructive">
            <CardHeader>
              <CardTitle className="text-base text-destructive flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                Saknade övningar
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-3">
                Följande övningar är inte fullständigt genomförda:
              </p>
              <div className="space-y-2">
                {validation.missingExercises.map((ex, idx) => (
                  <div 
                    key={idx} 
                    className="flex justify-between items-center p-3 rounded-lg bg-destructive/10"
                    data-testid={`missing-exercise-${idx}`}
                  >
                    <span className="text-sm font-medium">{ex.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {ex.completedSets}/{ex.plannedSets} set klara
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {validation.isComplete && (
          <>
            <Card data-testid="card-session-notes">
              <CardHeader>
                <CardTitle className="text-base">Anteckningar (valfritt)</CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="Hur kändes passet? Något att komma ihåg till nästa gång?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  data-testid="textarea-notes"
                />
              </CardContent>
            </Card>

            <PromoCard placement="workout_complete" />
          </>
        )}

        <Button
          className="w-full"
          size="lg"
          onClick={() => {
            if (validation.isComplete) {
              completeSessionMutation.mutate();
            } else if (!validation.isLoading) {
              setLocation(`/session/active?sessionId=${sessionId}`);
            }
          }}
          disabled={validation.isLoading || (validation.isComplete && completeSessionMutation.isPending)}
          data-testid="button-finish-session"
          variant={validation.isComplete ? "default" : "outline"}
        >
          {validation.isLoading 
            ? "Validerar..."
            : validation.isComplete 
              ? (completeSessionMutation.isPending ? "Sparar..." : "Slutför träningspass")
              : "Fortsätt träna"}
        </Button>
      </div>
    </div>
  );
}
