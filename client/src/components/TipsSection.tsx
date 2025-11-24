import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lightbulb, Zap, Apple, Moon } from "lucide-react";
import type { ProfileTrainingTip } from "@shared/schema";

interface TipSectionProps {
  category: string;
  icon: React.ReactNode;
  title: string;
  limit?: number;
}

function TipCard({ category, icon, title, limit = 1 }: TipSectionProps) {
  const { data: tips = [], isLoading } = useQuery<ProfileTrainingTip[]>({
    queryKey: ["/api/tips/personalized", category, limit],
    queryFn: async () => {
      const response = await fetch(
        `/api/tips/personalized/${encodeURIComponent(category)}?limit=${limit}`,
        { credentials: "include" }
      );
      if (!response.ok) throw new Error("Failed to fetch tips");
      const json = await response.json();
      return Array.isArray(json) ? json : [];
    },
  });

  if (isLoading) {
    return (
      <Card className="animate-pulse" data-testid={`card-tip-${category}-loading`}>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            {icon}
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-12 bg-muted rounded" />
        </CardContent>
      </Card>
    );
  }

  if (tips.length === 0) return null;

  return (
    <Card className="hover-elevate transition-all" data-testid={`card-tip-${category}`}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {tips.slice(0, 1).map((tip) => (
          <div key={tip.id} className="text-sm text-foreground leading-relaxed">
            {tip.tipText}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function TipsSection() {
  const tipCategories = [
    {
      category: "recovery",
      icon: <Moon className="w-4 h-4 text-blue-500" />,
      title: "Återhämtning",
    },
    {
      category: "nutrition",
      icon: <Apple className="w-4 h-4 text-green-500" />,
      title: "Näring",
    },
    {
      category: "progression",
      icon: <Zap className="w-4 h-4 text-amber-500" />,
      title: "Träning",
    },
  ];

  return (
    <div className="px-4 mt-6" data-testid="section-personalized-tips">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-primary" />
          Personliga tips
        </h3>
        <p className="text-sm text-muted-foreground mt-1">
          Anpassade råd för din träning
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {tipCategories.map((tip) => (
          <TipCard
            key={tip.category}
            category={tip.category}
            icon={tip.icon}
            title={tip.title}
            limit={1}
          />
        ))}
      </div>
    </div>
  );
}
