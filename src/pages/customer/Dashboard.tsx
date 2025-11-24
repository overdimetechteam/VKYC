import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle, 
  Clock, 
  FileText, 
  Video, 
  Upload, 
  Calendar,
  LogOut,
  Shield,
  User,
  Loader2
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useVerificationCase, useCustomerProfile, calculateProgress } from "@/hooks/useVerificationCase";
import { useRealtimeVerificationCase, useRealtimeDocuments } from "@/hooks/useRealtimeVerificationCase";
import { format } from "date-fns";
import { CreateVerificationCase } from "@/components/CreateVerificationCase";

const CustomerDashboard = () => {
  const { signOut } = useAuth();
  const { data: verificationCase, isLoading: caseLoading } = useVerificationCase();
  const { data: profile, isLoading: profileLoading } = useCustomerProfile();

  // Enable real-time updates
  useRealtimeVerificationCase();
  useRealtimeDocuments();

  type VerificationStatus = "pending" | "in-progress" | "completed" | "rejected" | "approved";
  
  const verificationStatus: VerificationStatus = (verificationCase?.status as VerificationStatus) || "pending";
  const progressPercentage = calculateProgress(verificationCase);
  const documents = verificationCase?.documents || [];
  
  const handleLogout = async () => {
    await signOut();
  };

  const getStatusBadge = (status: VerificationStatus) => {
    const statusConfig = {
      pending: { className: "bg-muted text-muted-foreground", text: "Pending" },
      "in-progress": { className: "bg-warning text-warning-foreground", text: "In Progress" },
      completed: { className: "bg-success text-success-foreground", text: "Completed" },
      approved: { className: "bg-success text-success-foreground", text: "Approved" },
      rejected: { className: "bg-destructive text-destructive-foreground", text: "Rejected" }
    };
    return statusConfig[status];
  };

  if (caseLoading || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const firstName = profile?.full_name?.split(' ')[0] || 'User';
  const documentsUploaded = documents.filter(d => d.status !== 'pending').length;
  const totalDocuments = documents.length || 3;
  const hasScheduledAppointment = !!verificationCase?.scheduled_at;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">SecureKYC</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4" />
              <span className="font-medium">{profile?.full_name || 'User'}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold mb-2">Welcome back, {firstName}!</h1>
          <p className="text-muted-foreground">
            {verificationCase 
              ? "Complete your verification to unlock full access" 
              : "Start your verification journey by creating a verification case"}
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {!verificationCase ? (
            <div className="lg:col-span-3 flex items-center justify-center py-12">
              <CreateVerificationCase />
            </div>
          ) : (
            <>
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-6">
            {/* Verification Status */}
            <Card className="p-6 shadow-card animate-slide-up">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Verification Status</h2>
                  <p className="text-sm text-muted-foreground">
                    Application ID: {verificationCase?.application_id || 'Not created yet'}
                  </p>
                </div>
                <Badge 
                  variant="secondary"
                  className={getStatusBadge(verificationStatus).className}
                >
                  {getStatusBadge(verificationStatus).text}
                </Badge>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Overall Progress</span>
                    <span className="font-medium">{progressPercentage}%</span>
                  </div>
                  <Progress value={progressPercentage} className="h-2" />
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                      <CheckCircle className="h-5 w-5 text-success" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Registered</p>
                      <p className="text-xs text-muted-foreground">Account created</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full ${documentsUploaded > 0 ? 'bg-success/10' : 'bg-muted'} flex items-center justify-center`}>
                      {documentsUploaded > 0 ? (
                        <CheckCircle className="h-5 w-5 text-success" />
                      ) : (
                        <Clock className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium">Documents</p>
                      <p className="text-xs text-muted-foreground">
                        {documentsUploaded} of {totalDocuments} uploaded
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full ${hasScheduledAppointment ? 'bg-success/10' : 'bg-muted'} flex items-center justify-center`}>
                      {hasScheduledAppointment ? (
                        <CheckCircle className="h-5 w-5 text-success" />
                      ) : (
                        <Clock className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium">Appointment</p>
                      <p className="text-xs text-muted-foreground">
                        {hasScheduledAppointment ? 'Scheduled' : 'Not scheduled'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full ${verificationStatus === 'completed' || verificationStatus === 'approved' ? 'bg-success/10' : 'bg-muted'} flex items-center justify-center`}>
                      {verificationStatus === 'completed' || verificationStatus === 'approved' ? (
                        <CheckCircle className="h-5 w-5 text-success" />
                      ) : (
                        <Video className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium">Video Call</p>
                      <p className="text-xs text-muted-foreground">
                        {verificationStatus === 'in-progress' ? 'In Progress' : 
                         verificationStatus === 'completed' || verificationStatus === 'approved' ? 'Completed' : 
                         'Pending'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Quick Actions */}
            <div className="grid md:grid-cols-2 gap-4">
              <Link to="/customer/documents">
                <Card className="p-6 shadow-card hover:shadow-elevated transition-all duration-300 cursor-pointer border-border hover:border-primary/50">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Upload className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">Upload Documents</h3>
                      <p className="text-sm text-muted-foreground">Add or update your identity documents</p>
                    </div>
                  </div>
                </Card>
              </Link>

              <Link to="/customer/booking">
                <Card className="p-6 shadow-card hover:shadow-elevated transition-all duration-300 cursor-pointer border-border hover:border-primary/50">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Calendar className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">Book Appointment</h3>
                      <p className="text-sm text-muted-foreground">Schedule your video verification call</p>
                    </div>
                  </div>
                </Card>
              </Link>
            </div>

            {/* Recent Activity */}
            <Card className="p-6 shadow-card">
              <h2 className="text-xl font-semibold mb-4">Recent Activity</h2>
              <div className="space-y-4">
                {verificationCase ? (
                  <>
                    {verificationCase.created_at && (
                      <div className="flex items-start gap-3 pb-4 border-b">
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-success">
                          <CheckCircle className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">Verification case created</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(verificationCase.created_at), 'MMM dd, yyyy')}
                          </p>
                        </div>
                      </div>
                    )}
                    {documents.length > 0 && (
                      <div className="flex items-start gap-3 pb-4 border-b">
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-primary">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {documentsUploaded} document{documentsUploaded !== 1 ? 's' : ''} uploaded
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {documents[0]?.uploaded_at && format(new Date(documents[0].uploaded_at), 'MMM dd, yyyy')}
                          </p>
                        </div>
                      </div>
                    )}
                    {verificationCase.scheduled_at && (
                      <div className="flex items-start gap-3 pb-4 border-b last:border-0">
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-primary">
                          <Calendar className="h-4 w-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">Appointment scheduled</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(verificationCase.scheduled_at), 'MMM dd, yyyy')}
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No recent activity yet
                  </p>
                )}
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Next Appointment */}
            {verificationCase?.scheduled_at && (
              <Card className="p-6 shadow-card bg-gradient-to-br from-primary to-primary-glow text-primary-foreground">
                <div className="flex items-center gap-2 mb-4">
                  <Video className="h-5 w-5" />
                  <h3 className="font-semibold">Upcoming Call</h3>
                </div>
                <div className="space-y-2">
                  <p className="text-2xl font-bold">
                    {format(new Date(verificationCase.scheduled_at), 'MMM dd, yyyy')}
                  </p>
                  <p className="text-sm opacity-90">
                    {format(new Date(verificationCase.scheduled_at), 'h:mm a')}
                  </p>
                  {verificationCase.agent_id && (
                    <p className="text-sm opacity-90">Agent: Assigned</p>
                  )}
                </div>
                {verificationCase.status === 'in-progress' && (
                  <Button variant="secondary" className="w-full mt-4" asChild>
                    <Link to="/customer/video-call">Join Call</Link>
                  </Button>
                )}
              </Card>
            )}

            {/* Document Checklist */}
            <Card className="p-6 shadow-card">
              <h3 className="font-semibold mb-4">Document Checklist</h3>
              <div className="space-y-3">
                {documents.length > 0 ? (
                  documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between">
                      <span className="text-sm capitalize">{doc.document_type.replace('_', ' ')}</span>
                      <Badge 
                        variant="default" 
                        className={
                          doc.status === 'verified' 
                            ? 'bg-success' 
                            : doc.status === 'rejected' 
                            ? 'bg-destructive' 
                            : 'bg-warning'
                        }
                      >
                        {doc.status === 'verified' && <CheckCircle className="h-3 w-3 mr-1" />}
                        {doc.status === 'verified' ? 'Verified' : doc.status === 'rejected' ? 'Rejected' : 'Pending'}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-2">
                    No documents uploaded yet
                  </p>
                )}
              </div>
            </Card>

            {/* Help & Support */}
            <Card className="p-6 shadow-card">
              <h3 className="font-semibold mb-2">Need Help?</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Our support team is here to assist you 24/7
              </p>
              <Button variant="outline" className="w-full">
                Contact Support
              </Button>
            </Card>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;
