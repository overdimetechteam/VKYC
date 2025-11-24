-- Create storage bucket for call recordings
INSERT INTO storage.buckets (id, name, public)
VALUES ('call-recordings', 'call-recordings', false)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for call recordings
CREATE POLICY "Agents can view call recordings"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'call-recordings' 
  AND auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role IN ('agent', 'admin')
  )
);

CREATE POLICY "System can upload call recordings"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'call-recordings'
  AND auth.uid() IS NOT NULL
);