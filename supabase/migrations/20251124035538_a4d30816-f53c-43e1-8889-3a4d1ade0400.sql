-- Helper function to assign agent role to a user
-- This allows you to easily convert a customer account to an agent account

COMMENT ON TABLE user_roles IS 'To create an agent account: 1) Sign up normally as a customer, 2) Use the helper query below to promote them to agent';

-- Example usage after signing up:
-- To find a user's ID, query: SELECT id, email FROM auth.users WHERE email = 'agent@example.com';
-- Then run: UPDATE user_roles SET role = 'agent' WHERE user_id = '<user_id_here>';