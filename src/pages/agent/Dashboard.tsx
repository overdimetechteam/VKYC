import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Shield,
  Video,
  Clock,
  CheckCircle,
  User,
  Calendar,
  TrendingUp,
  AlertCircle,
  LogOut,
  Phone,
  FileText,
  Timer,
  Users,
  Activity,
  Loader2,
  Settings
} from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useTodaySchedule, useActiveCases, useCustomerQueue, useAgentStats } from "@/hooks/useAgentDashboard";
import { useCustomerProfile } from "@/hooks/useVerificationCase";
import { useRealtimeAgentUpdates } from "@/hooks/useRealtimeAgentUpdates";

const AgentDashboard = () => {
  const [selectedTab, setSelectedTab] = useState("today");
  const { user, userRole } = useAuth();
  const { data: profile } = useCustomerProfile();

  // Fetch real data from database
  const { data: todaySchedule = [], isLoading: scheduleLoading } = useTodaySchedule();
  const { data: activeCases = [], isLoading: casesLoading } = useActiveCases();
  const { data: queueCustomers = [], isLoading: queueLoading } = useCustomerQueue();
  const { data: stats, isLoading: statsLoading } = useAgentStats();

  // Enable real-time updates for agents
  useRealtimeAgentUpdates();

  const isLoading = scheduleLoading || casesLoading || queueLoading || statsLoading;

  const getRiskBadge = (risk: string | null) => {
    const configs = {
      low: { text: "Low Risk", className: "bg-success/10 text-success" },
      medium: { text: "Medium Risk", className: "bg-warning/10 text-warning" },
      high: { text: "High Risk", className: "bg-destructive/10 text-destructive" },
      null: { text: "Unknown", className: "bg-muted text-muted-foreground" }
    };
    return configs[(risk || 'null') as keyof typeof configs];
  };

  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      'pending': 'Pending',
      'scheduled': 'Upcoming',
      'in-progress': 'Active',
      'completed': 'Completed',
      'approved': 'Approved',
      'rejected': 'Rejected'
    };
    return statusMap[status] || status;
  };

  const getStatusVariant = (status: string): "upcoming" | "active" | "completed" => {
    if (status === 'in-progress') return 'active';
    if (status === 'completed' || status === 'approved' || status === 'rejected') return 'completed';
    return 'upcoming';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">Agent Dashboard</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/agent/cases">
              <Button variant="ghost" size="sm">
                <FileText className="h-4 w-4 mr-2" />
                Cases
              </Button>
            </Link>
            <Link to="/agent/schedule">
              <Button variant="outline" size="sm">
                <Calendar className="h-4 w-4 mr-2" />
                Manage Schedule
              </Button>
            </Link>
            {userRole === 'admin' && (
              <Link to="/admin/agents">
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  Manage Agents
                </Button>
              </Link>
            )}
            <Badge variant="secondary" className="bg-success/10 text-success">
              <Activity className="h-3 w-3 mr-1" />
              Online
            </Badge>
            <div className="flex items-center gap-2 text-sm">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                  {profile?.full_name?.split(' ').map(n => n[0]).join('') || 'AG'}
                </AvatarFallback>
              </Avatar>
              <span className="font-medium">{profile?.full_name || 'Agent'}</span>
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
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="p-6 shadow-card animate-fade-in">
            <div className="flex items-center justify-between mb-2">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-primary" />
              </div>
              <TrendingUp className="h-5 w-5 text-success" />
            </div>
            <p className="text-3xl font-bold mb-1">{stats?.todayCompleted || 0}</p>
            <p className="text-sm text-muted-foreground">Calls Completed Today</p>
          </Card>

          <Card className="p-6 shadow-card animate-fade-in" style={{ animationDelay: "0.1s" }}>
            <div className="flex items-center justify-between mb-2">
              <div className="w-12 h-12 rounded-lg bg-warning/10 flex items-center justify-center">
                <FileText className="h-6 w-6 text-warning" />
              </div>
            </div>
            <p className="text-3xl font-bold mb-1">{stats?.pendingReviews || 0}</p>
            <p className="text-sm text-muted-foreground">Pending Reviews</p>
          </Card>

          <Card className="p-6 shadow-card animate-fade-in" style={{ animationDelay: "0.2s" }}>
            <div className="flex items-center justify-between mb-2">
              <div className="w-12 h-12 rounded-lg bg-success/10 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-success" />
              </div>
            </div>
            <p className="text-3xl font-bold mb-1">{stats?.approvalRate || 0}%</p>
            <p className="text-sm text-muted-foreground">Approval Rate</p>
            <Progress value={stats?.approvalRate || 0} className="h-1.5 mt-2" />
          </Card>

          <Card className="p-6 shadow-card animate-fade-in" style={{ animationDelay: "0.3s" }}>
            <div className="flex items-center justify-between mb-2">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Timer className="h-6 w-6 text-primary" />
              </div>
            </div>
            <p className="text-3xl font-bold mb-1">{stats?.averageDuration || 0}m</p>
            <p className="text-sm text-muted-foreground">Avg Call Duration</p>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content - Schedule & Active Calls */}
          <div className="lg:col-span-2 space-y-6">
            {/* Active Calls Section */}
            <Card className="p-6 shadow-card animate-slide-up">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Video className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-semibold">Active Calls</h2>
                </div>
                <Badge variant="secondary" className="bg-primary/10 text-primary">
                  {activeCases.filter(c => c.status === 'in-progress').length} Active
                </Badge>
              </div>

              {activeCases.filter(c => c.status === 'in-progress').length > 0 ? (
                <div className="space-y-3">
                  {activeCases
                    .filter(c => c.status === 'in-progress')
                    .map(caseItem => (
                      <Card key={caseItem.id} className="p-4 bg-gradient-to-r from-primary/5 to-primary/10 border-primary/20">
                        <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <Avatar className="h-12 w-12">
                            <AvatarFallback className="bg-primary/10 text-primary">
                              {(caseItem.profiles as any)?.full_name?.split(' ').map((n: string) => n[0]).join('') || 'UN'}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold">{(caseItem.profiles as any)?.full_name || 'Unknown'}</p>
                              <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {caseItem.scheduled_at ? format(new Date(caseItem.scheduled_at), 'h:mm a') : 'N/A'}
                                </span>
                                <span className="flex items-center gap-1">
                                  <FileText className="h-3 w-3" />
                                  {(caseItem as any).documents?.length || 0} docs
                                </span>
                                <Badge 
                                  variant="secondary" 
                                  className={getRiskBadge(caseItem.risk_level).className}
                                >
                                  {getRiskBadge(caseItem.risk_level).text}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-2 text-primary animate-pulse">
                              <div className="w-2 h-2 rounded-full bg-primary" />
                              <span className="text-sm font-medium">In Call</span>
                            </div>
                            <Button size="sm" className="bg-primary hover:bg-primary/90" asChild>
                              <Link to={`/agent/video-call/${caseItem.id}`}>
                                <Video className="h-4 w-4 mr-1" />
                                Resume
                              </Link>
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Video className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No active calls at the moment</p>
                </div>
              )}
            </Card>

            {/* Today's Schedule */}
            <Card className="p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-semibold">Today's Schedule</h2>
                </div>
                <Badge variant="secondary">
                  {todaySchedule.filter(c => c.status === 'pending' || c.status === 'in-progress').length} Upcoming
                </Badge>
              </div>

              <Tabs value={selectedTab} onValueChange={setSelectedTab}>
                <TabsList className="w-full mb-4">
                  <TabsTrigger value="today" className="flex-1">Today</TabsTrigger>
                  <TabsTrigger value="upcoming" className="flex-1">Upcoming</TabsTrigger>
                  <TabsTrigger value="completed" className="flex-1">Completed</TabsTrigger>
                </TabsList>

                <TabsContent value="today" className="space-y-3">
                  {todaySchedule.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Calendar className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>No appointments scheduled for today</p>
                    </div>
                  ) : (
                    todaySchedule.map((caseItem) => {
                      const scheduledTime = caseItem.scheduled_at ? new Date(caseItem.scheduled_at) : null;
                      const now = new Date();
                      const callDuration = 60; // minutes
                      const expiryTime = scheduledTime ? new Date(scheduledTime.getTime() + callDuration * 60 * 1000) : null;
                      const isExpired = expiryTime && now > expiryTime && caseItem.status !== 'completed' && caseItem.status !== 'approved' && caseItem.status !== 'rejected';
                      const status = isExpired ? 'missed' : getStatusVariant(caseItem.status);
                      
                      return (
                        <Card 
                          key={caseItem.id} 
                          className={cn(
                            "p-4 transition-all hover:shadow-card",
                            status === "active" && "bg-primary/5 border-primary/20",
                            status === "missed" && "bg-destructive/5 border-destructive/20"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="text-center">
                                <p className="text-2xl font-bold text-primary">
                                  {scheduledTime ? format(scheduledTime, 'h') : '--'}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {scheduledTime ? format(scheduledTime, 'a') : '--'}
                                </p>
                              </div>
                              <div className="w-px h-12 bg-border" />
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <p className="font-semibold">{(caseItem.profiles as any)?.full_name || 'Unknown'}</p>
                                  {status === "active" && (
                                    <Badge variant="secondary" className="bg-primary text-primary-foreground text-xs">
                                      Active
                                    </Badge>
                                  )}
                                  {status === "missed" && (
                                    <Badge variant="secondary" className="bg-destructive/10 text-destructive text-xs">
                                      Missed
                                    </Badge>
                                  )}
                                </div>
                              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <FileText className="h-3 w-3" />
                                  {(caseItem as any).documents?.length || 0} documents
                                </span>
                                  <span>•</span>
                                  <Badge 
                                    variant="secondary" 
                                    className={cn(
                                      "text-xs",
                                      getRiskBadge(caseItem.risk_level).className
                                    )}
                                  >
                                    {getRiskBadge(caseItem.risk_level).text}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                variant="outline"
                                asChild
                              >
                                <Link to={`/agent/cases/${caseItem.id}`}>
                                  <FileText className="h-4 w-4 mr-1" />
                                  Review
                                </Link>
                              </Button>
                              {status !== "missed" && (
                                <Button 
                                  size="sm" 
                                  className="bg-primary hover:bg-primary/90"
                                  disabled={status === "completed"}
                                  asChild
                                >
                                  <Link to={`/agent/video-call/${caseItem.id}`}>
                                    <Video className="h-4 w-4 mr-1" />
                                    Join Call
                                  </Link>
                                </Button>
                              )}
                            </div>
                          </div>
                        </Card>
                      );
                    })
                  )}
                </TabsContent>

                <TabsContent value="upcoming" className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No upcoming appointments beyond today</p>
                </TabsContent>

                <TabsContent value="completed" className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>Completed appointments will appear here</p>
                </TabsContent>
              </Tabs>
            </Card>
          </div>

          {/* Sidebar - Queue & Quick Actions */}
          <div className="space-y-6">
            {/* Customer Queue */}
            <Card className="p-6 shadow-card animate-slide-up" style={{ animationDelay: "0.1s" }}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold">Customer Queue</h3>
                </div>
                <Badge variant="secondary" className="bg-warning/10 text-warning">
                  {queueCustomers.length} Waiting
                </Badge>
              </div>

              <div className="space-y-3">
                {queueCustomers.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p className="text-sm">No customers in queue</p>
                  </div>
                ) : (
                  queueCustomers.map((caseItem) => {
                    const waitTime = caseItem.created_at 
                      ? Math.floor((Date.now() - new Date(caseItem.created_at).getTime()) / 1000 / 60)
                      : 0;
                    
                    return (
                      <Card key={caseItem.id} className="p-4 bg-muted/50">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-start gap-3">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback className="bg-background text-xs">
                                {(caseItem.profiles as any)?.full_name?.split(' ').map((n: string) => n[0]).join('') || 'UN'}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-sm">{(caseItem.profiles as any)?.full_name || 'Unknown'}</p>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">
                                Waiting: {waitTime} min
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {(caseItem as any).documents?.length || 0} documents uploaded
                              </p>
                            </div>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" className="w-full mt-2" asChild>
                          <Link to={`/agent/video-call/${caseItem.id}`}>
                            <Phone className="h-3 w-3 mr-1" />
                            Start Call
                          </Link>
                        </Button>
                      </Card>
                    );
                  })
                )}
              </div>
            </Card>

            {/* Quick Actions */}
            <Card className="p-6 shadow-card">
              <h3 className="font-semibold mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/agent/cases">
                    <FileText className="h-4 w-4 mr-2" />
                    View All Cases
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/agent/schedule">
                    <Calendar className="h-4 w-4 mr-2" />
                    Manage Schedule
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Report Issue
                </Button>
              </div>
            </Card>

            {/* Performance Summary */}
            <Card className="p-6 shadow-card bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
              <h3 className="font-semibold mb-3">Today's Performance</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Target</span>
                  <span className="font-semibold">10 calls</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Completed</span>
                  <span className="font-semibold text-primary">{stats?.todayCompleted || 0}/10</span>
                </div>
                <Progress value={((stats?.todayCompleted || 0) / 10) * 100} className="h-2" />
                <p className="text-xs text-muted-foreground text-center mt-2">
                  {10 - (stats?.todayCompleted || 0)} more calls to reach your daily target
                </p>
              </div>
            </Card>

            {/* Notifications */}
            <Card className="p-6 shadow-card">
              <h3 className="font-semibold mb-4">Notifications</h3>
              <div className="space-y-3">
                <div className="flex gap-3 p-3 bg-warning/10 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-warning flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">High-risk case assigned</p>
                    <p className="text-xs text-muted-foreground">Sarah Johnson requires extra verification</p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 bg-primary/10 rounded-lg">
                  <Clock className="h-5 w-5 text-primary flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium">Next call in 15 minutes</p>
                    <p className="text-xs text-muted-foreground">Maria Garcia - 10:30 AM</p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentDashboard;
