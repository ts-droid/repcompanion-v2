import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ChevronLeft, Clock, Dumbbell, Target, TrendingUp, Plus, PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import RestTimer from "@/components/RestTimer";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { calculateWeight } from "@shared/weight-calculator";
import { normalizeTestId, extractYouTubeVideoId } from "@/lib/utils";
import type { UserProfile, ProgramTemplateExercise } from "@shared/schema";

interface SetProgress {
  weight: string;
  reps: string;
}

type WorkoutPhase = "exercise" | "rest";
type RestType = "set" | "exercise";

function parseReps(reps: number | string | null | undefined): string {
  if (reps === null || reps === undefined) return "";
  if (typeof reps === "number") return reps.toString();
  
  const repsStr = reps.toString();
  if (repsStr.includes("-")) {
    const lower = parseInt(repsStr.split("-")[0]);
    return isNaN(lower) ? "" : lower.toString();
  }
  
  const parsed = parseInt(repsStr);
  return isNaN(parsed) ? "" : parsed.toString();
}

function getOneRMForExercise(exerciseName: string, profile: UserProfile | undefined): number | null {
  if (!profile) return null;
  
  // Normalize exercise name: lowercase, remove punctuation, remove parentheses
  // Handles: "Barbell Bench Press (Medium Grip)" → "barbell bench press"
  //          "Lat Pulldown - Wide Grip" → "lat pulldown wide grip"
  //          "Squat, Back" → "squat back"
  const normalizedName = exerciseName
    .toLowerCase()
    .trim()
    .replace(/\([^)]*\)/g, '')  // Remove parentheses and content
    .replace(/[-,;:]/g, ' ')     // Replace punctuation with space
    .replace(/\s+/g, ' ')        // Normalize whitespace
    .trim();
  
  // Exact mapping of exercise names to 1RM fields
  // This prevents false matches (e.g., "bench dips" shouldn't match bench press)
  const exerciseMap: Record<string, keyof Pick<UserProfile, 'oneRmBench' | 'oneRmOhp' | 'oneRmDeadlift' | 'oneRmSquat' | 'oneRmLatpull'>> = {
    // Bench press variations (Swedish)
    'bänkpress': 'oneRmBench',
    'bänkpress med skivstång': 'oneRmBench',
    'platt bänkpress': 'oneRmBench',
    'lutande bänkpress': 'oneRmBench',
    'sned bänkpress': 'oneRmBench',
    // Bench press variations (English)
    'bench press': 'oneRmBench',
    'barbell bench press': 'oneRmBench',
    'flat bench press': 'oneRmBench',
    'incline bench press': 'oneRmBench',
    'decline bench press': 'oneRmBench',
    'bb bench press': 'oneRmBench',
    'bench press close grip': 'oneRmBench',
    'bench press wide grip': 'oneRmBench',
    'dumbbell bench press': 'oneRmBench',
    'db bench press': 'oneRmBench',
    'machine bench press': 'oneRmBench',
    'resistance band bench press': 'oneRmBench',
    'chest press': 'oneRmBench',
    'machine chest press': 'oneRmBench',
    
    // Overhead press variations (Swedish)
    'axelpress': 'oneRmOhp',
    'stående axelpress': 'oneRmOhp',
    'axelpress med skivstång': 'oneRmOhp',
    'militärpress': 'oneRmOhp',
    // Overhead press variations (English)
    'overhead press': 'oneRmOhp',
    'shoulder press': 'oneRmOhp',
    'military press': 'oneRmOhp',
    'standing overhead press': 'oneRmOhp',
    'barbell overhead press': 'oneRmOhp',
    'ohp': 'oneRmOhp',
    'dumbbell shoulder press': 'oneRmOhp',
    'db shoulder press': 'oneRmOhp',
    'machine shoulder press': 'oneRmOhp',
    'resistance band shoulder press': 'oneRmOhp',
    'seated shoulder press': 'oneRmOhp',
    'seated overhead press': 'oneRmOhp',
    
    // Deadlift variations (Swedish)
    'marklyft': 'oneRmDeadlift',
    'marklyft med skivstång': 'oneRmDeadlift',
    'konventionell marklyft': 'oneRmDeadlift',
    'rumänsk marklyft': 'oneRmDeadlift',
    'sumo marklyft': 'oneRmDeadlift',
    // Deadlift variations (English)
    'deadlift': 'oneRmDeadlift',
    'barbell deadlift': 'oneRmDeadlift',
    'conventional deadlift': 'oneRmDeadlift',
    'romanian deadlift': 'oneRmDeadlift',
    'sumo deadlift': 'oneRmDeadlift',
    'deficit deadlift': 'oneRmDeadlift',
    
    // Squat variations (Swedish)
    'knäböj': 'oneRmSquat',
    'knäböj med skivstång': 'oneRmSquat',
    'höga knäböj': 'oneRmSquat',
    'låga knäböj': 'oneRmSquat',
    'front knäböj': 'oneRmSquat',
    'främre knäböj': 'oneRmSquat',
    // Squat variations (English)
    'squat': 'oneRmSquat',
    'barbell squat': 'oneRmSquat',
    'back squat': 'oneRmSquat',
    'high bar squat': 'oneRmSquat',
    'low bar squat': 'oneRmSquat',
    'front squat': 'oneRmSquat',
    'pause squat': 'oneRmSquat',
    'goblet squat': 'oneRmSquat',
    'dumbbell squat': 'oneRmSquat',
    'resistance band squat': 'oneRmSquat',
    'machine squat': 'oneRmSquat',
    'hack squat': 'oneRmSquat',
    'leg press': 'oneRmSquat',
    
    // Lat pulldown variations (Swedish)
    'latsdrag': 'oneRmLatpull',
    'latsdrag bred': 'oneRmLatpull',
    'latsdrag smal': 'oneRmLatpull',
    'latsdrag bred grepp': 'oneRmLatpull',
    'latsdrag smalt grepp': 'oneRmLatpull',
    'maskin latsdrag': 'oneRmLatpull',
    'kabel latsdrag': 'oneRmLatpull',
    // Lat pulldown variations (English)
    'lat pulldown': 'oneRmLatpull',
    'wide grip lat pulldown': 'oneRmLatpull',
    'close grip lat pulldown': 'oneRmLatpull',
    'lat pull down': 'oneRmLatpull',
    'lat pulldown wide grip': 'oneRmLatpull',
    'lat pulldown close grip': 'oneRmLatpull',
    'lat pulldown wide': 'oneRmLatpull',
    'lat pulldown narrow': 'oneRmLatpull',
    'cable lat pulldown': 'oneRmLatpull',
    'machine lat pulldown': 'oneRmLatpull',
    'lat pulldown machine': 'oneRmLatpull',
    'resistance band lat pulldown': 'oneRmLatpull',
    'banded lat pulldown': 'oneRmLatpull',
    'assisted pull up': 'oneRmLatpull',
    'pull down': 'oneRmLatpull',
    'cable pull down': 'oneRmLatpull',
  };
  
  // Try exact match first
  let oneRmField = exerciseMap[normalizedName];
  
  // Fallback: check if normalized name starts with a known compound lift
  // This handles cases like "bench press medium grip" → "bench press"
  if (!oneRmField) {
    if (normalizedName.startsWith('bänkpress') || normalizedName.startsWith('bench press') || normalizedName.startsWith('barbell bench')) {
      oneRmField = 'oneRmBench';
    } else if (normalizedName.startsWith('axelpress') || normalizedName.startsWith('overhead press') || normalizedName.startsWith('shoulder press') || normalizedName.startsWith('military press')) {
      oneRmField = 'oneRmOhp';
    } else if (normalizedName.startsWith('marklyft') || normalizedName.startsWith('deadlift') || normalizedName.startsWith('barbell deadlift')) {
      oneRmField = 'oneRmDeadlift';
    } else if (normalizedName.startsWith('knäböj') || (normalizedName.startsWith('squat') && !normalizedName.includes('dip'))) {
      oneRmField = 'oneRmSquat';
    } else if (normalizedName.startsWith('latsdrag') || normalizedName.startsWith('lat pull')) {
      oneRmField = 'oneRmLatpull';
    }
  }
  
  return oneRmField ? (profile[oneRmField] || null) : null;
}

export default function ActiveSession() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const searchParams = new URLSearchParams(window.location.search);
  const templateId = searchParams.get("templateId");
  const warmupDone = searchParams.get("warmupDone") === "true";
  const urlSessionId = searchParams.get("sessionId");
  
  const [sessionId, setSessionId] = useState<string | null>(urlSessionId);
  const [exercises, setExercises] = useState<ProgramTemplateExercise[]>([]);
  const [currentExerciseIdx, setCurrentExerciseIdx] = useState(0);
  const [currentSetIdx, setCurrentSetIdx] = useState(0);
  const [currentPhase, setCurrentPhase] = useState<WorkoutPhase>("exercise");
  const [restType, setRestType] = useState<RestType>("set");
  const [setProgress, setSetProgress] = useState<SetProgress>({ weight: "", reps: "" });
  const [showAddSetDialog, setShowAddSetDialog] = useState(false);
  const [placeholderLogIds, setPlaceholderLogIds] = useState<Record<string, string>>({});

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  const { data: template } = useQuery<any>({
    queryKey: [`/api/program/${templateId}`],
    enabled: !!templateId,
  });

  const { data: session } = useQuery<any>({
    queryKey: [`/api/sessions/${sessionId}`],
    enabled: !!sessionId,
  });

  const { data: sessionLogs } = useQuery<any[]>({
    queryKey: [`/api/sessions/${sessionId}/exercises`],
    enabled: !!sessionId,
  });

  const createSessionMutation = useMutation({
    mutationFn: async (sessionData: any) => {
      return apiRequest("POST", "/api/sessions", sessionData);
    },
    onSuccess: async (response) => {
      const data = await response.json();
      setSessionId(data.id);
      
      // Uppdatera URL med sessionId för reload-support
      const currentParams = new URLSearchParams(window.location.search);
      currentParams.set("sessionId", data.id);
      window.history.replaceState({}, "", `${window.location.pathname}?${currentParams.toString()}`);
    },
  });

  const createExerciseLogMutation = useMutation({
    mutationFn: async (exerciseData: any) => {
      return apiRequest("POST", "/api/exercises", exerciseData);
    },
    onSuccess: () => {
      // Invalidera sessionLogs för att uppdatera progress
      queryClient.invalidateQueries({ queryKey: [`/api/sessions/${sessionId}/exercises`] });
    },
  });

  const updateExerciseLogMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return apiRequest("PATCH", `/api/exercises/${id}`, data);
    },
    onSuccess: () => {
      // Invalidera sessionLogs för att uppdatera progress
      queryClient.invalidateQueries({ queryKey: [`/api/sessions/${sessionId}/exercises`] });
    },
  });

  useEffect(() => {
    if (!templateId) {
      toast({
        title: "Ingen template vald",
        description: "Kunde inte hitta träningspass",
        variant: "destructive",
      });
      setLocation("/");
      return;
    }

    if (!warmupDone) {
      setLocation(`/warmup?templateId=${templateId}`);
      return;
    }
  }, [templateId, warmupDone]);

  useEffect(() => {
    if (template?.exercises && sessionLogs && sessionId) {
      // Återställ exercises baserat på exercise logs från databasen
      const exercisesWithAdjustedSets = template.exercises.map((exercise: ProgramTemplateExercise, idx: number) => {
        // Hitta alla logs för denna övning
        const logsForExercise = sessionLogs.filter(
          (log: any) => log.exerciseTitle === exercise.exerciseName
        );
        
        if (logsForExercise.length > 0) {
          // Räkna max setNumber som faktiskt targetSets
          const maxSetNumber = Math.max(...logsForExercise.map((log: any) => log.setNumber));
          return {
            ...exercise,
            targetSets: Math.max(exercise.targetSets, maxSetNumber),
          };
        }
        
        return exercise;
      });
      
      setExercises(exercisesWithAdjustedSets);
      
      // Återställ placeholderLogIds för incomplete logs
      const placeholders: Record<string, string> = {};
      sessionLogs.forEach((log: any) => {
        if (!log.completed) {
          const exerciseIdx = exercisesWithAdjustedSets.findIndex(
            (ex: ProgramTemplateExercise) => ex.exerciseName === log.exerciseTitle
          );
          if (exerciseIdx >= 0) {
            const key = `${exerciseIdx}-${log.setNumber}`;
            placeholders[key] = log.id;
          }
        }
      });
      setPlaceholderLogIds(placeholders);
      
      // Återställ progress (currentExerciseIdx och currentSetIdx) från completed logs
      // Hitta sista completed log för att fortsätta därifrån
      const completedLogs = sessionLogs.filter((log: any) => log.completed);
      if (completedLogs.length > 0) {
        // Sortera efter createdAt för att hitta senaste
        const sortedLogs = [...completedLogs].sort((a: any, b: any) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        const lastLog = sortedLogs[0];
        
        // Hitta övning baserat på exerciseTitle
        const exerciseIdx = exercisesWithAdjustedSets.findIndex(
          (ex: ProgramTemplateExercise) => ex.exerciseName === lastLog.exerciseTitle
        );
        
        if (exerciseIdx >= 0) {
          const exercise = exercisesWithAdjustedSets[exerciseIdx];
          // Kolla om vi är klara med denna övning
          if (lastLog.setNumber >= exercise.targetSets) {
            // Gå till nästa övning
            setCurrentExerciseIdx(Math.min(exerciseIdx + 1, exercisesWithAdjustedSets.length - 1));
            setCurrentSetIdx(0);
          } else {
            // Fortsätt på nästa set i samma övning
            setCurrentExerciseIdx(exerciseIdx);
            setCurrentSetIdx(lastLog.setNumber);
          }
        }
      }
    } else if (template?.exercises && !sessionLogs) {
      setExercises(template.exercises);
      
      if (!sessionId) {
        createSessionMutation.mutate({
          templateId: templateId,
          sessionName: template.templateName || "Träningspass",
          sessionType: "strength",
          startedAt: new Date().toISOString(),
        });
      }
    }
  }, [template, sessionLogs, sessionId]);

  useEffect(() => {
    const currentExercise = exercises[currentExerciseIdx];
    if (currentExercise) {
      const weight = currentExercise.targetWeight !== null && currentExercise.targetWeight !== undefined 
        ? currentExercise.targetWeight.toString() 
        : "";
      const reps = parseReps(currentExercise.targetReps);
      setSetProgress({ weight, reps });
    }
  }, [currentExerciseIdx, exercises]);

  const handleCompleteSet = async () => {
    if (!sessionId) {
      toast({
        title: "Session saknas",
        description: "Kunde inte hitta träningssessionen",
        variant: "destructive",
      });
      return;
    }

    const currentExercise = exercises[currentExerciseIdx];
    const weight = parseFloat(setProgress.weight) || 0;
    const reps = parseInt(setProgress.reps) || 0;

    if (reps === 0) {
      toast({
        title: "Fyll i reps",
        description: "Du måste fylla i antal repetitioner",
        variant: "destructive",
      });
      return;
    }

    try {
      const setNumber = currentSetIdx + 1;
      const placeholderKey = `${currentExerciseIdx}-${setNumber}`;
      const placeholderLogId = placeholderLogIds[placeholderKey];

      if (placeholderLogId) {
        // Uppdatera befintligt placeholder log
        await updateExerciseLogMutation.mutateAsync({
          id: placeholderLogId,
          data: {
            reps,
            weight,
            completed: true,
          },
        });
        
        // Ta bort placeholder ID från state
        setPlaceholderLogIds(prev => {
          const updated = { ...prev };
          delete updated[placeholderKey];
          return updated;
        });
      } else {
        // Skapa nytt log som vanligt
        await createExerciseLogMutation.mutateAsync({
          workoutSessionId: sessionId,
          exerciseKey: `${currentExercise.exerciseName.toLowerCase().replace(/\s+/g, '-')}-${currentSetIdx}`,
          exerciseTitle: currentExercise.exerciseName,
          setNumber,
          reps,
          weight,
          completed: true,
        });
      }

      const isLastSet = currentSetIdx >= (currentExercise.targetSets - 1);
      const isLastExercise = currentExerciseIdx >= exercises.length - 1;

      if (isLastSet && isLastExercise) {
        setLocation(`/session/complete?id=${sessionId}`);
      } else if (isLastSet) {
        // Sista setet i övning - 120 sek paus innan nästa övning
        setRestType("exercise");
        setCurrentPhase("rest");
      } else {
        // Vanligt set - 90 sek paus mellan sets
        setCurrentSetIdx(currentSetIdx + 1);
        setRestType("set");
        setCurrentPhase("rest");
      }
    } catch (error) {
      toast({
        title: "Fel vid sparning",
        description: "Kunde inte spara set. Försök igen.",
        variant: "destructive",
      });
    }
  };

  const handleRestComplete = () => {
    if (restType === "exercise") {
      // Efter övningspaus - gå till nästa övning
      const nextExerciseIdx = currentExerciseIdx + 1;
      
      // Kolla om nästa övning finns
      if (nextExerciseIdx >= exercises.length) {
        // Inga fler övningar - gå till session complete
        setLocation(`/session/complete?id=${sessionId}`);
        return;
      }
      
      setCurrentExerciseIdx(nextExerciseIdx);
      setCurrentSetIdx(0);
      setSetProgress({ weight: "", reps: "" });
    }
    setCurrentPhase("exercise");
  };

  const handleSkipRest = () => {
    if (restType === "exercise") {
      // Hoppa över övningspaus - gå till nästa övning
      const nextExerciseIdx = currentExerciseIdx + 1;
      
      // Kolla om nästa övning finns
      if (nextExerciseIdx >= exercises.length) {
        // Inga fler övningar - gå till session complete
        setLocation(`/session/complete?id=${sessionId}`);
        return;
      }
      
      setCurrentExerciseIdx(nextExerciseIdx);
      setCurrentSetIdx(0);
      setSetProgress({ weight: "", reps: "" });
    }
    setCurrentPhase("exercise");
  };

  const handleAddExtraSet = async () => {
    if (!sessionId) {
      toast({
        title: "Session saknas",
        description: "Kunde inte hitta träningssessionen",
        variant: "destructive",
      });
      return;
    }

    const currentExercise = exercises[currentExerciseIdx];
    const newSetNumber = currentExercise.targetSets + 1;
    
    try {
      // Skapa placeholder log för det extra settet
      const response = await createExerciseLogMutation.mutateAsync({
        workoutSessionId: sessionId,
        exerciseKey: `${currentExercise.exerciseName.toLowerCase().replace(/\s+/g, '-')}-${newSetNumber}`,
        exerciseTitle: currentExercise.exerciseName,
        setNumber: newSetNumber,
        reps: 0,
        weight: 0,
        completed: false,
      });

      const logData = await response.json();
      
      // Spara placeholder log ID för senare uppdatering
      const placeholderKey = `${currentExerciseIdx}-${newSetNumber}`;
      setPlaceholderLogIds(prev => ({
        ...prev,
        [placeholderKey]: logData.id,
      }));

      // Öka antalet sets för denna övning lokalt
      const updatedExercises = [...exercises];
      updatedExercises[currentExerciseIdx] = {
        ...currentExercise,
        targetSets: newSetNumber,
      };
      setExercises(updatedExercises);

      toast({
        title: "Extra set tillagt",
        description: `Du har nu ${newSetNumber} sets för ${currentExercise.exerciseName}`,
      });

      setShowAddSetDialog(false);
    } catch (error) {
      toast({
        title: "Fel",
        description: "Kunde inte lägga till extra set. Försök igen.",
        variant: "destructive",
      });
    }
  };

  const currentExercise = exercises[currentExerciseIdx];
  const [videoDialogOpen, setVideoDialogOpen] = useState(false);
  
  const { data: exerciseVideo } = useQuery<{ youtubeUrl: string | null; videoType: string | null }>({
    queryKey: ["/api/exercises/video", currentExercise?.exerciseName],
    queryFn: async ({ queryKey }) => {
      const [, exerciseName] = queryKey;
      if (!exerciseName) return { youtubeUrl: null, videoType: null };
      const response = await apiRequest("GET", `/api/exercises/video?name=${encodeURIComponent(exerciseName as string)}`);
      if (!response.ok) {
        console.error("Failed to fetch exercise video:", response.status);
        return { youtubeUrl: null, videoType: null };
      }
      return await response.json();
    },
    enabled: !!currentExercise?.exerciseName,
  });
  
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

  // Beräkna elapsed time från session.startedAt
  const sessionStartTime = session?.startedAt ? new Date(session.startedAt).getTime() : Date.now();
  const elapsedMinutes = Math.floor((Date.now() - sessionStartTime) / 1000 / 60);

  // Räkna completedSets från faktiska completed logs
  const completedLogsCount = sessionLogs?.filter((log: any) => log.completed).length || 0;
  const totalSets = exercises.reduce((sum, ex) => sum + ex.targetSets, 0);
  const completedSets = completedLogsCount;
  const progressPercentage = (completedSets / totalSets) * 100;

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
            <span data-testid="text-elapsed-time">{elapsedMinutes} min</span>
          </div>
        </div>

        <div className="px-4 pb-4">
          <Progress value={progressPercentage} className="h-2" data-testid="progress-session" />
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Set {completedSets + 1} av {totalSets} totalt
          </p>
        </div>
      </div>

      {currentPhase === "rest" ? (
        <div className="px-4 pt-6">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold">Bra jobbat!</h2>
            <p className="text-muted-foreground mt-1">
              {restType === "exercise" ? "Vila innan nästa övning" : "Vila innan nästa set"}
            </p>
          </div>
          <RestTimer 
            restTime={restType === "exercise" ? 120 : (profile?.restTime || 90)} 
            onComplete={handleRestComplete}
            onSkip={handleSkipRest}
          />
        </div>
      ) : (
        <div className="px-4 pt-6">
          <Card className="mb-6" data-testid="card-current-exercise">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <CardTitle className="text-2xl">{currentExercise.exerciseName}</CardTitle>
                    {exerciseVideo?.youtubeUrl && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="shrink-0"
                        onClick={() => {
                          const isShort = exerciseVideo.videoType === 'shorts';
                          const videoId = extractYouTubeVideoId(exerciseVideo.youtubeUrl!);
                          if (isShort || !videoId) {
                            window.open(exerciseVideo.youtubeUrl!, '_blank');
                          } else {
                            setVideoDialogOpen(true);
                          }
                        }}
                        data-testid={`button-video-${normalizeTestId(currentExercise.exerciseName)}`}
                      >
                        <PlayCircle className="w-5 h-5 text-primary" />
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Dumbbell className="w-4 h-4" />
                    <span>
                      Övning {currentExerciseIdx + 1} av {exercises.length}
                    </span>
                  </div>
                </div>
                <Badge variant="outline" className="shrink-0">
                  Set {currentSetIdx + 1}/{currentExercise.targetSets}
                </Badge>
              </div>
            </CardHeader>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Target className="w-5 h-5" />
                Mål
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Repetitioner:</span>
                <span className="font-medium">{currentExercise.targetReps || "8-12"}</span>
              </div>
              
              {(() => {
                const oneRM = getOneRMForExercise(currentExercise.exerciseName, profile);
                const targetRepsNum = typeof currentExercise.targetReps === 'string' 
                  ? parseInt(parseReps(currentExercise.targetReps))
                  : (currentExercise.targetReps || 8);
                
                if (oneRM && oneRM > 0 && targetRepsNum > 0) {
                  // Calculate weight suggestions based on 1RM
                  const suggestedWeight = calculateWeight(oneRM, targetRepsNum, 2);
                  
                  return (
                    <div className="space-y-2 pt-2 border-t border-border">
                      <div className="flex items-center gap-2 text-sm text-primary">
                        <TrendingUp className="w-4 h-4" />
                        <span className="font-medium">Baserat på ditt 1RM ({oneRM}kg)</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Rekommenderad vikt:</span>
                        <span className="font-bold text-primary" data-testid="text-1rm-suggestion">
                          {suggestedWeight} kg
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground italic">
                        Med ~2 reps kvar i reserv
                      </p>
                    </div>
                  );
                }
                
                // Fallback to AI suggestion if no 1RM
                if (currentExercise.targetWeight) {
                  return (
                    <div className="flex justify-between text-sm pt-2 border-t border-border">
                      <span className="text-muted-foreground">AI-förslag:</span>
                      <span className="font-medium">{currentExercise.targetWeight} kg</span>
                    </div>
                  );
                }
                
                return null;
              })()}
            </CardContent>
          </Card>

          <Card className="mb-6" data-testid="card-set-input">
            <CardHeader>
              <CardTitle className="text-lg">Logga set</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Vikt (kg)
                </label>
                <Input
                  type="number"
                  placeholder="0"
                  value={setProgress.weight}
                  onChange={(e) => setSetProgress({ ...setProgress, weight: e.target.value })}
                  data-testid="input-weight"
                  className="text-lg"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Repetitioner
                </label>
                <Input
                  type="number"
                  placeholder={currentExercise.targetReps || "0"}
                  value={setProgress.reps}
                  onChange={(e) => setSetProgress({ ...setProgress, reps: e.target.value })}
                  data-testid="input-reps"
                  className="text-lg"
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              className="flex-1"
              size="lg"
              onClick={handleCompleteSet}
              disabled={createExerciseLogMutation.isPending || !sessionId}
              data-testid="button-complete-set"
            >
              {createExerciseLogMutation.isPending ? "Sparar..." : "Set avklarat"}
            </Button>
            
            <Button
              size="lg"
              variant="default"
              className="bg-primary hover:bg-primary/90 shrink-0 w-14"
              onClick={() => setShowAddSetDialog(true)}
              disabled={createExerciseLogMutation.isPending || !sessionId}
              data-testid="button-add-extra-set"
            >
              <Plus className="w-6 h-6" />
            </Button>
          </div>

          <AlertDialog open={showAddSetDialog} onOpenChange={setShowAddSetDialog}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Lägg till extra set?</AlertDialogTitle>
                <AlertDialogDescription>
                  Vill du lägga till en till repetition av denna övning?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="button-cancel-extra-set">Nej</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={handleAddExtraSet}
                  data-testid="button-confirm-extra-set"
                >
                  Ja
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}

      {exerciseVideo?.youtubeUrl && exerciseVideo.videoType !== 'shorts' && (() => {
        const videoId = extractYouTubeVideoId(exerciseVideo.youtubeUrl!);
        return videoId ? (
          <Dialog open={videoDialogOpen} onOpenChange={setVideoDialogOpen}>
            <DialogContent className="max-w-3xl">
              <DialogHeader>
                <DialogTitle>{currentExercise?.exerciseName}</DialogTitle>
              </DialogHeader>
              <div className="aspect-video w-full">
                <iframe
                  width="100%"
                  height="100%"
                  src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1`}
                  title={currentExercise?.exerciseName}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="rounded-md"
                />
              </div>
            </DialogContent>
          </Dialog>
        ) : null;
      })()}
    </div>
  );
}
