import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface AgentSchedule {
  id: string;
  agent_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

export interface AgentSettings {
  id: string;
  agent_id: string;
  slot_duration: number;
  max_bookings_per_day: number;
  max_bookings_per_slot: number;
  break_duration: number;
  is_accepting_bookings: boolean;
}

export interface AgentProfile {
  user_id: string;
  full_name: string;
  email: string;
  avatar_url?: string;
}

// Fetch all agents with their profiles
export const useAgentProfiles = () => {
  return useQuery({
    queryKey: ['agent-profiles'],
    queryFn: async () => {
      const { data: agentRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'agent');

      if (rolesError) throw rolesError;

      if (!agentRoles || agentRoles.length === 0) {
        return [];
      }

      const agentIds = agentRoles.map(r => r.user_id);

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, email, avatar_url')
        .in('user_id', agentIds);

      if (profilesError) throw profilesError;

      return profiles as AgentProfile[];
    }
  });
};

// Fetch agent schedules
export const useAgentSchedules = (agentId?: string) => {
  return useQuery({
    queryKey: ['agent-schedules', agentId],
    queryFn: async () => {
      let query = supabase
        .from('agent_schedules')
        .select('*')
        .order('day_of_week', { ascending: true });

      if (agentId) {
        query = query.eq('agent_id', agentId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as AgentSchedule[];
    },
    enabled: !!agentId
  });
};

// Fetch agent settings
export const useAgentSettings = (agentId?: string) => {
  return useQuery({
    queryKey: ['agent-settings', agentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('agent_settings')
        .select('*')
        .eq('agent_id', agentId!)
        .maybeSingle();

      if (error) throw error;
      return data as AgentSettings | null;
    },
    enabled: !!agentId
  });
};

// Update agent schedule
export const useUpdateAgentSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (schedule: Partial<AgentSchedule> & { id: string }) => {
      const { data, error } = await supabase
        .from('agent_schedules')
        .update(schedule)
        .eq('id', schedule.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent-schedules'] });
      toast.success('Schedule updated successfully');
    },
    onError: (error: Error) => {
      toast.error('Failed to update schedule', {
        description: error.message
      });
    }
  });
};

// Create agent schedule
export const useCreateAgentSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (schedule: Omit<AgentSchedule, 'id'>) => {
      const { data, error } = await supabase
        .from('agent_schedules')
        .insert(schedule)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent-schedules'] });
      toast.success('Schedule created successfully');
    },
    onError: (error: Error) => {
      toast.error('Failed to create schedule', {
        description: error.message
      });
    }
  });
};

// Update agent settings
export const useUpdateAgentSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: Partial<AgentSettings> & { agent_id: string }) => {
      const { data, error } = await supabase
        .from('agent_settings')
        .upsert(settings, { onConflict: 'agent_id' })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent-settings'] });
      toast.success('Settings updated successfully');
    },
    onError: (error: Error) => {
      toast.error('Failed to update settings', {
        description: error.message
      });
    }
  });
};

// Delete agent schedule
export const useDeleteAgentSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (scheduleId: string) => {
      const { error } = await supabase
        .from('agent_schedules')
        .delete()
        .eq('id', scheduleId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent-schedules'] });
      toast.success('Schedule deleted successfully');
    },
    onError: (error: Error) => {
      toast.error('Failed to delete schedule', {
        description: error.message
      });
    }
  });
};
