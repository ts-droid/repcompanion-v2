import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Activity, Dumbbell, TrendingUp, Sparkles, Zap, Target, Heart } from "lucide-react";
import logoUrl from "@/assets/logo.png";
import textLogoUrl from "@/assets/text-logo.png";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section with Gradient */}
      <div className="relative overflow-hidden">
        {/* Gradient Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-primary/5 to-background -z-10" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/30 via-transparent to-transparent -z-10" />
        
        {/* Hero Content */}
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="flex flex-col items-center text-center space-y-8 max-w-3xl mx-auto">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <img 
                src={logoUrl} 
                alt="RepCompanion" 
                className="w-16 h-16 md:w-20 md:h-20 rounded-2xl shadow-lg"
              />
              <img 
                src={textLogoUrl} 
                alt="RepCompanion" 
                className="h-8 md:h-10"
              />
            </div>
            
            {/* Headline */}
            <div className="space-y-4">
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
                Din AI-drivna träningspartner
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl">
                Personliga träningsprogram som anpassar sig efter dig. Genererade av AI, optimerade för dina mål och tillgänglig utrustning.
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <Button
                data-testid="button-login"
                size="lg"
                className="text-lg h-14 px-8"
                onClick={() => window.location.href = "/api/login"}
              >
                <Sparkles className="mr-2 h-5 w-5" />
                Kom igång gratis
              </Button>
              <Button
                data-testid="button-learn-more"
                size="lg"
                variant="outline"
                className="text-lg h-14 px-8"
                onClick={() => {
                  document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Läs mer
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-8 pt-8 w-full max-w-lg">
              <div className="text-center" data-testid="stat-ai">
                <div className="text-3xl font-bold text-primary">AI</div>
                <div className="text-sm text-muted-foreground">Personalisering</div>
              </div>
              <div className="text-center" data-testid="stat-availability">
                <div className="text-3xl font-bold text-primary">24/7</div>
                <div className="text-sm text-muted-foreground">Tillgänglig</div>
              </div>
              <div className="text-center" data-testid="stat-variations">
                <div className="text-3xl font-bold text-primary">∞</div>
                <div className="text-sm text-muted-foreground">Variationer</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div id="features" className="py-16 md:py-24 bg-card/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Allt du behöver för att nå dina mål
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              RepCompanion kombinerar AI-teknologi med beprövad träningsvetenskap för att ge dig den bästa träningsupplevelsen.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {/* Feature 1 */}
            <Card className="border-border/50 hover-elevate" data-testid="feature-ai-programs">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">AI-genererade program</h3>
                  <p className="text-sm text-muted-foreground">
                    Få ett helt nytt träningsprogram varje vecka, anpassat efter dina mål, nivå och tillgänglig utrustning.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Feature 2 */}
            <Card className="border-border/50 hover-elevate" data-testid="feature-goal-based">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Target className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">Målbaserad träning</h3>
                  <p className="text-sm text-muted-foreground">
                    Välj mellan styrka, volym, uthållighet eller kondition. AI:n balanserar ditt program efter dina prioriteringar.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Feature 3 */}
            <Card className="border-border/50 hover-elevate" data-testid="feature-multi-gym">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Dumbbell className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">Multi-gym support</h3>
                  <p className="text-sm text-muted-foreground">
                    Registrera flera gym och deras utrustning. Programmen anpassas automatiskt efter var du tränar.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Feature 4 */}
            <Card className="border-border/50 hover-elevate" data-testid="feature-progress">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">Följ utvecklingen</h3>
                  <p className="text-sm text-muted-foreground">
                    Logga varje set, rep och kilo. Se din progression över tid och nå nya personbästa.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Feature 5 */}
            <Card className="border-border/50 hover-elevate" data-testid="feature-health-integration">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Heart className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">Hälsointegration</h3>
                  <p className="text-sm text-muted-foreground">
                    Synka med Apple Health, Google Fit och Samsung Health för automatisk mätning av dina värden.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Feature 6 */}
            <Card className="border-border/50 hover-elevate" data-testid="feature-bulk-update">
              <CardContent className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">Smart bulk-uppdatering</h3>
                  <p className="text-sm text-muted-foreground">
                    Ändra vikt eller reps för ett set - AI:n föreslår automatiskt uppdateringar för resterande set.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <Card className="max-w-3xl mx-auto border-border/50">
            <CardContent className="p-8 md:p-12 text-center space-y-6">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10">
                <Activity className="w-8 h-8 text-primary" />
              </div>
              <div className="space-y-4">
                <h2 className="text-2xl md:text-3xl font-bold">
                  Redo att börja din träningsresa?
                </h2>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Skapa ett konto på 30 sekunder och få ditt första AI-genererade träningsprogram helt gratis.
                </p>
              </div>
              <Button
                data-testid="button-cta-login"
                size="lg"
                className="text-lg h-14 px-8"
                onClick={() => window.location.href = "/api/login"}
              >
                <Sparkles className="mr-2 h-5 w-5" />
                Kom igång nu
              </Button>
              <p className="text-xs text-muted-foreground pt-4">
                Genom att fortsätta godkänner du våra Användarvillkor och Integritetspolicy
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-border/50 py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <img src={logoUrl} alt="RepCompanion" className="w-6 h-6 rounded" />
              <span>© 2024 RepCompanion. Alla rättigheter förbehållna.</span>
            </div>
            <div className="flex gap-6">
              <a href="#" data-testid="link-terms" className="hover-elevate px-2 py-1 rounded">Användarvillkor</a>
              <a href="#" data-testid="link-privacy" className="hover-elevate px-2 py-1 rounded">Integritetspolicy</a>
              <a href="#" data-testid="link-support" className="hover-elevate px-2 py-1 rounded">Support</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
