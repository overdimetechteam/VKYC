import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const useVerificationCase = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['verification-case', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data: cases, error } = await supabase
        .from('verification_cases')
        .select(`
          *,
          documents (
            id,
            document_type,
            status,
            uploaded_at,
            verified_at
          )
        `)
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return cases;
    },
    enabled: !!user?.id,
  });
};

export const useCustomerProfile = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['customer-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });
};

export const calculateProgress = (verificationCase: any) => {
  if (!verificationCase) return 0;

  let progress = 25; // Base for account creation

  // Check documents uploaded
  const documents = verificationCase.documents || [];
  if (documents.length > 0) {
    progress += 25;
  }

  // Check if appointment scheduled
  if (verificationCase.scheduled_at) {
    progress += 25;
  }

  // Check if verification completed
  if (verificationCase.status === 'completed' || verificationCase.status === 'approved') {
    progress = 100;
  } else if (verificationCase.status === 'in-progress') {
    progress += 15;
  }

  return Math.min(progress, 100);
};
