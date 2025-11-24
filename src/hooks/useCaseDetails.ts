import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useCaseDetails = (caseId: string) => {
  return useQuery({
    queryKey: ['case-details', caseId],
    queryFn: async () => {
      if (!caseId) throw new Error('Case ID is required');

      // First fetch the case
      const { data: caseData, error: caseError } = await supabase
        .from('verification_cases')
        .select('*')
        .eq('id', caseId)
        .single();

      if (caseError) throw caseError;

      // Fetch related customer profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', caseData.customer_id)
        .single();

      if (profileError) throw profileError;

      // Fetch documents
      const { data: documents, error: docsError } = await supabase
        .from('documents')
        .select('*')
        .eq('case_id', caseId);

      if (docsError) throw docsError;

      // Fetch questionnaire responses
      const { data: responses, error: responsesError } = await supabase
        .from('questionnaire_responses')
        .select('*')
        .eq('case_id', caseId);

      if (responsesError) throw responsesError;

      // Fetch verification checks
      const { data: checks, error: checksError } = await supabase
        .from('verification_checks')
        .select('*')
        .eq('case_id', caseId);

      if (checksError) throw checksError;

      return {
        ...caseData,
        profiles: profile,
        documents: documents || [],
        questionnaire_responses: responses || [],
        verification_checks: checks || []
      };
    },
    enabled: !!caseId,
  });
};
