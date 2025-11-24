import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

interface UploadProgress {
  fileName: string;
  progress: number;
  status: 'uploading' | 'success' | 'error';
  error?: string;
}

export const useDocumentUpload = (caseId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploadProgress, setUploadProgress] = useState<Record<string, UploadProgress>>({});

  const validateFile = (file: File): { valid: boolean; error?: string } => {
    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];

    if (file.size > maxSize) {
      return { valid: false, error: `File ${file.name} exceeds 5MB limit` };
    }

    if (!allowedTypes.includes(file.type)) {
      return { valid: false, error: `File ${file.name} has invalid type. Only JPG, PNG, and PDF are allowed` };
    }

    return { valid: true };
  };

  const uploadDocument = async (
    file: File,
    documentType: string,
    caseIdToUse: string
  ): Promise<void> => {
    if (!user?.id) {
      throw new Error('User not authenticated');
    }

    // Validate file
    const validation = validateFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Update progress
    setUploadProgress(prev => ({
      ...prev,
      [file.name]: { fileName: file.name, progress: 0, status: 'uploading' }
    }));

    try {
      // Create unique file path
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${documentType}_${Date.now()}.${fileExt}`;

      // Upload to storage
      const { error: uploadError, data: uploadData } = await supabase.storage
        .from('documents')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Update progress
      setUploadProgress(prev => ({
        ...prev,
        [file.name]: { fileName: file.name, progress: 50, status: 'uploading' }
      }));

      // Save document record to database
      const { error: dbError } = await supabase
        .from('documents')
        .insert([
          {
            case_id: caseIdToUse,
            document_type: documentType,
            file_name: file.name,
            file_path: fileName,
            file_size: file.size,
            mime_type: file.type,
            status: 'pending'
          }
        ]);

      if (dbError) {
        // If database insert fails, delete the uploaded file
        await supabase.storage.from('documents').remove([fileName]);
        throw dbError;
      }

      // Update progress to success
      setUploadProgress(prev => ({
        ...prev,
        [file.name]: { fileName: file.name, progress: 100, status: 'success' }
      }));

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ['verification-case'] });

      toast({
        title: 'Document uploaded',
        description: `${file.name} has been uploaded successfully`,
      });
    } catch (error: any) {
      setUploadProgress(prev => ({
        ...prev,
        [file.name]: {
          fileName: file.name,
          progress: 0,
          status: 'error',
          error: error.message
        }
      }));

      toast({
        title: 'Upload failed',
        description: error.message,
        variant: 'destructive',
      });

      throw error;
    }
  };

  const getDocumentUrl = async (filePath: string): Promise<string> => {
    const { data } = await supabase.storage
      .from('documents')
      .createSignedUrl(filePath, 3600); // 1 hour expiry

    return data?.signedUrl || '';
  };

  const clearProgress = () => {
    setUploadProgress({});
  };

  return {
    uploadDocument,
    uploadProgress,
    clearProgress,
    getDocumentUrl,
    validateFile,
  };
};
