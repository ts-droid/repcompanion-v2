import { useQuery } from "@tanstack/react-query";
import type { UserProfile } from "@shared/schema";

// Logo imports
import logoMain from "@assets/logos/logo-main.png";
import logoForest from "@assets/logos/logo-forest.png";
import logoPurple from "@assets/logos/logo-purple.png";
import logoOcean from "@assets/logos/logo-ocean.png";
import logoSunset from "@assets/logos/logo-sunset.png";
import logoSlate from "@assets/logos/logo-slate.png";

// Text logo imports
import textLogoMain from "@assets/logos/textlogo-main.png";
import textLogoForest from "@assets/logos/textlogo-forest.png";
import textLogoPurple from "@assets/logos/textlogo-purple.png";
import textLogoOcean from "@assets/logos/textlogo-ocean.png";
import textLogoSunset from "@assets/logos/textlogo-sunset.png";
import textLogoSlate from "@assets/logos/textlogo-slate.png";

const iconLogoMap: Record<string, string> = {
  main: logoMain,
  forest: logoForest,
  purple: logoPurple,
  ocean: logoOcean,
  sunset: logoSunset,
  slate: logoSlate,
};

const textLogoMap: Record<string, string> = {
  main: textLogoMain,
  forest: textLogoForest,
  purple: textLogoPurple,
  ocean: textLogoOcean,
  sunset: textLogoSunset,
  slate: textLogoSlate,
};

interface LogoProps {
  variant?: "icon" | "text";
  className?: string;
  theme?: string;
}

export function Logo({ variant = "icon", className = "", theme }: LogoProps) {
  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/user/profile"],
    enabled: !theme,
  });

  const currentTheme = theme || profile?.theme || "main";
  const logoMap = variant === "icon" ? iconLogoMap : textLogoMap;
  const logoSrc = logoMap[currentTheme] || logoMap.main;

  return (
    <img
      src={logoSrc}
      alt="RepCompanion"
      className={className}
      data-testid={`logo-${variant}-${currentTheme}`}
    />
  );
}
