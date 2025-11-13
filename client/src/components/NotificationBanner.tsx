import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface NotificationBannerProps {
  message: string;
  icon?: string;
  onDismiss?: () => void;
}

export default function NotificationBanner({ 
  message, 
  icon = "💪", 
  onDismiss 
}: NotificationBannerProps) {
  return (
    <Card className="p-4 bg-accent/50 border-accent-foreground/20">
      <div className="flex items-start gap-3">
        <div className="text-2xl flex-shrink-0">{icon}</div>
        <p className="flex-1 text-sm text-foreground leading-relaxed">
          {message}
        </p>
        {onDismiss && (
          <Button
            size="icon"
            variant="ghost"
            onClick={onDismiss}
            className="flex-shrink-0 h-6 w-6"
            data-testid="button-dismiss-notification"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>
    </Card>
  );
}
