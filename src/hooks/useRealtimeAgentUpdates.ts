import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

export const useRealtimeAgentUpdates = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user?.id) return;

    console.log('Setting up realtime subscription for agent updates...');

    // Subscribe to ALL verification case changes (agents see all cases)
    const casesChannel = supabase
      .channel('agent-case-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'verification_cases'
        },
        (payload) => {
          console.log('Case change detected for agent:', payload);

          // Invalidate all agent queries
          queryClient.invalidateQueries({ queryKey: ['agent-today-schedule'] });
          queryClient.invalidateQueries({ queryKey: ['agent-active-cases'] });
          queryClient.invalidateQueries({ queryKey: ['customer-queue'] });
          queryClient.invalidateQueries({ queryKey: ['agent-stats'] });
          queryClient.invalidateQueries({ queryKey: ['agent-all-cases'] });

          // Notify agent of new cases or assignments
          if (payload.eventType === 'INSERT') {
            const newCase = payload.new as any;
            if (!newCase.agent_id) {
              toast({
                title: 'New Case in Queue',
                description: 'A new customer is waiting for verification',
              });
            }
          }

          if (payload.eventType === 'UPDATE') {
            const newData = payload.new as any;
            const oldData = payload.old as any;

            // Notify if assigned to this agent
            if (newData.agent_id === user.id && oldData.agent_id !== user.id) {
              toast({
                title: 'New Case Assigned',
                description: 'A new verification case has been assigned to you',
              });
            }

            // Notify if customer joined the call
            if (newData.status === 'in-progress' && oldData.status !== 'in-progress') {
              if (newData.agent_id === user.id) {
                toast({
                  title: 'Customer Joined',
                  description: 'The customer has joined the video call',
                });
              }
            }
          }
        }
      )
      .subscribe((status) => {
        console.log('Agent realtime subscription status:', status);
      });

    // Subscribe to document changes
    const documentsChannel = supabase
      .channel('agent-document-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'documents'
        },
        (payload) => {
          console.log('New document uploaded:', payload);

          // Check if this document belongs to one of this agent's cases
          const checkAgentCase = async () => {
            const caseId = (payload.new as any)?.case_id;
            
            if (caseId) {
              const { data: verificationCase } = await supabase
                .from('verification_cases')
                .select('agent_id')
                .eq('id', caseId)
                .single();

              if (verificationCase?.agent_id === user.id) {
                queryClient.invalidateQueries({ queryKey: ['agent-active-cases'] });
                
                toast({
                  title: 'New Document Uploaded',
                  description: 'A customer has uploaded a new document',
                });
              }
            }
          };

          checkAgentCase();
        }
      )
      .subscribe();

    return () => {
      console.log('Cleaning up agent realtime subscriptions...');
      supabase.removeChannel(casesChannel);
      supabase.removeChannel(documentsChannel);
    };
  }, [user?.id, queryClient]);
};

// Hook for real-time presence tracking (optional - shows who's online)
export const useRealtimePresence = (channelName: string) => {
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.id) return;

    console.log(`Setting up presence tracking for ${channelName}...`);

    const channel = supabase.channel(channelName);

    channel
      .on('presence', { event: 'sync' }, () => {
        const presenceState = channel.presenceState();
        console.log('Presence state updated:', presenceState);
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        console.log('User joined:', key, newPresences);
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        console.log('User left:', key, leftPresences);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            user_id: user.id,
            online_at: new Date().toISOString()
          });
        }
      });

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
    };
  }, [user?.id, channelName]);
};
