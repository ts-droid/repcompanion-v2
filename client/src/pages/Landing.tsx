import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Dumbbell, TrendingUp } from "lucide-react";
import logoUrl from "@/assets/logo.png";

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center space-y-4">
            <div className="flex justify-center">
              <img 
                src={logoUrl} 
                alt="RepCompanion" 
                className="w-20 h-20 rounded-2xl"
              />
            </div>
            <h1 className="text-4xl font-bold tracking-tight">RepCompanion</h1>
            <p className="text-lg text-muted-foreground">
              Din AI-drivna träningspartner
            </p>
          </div>

          <Card>
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl text-center">Kom igång</CardTitle>
              <CardDescription className="text-center">
                Skapa ett konto för att börja din träningsresa
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                data-testid="button-login"
                className="w-full h-12 text-base"
                onClick={() => window.location.href = "/api/login"}
              >
                <Activity className="mr-2 h-5 w-5" />
                Fortsätt med inloggning
              </Button>
              
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">
                    Funktioner
                  </span>
                </div>
              </div>

              <div className="grid gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Dumbbell className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-sm">Personliga program</h3>
                    <p className="text-xs text-muted-foreground">
                      AI-genererade träningspass anpassade efter dina mål och utrustning
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-sm">Följ utvecklingen</h3>
                    <p className="text-xs text-muted-foreground">
                      Logga träningspass och följ din utveckling
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Activity className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-sm">Synka med Apple Health</h3>
                    <p className="text-xs text-muted-foreground">
                      Koppla till Apple Health för sömlös mätning av dina värden
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <p className="text-xs text-center text-muted-foreground px-8">
            Genom att fortsätta godkänner du våra Användarvillkor och Integritetspolicy
          </p>
        </div>
      </div>
    </div>
  );
}
