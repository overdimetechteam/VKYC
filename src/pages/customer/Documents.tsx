import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Shield, 
  ArrowLeft, 
  Upload, 
  CheckCircle, 
  X, 
  FileText,
  Camera,
  AlertCircle,
  Eye,
  Trash2
} from "lucide-react";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useDropzone } from "react-dropzone";

interface UploadedFile {
  id: string;
  file: File;
  preview: string;
  progress: number;
  status: "uploading" | "completed" | "verified" | "rejected";
  rejectionReason?: string;
}

interface DocumentType {
  id: string;
  title: string;
  description: string;
  icon: any;
  required: boolean;
  maxSize: number;
  acceptedFormats: string[];
  files: UploadedFile[];
}

const Documents = () => {
  const { toast } = useToast();
  const [documents, setDocuments] = useState<DocumentType[]>([
    {
      id: "national-id",
      title: "National ID Card",
      description: "Front and back of your ID card",
      icon: FileText,
      required: true,
      maxSize: 5 * 1024 * 1024, // 5MB
      acceptedFormats: ["image/jpeg", "image/png", "application/pdf"],
      files: []
    },
    {
      id: "passport",
      title: "Passport",
      description: "Photo page of your passport",
      icon: FileText,
      required: false,
      maxSize: 5 * 1024 * 1024,
      acceptedFormats: ["image/jpeg", "image/png", "application/pdf"],
      files: []
    },
    {
      id: "proof-address",
      title: "Proof of Address",
      description: "Utility bill or bank statement (less than 3 months old)",
      icon: FileText,
      required: true,
      maxSize: 5 * 1024 * 1024,
      acceptedFormats: ["image/jpeg", "image/png", "application/pdf"],
      files: []
    },
    {
      id: "selfie",
      title: "Selfie Photo",
      description: "Recent photo of yourself holding your ID",
      icon: Camera,
      required: true,
      maxSize: 5 * 1024 * 1024,
      acceptedFormats: ["image/jpeg", "image/png"],
      files: []
    }
  ]);

  const [previewFile, setPreviewFile] = useState<UploadedFile | null>(null);

  const simulateUpload = (documentId: string, fileId: string) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      
      setDocuments(prev => prev.map(doc => {
        if (doc.id === documentId) {
          return {
            ...doc,
            files: doc.files.map(f => {
              if (f.id === fileId) {
                if (progress >= 100) {
                  clearInterval(interval);
                  return { ...f, progress: 100, status: "completed" as const };
                }
                return { ...f, progress };
              }
              return f;
            })
          };
        }
        return doc;
      }));
    }, 200);
  };

  const handleFileDrop = (documentId: string, acceptedFiles: File[], rejectedFiles: any[]) => {
    const document = documents.find(d => d.id === documentId);
    if (!document) return;

    // Handle rejected files
    if (rejectedFiles.length > 0) {
      rejectedFiles.forEach(({ file, errors }) => {
        const errorMessages = errors.map((e: any) => {
          if (e.code === "file-too-large") {
            return `File too large. Max size: ${document.maxSize / (1024 * 1024)}MB`;
          }
          if (e.code === "file-invalid-type") {
            return "Invalid file type. Please upload JPG, PNG, or PDF";
          }
          return e.message;
        });

        toast({
          title: "Upload failed",
          description: errorMessages.join(", "),
          variant: "destructive"
        });
      });
    }

    // Handle accepted files
    acceptedFiles.forEach(file => {
      const fileId = `${documentId}-${Date.now()}-${Math.random()}`;
      const newFile: UploadedFile = {
        id: fileId,
        file,
        preview: URL.createObjectURL(file),
        progress: 0,
        status: "uploading"
      };

      setDocuments(prev => prev.map(doc => {
        if (doc.id === documentId) {
          return {
            ...doc,
            files: [...doc.files, newFile]
          };
        }
        return doc;
      }));

      // Simulate upload
      simulateUpload(documentId, fileId);

      toast({
        title: "Upload started",
        description: `Uploading ${file.name}...`
      });
    });
  };

  const removeFile = (documentId: string, fileId: string) => {
    setDocuments(prev => prev.map(doc => {
      if (doc.id === documentId) {
        const file = doc.files.find(f => f.id === fileId);
        if (file) {
          URL.revokeObjectURL(file.preview);
        }
        return {
          ...doc,
          files: doc.files.filter(f => f.id !== fileId)
        };
      }
      return doc;
    }));

    toast({
      title: "File removed",
      description: "Document has been removed"
    });
  };

  const getDocumentStatus = (doc: DocumentType) => {
    if (doc.files.length === 0) return "not-uploaded";
    if (doc.files.some(f => f.status === "uploading")) return "uploading";
    if (doc.files.some(f => f.status === "verified")) return "verified";
    if (doc.files.some(f => f.status === "rejected")) return "rejected";
    if (doc.files.every(f => f.status === "completed")) return "completed";
    return "not-uploaded";
  };

  const getStatusBadge = (status: string) => {
    const configs = {
      "not-uploaded": { text: "Not Uploaded", className: "bg-muted text-muted-foreground" },
      "uploading": { text: "Uploading", className: "bg-warning text-warning-foreground" },
      "completed": { text: "Uploaded", className: "bg-primary text-primary-foreground" },
      "verified": { text: "Verified", className: "bg-success text-success-foreground" },
      "rejected": { text: "Rejected", className: "bg-destructive text-destructive-foreground" }
    };
    return configs[status as keyof typeof configs] || configs["not-uploaded"];
  };

  const totalRequired = documents.filter(d => d.required).length;
  const completedRequired = documents.filter(d => d.required && d.files.length > 0).length;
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
          {documents.map((doc, index) => (
            <DocumentUploadZone
              key={doc.id}
              document={doc}
              status={getDocumentStatus(doc)}
              statusBadge={getStatusBadge(getDocumentStatus(doc))}
              onDrop={(files, rejected) => handleFileDrop(doc.id, files, rejected)}
              onRemove={(fileId) => removeFile(doc.id, fileId)}
              onPreview={(file) => setPreviewFile(file)}
              animationDelay={index * 0.1}
            />
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mt-8">
          <Button 
            size="lg" 
            className="flex-1 bg-primary hover:bg-primary/90"
            disabled={completedRequired < totalRequired}
          >
            <CheckCircle className="h-5 w-5 mr-2" />
            Submit Documents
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
      {previewFile && (
        <FilePreviewModal
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}
    </div>
  );
};

interface DocumentUploadZoneProps {
  document: DocumentType;
  status: string;
  statusBadge: { text: string; className: string };
  onDrop: (files: File[], rejected: any[]) => void;
  onRemove: (fileId: string) => void;
  onPreview: (file: UploadedFile) => void;
  animationDelay: number;
}

const DocumentUploadZone = ({
  document,
  status,
  statusBadge,
  onDrop,
  onRemove,
  onPreview,
  animationDelay
}: DocumentUploadZoneProps) => {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (accepted, rejected) => onDrop(accepted, rejected),
    accept: document.acceptedFormats.reduce((acc, format) => ({ ...acc, [format]: [] }), {}),
    maxSize: document.maxSize,
    multiple: true
  });

  return (
    <Card 
      className="p-6 shadow-card animate-slide-up"
      style={{ animationDelay: `${animationDelay}s` }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            <document.icon className="h-6 w-6 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold">{document.title}</h3>
              {document.required && (
                <Badge variant="secondary" className="text-xs">Required</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{document.description}</p>
          </div>
        </div>
        <Badge variant="secondary" className={statusBadge.className}>
          {statusBadge.text}
        </Badge>
      </div>

      {/* Upload Zone */}
      {document.files.length === 0 ? (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all ${
            isDragActive
              ? "border-primary bg-primary/5 scale-[1.02]"
              : "border-border hover:border-primary/50 hover:bg-muted/50"
          }`}
        >
          <input {...getInputProps()} />
          <Upload className={`h-12 w-12 mx-auto mb-4 ${isDragActive ? "text-primary" : "text-muted-foreground"}`} />
          {isDragActive ? (
            <p className="text-primary font-medium">Drop files here...</p>
          ) : (
            <>
              <p className="text-foreground font-medium mb-2">
                Drag & drop files here, or click to browse
              </p>
              <p className="text-sm text-muted-foreground">
                Max {document.maxSize / (1024 * 1024)}MB • {document.acceptedFormats.map(f => f.split('/')[1].toUpperCase()).join(", ")}
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Uploaded Files */}
          <div className="space-y-3">
            {document.files.map(file => (
              <div key={file.id} className="border rounded-lg p-4">
                <div className="flex items-center gap-4">
                  {/* Preview Thumbnail */}
                  <div className="w-16 h-16 rounded bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                    {file.file.type.startsWith("image/") ? (
                      <img 
                        src={file.preview} 
                        alt="Preview" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FileText className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{file.file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(file.file.size / 1024).toFixed(1)} KB
                    </p>
                    
                    {/* Progress Bar */}
                    {file.status === "uploading" && (
                      <div className="mt-2">
                        <Progress value={file.progress} className="h-1.5" />
                        <p className="text-xs text-muted-foreground mt-1">{file.progress}% uploaded</p>
                      </div>
                    )}

                    {/* Status */}
                    {file.status === "completed" && (
                      <div className="flex items-center gap-1 mt-1 text-success">
                        <CheckCircle className="h-4 w-4" />
                        <span className="text-sm font-medium">Upload complete</span>
                      </div>
                    )}

                    {file.status === "verified" && (
                      <div className="flex items-center gap-1 mt-1 text-success">
                        <CheckCircle className="h-4 w-4" />
                        <span className="text-sm font-medium">Verified by agent</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onPreview(file)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onRemove(file.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Add More Button */}
          <div
            {...getRootProps()}
            className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all mt-3 hover:border-primary/50 hover:bg-muted/50"
          >
            <input {...getInputProps()} />
            <p className="text-sm text-muted-foreground">
              <Upload className="h-4 w-4 inline mr-1" />
              Add more files
            </p>
          </div>
        </>
      )}
    </Card>
  );
};

interface FilePreviewModalProps {
  file: UploadedFile;
  onClose: () => void;
}

const FilePreviewModal = ({ file, onClose }: FilePreviewModalProps) => {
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
            <div>
              <h3 className="text-lg font-semibold">{file.file.name}</h3>
              <p className="text-sm text-muted-foreground">
                {(file.file.size / 1024).toFixed(1)} KB • {file.file.type}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Preview */}
          <div className="bg-muted rounded-lg p-4 flex items-center justify-center min-h-[400px]">
            {file.file.type.startsWith("image/") ? (
              <img 
                src={file.preview} 
                alt="Preview" 
                className="max-w-full max-h-[600px] object-contain rounded"
              />
            ) : (
              <div className="text-center">
                <FileText className="h-24 w-24 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">PDF preview not available</p>
                <p className="text-sm text-muted-foreground mt-2">
                  File will be reviewed by verification agent
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Documents;
