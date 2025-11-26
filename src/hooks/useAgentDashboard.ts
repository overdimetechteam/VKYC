import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { startOfDay, endOfDay, startOfMonth, endOfMonth } from 'date-fns';

export const useTodaySchedule = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['agent-today-schedule', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('User not authenticated');

      const today = new Date();
      const start = startOfDay(today);
      const end = endOfDay(today);

      const { data, error } = await supabase
        .from('verification_cases')
        .select(`
          *,
          profiles!customer_id (
            full_name,
            email,
            phone
          )
        `)
        .eq('agent_id', user.id)
        .gte('scheduled_at', start.toISOString())
        .lte('scheduled_at', end.toISOString())
        .order('scheduled_at', { ascending: true });

      if (error) {
        console.error('Today schedule error:', error);
        throw error;
      }
      console.log('Today schedule data:', { agentId: user.id, start: start.toISOString(), end: end.toISOString(), count: data?.length, data });
      return data || [];
    },
    enabled: !!user?.id,
  });
};

export const useActiveCases = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['agent-active-cases', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('verification_cases')
        .select(`
          *,
          profiles!customer_id (
            full_name,
            email,
            phone,
            avatar_url
          ),
          documents (
            id,
            document_type,
            status
          )
        `)
        .eq('agent_id', user.id)
        .in('status', ['pending', 'in-progress'])
        .not('scheduled_at', 'is', null)
        .order('scheduled_at', { ascending: true });

      if (error) {
        console.error('Active cases error:', error);
        throw error;
      }

      // Filter out expired calls (scheduled time + 60 minutes has passed)
      const now = new Date();
      const activeData = (data || []).filter(caseItem => {
        if (!caseItem.scheduled_at) return true;
        const scheduledTime = new Date(caseItem.scheduled_at);
        const callDuration = 60; // minutes
        const expiryTime = new Date(scheduledTime.getTime() + callDuration * 60 * 1000);
        return now < expiryTime;
      });

      console.log('Active cases data:', { agentId: user.id, count: activeData.length, data: activeData });
      return activeData;
    },
    enabled: !!user?.id,
  });
};

export const useCustomerQueue = () => {
  return useQuery({
    queryKey: ['customer-queue'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('verification_cases')
        .select(`
          *,
          profiles!customer_id (
            full_name,
            email,
            phone,
            avatar_url
          ),
          documents (
            id,
            document_type,
            status
          )
        `)
        .is('agent_id', null)
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(20);

      if (error) throw error;
      return data || [];
    },
  });
};

export const useAgentStats = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['agent-stats', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('User not authenticated');

      const today = new Date();
      const monthStart = startOfMonth(today);
      const monthEnd = endOfMonth(today);

      // Today's completed calls
      const { count: todayCompleted } = await supabase
        .from('verification_cases')
        .select('*', { count: 'exact', head: true })
        .eq('agent_id', user.id)
        .eq('status', 'completed')
        .gte('completed_at', startOfDay(today).toISOString())
        .lte('completed_at', endOfDay(today).toISOString());

      // This month's completed calls
      const { count: monthCompleted } = await supabase
        .from('verification_cases')
        .select('*', { count: 'exact', head: true })
        .eq('agent_id', user.id)
        .eq('status', 'completed')
        .gte('completed_at', monthStart.toISOString())
        .lte('completed_at', monthEnd.toISOString());

      // Pending reviews
      const { count: pendingReviews } = await supabase
        .from('verification_cases')
        .select('*', { count: 'exact', head: true })
        .eq('agent_id', user.id)
        .in('status', ['in-progress', 'scheduled']);

      // Approval rate calculation
      const { count: totalDecisions } = await supabase
        .from('verification_cases')
        .select('*', { count: 'exact', head: true })
        .eq('agent_id', user.id)
        .in('status', ['completed', 'approved', 'rejected'])
        .gte('completed_at', monthStart.toISOString())
        .lte('completed_at', monthEnd.toISOString());

      const { count: approved } = await supabase
        .from('verification_cases')
        .select('*', { count: 'exact', head: true })
        .eq('agent_id', user.id)
        .in('status', ['completed', 'approved'])
        .gte('completed_at', monthStart.toISOString())
        .lte('completed_at', monthEnd.toISOString());

      const approvalRate = totalDecisions && totalDecisions > 0
        ? Math.round((approved! / totalDecisions) * 100)
        : 0;

      // Average duration
      const { data: completedCases } = await supabase
        .from('verification_cases')
        .select('started_at, completed_at')
        .eq('agent_id', user.id)
        .eq('status', 'completed')
        .not('started_at', 'is', null)
        .not('completed_at', 'is', null)
        .gte('completed_at', monthStart.toISOString())
        .lte('completed_at', monthEnd.toISOString());

      let averageDuration = 0;
      if (completedCases && completedCases.length > 0) {
        const durations = completedCases.map(c => {
          const start = new Date(c.started_at!).getTime();
          const end = new Date(c.completed_at!).getTime();
          return (end - start) / 1000 / 60; // minutes
        });
        averageDuration = Math.round(
          durations.reduce((a, b) => a + b, 0) / durations.length
        );
      }

      return {
        todayCompleted: todayCompleted || 0,
        monthCompleted: monthCompleted || 0,
        pendingReviews: pendingReviews || 0,
        approvalRate,
        averageDuration,
      };
    },
    enabled: !!user?.id,
  });
};

export const useAllCases = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['agent-all-cases', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('verification_cases')
        .select(`
          *,
          profiles!customer_id (
            full_name,
            email,
            phone,
            avatar_url
          )
        `)
        .eq('agent_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });
};
