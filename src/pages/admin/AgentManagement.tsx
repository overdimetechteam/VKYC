import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Shield,
  ArrowLeft,
  Clock,
  Settings,
  Calendar,
  Users,
  Save,
  Loader2
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  useAgentProfiles,
  useAgentSchedules,
  useAgentSettings,
  useUpdateAgentSchedule,
  useUpdateAgentSettings,
  useCreateAgentSchedule,
} from "@/hooks/useAgentManagement";

const DAYS_OF_WEEK = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

const AgentManagement = () => {
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  
  const { data: agents = [], isLoading: agentsLoading } = useAgentProfiles();
  const { data: schedules = [], isLoading: schedulesLoading } = useAgentSchedules(selectedAgentId || undefined);
  const { data: settings, isLoading: settingsLoading } = useAgentSettings(selectedAgentId || undefined);
  
  const updateSchedule = useUpdateAgentSchedule();
  const createSchedule = useCreateAgentSchedule();
  const updateSettings = useUpdateAgentSettings();

  const selectedAgent = agents.find(a => a.user_id === selectedAgentId);

  const handleScheduleToggle = async (scheduleId: string, isActive: boolean) => {
    await updateSchedule.mutateAsync({ id: scheduleId, is_active: isActive });
  };

  const handleScheduleTimeUpdate = async (scheduleId: string, field: 'start_time' | 'end_time', value: string) => {
    await updateSchedule.mutateAsync({ id: scheduleId, [field]: value });
  };

  const handleSettingsUpdate = async (field: string, value: any) => {
    if (!selectedAgentId) return;
    await updateSettings.mutateAsync({ 
      agent_id: selectedAgentId, 
      [field]: value 
    });
  };

  const handleAddSchedule = async (dayOfWeek: number) => {
    if (!selectedAgentId) return;
    await createSchedule.mutateAsync({
      agent_id: selectedAgentId,
      day_of_week: dayOfWeek,
      start_time: '09:00',
      end_time: '18:00',
      is_active: true
    });
  };

  if (agentsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading agents...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link to="/agent/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold">Agent Management</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Agent List Sidebar */}
          <Card className="p-6 h-fit">
            <div className="flex items-center gap-2 mb-4">
              <Users className="h-5 w-5 text-primary" />
              <h2 className="font-semibold">Agents</h2>
            </div>
            <div className="space-y-2">
              {agents.map((agent) => (
                <button
                  key={agent.user_id}
                  onClick={() => setSelectedAgentId(agent.user_id)}
                  className={`w-full p-3 rounded-lg border-2 text-left transition-all ${
                    selectedAgentId === agent.user_id
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:border-primary/50 hover:bg-muted/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={agent.avatar_url} />
                      <AvatarFallback>
                        {agent.full_name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{agent.full_name}</p>
                      <p className="text-xs text-muted-foreground truncate">{agent.email}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </Card>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {!selectedAgent ? (
              <Card className="p-12 text-center">
                <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">Select an Agent</h3>
                <p className="text-muted-foreground">
                  Choose an agent from the list to manage their schedule and settings
                </p>
              </Card>
            ) : (
              <Tabs defaultValue="schedule" className="space-y-6">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="schedule">
                    <Calendar className="h-4 w-4 mr-2" />
                    Schedule
                  </TabsTrigger>
                  <TabsTrigger value="settings">
                    <Settings className="h-4 w-4 mr-2" />
                    Settings
                  </TabsTrigger>
                </TabsList>

                {/* Schedule Tab */}
                <TabsContent value="schedule" className="space-y-4">
                  <Card className="p-6">
                    <h3 className="text-lg font-semibold mb-4">Weekly Schedule</h3>
                    {schedulesLoading ? (
                      <div className="text-center py-8">
                        <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {DAYS_OF_WEEK.map((day) => {
                          const schedule = schedules.find(s => s.day_of_week === day.value);
                          
                          return (
                            <div key={day.value} className="flex items-center gap-4 p-4 border rounded-lg">
                              <div className="flex-1">
                                <p className="font-medium">{day.label}</p>
                              </div>
                              
                              {schedule ? (
                                <>
                                  <div className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                    <Input
                                      type="time"
                                      value={schedule.start_time}
                                      onChange={(e) => handleScheduleTimeUpdate(schedule.id, 'start_time', e.target.value)}
                                      className="w-32"
                                    />
                                    <span className="text-muted-foreground">to</span>
                                    <Input
                                      type="time"
                                      value={schedule.end_time}
                                      onChange={(e) => handleScheduleTimeUpdate(schedule.id, 'end_time', e.target.value)}
                                      className="w-32"
                                    />
                                  </div>
                                  <Switch
                                    checked={schedule.is_active}
                                    onCheckedChange={(checked) => handleScheduleToggle(schedule.id, checked)}
                                  />
                                  <Badge variant={schedule.is_active ? "default" : "secondary"}>
                                    {schedule.is_active ? 'Active' : 'Inactive'}
                                  </Badge>
                                </>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleAddSchedule(day.value)}
                                >
                                  Add Hours
                                </Button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Card>
                </TabsContent>

                {/* Settings Tab */}
                <TabsContent value="settings" className="space-y-4">
                  {settingsLoading ? (
                    <Card className="p-12 text-center">
                      <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                    </Card>
                  ) : settings && (
                    <Card className="p-6 space-y-6">
                      <div>
                        <h3 className="text-lg font-semibold mb-4">Booking Settings</h3>
                        
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <Label>Accept Bookings</Label>
                              <p className="text-sm text-muted-foreground">
                                Enable or disable booking availability
                              </p>
                            </div>
                            <Switch
                              checked={settings.is_accepting_bookings}
                              onCheckedChange={(checked) => handleSettingsUpdate('is_accepting_bookings', checked)}
                            />
                          </div>

                          <div className="grid gap-4">
                            <div>
                              <Label>Slot Duration (minutes)</Label>
                              <Select
                                value={settings.slot_duration.toString()}
                                onValueChange={(value) => handleSettingsUpdate('slot_duration', parseInt(value))}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="15">15 minutes</SelectItem>
                                  <SelectItem value="30">30 minutes</SelectItem>
                                  <SelectItem value="45">45 minutes</SelectItem>
                                  <SelectItem value="60">60 minutes</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div>
                              <Label>Max Bookings Per Day</Label>
                              <Input
                                type="number"
                                min="1"
                                max="50"
                                value={settings.max_bookings_per_day}
                                onChange={(e) => handleSettingsUpdate('max_bookings_per_day', parseInt(e.target.value))}
                              />
                            </div>

                            <div>
                              <Label>Break Duration (minutes)</Label>
                              <Select
                                value={settings.break_duration.toString()}
                                onValueChange={(value) => handleSettingsUpdate('break_duration', parseInt(value))}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="0">No break</SelectItem>
                                  <SelectItem value="5">5 minutes</SelectItem>
                                  <SelectItem value="10">10 minutes</SelectItem>
                                  <SelectItem value="15">15 minutes</SelectItem>
                                  <SelectItem value="30">30 minutes</SelectItem>
                                </SelectContent>
                              </Select>
                              <p className="text-xs text-muted-foreground mt-1">
                                Time between consecutive bookings
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  )}
                </TabsContent>
              </Tabs>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentManagement;
