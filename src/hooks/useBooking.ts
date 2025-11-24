import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

interface Agent {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  completedCalls: number;
  availability: "available" | "busy" | "limited";
}

export const useAgents = () => {
  return useQuery({
    queryKey: ['agents'],
    queryFn: async () => {
      // Fetch users with agent role
      const { data: agentRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'agent');

      if (rolesError) throw rolesError;

      if (!agentRoles || agentRoles.length === 0) {
        // Return mock agents when no real agents exist
        return [
          {
            id: 'mock-agent-1',
            name: 'Sarah Williams',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
            rating: 4.9,
            completedCalls: 127,
            availability: 'available' as const
          },
          {
            id: 'mock-agent-2',
            name: 'Michael Chen',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Michael',
            rating: 4.8,
            completedCalls: 103,
            availability: 'available' as const
          },
          {
            id: 'mock-agent-3',
            name: 'Emily Rodriguez',
            avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Emily',
            rating: 4.7,
            completedCalls: 95,
            availability: 'limited' as const
          }
        ];
      }

      const agentIds = agentRoles.map(r => r.user_id);

      // Fetch agent profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('user_id', agentIds);

      if (profilesError) throw profilesError;

      // Count completed calls for each agent
      const agents: Agent[] = await Promise.all(
        (profiles || []).map(async (profile) => {
          const { count } = await supabase
            .from('verification_cases')
            .select('*', { count: 'exact', head: true })
            .eq('agent_id', profile.user_id)
            .eq('status', 'completed');

          return {
            id: profile.user_id,
            name: profile.full_name || 'Unknown Agent',
            avatar: profile.avatar_url || '',
            rating: 4.8, // Mock rating for now
            completedCalls: count || 0,
            availability: 'available' as const
          };
        })
      );

      return agents;
    }
  });
};

export const useCreateBooking = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      scheduledAt, 
      agentId 
    }: { 
      scheduledAt: Date; 
      agentId: string;
    }) => {
      if (!user?.id) throw new Error('User not authenticated');

      // Check if user already has a verification case
      const { data: existingCase, error: fetchError } = await supabase
        .from('verification_cases')
        .select('*')
        .eq('customer_id', user.id)
        .maybeSingle();

      if (fetchError) throw fetchError;

      // Check if agentId is a mock agent (not a valid UUID)
      const isMockAgent = agentId.startsWith('mock-agent-');
      const actualAgentId = isMockAgent ? null : agentId;

      if (existingCase) {
        // Update existing case with scheduled time and agent
        const { data, error } = await supabase
          .from('verification_cases')
          .update({
            scheduled_at: scheduledAt.toISOString(),
            agent_id: actualAgentId,
            status: 'scheduled'
          })
          .eq('id', existingCase.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Create new verification case with scheduled time
        const { data, error } = await supabase
          .from('verification_cases')
          .insert({
            customer_id: user.id,
            scheduled_at: scheduledAt.toISOString(),
            agent_id: actualAgentId,
            application_id: `APP-${Date.now().toString().slice(-8)}`,
            status: 'scheduled'
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['verification-case'] });
      toast({
        title: "Appointment booked!",
        description: "Your video verification call has been scheduled",
      });
    },
    onError: (error) => {
      toast({
        title: "Booking failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });
};

export const useAvailableSlots = (date: Date, agentId?: string) => {
  return useQuery({
    queryKey: ['available-slots', date.toDateString(), agentId],
    queryFn: async () => {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      // Fetch all booked slots for the date
      let query = supabase
        .from('verification_cases')
        .select('scheduled_at, agent_id')
        .gte('scheduled_at', startOfDay.toISOString())
        .lte('scheduled_at', endOfDay.toISOString())
        .not('scheduled_at', 'is', null);

      if (agentId) {
        query = query.eq('agent_id', agentId);
      }

      const { data: bookedSlots, error } = await query;

      if (error) throw error;

      return bookedSlots || [];
    },
    enabled: !!date
  });
};
