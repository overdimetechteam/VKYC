import { useRef, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useCallRecording = (caseId: string) => {
  const { toast } = useToast();
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const recordingStartTimeRef = useRef<Date | null>(null);

  const startRecording = useCallback(async (stream: MediaStream) => {
    try {
      // Create MediaRecorder
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 2500000, // 2.5 Mbps
      });

      recordedChunksRef.current = [];
      recordingStartTimeRef.current = new Date();

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        await saveRecording();
      };

      mediaRecorder.start(1000); // Collect data every second
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);

      // Create recording entry in database
      const { data, error } = await supabase
        .from('call_recordings')
        .insert({
          case_id: caseId,
          recording_path: `recordings/${caseId}_${Date.now()}.webm`,
          started_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;
      setRecordingId(data.id);

      console.log('Recording started:', data.id);
    } catch (error) {
      console.error('Failed to start recording:', error);
      toast({
        title: "Recording Error",
        description: "Failed to start call recording",
        variant: "destructive"
      });
    }
  }, [caseId, toast]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      console.log('Recording stopped');
    }
  }, [isRecording]);

  const saveRecording = async () => {
    try {
      if (recordedChunksRef.current.length === 0 || !recordingId) {
        console.log('No recording data to save');
        return;
      }

      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      const fileName = `recordings/${caseId}_${Date.now()}.webm`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('call-recordings')
        .upload(fileName, blob, {
          contentType: 'video/webm',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Update recording entry with metadata
      const durationSeconds = recordingStartTimeRef.current
        ? Math.floor((new Date().getTime() - recordingStartTimeRef.current.getTime()) / 1000)
        : 0;

      const { error: updateError } = await supabase
        .from('call_recordings')
        .update({
          recording_path: fileName,
          ended_at: new Date().toISOString(),
          duration_seconds: durationSeconds,
          file_size: blob.size
        })
        .eq('id', recordingId);

      if (updateError) throw updateError;

      console.log('Recording saved successfully:', fileName);
      toast({
        title: "Recording Saved",
        description: "Call recording has been saved successfully",
      });
    } catch (error) {
      console.error('Failed to save recording:', error);
      toast({
        title: "Save Error",
        description: "Failed to save call recording",
        variant: "destructive"
      });
    }
  };

  return {
    isRecording,
    startRecording,
    stopRecording
  };
};
