import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Calendar, Clock, Settings, Trash2, Plus, Save, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { 
  useAgentSchedules, 
  useAgentSettings, 
  useCreateAgentSchedule, 
  useUpdateAgentSchedule,
  useDeleteAgentSchedule,
  useUpdateAgentSettings,
  type AgentSchedule,
  type AgentSettings 
} from "@/hooks/useAgentManagement";
import { toast } from "sonner";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" }
];

const AgentSchedule = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const { data: schedules = [], isLoading: schedulesLoading } = useAgentSchedules(user?.id);
  const { data: settings, isLoading: settingsLoading } = useAgentSettings(user?.id);
  const createSchedule = useCreateAgentSchedule();
  const updateSchedule = useUpdateAgentSchedule();
  const deleteSchedule = useDeleteAgentSchedule();
  const updateSettings = useUpdateAgentSettings();

  const [editingSchedule, setEditingSchedule] = useState<Partial<AgentSchedule> | null>(null);
  const [localSettings, setLocalSettings] = useState<Partial<AgentSettings>>({
    slot_duration: settings?.slot_duration || 30,
    max_bookings_per_day: settings?.max_bookings_per_day || 12,
    max_bookings_per_slot: settings?.max_bookings_per_slot || 1,
    break_duration: settings?.break_duration || 15,
    is_accepting_bookings: settings?.is_accepting_bookings ?? true
  });

  // Update local settings when data loads
  useState(() => {
    if (settings) {
      setLocalSettings({
        slot_duration: settings.slot_duration,
        max_bookings_per_day: settings.max_bookings_per_day,
        max_bookings_per_slot: settings.max_bookings_per_slot,
        break_duration: settings.break_duration,
        is_accepting_bookings: settings.is_accepting_bookings
      });
    }
  });

  const handleAddSchedule = (dayOfWeek: number) => {
    setEditingSchedule({
      agent_id: user?.id || '',
      day_of_week: dayOfWeek,
      start_time: '09:00',
      end_time: '17:00',
      is_active: true
    });
  };

  const handleSaveSchedule = async () => {
    if (!editingSchedule || !user?.id) return;

    try {
      if (editingSchedule.id) {
        await updateSchedule.mutateAsync(editingSchedule as AgentSchedule);
      } else {
        await createSchedule.mutateAsync({
          agent_id: user.id,
          day_of_week: editingSchedule.day_of_week!,
          start_time: editingSchedule.start_time!,
          end_time: editingSchedule.end_time!,
          is_active: editingSchedule.is_active ?? true
        });
      }
      setEditingSchedule(null);
    } catch (error) {
      console.error('Error saving schedule:', error);
    }
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    if (window.confirm('Are you sure you want to delete this schedule?')) {
      try {
        await deleteSchedule.mutateAsync(scheduleId);
      } catch (error) {
        console.error('Error deleting schedule:', error);
      }
    }
  };

  const handleSaveSettings = async () => {
    if (!user?.id) return;

    try {
      await updateSettings.mutateAsync({
        agent_id: user.id,
        ...localSettings
      } as AgentSettings);
      toast.success('Settings updated successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const getDaySchedule = (dayOfWeek: number) => {
    return schedules.find(s => s.day_of_week === dayOfWeek);
  };

  if (schedulesLoading || settingsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading schedule...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4">
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => navigate('/agent/dashboard')}
            className="mb-2"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <div className="flex items-center gap-2">
            <Calendar className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold">Manage My Schedule</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Schedule Management */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold">Weekly Schedule</h2>
                  <p className="text-sm text-muted-foreground">Set your available hours for each day</p>
                </div>
                <Badge variant={localSettings.is_accepting_bookings ? "default" : "secondary"}>
                  {localSettings.is_accepting_bookings ? "Accepting Bookings" : "Not Accepting"}
                </Badge>
              </div>

              <div className="space-y-4">
                {DAYS_OF_WEEK.map((day) => {
                  const daySchedule = getDaySchedule(day.value);
                  const isEditing = editingSchedule?.day_of_week === day.value;

                  return (
                    <Card key={day.value} className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 flex-1">
                          <div className="w-28">
                            <p className="font-medium">{day.label}</p>
                          </div>

                          {isEditing ? (
                            <div className="flex items-center gap-3 flex-1">
                              <div className="flex items-center gap-2">
                                <Input
                                  type="time"
                                  value={editingSchedule.start_time || '09:00'}
                                  onChange={(e) => setEditingSchedule({
                                    ...editingSchedule,
                                    start_time: e.target.value
                                  })}
                                  className="w-32"
                                />
                                <span className="text-muted-foreground">to</span>
                                <Input
                                  type="time"
                                  value={editingSchedule.end_time || '17:00'}
                                  onChange={(e) => setEditingSchedule({
                                    ...editingSchedule,
                                    end_time: e.target.value
                                  })}
                                  className="w-32"
                                />
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  size="sm"
                                  onClick={handleSaveSchedule}
                                  disabled={createSchedule.isPending || updateSchedule.isPending}
                                >
                                  <Save className="h-4 w-4 mr-1" />
                                  Save
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setEditingSchedule(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : daySchedule ? (
                            <div className="flex items-center justify-between flex-1">
                              <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2 text-sm">
                                  <Clock className="h-4 w-4 text-muted-foreground" />
                                  <span>{daySchedule.start_time} - {daySchedule.end_time}</span>
                                </div>
                                <Badge variant={daySchedule.is_active ? "default" : "secondary"}>
                                  {daySchedule.is_active ? "Active" : "Inactive"}
                                </Badge>
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setEditingSchedule(daySchedule)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDeleteSchedule(daySchedule.id)}
                                  disabled={deleteSchedule.isPending}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between flex-1">
                              <span className="text-sm text-muted-foreground">Not scheduled</span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleAddSchedule(day.value)}
                              >
                                <Plus className="h-4 w-4 mr-1" />
                                Add Hours
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Settings Panel */}
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-6">
                <Settings className="h-5 w-5 text-primary" />
                <h2 className="text-xl font-semibold">Booking Settings</h2>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="slot-duration">Slot Duration (minutes)</Label>
                  <Input
                    id="slot-duration"
                    type="number"
                    min="15"
                    max="120"
                    step="15"
                    value={localSettings.slot_duration}
                    onChange={(e) => setLocalSettings({
                      ...localSettings,
                      slot_duration: parseInt(e.target.value)
                    })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Duration of each appointment slot
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="max-bookings">Max Bookings Per Day</Label>
                  <Input
                    id="max-bookings"
                    type="number"
                    min="1"
                    max="50"
                    value={localSettings.max_bookings_per_day}
                    onChange={(e) => setLocalSettings({
                      ...localSettings,
                      max_bookings_per_day: parseInt(e.target.value)
                    })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Maximum appointments you can handle per day
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="max-per-slot">Max Bookings Per Slot</Label>
                  <Input
                    id="max-per-slot"
                    type="number"
                    min="1"
                    max="5"
                    value={localSettings.max_bookings_per_slot}
                    onChange={(e) => setLocalSettings({
                      ...localSettings,
                      max_bookings_per_slot: parseInt(e.target.value)
                    })}
                  />
                  <p className="text-xs text-muted-foreground">
                    How many customers can book the same time slot
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="break-duration">Break Duration (minutes)</Label>
                  <Input
                    id="break-duration"
                    type="number"
                    min="0"
                    max="60"
                    step="5"
                    value={localSettings.break_duration}
                    onChange={(e) => setLocalSettings({
                      ...localSettings,
                      break_duration: parseInt(e.target.value)
                    })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Break time between consecutive appointments
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div>
                    <Label htmlFor="accepting-bookings" className="text-base">
                      Accept New Bookings
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Toggle to stop accepting new appointments
                    </p>
                  </div>
                  <Switch
                    id="accepting-bookings"
                    checked={localSettings.is_accepting_bookings}
                    onCheckedChange={(checked) => setLocalSettings({
                      ...localSettings,
                      is_accepting_bookings: checked
                    })}
                  />
                </div>

                <Button 
                  className="w-full" 
                  onClick={handleSaveSettings}
                  disabled={updateSettings.isPending}
                >
                  {updateSettings.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Settings
                    </>
                  )}
                </Button>
              </div>
            </Card>

            {/* Quick Stats */}
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Schedule Summary</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Active Days</span>
                  <span className="font-medium">
                    {schedules.filter(s => s.is_active).length} / 7
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Slot Duration</span>
                  <span className="font-medium">{localSettings.slot_duration} min</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Daily Capacity</span>
                  <span className="font-medium">{localSettings.max_bookings_per_day} slots</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant={localSettings.is_accepting_bookings ? "default" : "secondary"}>
                    {localSettings.is_accepting_bookings ? "Open" : "Closed"}
                  </Badge>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentSchedule;
