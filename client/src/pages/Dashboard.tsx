import { useState } from "react";
import { Bell, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import MovergyGauge from "@/components/MovergyGauge";
import NotificationBanner from "@/components/NotificationBanner";
import ProgramCard from "@/components/ProgramCard";
import BottomNav from "@/components/BottomNav";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("home");
  const [showNotification, setShowNotification] = useState(true);

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
        <div className="flex items-center justify-between p-4">
          <Button size="icon" variant="ghost" className="rounded-full" data-testid="button-menu">
            <div className="w-5 h-5 flex flex-col justify-center gap-1">
              <div className="w-full h-0.5 bg-foreground rounded" />
              <div className="w-full h-0.5 bg-foreground rounded" />
            </div>
          </Button>
          
          <div className="flex items-center gap-2">
            <Button size="icon" variant="ghost" className="rounded-full relative" data-testid="button-notifications">
              <Bell className="w-5 h-5" />
              <div className="absolute top-2 right-2 w-2 h-2 bg-destructive rounded-full" />
            </Button>
            <Button size="icon" variant="ghost" className="rounded-full" data-testid="button-scan">
              <QrCode className="w-5 h-5" />
            </Button>
            <Avatar className="w-9 h-9" data-testid="avatar-user">
              <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                TS
              </AvatarFallback>
            </Avatar>
          </div>
        </div>
      </div>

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

      <div className="px-4 mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-foreground">Dina träningsprogram</h2>
        </div>
        
        <div className="space-y-4">
          <ProgramCard
            title="ETAPP 1"
            phase="Pass 1"
            progress={0}
            totalPhases={4}
            exercises={6}
            moves={424}
            duration="22:22 min"
            status="active"
            onClick={() => console.log("Program clicked")}
          />
        </div>
      </div>

      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}
