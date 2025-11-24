-- Allow authenticated users to view agent roles (needed for booking)
CREATE POLICY "Anyone can view agent roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (role = 'agent');

-- Allow authenticated users to view agent profiles (needed for booking)
CREATE POLICY "Anyone can view agent profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  user_id IN (
    SELECT user_id 
    FROM public.user_roles 
    WHERE role = 'agent'
  )
);