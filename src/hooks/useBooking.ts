import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface Agent {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  completedCalls: number;
  availability: "available" | "busy" | "limited";
}

interface AgentSchedule {
  id: string;
  agent_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

interface AgentSettings {
  agent_id: string;
  slot_duration: number;
  max_bookings_per_day: number;
  break_duration: number;
  is_accepting_bookings: boolean;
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
        return [];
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

      const actualAgentId = agentId;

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
      toast.success("Appointment booked!", {
        description: "Your video verification call has been scheduled",
      });
    },
    onError: (error) => {
      toast.error("Booking failed", {
        description: error.message,
      });
    }
  });
};

// Fetch agent schedules for a specific date
export const useAgentSchedulesForDate = (date: Date) => {
  return useQuery({
    queryKey: ['agent-schedules-for-date', date.toDateString()],
    queryFn: async () => {
      const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday

      const { data: schedules, error } = await supabase
        .from('agent_schedules')
        .select('*')
        .eq('day_of_week', dayOfWeek)
        .eq('is_active', true);

      if (error) throw error;
      return schedules as AgentSchedule[];
    },
    enabled: !!date
  });
};

// Fetch agent settings
export const useAgentSettings = () => {
  return useQuery({
    queryKey: ['all-agent-settings'],
    queryFn: async () => {
      const { data: settings, error } = await supabase
        .from('agent_settings')
        .select('*')
        .eq('is_accepting_bookings', true);

      if (error) throw error;
      return settings as AgentSettings[];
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

      // Fetch all booked slots for the date (and optionally for specific agent)
      let query = supabase
        .from('verification_cases')
        .select('scheduled_at, agent_id')
        .gte('scheduled_at', startOfDay.toISOString())
        .lte('scheduled_at', endOfDay.toISOString())
        .not('scheduled_at', 'is', null)
        .in('status', ['pending', 'scheduled', 'in-progress']); // Only count active bookings

      if (agentId) {
        query = query.eq('agent_id', agentId);
      }

      const { data: bookedSlots, error } = await query;

      if (error) throw error;

      // Return array of booked slot times with their agent IDs
      return (bookedSlots || []).map(slot => ({
        scheduledAt: slot.scheduled_at,
        agentId: slot.agent_id
      }));
    },
    enabled: !!date
  });
};
