-- Allow agents to update their own settings
CREATE POLICY "Agents can update their own settings"
ON public.agent_settings
FOR UPDATE
TO authenticated
USING (agent_id = auth.uid())
WITH CHECK (agent_id = auth.uid());

-- Allow agents to insert their own settings
CREATE POLICY "Agents can insert their own settings"
ON public.agent_settings
FOR INSERT
TO authenticated
WITH CHECK (agent_id = auth.uid());