import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Bell, QrCode, Sparkles, Calendar, Clock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import MovergyGauge from "@/components/MovergyGauge";
import NotificationBanner from "@/components/NotificationBanner";
import ProgramCard from "@/components/ProgramCard";
import BottomNav from "@/components/BottomNav";
import { PromoCard } from "@/components/PromoCard";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { UserProfile, WorkoutSession } from "@shared/schema";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("home");
  const [showNotification, setShowNotification] = useState(true);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleTabChange = (tab: string) => {
    if (tab === "profile") {
      setLocation("/profile");
    } else {
      setActiveTab(tab);
    }
  };

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  const { data: sessions } = useQuery<WorkoutSession[]>({
    queryKey: ["/api/sessions"],
    enabled: !!profile,
  });

  const generateWorkoutMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/workouts/generate");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      toast({
        title: "Program genererat!",
        description: "Ditt personliga träningsprogram är klart.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ett fel uppstod",
        description: error.message || "Kunde inte generera program. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const startWorkoutMutation = useMutation({
    mutationFn: async () => {
      const migrateResult = await apiRequest("POST", "/api/program/migrate");
      const nextTemplate: any = await apiRequest("GET", "/api/program/next");
      return { migrateResult, nextTemplate };
    },
    onSuccess: (data: any) => {
      if (data.nextTemplate?.template?.id) {
        setLocation(`/warmup?templateId=${data.nextTemplate.template.id}`);
      } else {
        toast({
          title: "Inget träningspass tillgängligt",
          description: "Generera ett träningsprogram först.",
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Ett fel uppstod",
        description: error.message || "Kunde inte starta träningspass.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (!isLoading && profile && !profile.onboardingCompleted) {
      setLocation("/onboarding");
    }
  }, [profile, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!profile?.onboardingCompleted) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
        <div className="flex items-center justify-between p-4">
          <Button 
            size="icon" 
            variant="ghost" 
            className="rounded-full" 
            data-testid="button-menu"
            onClick={() => {
              window.location.href = "/api/auth/logout";
            }}
          >
            <div className="w-5 h-5 flex flex-col justify-center gap-1">
              <div className="w-full h-0.5 bg-foreground rounded" />
              <div className="w-full h-0.5 bg-foreground rounded" />
            </div>
          </Button>
          
          <div className="flex items-center gap-2">
            <Button 
              size="icon" 
              variant="ghost" 
              className="rounded-full relative" 
              data-testid="button-notifications"
              onClick={() => setShowNotification(!showNotification)}
            >
              <Bell className="w-5 h-5" />
              {showNotification && (
                <div className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full" />
              )}
            </Button>
            <Button 
              size="icon" 
              variant="ghost" 
              className="rounded-full" 
              data-testid="button-scan"
              onClick={() => toast({ title: "QR Scanner", description: "QR scanning kommer snart!" })}
            >
              <QrCode className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      {activeTab === "home" && (
        <>
          <div className="px-4 pt-4">
            <MovergyGauge value={170} maxValue={500} />
          </div>

          {showNotification && (
            <div className="px-4 mt-6">
              <NotificationBanner
                message="Träningsdag! Mät effekten av din aktivitet genom att ansluta din pulsmätare."
                icon="💪"
                onDismiss={() => setShowNotification(false)}
              />
            </div>
          )}

          <div className="px-4 mt-6">
            <PromoCard placement="dashboard-hero" />
          </div>

          <div className="px-4 mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-foreground">Snabbstart</h2>
            </div>
            <Card className="hover-elevate" data-testid="card-quick-start">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground mb-4">
                  Fortsätt där du slutade eller starta ett nytt pass
                </p>
                <Button 
                  className="w-full" 
                  onClick={() => {
                    if (profile?.hasAiProgram) {
                      startWorkoutMutation.mutate();
                    } else {
                      setActiveTab("programs");
                    }
                  }}
                  disabled={startWorkoutMutation.isPending}
                  data-testid="button-start-workout"
                >
                  {startWorkoutMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                      Förbereder...
                    </>
                  ) : (
                    "Starta pass!"
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {activeTab === "programs" && (
        <div className="px-4 pt-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">Dina träningsprogram</h2>
          </div>
          
          {profile?.hasAiProgram && profile.aiProgramData ? (
            <div className="space-y-6">
              <div className="mb-4">
                <h3 className="text-base font-semibold text-foreground mb-1">
                  {(profile.aiProgramData as any).programName}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {(profile.aiProgramData as any).duration}
                </p>
              </div>

              {((profile.aiProgramData as any).phases || []).map((phase: any, phaseIdx: number) => (
                <div key={phaseIdx} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="h-px flex-1 bg-border" />
                    <h4 className="text-sm font-medium text-muted-foreground px-2">
                      {phase.phaseName}
                    </h4>
                    <div className="h-px flex-1 bg-border" />
                  </div>

                  {(phase.sessions || []).map((session: any, sessionIdx: number) => (
                    <Card 
                      key={sessionIdx} 
                      className="hover-elevate cursor-pointer"
                      data-testid={`card-session-${phaseIdx}-${sessionIdx}`}
                      onClick={() => {
                        setLocation(`/session/start?phase=${phaseIdx}&session=${sessionIdx}`);
                      }}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <CardTitle className="text-base mb-1">
                              {session.sessionName}
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {session.exercises?.length || 0} övningar • {profile.sessionDuration} min
                            </CardDescription>
                          </div>
                          <div className="px-2 py-1 rounded bg-primary/10 text-primary text-xs font-medium">
                            {session.sessionType}
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <Card data-testid="card-no-program">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  Generera ditt träningsprogram
                </CardTitle>
                <CardDescription>
                  Låt AI skapa ett personligt program baserat på dina mål, tillgänglig utrustning och schema.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  data-testid="button-generate-program"
                  className="w-full"
                  onClick={() => generateWorkoutMutation.mutate()}
                  disabled={generateWorkoutMutation.isPending}
                >
                  {generateWorkoutMutation.isPending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                      Genererar program...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Generera träningsprogram
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === "stats" && (
        <div className="px-4 pt-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-foreground">Träningshistorik</h2>
          </div>
          
          {sessions && sessions.length > 0 ? (
            <div className="space-y-3">
              {sessions
                .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
                .map((session) => {
                  const sessionDate = new Date(session.startedAt);
                  const formattedDate = sessionDate.toLocaleDateString('sv-SE', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });
                  const formattedTime = sessionDate.toLocaleTimeString('sv-SE', {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <Card
                      key={session.id}
                      className="hover-elevate"
                      data-testid={`card-session-${session.id}`}
                    >
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-foreground mb-1">
                              {session.sessionName}
                            </h3>
                            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                <span>{formattedDate}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                <span>{formattedTime}</span>
                              </div>
                            </div>
                            {session.notes && (
                              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                                {session.notes}
                              </p>
                            )}
                          </div>
                          <div className="ml-3">
                            {session.completedAt ? (
                              <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Klar</span>
                              </div>
                            ) : (
                              <div className="px-2 py-1 rounded-full bg-muted text-muted-foreground text-xs font-medium">
                                Pågående
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
            </div>
          ) : (
            <Card data-testid="card-stats-placeholder">
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground text-center py-8">
                  Din träningshistorik kommer att visas här när du har genomfört dina första pass
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  );
}
