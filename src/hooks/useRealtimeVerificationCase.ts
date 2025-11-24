import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export const useRealtimeVerificationCase = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user?.id) return;

    console.log('Setting up realtime subscription for verification cases...');

    // Subscribe to changes in verification_cases table for this user
    const channel = supabase
      .channel('verification-case-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'verification_cases',
          filter: `customer_id=eq.${user.id}`
        },
        (payload) => {
          console.log('Verification case change detected:', payload);

          // Invalidate and refetch queries
          queryClient.invalidateQueries({ queryKey: ['verification-case', user.id] });

          // Show notification based on event type
          if (payload.eventType === 'UPDATE') {
            const newStatus = (payload.new as any).status;
            const oldStatus = (payload.old as any)?.status;

            if (newStatus !== oldStatus) {
              const statusMessages: Record<string, string> = {
                'scheduled': 'Your appointment has been scheduled! 📅',
                'in-progress': 'Your verification call is now in progress 🎥',
                'completed': 'Your verification has been completed! ✅',
                'approved': 'Congratulations! Your verification has been approved! 🎉',
                'rejected': 'Your verification requires additional review ⚠️'
              };

              const message = statusMessages[newStatus];
              if (message) {
                toast({
                  title: 'Status Update',
                  description: message,
                });
              }
            }
          }
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
      });

    return () => {
      console.log('Cleaning up realtime subscription...');
      supabase.removeChannel(channel);
    };
  }, [user?.id, queryClient]);
};

export const useRealtimeDocuments = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user?.id) return;

    console.log('Setting up realtime subscription for documents...');

    // Subscribe to document changes
    const channel = supabase
      .channel('document-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'documents'
        },
        (payload) => {
          console.log('Document change detected:', payload);

          // Check if this document belongs to the user's case
          const fetchCaseAndInvalidate = async () => {
            const caseId = (payload.new as any)?.case_id || (payload.old as any)?.case_id;
            
            if (caseId) {
              const { data: verificationCase } = await supabase
                .from('verification_cases')
                .select('customer_id')
                .eq('id', caseId)
                .single();

              if (verificationCase?.customer_id === user.id) {
                queryClient.invalidateQueries({ queryKey: ['verification-case', user.id] });

                // Show notification for document status changes
                if (payload.eventType === 'UPDATE') {
                  const newStatus = (payload.new as any).status;
                  const oldStatus = (payload.old as any)?.status;

                  if (newStatus !== oldStatus && newStatus === 'verified') {
                    toast({
                      title: 'Document Verified',
                      description: 'One of your documents has been verified ✓',
                    });
                  }
                }
              }
            }
          };

          fetchCaseAndInvalidate();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, queryClient]);
};
