-- Add foreign key relationship between verification_cases and profiles
ALTER TABLE verification_cases
ADD CONSTRAINT fk_verification_cases_customer_id 
FOREIGN KEY (customer_id) 
REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add foreign key for agent_id as well
ALTER TABLE verification_cases
ADD CONSTRAINT fk_verification_cases_agent_id 
FOREIGN KEY (agent_id) 
REFERENCES auth.users(id) ON DELETE SET NULL;