-- Allow customers to update their own verification cases for booking purposes
CREATE POLICY "Customers can update their own case scheduling" 
ON public.verification_cases 
FOR UPDATE 
USING (auth.uid() = customer_id)
WITH CHECK (auth.uid() = customer_id);