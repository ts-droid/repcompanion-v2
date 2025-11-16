import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ArrowLeft, Plus, MapPin, Check, Trash2, Dumbbell, AlertTriangle, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { EquipmentScanner } from "@/components/EquipmentScanner";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { equipmentOptions } from "@shared/equipment-mapping";
import { detectMissingEquipment, type MissingEquipmentExercise } from "@/lib/equipmentCompatibility";
import type { Gym, UserEquipment, UserProfile } from "@shared/schema";

export default function Gyms() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [newGymName, setNewGymName] = useState("");
  const [newGymLocation, setNewGymLocation] = useState("");
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);
  const [pendingGymId, setPendingGymId] = useState<string | null>(null);
  const [warningDialogOpen, setWarningDialogOpen] = useState(false);
  const [missingEquipmentExercises, setMissingEquipmentExercises] = useState<MissingEquipmentExercise[]>([]);
  const [pendingActivateGymId, setPendingActivateGymId] = useState<string | null>(null);
  
  const [editGymId, setEditGymId] = useState<string | null>(null);
  const [editGymName, setEditGymName] = useState("");
  const [editGymLocation, setEditGymLocation] = useState("");
  const [editEquipmentSelectorOpen, setEditEquipmentSelectorOpen] = useState(false);
  const [editSelectedEquipment, setEditSelectedEquipment] = useState<string[]>([]);

  const { data: gyms, isLoading } = useQuery<Gym[]>({
    queryKey: ["/api/gyms"],
  });

  const { data: equipment } = useQuery<UserEquipment[]>({
    queryKey: ["/api/equipment"],
  });

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  const createGymMutation = useMutation({
    mutationFn: async (data: { name: string; location?: string }) => {
      const res = await apiRequest("POST", "/api/gyms", data);
      return res.json() as Promise<Gym>;
    },
    onSuccess: (newGym: Gym) => {
      setPendingGymId(newGym.id);
      queryClient.invalidateQueries({ queryKey: ["/api/gyms"] });
      toast({
        title: "Gym skapat",
        description: "Nu kan du lägga till utrustning",
      });
    },
    onError: () => {
      toast({
        title: "Ett fel uppstod",
        description: "Kunde inte skapa gym",
        variant: "destructive",
      });
    },
  });

  const activateGymMutation = useMutation({
    mutationFn: async (gymId: string) => {
      return apiRequest("PATCH", `/api/gyms/${gymId}/activate`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gyms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/profile"] });
      setPendingActivateGymId(null);
      setWarningDialogOpen(false);
      toast({
        title: "Gym aktiverat",
        description: "Gymmet är nu aktivt",
      });
    },
    onError: () => {
      toast({
        title: "Ett fel uppstod",
        description: "Kunde inte aktivera gym",
        variant: "destructive",
      });
    },
  });

  const handleActivateGym = (gymId: string) => {
    if (!profile?.aiProgramData || !equipment) {
      activateGymMutation.mutate(gymId);
      return;
    }

    let hasEquipmentFields = false;
    const programData = profile.aiProgramData as any;
    if (programData && typeof programData === 'object' && Array.isArray(programData.phases)) {
      programData.phases.forEach((phase: any) => {
        if (phase && Array.isArray(phase.sessions)) {
          phase.sessions.forEach((session: any) => {
            if (session && Array.isArray(session.exercises)) {
              session.exercises.forEach((ex: any) => {
                if (ex.equipment && Array.isArray(ex.equipment)) {
                  hasEquipmentFields = true;
                }
              });
            }
          });
        }
      });
    }

    if (!hasEquipmentFields) {
      toast({
        title: "AI Program saknar utrustningsinformation",
        description: "Regenerera ditt träningsprogram för att aktivera utrustningskontroll",
        variant: "destructive",
      });
      activateGymMutation.mutate(gymId);
      return;
    }

    const gymEquipment = equipment.filter(e => e.gymId === gymId);
    const missing = detectMissingEquipment(profile.aiProgramData, gymEquipment);

    if (missing.length > 0) {
      setPendingActivateGymId(gymId);
      setMissingEquipmentExercises(missing);
      setWarningDialogOpen(true);
    } else {
      activateGymMutation.mutate(gymId);
    }
  };

  const handleConfirmActivate = () => {
    if (pendingActivateGymId) {
      activateGymMutation.mutate(pendingActivateGymId);
    }
  };

  const deleteGymMutation = useMutation({
    mutationFn: async (gymId: string) => {
      return apiRequest("DELETE", `/api/gyms/${gymId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gyms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/equipment"] });
      toast({
        title: "Gym raderat",
        description: "Gymmet och dess utrustning har raderats",
      });
    },
    onError: () => {
      toast({
        title: "Ett fel uppstod",
        description: "Kunde inte radera gym",
        variant: "destructive",
      });
    },
  });

  const addEquipmentMutation = useMutation({
    mutationFn: async (data: { gymId: string; equipmentName: string }) => {
      return apiRequest("POST", "/api/equipment", {
        gymId: data.gymId,
        equipmentType: "gym",
        equipmentName: data.equipmentName,
        available: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/equipment"] });
    },
  });

  const updateGymMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; location?: string }) => {
      return apiRequest("PATCH", `/api/gyms/${data.id}`, {
        name: data.name,
        location: data.location,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/gyms"] });
      setEditGymId(null);
      setEditGymName("");
      setEditGymLocation("");
      toast({
        title: "Gym uppdaterat",
        description: "Ändringar har sparats",
      });
    },
    onError: () => {
      toast({
        title: "Ett fel uppstod",
        description: "Kunde inte uppdatera gym",
        variant: "destructive",
      });
    },
  });

  const deleteEquipmentMutation = useMutation({
    mutationFn: async (equipmentId: string) => {
      return apiRequest("DELETE", `/api/equipment/${equipmentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/equipment"] });
      toast({
        title: "Utrustning borttagen",
      });
    },
    onError: () => {
      toast({
        title: "Ett fel uppstod",
        description: "Kunde inte ta bort utrustning",
        variant: "destructive",
      });
    },
  });

  const handleCreateGym = async () => {
    if (!newGymName.trim()) {
      toast({
        title: "Namn saknas",
        description: "Ange ett namn för gymmet",
        variant: "destructive",
      });
      return;
    }

    await createGymMutation.mutateAsync({
      name: newGymName,
      location: newGymLocation || undefined,
    });
  };

  const handleAddEquipment = async () => {
    if (!pendingGymId || selectedEquipment.length === 0) {
      toast({
        title: "Ingen utrustning vald",
        description: "Välj minst en utrustning",
        variant: "destructive",
      });
      return;
    }

    const promises = selectedEquipment.map(eq =>
      addEquipmentMutation.mutateAsync({
        gymId: pendingGymId,
        equipmentName: eq,
      })
    );

    await Promise.all(promises);

    setCreateDialogOpen(false);
    setPendingGymId(null);
    setNewGymName("");
    setNewGymLocation("");
    setSelectedEquipment([]);

    toast({
      title: "Utrustning tillagd",
      description: `${selectedEquipment.length} utrustning tillagd`,
    });
  };

  const toggleEquipment = (eq: string) => {
    setSelectedEquipment(prev =>
      prev.includes(eq) ? prev.filter(e => e !== eq) : [...prev, eq]
    );
  };

  const handleEquipmentDetected = (detected: string[]) => {
    const newEquipment = detected.filter(eq => !selectedEquipment.includes(eq));
    if (newEquipment.length > 0) {
      setSelectedEquipment(prev => [...prev, ...newEquipment]);
      toast({
        title: "Utrustning tillagd",
        description: `${newEquipment.length} ny utrustning`,
      });
    }
  };

  const getGymEquipmentCount = (gymId: string) => {
    return equipment?.filter(e => e.gymId === gymId).length || 0;
  };

  const handleEditGym = (gym: Gym) => {
    setEditGymId(gym.id);
    setEditGymName(gym.name);
    setEditGymLocation(gym.location || "");
    setEditSelectedEquipment([]);
  };

  const handleSaveGym = async () => {
    if (!editGymId || !editGymName.trim()) {
      toast({
        title: "Namn saknas",
        description: "Ange ett namn för gymmet",
        variant: "destructive",
      });
      return;
    }

    await updateGymMutation.mutateAsync({
      id: editGymId,
      name: editGymName,
      location: editGymLocation || undefined,
    });
  };

  const handleAddEquipmentToEditGym = async () => {
    if (!editGymId || editSelectedEquipment.length === 0) {
      toast({
        title: "Ingen utrustning vald",
        description: "Välj minst en utrustning",
        variant: "destructive",
      });
      return;
    }

    const promises = editSelectedEquipment.map(eq =>
      addEquipmentMutation.mutateAsync({
        gymId: editGymId,
        equipmentName: eq,
      })
    );

    await Promise.all(promises);
    setEditSelectedEquipment([]);
    setEditEquipmentSelectorOpen(false);

    toast({
      title: "Utrustning tillagd",
      description: `${editSelectedEquipment.length} utrustning tillagd`,
    });
  };

  const toggleEditEquipment = (eq: string) => {
    setEditSelectedEquipment(prev =>
      prev.includes(eq) ? prev.filter(e => e !== eq) : [...prev, eq]
    );
  };

  const handleEquipmentDetectedForEdit = (detected: string[]) => {
    const newEquipment = detected.filter(eq => !editSelectedEquipment.includes(eq));
    if (newEquipment.length > 0) {
      setEditSelectedEquipment(prev => [...prev, ...newEquipment]);
      toast({
        title: "Utrustning tillagd",
        description: `${newEquipment.length} ny utrustning`,
      });
    }
  };

  const getGymEquipment = (gymId: string) => {
    return equipment?.filter(e => e.gymId === gymId) || [];
  };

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
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
        <div className="flex items-center gap-4 p-4">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setLocation("/profile")}
            className="rounded-full"
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl font-bold text-foreground flex-1">Mina Gym</h1>
          <Button
            size="icon"
            onClick={() => setCreateDialogOpen(true)}
            data-testid="button-add-gym"
          >
            <Plus className="w-5 h-5" />
          </Button>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {gyms && gyms.length > 0 ? (
          gyms.map((gym) => (
            <Card 
              key={gym.id} 
              className={`${gym.isActive ? "border-2 border-primary bg-primary/30 ring-2 ring-primary/50" : "border"} ${!gym.isActive ? "cursor-pointer" : ""}`}
              onClick={() => !gym.isActive && handleActivateGym(gym.id)}
              data-testid={`gym-card-${gym.id}`}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="w-5 h-5" />
                      {gym.name}
                      {gym.isActive && (
                        <Badge variant="default" className="ml-2">Aktivt</Badge>
                      )}
                    </CardTitle>
                    {gym.location && (
                      <p className="text-sm text-muted-foreground mt-1">{gym.location}</p>
                    )}
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditGym(gym);
                    }}
                    data-testid={`button-edit-gym-${gym.id}`}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="bg-muted/30 rounded-lg p-3">
                  <div className="flex items-center gap-2">
                    <Dumbbell className="w-4 h-4 text-primary" />
                    <span className="text-sm text-foreground">
                      {getGymEquipmentCount(gym.id)} utrustning
                    </span>
                  </div>
                </div>

                {!gym.isActive && (
                  <div className="text-sm text-muted-foreground text-center py-2">
                    Klicka för att aktivera detta gym
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="pt-6 text-center">
              <Dumbbell className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">Inga gym ännu</p>
              <Button onClick={() => setCreateDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Skapa Första Gymmet
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{pendingGymId ? "Lägg till utrustning" : "Skapa nytt gym"}</DialogTitle>
          </DialogHeader>

          {!pendingGymId ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="gym-name">Gym-namn *</Label>
                <Input
                  id="gym-name"
                  value={newGymName}
                  onChange={(e) => setNewGymName(e.target.value)}
                  placeholder="t.ex. SATS Östermalm"
                  data-testid="input-gym-name"
                />
              </div>

              <div>
                <Label htmlFor="gym-location">Plats (valfritt)</Label>
                <Input
                  id="gym-location"
                  value={newGymLocation}
                  onChange={(e) => setNewGymLocation(e.target.value)}
                  placeholder="t.ex. Stockholm"
                  data-testid="input-gym-location"
                />
              </div>

              <Button
                className="w-full"
                onClick={handleCreateGym}
                disabled={createGymMutation.isPending}
                data-testid="button-create-gym"
              >
                {createGymMutation.isPending ? "Skapar..." : "Nästa: Lägg till utrustning"}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <Button
                variant="outline"
                onClick={() => setScannerOpen(true)}
                className="w-full"
                data-testid="button-scan-equipment-gym"
              >
                <Dumbbell className="w-4 h-4 mr-2" />
                Skanna Utrustning
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-background px-2 text-muted-foreground">Eller välj manuellt</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                {equipmentOptions.map((eq) => (
                  <button
                    key={eq}
                    onClick={() => toggleEquipment(eq)}
                    className={`p-3 rounded-lg border text-left text-sm hover-elevate active-elevate-2 relative ${
                      selectedEquipment.includes(eq)
                        ? "bg-primary/10 border-primary"
                        : "bg-card border-card-border"
                    }`}
                    data-testid={`equipment-${eq.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    {eq}
                    {selectedEquipment.includes(eq) && (
                      <Check className="w-4 h-4 text-primary absolute top-2 right-2" />
                    )}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setPendingGymId(null);
                    setSelectedEquipment([]);
                  }}
                >
                  Hoppa över
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleAddEquipment}
                  disabled={selectedEquipment.length === 0 || addEquipmentMutation.isPending}
                  data-testid="button-add-equipment"
                >
                  Lägg till ({selectedEquipment.length})
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <EquipmentScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onEquipmentDetected={handleEquipmentDetected}
      />

      <Dialog open={warningDialogOpen} onOpenChange={setWarningDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              Saknad Utrustning
            </DialogTitle>
            <DialogDescription>
              Det nya gymmet saknar utrustning som används i ditt AI-program
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Alert>
              <AlertDescription>
                <p className="font-semibold mb-2">Påverkade övningar ({missingEquipmentExercises.length}):</p>
                <ul className="space-y-2">
                  {missingEquipmentExercises.slice(0, 5).map((ex, idx) => (
                    <li key={idx} className="text-sm">
                      <span className="font-medium">{ex.exerciseTitle}</span>
                      <span className="text-muted-foreground"> - saknar: {ex.requiredEquipment.join(", ")}</span>
                    </li>
                  ))}
                  {missingEquipmentExercises.length > 5 && (
                    <li className="text-sm text-muted-foreground">
                      ...och {missingEquipmentExercises.length - 5} fler övningar
                    </li>
                  )}
                </ul>
              </AlertDescription>
            </Alert>

            <p className="text-sm text-muted-foreground">
              Du kan aktivera gymmet ändå, eller begära AI-alternativ för de påverkade övningarna.
            </p>

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setWarningDialogOpen(false)}
                data-testid="button-cancel-activate"
              >
                Avbryt
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setWarningDialogOpen(false);
                  setLocation(`/alternatives?exercises=${missingEquipmentExercises.map(e => e.exerciseKey).join(',')}`);
                }}
                data-testid="button-get-alternatives"
              >
                Få AI-Alternativ
              </Button>
              <Button
                className="flex-1"
                onClick={handleConfirmActivate}
                disabled={activateGymMutation.isPending}
                data-testid="button-confirm-activate"
              >
                Aktivera Ändå
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editGymId} onOpenChange={(open) => !open && setEditGymId(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Redigera {editGymName || "Gym"}</DialogTitle>
            <DialogDescription>
              Uppdatera gymnamn, plats och hantera utrustning
            </DialogDescription>
          </DialogHeader>

          {!editEquipmentSelectorOpen ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-gym-name">Gym-namn *</Label>
                <Input
                  id="edit-gym-name"
                  value={editGymName}
                  onChange={(e) => setEditGymName(e.target.value)}
                  placeholder="t.ex. SATS Östermalm"
                  data-testid="input-edit-gym-name"
                />
              </div>

              <div>
                <Label htmlFor="edit-gym-location">Plats (valfritt)</Label>
                <Input
                  id="edit-gym-location"
                  value={editGymLocation}
                  onChange={(e) => setEditGymLocation(e.target.value)}
                  placeholder="t.ex. Stockholm"
                  data-testid="input-edit-gym-location"
                />
              </div>

              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-base">Utrustning</Label>
                  <Button
                    size="sm"
                    onClick={() => setEditEquipmentSelectorOpen(true)}
                    data-testid="button-add-equipment-edit"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Lägg till
                  </Button>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {editGymId && getGymEquipment(editGymId).length > 0 ? (
                    getGymEquipment(editGymId).map((eq) => (
                      <div
                        key={eq.id}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                        data-testid={`equipment-item-${eq.id}`}
                      >
                        <div className="flex items-center gap-2">
                          <Dumbbell className="w-4 h-4 text-primary" />
                          <span className="text-sm text-foreground">{eq.equipmentName}</span>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteEquipmentMutation.mutate(eq.id)}
                          disabled={deleteEquipmentMutation.isPending}
                          data-testid={`button-delete-equipment-${eq.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Ingen utrustning ännu. Klicka på "Lägg till" för att börja.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2 pt-4">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setEditGymId(null)}
                    data-testid="button-cancel-edit"
                  >
                    Stäng
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={handleSaveGym}
                    disabled={updateGymMutation.isPending}
                    data-testid="button-save-gym"
                  >
                    {updateGymMutation.isPending ? "Sparar..." : "Spara"}
                  </Button>
                </div>
                
                {editGymId && (
                  <Button
                    variant="destructive"
                    className="w-full"
                    onClick={() => {
                      if (confirm("Är du säker på att du vill radera detta gym? All utrustning kommer också raderas.")) {
                        deleteGymMutation.mutate(editGymId);
                        setEditGymId(null);
                      }
                    }}
                    disabled={deleteGymMutation.isPending}
                    data-testid="button-delete-gym-edit"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    {deleteGymMutation.isPending ? "Raderar..." : "Radera Gym"}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <Button
                variant="outline"
                onClick={() => setScannerOpen(true)}
                className="w-full"
                data-testid="button-scan-equipment-edit"
              >
                <Dumbbell className="w-4 h-4 mr-2" />
                Skanna Utrustning
              </Button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-background px-2 text-muted-foreground">Eller välj manuellt</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                {equipmentOptions.map((eq) => (
                  <button
                    key={eq}
                    onClick={() => toggleEditEquipment(eq)}
                    className={`p-3 rounded-lg border text-left text-sm hover-elevate active-elevate-2 relative ${
                      editSelectedEquipment.includes(eq)
                        ? "bg-primary/10 border-primary"
                        : "bg-card border-card-border"
                    }`}
                    data-testid={`edit-equipment-${eq.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    {eq}
                    {editSelectedEquipment.includes(eq) && (
                      <Check className="w-4 h-4 text-primary absolute top-2 right-2" />
                    )}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setEditEquipmentSelectorOpen(false);
                    setEditSelectedEquipment([]);
                  }}
                  data-testid="button-cancel-add-equipment"
                >
                  Avbryt
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleAddEquipmentToEditGym}
                  disabled={editSelectedEquipment.length === 0 || addEquipmentMutation.isPending}
                  data-testid="button-confirm-add-equipment"
                >
                  Lägg till ({editSelectedEquipment.length})
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <EquipmentScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onEquipmentDetected={editGymId ? handleEquipmentDetectedForEdit : handleEquipmentDetected}
      />
    </div>
  );
}
