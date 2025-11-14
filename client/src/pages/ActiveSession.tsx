import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ChevronLeft, Clock, CheckCircle2, Circle, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { detectMissingEquipment } from "@/lib/equipmentCompatibility";
import type { UserProfile, UserEquipment } from "@shared/schema";

interface ExerciseSet {
  weight: string;
  reps: string;
  completed: boolean;
}

interface Exercise {
  name: string;
  sets: number;
  reps: string;
  equipment: string[];
  muscleGroups: string[];
  notes?: string;
  loggedSets: ExerciseSet[];
}

export default function ActiveSession() {
  const [, params] = useRoute("/session/start");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [sessionStartTime] = useState(Date.now());
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showEquipmentWarning, setShowEquipmentWarning] = useState(false);
  const [missingEquipment, setMissingEquipment] = useState<string[]>([]);

  const searchParams = new URLSearchParams(window.location.search);
  const phaseIdx = parseInt(searchParams.get("phase") || "0");
  const sessionIdx = parseInt(searchParams.get("session") || "0");

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  const { data: userEquipment } = useQuery<UserEquipment[]>({
    queryKey: ["/api/equipment"],
  });

  const createSessionMutation = useMutation({
    mutationFn: async (sessionData: any) => {
      return apiRequest("POST", "/api/sessions", sessionData);
    },
    onSuccess: async (response) => {
      const data = await response.json();
      setSessionId(data.id);
    },
  });

  const createExerciseLogMutation = useMutation({
    mutationFn: async (exerciseData: any) => {
      return apiRequest("POST", "/api/exercises", exerciseData);
    },
  });

  useEffect(() => {
    if (!profile?.hasAiProgram || !profile.aiProgramData) {
      toast({
        title: "Inget program hittat",
        description: "Du måste först generera ett träningsprogram",
        variant: "destructive",
      });
      setLocation("/");
      return;
    }

    const programData = profile.aiProgramData as any;
    const phase = programData.phases?.[phaseIdx];
    const session = phase?.sessions?.[sessionIdx];

    if (!session) {
      toast({
        title: "Session hittades inte",
        description: "Kunde inte hitta den valda träningssessionen",
        variant: "destructive",
      });
      setLocation("/");
      return;
    }

    const sessionExercises: Exercise[] = (session.exercises || []).map((ex: any) => ({
      name: ex.name,
      sets: ex.sets,
      reps: ex.reps,
      equipment: ex.equipment || [],
      muscleGroups: ex.muscleGroups || [],
      notes: ex.notes,
      loggedSets: Array(ex.sets).fill(null).map(() => ({
        weight: "",
        reps: "",
        completed: false,
      })),
    }));

    setExercises(sessionExercises);

    if (userEquipment && profile.aiProgramData) {
      const missingExercises = detectMissingEquipment(profile.aiProgramData, userEquipment);
      const missing: string[] = [];

      missingExercises.forEach((exercise) => {
        exercise.requiredEquipment.forEach((eq: string) => {
          if (!missing.includes(eq)) {
            missing.push(eq);
          }
        });
      });

      if (missing.length > 0) {
        setMissingEquipment(missing);
        setShowEquipmentWarning(true);
      } else {
        startSession(session.sessionName);
      }
    }
  }, [profile, userEquipment]);

  const startSession = (sessionName: string) => {
    createSessionMutation.mutate({
      sessionName,
      sessionType: "strength",
      startedAt: new Date().toISOString(),
    });
  };

  const handleSetChange = (setIndex: number, field: "weight" | "reps", value: string) => {
    const newExercises = [...exercises];
    newExercises[currentExerciseIndex].loggedSets[setIndex][field] = value;
    setExercises(newExercises);
  };

  const toggleSetComplete = (setIndex: number) => {
    const newExercises = [...exercises];
    const currentSet = newExercises[currentExerciseIndex].loggedSets[setIndex];
    currentSet.completed = !currentSet.completed;
    setExercises(newExercises);
  };

  const handleNextExercise = async () => {
    if (!sessionId) {
      toast({
        title: "Session saknas",
        description: "Kunde inte hitta träningssessionen",
        variant: "destructive",
      });
      return;
    }

    const currentExercise = exercises[currentExerciseIndex];
    const completedSets = currentExercise.loggedSets.filter(s => s.completed);

    if (completedSets.length > 0) {
      try {
        for (let i = 0; i < completedSets.length; i++) {
          const set = completedSets[i];
          await createExerciseLogMutation.mutateAsync({
            workoutSessionId: sessionId,
            exerciseKey: `${currentExercise.name.toLowerCase().replace(/\s+/g, '-')}-${i}`,
            exerciseTitle: currentExercise.name,
            setNumber: i + 1,
            reps: parseInt(set.reps) || 0,
            weight: parseInt(set.weight) || 0,
            completed: true,
          });
        }
      } catch (error) {
        toast({
          title: "Fel vid sparning",
          description: "Kunde inte spara övningsdata. Försök igen.",
          variant: "destructive",
        });
        return;
      }
    }

    if (currentExerciseIndex < exercises.length - 1) {
      setCurrentExerciseIndex(currentExerciseIndex + 1);
    } else {
      setLocation(`/session/complete?id=${sessionId}`);
    }
  };

  const elapsedTime = Math.floor((Date.now() - sessionStartTime) / 1000 / 60);
  const currentExercise = exercises[currentExerciseIndex];
  const progress = ((currentExerciseIndex + 1) / exercises.length) * 100;

  if (!currentExercise) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Förbereder session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-8">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border">
        <div className="flex items-center justify-between p-4">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span data-testid="text-elapsed-time">{elapsedTime} min</span>
          </div>
        </div>

        <div className="px-4 pb-4">
          <Progress value={progress} className="h-2" data-testid="progress-session" />
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Övning {currentExerciseIndex + 1} av {exercises.length}
          </p>
        </div>
      </div>

      <div className="px-4 pt-6">
        <Card data-testid="card-current-exercise">
          <CardHeader>
            <CardTitle className="text-xl">{currentExercise.name}</CardTitle>
            <div className="flex flex-wrap gap-2 mt-2">
              {currentExercise.muscleGroups.map((muscle, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium"
                >
                  {muscle}
                </span>
              ))}
            </div>
            {currentExercise.notes && (
              <p className="text-sm text-muted-foreground mt-2">{currentExercise.notes}</p>
            )}
          </CardHeader>
        </Card>

        <div className="mt-6 space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Sets</h3>
          
          {currentExercise.loggedSets.map((set, idx) => (
            <Card
              key={idx}
              className={`transition-all ${set.completed ? "bg-primary/5 border-primary" : ""}`}
              data-testid={`card-set-${idx}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => toggleSetComplete(idx)}
                    data-testid={`button-toggle-set-${idx}`}
                  >
                    {set.completed ? (
                      <CheckCircle2 className="w-6 h-6 text-primary" />
                    ) : (
                      <Circle className="w-6 h-6 text-muted-foreground" />
                    )}
                  </Button>

                  <div className="flex-1 grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">
                        Vikt (kg)
                      </label>
                      <Input
                        type="number"
                        placeholder="0"
                        value={set.weight}
                        onChange={(e) => handleSetChange(idx, "weight", e.target.value)}
                        disabled={set.completed}
                        data-testid={`input-weight-${idx}`}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">
                        Reps
                      </label>
                      <Input
                        type="number"
                        placeholder={currentExercise.reps}
                        value={set.reps}
                        onChange={(e) => handleSetChange(idx, "reps", e.target.value)}
                        disabled={set.completed}
                        data-testid={`input-reps-${idx}`}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Button
          className="w-full mt-6"
          size="lg"
          onClick={handleNextExercise}
          disabled={createExerciseLogMutation.isPending}
          data-testid="button-next-exercise"
        >
          {currentExerciseIndex < exercises.length - 1 ? "Nästa övning" : "Avsluta pass"}
        </Button>
      </div>

      <AlertDialog open={showEquipmentWarning} onOpenChange={setShowEquipmentWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Saknad utrustning
            </AlertDialogTitle>
            <AlertDialogDescription>
              Följande utrustning saknas i ditt gym:
              <ul className="list-disc list-inside mt-2 space-y-1">
                {missingEquipment.map((eq, idx) => (
                  <li key={idx} className="text-foreground">{eq}</li>
                ))}
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setLocation("/")}>
              Avbryt
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowEquipmentWarning(false);
                setLocation(`/alternatives?phase=${phaseIdx}&session=${sessionIdx}`);
              }}
              data-testid="button-see-alternatives"
            >
              Se alternativ
            </AlertDialogAction>
            <AlertDialogAction
              onClick={() => {
                setShowEquipmentWarning(false);
                if (!sessionId) {
                  const sessionName = (profile?.aiProgramData as any)?.phases?.[phaseIdx]?.sessions?.[sessionIdx]?.sessionName || "Workout";
                  startSession(sessionName);
                }
              }}
              data-testid="button-continue-anyway"
            >
              Fortsätt ändå
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
