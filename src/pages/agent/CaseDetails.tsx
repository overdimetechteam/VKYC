import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  ArrowLeft,
  User,
  Calendar,
  MapPin,
  FileText,
  Video,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Download,
  Share2,
  Clock,
  Shield
} from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const CaseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('summary');
  const [showDecisionDialog, setShowDecisionDialog] = useState(false);
  const [decision, setDecision] = useState<'approved' | 'rejected' | null>(null);
  const [notes, setNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  // Fetch case details
  const { data: caseData, isLoading: caseLoading } = useQuery({
    queryKey: ['case-details', id],
    queryFn: async () => {
      const { data: caseInfo, error } = await supabase
        .from('verification_cases')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;

      // Fetch customer profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, email, phone')
        .eq('user_id', caseInfo.customer_id)
        .single();
      
      return {
        ...caseInfo,
        profile
      };
    }
  });

  // Fetch documents
  const { data: documents } = useQuery({
    queryKey: ['case-documents', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('case_id', id)
        .order('uploaded_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  // Fetch questionnaire responses
  const { data: responses } = useQuery({
    queryKey: ['case-responses', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('questionnaire_responses')
        .select('*')
        .eq('case_id', id)
        .order('answered_at', { ascending: true });
      
      if (error) throw error;
      return data;
    }
  });

  // Fetch verification checks
  const { data: checks } = useQuery({
    queryKey: ['case-checks', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('verification_checks')
        .select('*')
        .eq('case_id', id)
        .order('checked_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  // Fetch call recordings
  const { data: recordings } = useQuery({
    queryKey: ['case-recordings', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('call_recordings')
        .select('*')
        .eq('case_id', id)
        .order('started_at', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  // Update case decision
  const updateCaseMutation = useMutation({
    mutationFn: async ({ decision, notes, rejectionReason }: { 
      decision: string;
      notes: string;
      rejectionReason?: string;
    }) => {
      const { error } = await supabase
        .from('verification_cases')
        .update({
          decision,
          status: decision === 'approved' ? 'completed' : 'rejected',
          agent_notes: notes,
          rejection_reason: rejectionReason || null,
          completed_at: new Date().toISOString()
        })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['case-details', id] });
      toast({
        title: 'Case updated',
        description: `Case has been ${decision}`,
      });
      setShowDecisionDialog(false);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to update case',
        variant: 'destructive',
      });
    }
  });

  const handleDecision = (dec: 'approved' | 'rejected') => {
    setDecision(dec);
    setShowDecisionDialog(true);
  };

  const confirmDecision = () => {
    if (!decision) return;
    updateCaseMutation.mutate({
      decision,
      notes,
      rejectionReason: decision === 'rejected' ? rejectionReason : undefined
    });
  };

  if (caseLoading) {
    return (
      <div className="container mx-auto py-6">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">Loading case details...</p>
        </Card>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="container mx-auto py-6">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">Case not found</p>
          <Button onClick={() => navigate('/agent/cases')} className="mt-4">
            Back to Cases
          </Button>
        </Card>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500';
      case 'rejected':
        return 'bg-red-500';
      case 'in_progress':
        return 'bg-blue-500';
      default:
        return 'bg-yellow-500';
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/agent/cases')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Case Details</h1>
            <p className="text-muted-foreground">
              Application ID: <code className="text-xs bg-muted px-2 py-1 rounded">{caseData.application_id}</code>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
          <Button variant="outline" size="sm">
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
        </div>
      </div>

      {/* Status Bar */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Badge className={cn('capitalize', getStatusColor(caseData.status))}>
              {caseData.status.replace('_', ' ')}
            </Badge>
            {caseData.decision && (
              <Badge variant={caseData.decision === 'approved' ? 'default' : 'destructive'}>
                {caseData.decision}
              </Badge>
            )}
            {caseData.risk_level && (
              <Badge variant="outline" className="capitalize">
                <Shield className="h-3 w-3 mr-1" />
                {caseData.risk_level} Risk
              </Badge>
            )}
          </div>
          {caseData.status !== 'completed' && caseData.status !== 'rejected' && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDecision('rejected')}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject
              </Button>
              <Button
                size="sm"
                onClick={() => handleDecision('approved')}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="questionnaire">Questionnaire</TabsTrigger>
          <TabsTrigger value="verification">Verification</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail</TabsTrigger>
        </TabsList>

        <TabsContent value="summary" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Info */}
            <Card className="p-4">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Customer Information
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Name</p>
                  <p className="font-medium">{caseData.profile?.full_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{caseData.profile?.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{caseData.profile?.phone || 'N/A'}</p>
                </div>
              </div>
            </Card>

            {/* Case Timeline */}
            <Card className="p-4">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                Timeline
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Created</p>
                  <p className="font-medium">{format(new Date(caseData.created_at), 'MMM dd, yyyy HH:mm')}</p>
                </div>
                {caseData.scheduled_at && (
                  <div>
                    <p className="text-sm text-muted-foreground">Scheduled</p>
                    <p className="font-medium">{format(new Date(caseData.scheduled_at), 'MMM dd, yyyy HH:mm')}</p>
                  </div>
                )}
                {caseData.started_at && (
                  <div>
                    <p className="text-sm text-muted-foreground">Started</p>
                    <p className="font-medium">{format(new Date(caseData.started_at), 'MMM dd, yyyy HH:mm')}</p>
                  </div>
                )}
                {caseData.completed_at && (
                  <div>
                    <p className="text-sm text-muted-foreground">Completed</p>
                    <p className="font-medium">{format(new Date(caseData.completed_at), 'MMM dd, yyyy HH:mm')}</p>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Verification Scores */}
          <Card className="p-4">
            <h3 className="font-semibold mb-4">Verification Scores</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Face Match</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-muted rounded-full h-3">
                    <div
                      className="bg-primary h-full rounded-full transition-all"
                      style={{ width: `${caseData.face_match_score || 0}%` }}
                    />
                  </div>
                  <span className="font-bold text-lg">{caseData.face_match_score || 0}%</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Liveness</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-muted rounded-full h-3">
                    <div
                      className="bg-primary h-full rounded-full transition-all"
                      style={{ width: `${caseData.liveness_score || 0}%` }}
                    />
                  </div>
                  <span className="font-bold text-lg">{caseData.liveness_score || 0}%</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Document Authenticity</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-muted rounded-full h-3">
                    <div
                      className="bg-primary h-full rounded-full transition-all"
                      style={{ width: `${caseData.document_authenticity_score || 0}%` }}
                    />
                  </div>
                  <span className="font-bold text-lg">{caseData.document_authenticity_score || 0}%</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Location */}
          {caseData.location_address && (
            <Card className="p-4">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                Location Verification
              </h3>
              <p className="text-sm mb-2">{caseData.location_address}</p>
              <p className="text-xs text-muted-foreground">
                Coordinates: {caseData.location_latitude}, {caseData.location_longitude}
              </p>
              {caseData.location_verified && (
                <Badge variant="default" className="mt-2">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Verified
                </Badge>
              )}
            </Card>
          )}

          {/* Agent Notes */}
          {caseData.agent_notes && (
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Agent Notes</h3>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{caseData.agent_notes}</p>
            </Card>
          )}

          {/* Rejection Reason */}
          {caseData.rejection_reason && (
            <Card className="p-4 border-destructive">
              <h3 className="font-semibold mb-2 text-destructive flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Rejection Reason
              </h3>
              <p className="text-sm">{caseData.rejection_reason}</p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="documents" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents?.map((doc) => (
              <Card key={doc.id} className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    <h4 className="font-medium text-sm">{doc.document_type}</h4>
                  </div>
                  <Badge variant={doc.status === 'verified' ? 'default' : 'outline'}>
                    {doc.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mb-3">{doc.file_name}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{format(new Date(doc.uploaded_at), 'MMM dd, yyyy')}</span>
                  <span>{(doc.file_size / 1024).toFixed(0)} KB</span>
                </div>
                {doc.verification_notes && (
                  <p className="text-xs mt-3 p-2 bg-muted rounded">{doc.verification_notes}</p>
                )}
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="questionnaire" className="space-y-4">
          {responses?.map((response, index) => (
            <Card key={response.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <p className="font-medium mb-2">{response.question_text}</p>
                  <p className="text-sm text-muted-foreground bg-muted p-3 rounded">
                    {response.answer || 'No answer provided'}
                  </p>
                  {response.answered_at && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Answered: {format(new Date(response.answered_at), 'MMM dd, yyyy HH:mm')}
                    </p>
                  )}
                </div>
              </div>
            </Card>
          ))}
          {(!responses || responses.length === 0) && (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No questionnaire responses yet</p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="verification" className="space-y-4">
          {checks?.map((check) => (
            <Card key={check.id} className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium capitalize">{check.check_type.replace('_', ' ')}</h4>
                <Badge variant={check.status === 'passed' ? 'default' : check.status === 'failed' ? 'destructive' : 'outline'}>
                  {check.status}
                </Badge>
              </div>
              {check.score !== null && (
                <div className="mb-3">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Score</span>
                    <span className="font-semibold">{check.score}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-primary h-full rounded-full transition-all"
                      style={{ width: `${check.score}%` }}
                    />
                  </div>
                </div>
              )}
              {check.result && (
                <p className="text-sm text-muted-foreground mb-2">{check.result}</p>
              )}
              <p className="text-xs text-muted-foreground">
                Checked: {format(new Date(check.checked_at), 'MMM dd, yyyy HH:mm')}
              </p>
            </Card>
          ))}
          {(!checks || checks.length === 0) && (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No verification checks performed yet</p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <Card className="p-4">
            <h3 className="font-semibold mb-4">Activity Log</h3>
            <div className="space-y-4">
              {recordings?.map((recording) => (
                <div key={recording.id} className="flex items-start gap-3 pb-4 border-b last:border-0">
                  <Video className="h-4 w-4 text-primary mt-1" />
                  <div className="flex-1">
                    <p className="font-medium">Video Call Recording</p>
                    <p className="text-sm text-muted-foreground">
                      Duration: {recording.duration_seconds ? `${Math.floor(recording.duration_seconds / 60)}:${(recording.duration_seconds % 60).toString().padStart(2, '0')}` : 'N/A'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(recording.started_at), 'MMM dd, yyyy HH:mm')}
                    </p>
                  </div>
                </div>
              ))}
              <div className="flex items-start gap-3 pb-4 border-b">
                <Calendar className="h-4 w-4 text-primary mt-1" />
                <div className="flex-1">
                  <p className="font-medium">Case Created</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(caseData.created_at), 'MMM dd, yyyy HH:mm')}
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Decision Dialog */}
      <AlertDialog open={showDecisionDialog} onOpenChange={setShowDecisionDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {decision === 'approved' ? 'Approve Case' : 'Reject Case'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {decision === 'approved' 
                ? 'Are you sure you want to approve this verification case?'
                : 'Please provide a reason for rejection.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-4 py-4">
            {decision === 'rejected' && (
              <div>
                <label className="text-sm font-medium mb-2 block">Rejection Reason</label>
                <Textarea
                  placeholder="Explain why this case is being rejected..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                />
              </div>
            )}
            <div>
              <label className="text-sm font-medium mb-2 block">Additional Notes</label>
              <Textarea
                placeholder="Add any additional notes about this decision..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDecision}
              disabled={decision === 'rejected' && !rejectionReason}
              className={decision === 'rejected' ? 'bg-destructive' : ''}
            >
              Confirm {decision === 'approved' ? 'Approval' : 'Rejection'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CaseDetails;
