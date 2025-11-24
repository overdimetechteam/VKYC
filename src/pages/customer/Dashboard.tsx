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
  User
} from "lucide-react";
import { Link } from "react-router-dom";

const CustomerDashboard = () => {
  type VerificationStatus = "pending" | "in-progress" | "completed" | "rejected";
  const verificationStatus: VerificationStatus = "pending";
  const progressPercentage = 60;

  const getStatusBadge = (status: VerificationStatus) => {
    const statusConfig = {
      pending: { className: "bg-muted text-muted-foreground", text: "Pending" },
      "in-progress": { className: "bg-warning text-warning-foreground", text: "In Progress" },
      completed: { className: "bg-success text-success-foreground", text: "Completed" },
      rejected: { className: "bg-destructive text-destructive-foreground", text: "Rejected" }
    };
    return statusConfig[status];
  };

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
              <span className="font-medium">John Doe</span>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/">
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold mb-2">Welcome back, John!</h1>
          <p className="text-muted-foreground">Complete your verification to unlock full access</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Verification Status */}
            <Card className="p-6 shadow-card animate-slide-up">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Verification Status</h2>
                  <p className="text-sm text-muted-foreground">Application ID: #KYC-2024-001</p>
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
                    <div className="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center">
                      <CheckCircle className="h-5 w-5 text-success" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Documents</p>
                      <p className="text-xs text-muted-foreground">3 of 3 uploaded</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
                      <Clock className="h-5 w-5 text-warning" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Appointment</p>
                      <p className="text-xs text-muted-foreground">Scheduled</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                      <Video className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Video Call</p>
                      <p className="text-xs text-muted-foreground">Pending</p>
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
                {[
                  { icon: FileText, text: "Documents uploaded successfully", time: "2 hours ago", color: "text-success" },
                  { icon: Calendar, text: "Appointment scheduled for Dec 28, 2024", time: "3 hours ago", color: "text-primary" },
                  { icon: CheckCircle, text: "Account verification email sent", time: "1 day ago", color: "text-success" }
                ].map((activity, index) => (
                  <div key={index} className="flex items-start gap-3 pb-4 border-b last:border-0">
                    <div className={`w-8 h-8 rounded-full bg-muted flex items-center justify-center ${activity.color}`}>
                      <activity.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{activity.text}</p>
                      <p className="text-xs text-muted-foreground">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Next Appointment */}
            <Card className="p-6 shadow-card bg-gradient-to-br from-primary to-primary-glow text-primary-foreground">
              <div className="flex items-center gap-2 mb-4">
                <Video className="h-5 w-5" />
                <h3 className="font-semibold">Upcoming Call</h3>
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-bold">Dec 28, 2024</p>
                <p className="text-sm opacity-90">2:00 PM - 2:30 PM</p>
                <p className="text-sm opacity-90">Agent: Sarah Williams</p>
              </div>
              <Button variant="secondary" className="w-full mt-4" asChild>
                <Link to="/customer/video-call">Join Call</Link>
              </Button>
            </Card>

            {/* Document Checklist */}
            <Card className="p-6 shadow-card">
              <h3 className="font-semibold mb-4">Document Checklist</h3>
              <div className="space-y-3">
                {[
                  { name: "National ID", status: "verified" },
                  { name: "Proof of Address", status: "verified" },
                  { name: "Selfie Photo", status: "verified" }
                ].map((doc, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm">{doc.name}</span>
                    <Badge variant="default" className="bg-success">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Verified
                    </Badge>
                  </div>
                ))}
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
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;
