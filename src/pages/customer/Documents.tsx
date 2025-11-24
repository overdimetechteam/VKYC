import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Shield, 
  ArrowLeft, 
  Upload, 
  CheckCircle, 
  FileText,
  Camera,
  AlertCircle,
  Eye,
  Trash2,
  Loader2
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useDropzone } from "react-dropzone";
import { useAuth } from "@/contexts/AuthContext";
import { useVerificationCase } from "@/hooks/useVerificationCase";
import { useDocumentUpload } from "@/hooks/useDocumentUpload";
import { useRealtimeDocuments } from "@/hooks/useRealtimeVerificationCase";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

interface DocumentType {
  id: string;
  title: string;
  description: string;
  icon: any;
  required: boolean;
  maxSize: number;
  acceptedFormats: string[];
}

const DOCUMENT_TYPES: DocumentType[] = [
  {
    id: "national_id",
    title: "National ID Card",
    description: "Front and back of your ID card",
    icon: FileText,
    required: true,
    maxSize: 5 * 1024 * 1024,
    acceptedFormats: ["image/jpeg", "image/png", "application/pdf"],
  },
  {
    id: "passport",
    title: "Passport",
    description: "Photo page of your passport",
    icon: FileText,
    required: false,
    maxSize: 5 * 1024 * 1024,
    acceptedFormats: ["image/jpeg", "image/png", "application/pdf"],
  },
  {
    id: "proof_of_address",
    title: "Proof of Address",
    description: "Utility bill or bank statement (less than 3 months old)",
    icon: FileText,
    required: true,
    maxSize: 5 * 1024 * 1024,
    acceptedFormats: ["image/jpeg", "image/png", "application/pdf"],
  },
  {
    id: "selfie",
    title: "Selfie Photo",
    description: "Recent photo of yourself holding your ID",
    icon: Camera,
    required: true,
    maxSize: 5 * 1024 * 1024,
    acceptedFormats: ["image/jpeg", "image/png"],
  },
];

const Documents = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: verificationCase, isLoading: caseLoading } = useVerificationCase();
  const { uploadDocument, uploadProgress, getDocumentUrl } = useDocumentUpload(verificationCase?.id);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFileName, setPreviewFileName] = useState<string>("");

  // Enable real-time updates for documents
  useRealtimeDocuments();

  useEffect(() => {
    if (!caseLoading && !verificationCase) {
      toast({
        title: "No verification case found",
        description: "Please create a verification case first",
        variant: "destructive",
      });
      navigate("/customer/dashboard");
    }
  }, [verificationCase, caseLoading, navigate, toast]);

  const handleFileDrop = async (documentType: string, acceptedFiles: File[], rejectedFiles: any[]) => {
    if (!verificationCase?.id) {
      toast({
        title: "Error",
        description: "No verification case found",
        variant: "destructive",
      });
      return;
    }

    // Handle rejected files
    if (rejectedFiles.length > 0) {
      rejectedFiles.forEach(({ file, errors }) => {
        const errorMessages = errors.map((e: any) => {
          if (e.code === "file-too-large") {
            return `File too large. Max size: 5MB`;
          }
          if (e.code === "file-invalid-type") {
            return "Invalid file type. Please upload JPG, PNG, or PDF";
          }
          return e.message;
        });

        toast({
          title: "Upload failed",
          description: errorMessages.join(", "),
          variant: "destructive",
        });
      });
    }

    // Handle accepted files
    for (const file of acceptedFiles) {
      try {
        await uploadDocument(file, documentType, verificationCase.id);
      } catch (error: any) {
        console.error('Upload error:', error);
      }
    }
  };

  const handleDeleteDocument = async (documentId: string, filePath: string) => {
    try {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('documents')
        .remove([filePath]);

      if (storageError) throw storageError;

      // Delete from database
      const { error: dbError } = await supabase
        .from('documents')
        .delete()
        .eq('id', documentId);

      if (dbError) throw dbError;

      toast({
        title: "Document deleted",
        description: "Document has been removed successfully",
      });

      // Invalidate queries to refetch case data
      queryClient.invalidateQueries({ queryKey: ['verification-case'] });
    } catch (error: any) {
      toast({
        title: "Delete failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handlePreview = async (filePath: string, fileName: string) => {
    try {
      const url = await getDocumentUrl(filePath);
      setPreviewUrl(url);
      setPreviewFileName(fileName);
    } catch (error: any) {
      toast({
        title: "Preview failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (caseLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const documents = verificationCase?.documents || [];
  const requiredTypes = DOCUMENT_TYPES.filter(d => d.required).map(d => d.id);
  const uploadedRequiredTypes = new Set(
    documents.filter(d => requiredTypes.includes(d.document_type)).map(d => d.document_type)
  );
  const completedRequired = uploadedRequiredTypes.size;
  const totalRequired = requiredTypes.length;
  const overallProgress = (completedRequired / totalRequired) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link to="/customer/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold">Document Upload</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Progress Overview */}
        <Card className="p-6 mb-8 shadow-card animate-fade-in">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold mb-1">Upload Your Documents</h2>
              <p className="text-muted-foreground">
                {completedRequired} of {totalRequired} required documents uploaded
              </p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-primary">{Math.round(overallProgress)}%</p>
              <p className="text-sm text-muted-foreground">Complete</p>
            </div>
          </div>
          <Progress value={overallProgress} className="h-3" />
        </Card>

        {/* Document Upload Zones */}
        <div className="space-y-6">
          {DOCUMENT_TYPES.map((docType, index) => {
            const typeDocuments = documents.filter(d => d.document_type === docType.id);
            return (
              <DocumentUploadZone
                key={docType.id}
                documentType={docType}
                uploadedDocuments={typeDocuments}
                uploadProgress={uploadProgress}
                onDrop={(files, rejected) => handleFileDrop(docType.id, files, rejected)}
                onDelete={handleDeleteDocument}
                onPreview={handlePreview}
                animationDelay={index * 0.1}
              />
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mt-8">
          <Button 
            size="lg" 
            className="flex-1 bg-primary hover:bg-primary/90"
            disabled={completedRequired < totalRequired}
            asChild
          >
            <Link to="/customer/booking">
              <CheckCircle className="h-5 w-5 mr-2" />
              Continue to Booking
            </Link>
          </Button>
          <Button 
            size="lg" 
            variant="outline"
            asChild
          >
            <Link to="/customer/dashboard">Save & Continue Later</Link>
          </Button>
        </div>

        {/* Help Text */}
        <Card className="p-6 mt-8 bg-muted/50">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold mb-2">Document Requirements</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Files must be clear and readable</li>
                <li>• Maximum file size: 5MB per document</li>
                <li>• Accepted formats: JPG, PNG, PDF</li>
                <li>• All corners of the document must be visible</li>
                <li>• No glare or shadows on the document</li>
              </ul>
            </div>
          </div>
        </Card>
      </div>

      {/* Preview Modal */}
      {previewUrl && (
        <FilePreviewModal
          url={previewUrl}
          fileName={previewFileName}
          onClose={() => {
            setPreviewUrl(null);
            setPreviewFileName("");
          }}
        />
      )}
    </div>
  );
};

interface DocumentUploadZoneProps {
  documentType: DocumentType;
  uploadedDocuments: any[];
  uploadProgress: Record<string, any>;
  onDrop: (files: File[], rejected: any[]) => void;
  onDelete: (documentId: string, filePath: string) => void;
  onPreview: (filePath: string, fileName: string) => void;
  animationDelay: number;
}

const DocumentUploadZone = ({
  documentType,
  uploadedDocuments,
  uploadProgress,
  onDrop,
  onDelete,
  onPreview,
  animationDelay
}: DocumentUploadZoneProps) => {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (accepted, rejected) => onDrop(accepted, rejected),
    accept: documentType.acceptedFormats.reduce((acc, format) => ({ ...acc, [format]: [] }), {}),
    maxSize: documentType.maxSize,
    multiple: true
  });

  const getStatusBadge = () => {
    if (uploadedDocuments.length === 0) {
      return { text: "Not Uploaded", className: "bg-muted text-muted-foreground" };
    }
    if (uploadedDocuments.some(d => d.status === 'verified')) {
      return { text: "Verified", className: "bg-success text-success-foreground" };
    }
    if (uploadedDocuments.some(d => d.status === 'rejected')) {
      return { text: "Rejected", className: "bg-destructive text-destructive-foreground" };
    }
    return { text: "Uploaded", className: "bg-primary text-primary-foreground" };
  };

  const statusBadge = getStatusBadge();

  return (
    <Card 
      className="p-6 shadow-card animate-slide-up"
      style={{ animationDelay: `${animationDelay}s` }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <documentType.icon className="h-6 w-6 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold">{documentType.title}</h3>
              {documentType.required && (
                <Badge variant="secondary" className="text-xs">Required</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{documentType.description}</p>
          </div>
        </div>
        <Badge variant="secondary" className={statusBadge.className}>
          {statusBadge.text}
        </Badge>
      </div>

      {/* Uploaded Files */}
      {uploadedDocuments.length > 0 && (
        <div className="space-y-3 mb-4">
          {uploadedDocuments.map(doc => {
            const progress = uploadProgress[doc.file_name];
            return (
              <div key={doc.id} className="border rounded-lg p-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                    <FileText className="h-8 w-8 text-muted-foreground" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{doc.file_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(doc.file_size / 1024).toFixed(1)} KB
                    </p>
                    
                    {progress && progress.status === 'uploading' && (
                      <div className="mt-2">
                        <Progress value={progress.progress} className="h-1.5" />
                        <p className="text-xs text-muted-foreground mt-1">{progress.progress}% uploaded</p>
                      </div>
                    )}

                    {doc.status === 'verified' && (
                      <div className="flex items-center gap-1 mt-1 text-success">
                        <CheckCircle className="h-4 w-4" />
                        <span className="text-sm font-medium">Verified by agent</span>
                      </div>
                    )}

                    {doc.status === 'rejected' && (
                      <div className="flex items-center gap-1 mt-1 text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        <span className="text-sm font-medium">Rejected - {doc.verification_notes}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onPreview(doc.file_path, doc.file_name)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onDelete(doc.id, doc.file_path)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all ${
          uploadedDocuments.length > 0 ? 'p-4' : 'p-8'
        } ${
          isDragActive
            ? "border-primary bg-primary/5 scale-[1.02]"
            : "border-border hover:border-primary/50 hover:bg-muted/50"
        }`}
      >
        <input {...getInputProps()} />
        {uploadedDocuments.length === 0 ? (
          <>
            <Upload className={`h-12 w-12 mx-auto mb-4 ${isDragActive ? "text-primary" : "text-muted-foreground"}`} />
            {isDragActive ? (
              <p className="text-primary font-medium">Drop files here...</p>
            ) : (
              <>
                <p className="text-foreground font-medium mb-2">
                  Drag & drop files here, or click to browse
                </p>
                <p className="text-sm text-muted-foreground">
                  Max 5MB • {documentType.acceptedFormats.map(f => f.split('/')[1].toUpperCase()).join(", ")}
                </p>
              </>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            <Upload className="h-4 w-4 inline mr-1" />
            {isDragActive ? "Drop to upload more files" : "Click or drop to add more files"}
          </p>
        )}
      </div>
    </Card>
  );
};

interface FilePreviewModalProps {
  url: string;
  fileName: string;
  onClose: () => void;
}

const FilePreviewModal = ({ url, fileName, onClose }: FilePreviewModalProps) => {
  return (
    <div 
      className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <Card 
        className="max-w-4xl w-full max-h-[90vh] overflow-auto shadow-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">{fileName}</h3>
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
          <div className="flex items-center justify-center bg-muted rounded-lg p-4">
            {url.includes('.pdf') ? (
              <iframe src={url} className="w-full h-[600px]" title={fileName} />
            ) : (
              <img src={url} alt={fileName} className="max-w-full max-h-[600px] object-contain" />
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Documents;
