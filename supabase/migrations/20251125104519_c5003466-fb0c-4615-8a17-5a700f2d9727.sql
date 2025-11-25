-- Drop existing foreign keys pointing to auth.users
ALTER TABLE verification_cases
DROP CONSTRAINT IF EXISTS verification_cases_customer_id_fkey,
DROP CONSTRAINT IF EXISTS verification_cases_agent_id_fkey,
DROP CONSTRAINT IF EXISTS fk_verification_cases_customer_id,
DROP CONSTRAINT IF EXISTS fk_verification_cases_agent_id;

-- Add correct foreign keys pointing to profiles.user_id
ALTER TABLE verification_cases
ADD CONSTRAINT verification_cases_customer_id_fkey
FOREIGN KEY (customer_id)
REFERENCES profiles(user_id)
ON DELETE CASCADE;

ALTER TABLE verification_cases
ADD CONSTRAINT verification_cases_agent_id_fkey
FOREIGN KEY (agent_id)
REFERENCES profiles(user_id)
ON DELETE SET NULL;