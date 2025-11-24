import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

export const CreateVerificationCase = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateCase = async () => {
    if (!user?.id) return;
    
    setIsCreating(true);
    try {
      const applicationId = `KYC-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      
      const { error } = await supabase
        .from('verification_cases')
        .insert([
          {
            customer_id: user.id,
            application_id: applicationId,
            status: 'pending',
          }
        ]);

      if (error) throw error;

      toast({
        title: "Verification case created",
        description: "You can now start uploading your documents",
      });

      queryClient.invalidateQueries({ queryKey: ['verification-case'] });
    } catch (error: any) {
      toast({
        title: "Failed to create case",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Card className="p-8 shadow-card text-center max-w-md mx-auto">
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
        <FileText className="h-8 w-8 text-primary" />
      </div>
      <h2 className="text-2xl font-bold mb-2">Start Your Verification</h2>
      <p className="text-muted-foreground mb-6">
        Create a verification case to begin your identity verification journey
      </p>
      <Button 
        onClick={handleCreateCase} 
        disabled={isCreating}
        className="bg-primary hover:bg-primary/90"
      >
        {isCreating ? "Creating..." : "Create Verification Case"}
      </Button>
    </Card>
  );
};
