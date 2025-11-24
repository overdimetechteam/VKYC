import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Shield, 
  ArrowLeft, 
  Calendar as CalendarIcon, 
  Clock,
  CheckCircle,
  Video,
  User,
  Star,
  Loader2
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, setHours, setMinutes, isBefore, isAfter } from "date-fns";
import { cn } from "@/lib/utils";
import { useAgents, useCreateBooking, useAvailableSlots, useAgentSchedulesForDate, useAgentSettings } from "@/hooks/useBooking";
import { useVerificationCase } from "@/hooks/useVerificationCase";
import { useRealtimeVerificationCase } from "@/hooks/useRealtimeVerificationCase";
import { supabase } from "@/integrations/supabase/client";

interface Agent {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  completedCalls: number;
  availability: "available" | "busy" | "limited";
}

interface TimeSlot {
  time: string;
  available: boolean;
  agentIds: string[]; // Support multiple agents per slot
}

const Booking = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [countdown, setCountdown] = useState("");
  const [showAgentSelector, setShowAgentSelector] = useState(false);
  const [currentSlotAgents, setCurrentSlotAgents] = useState<Agent[]>([]);

  // Fetch agents and booking data
  const { data: agents = [], isLoading: agentsLoading } = useAgents();
  const { data: verificationCase } = useVerificationCase();
  const { data: bookedSlots = [], isLoading: slotsLoading, refetch: refetchSlots } = useAvailableSlots(
    selectedDate || new Date()
  );
  const { data: agentSchedules = [], isLoading: schedulesLoading, refetch: refetchSchedules } = useAgentSchedulesForDate(
    selectedDate || new Date()
  );
  const { data: agentSettings = [], isLoading: settingsLoading, refetch: refetchSettings } = useAgentSettings();
  const createBooking = useCreateBooking();

  // Enable real-time updates for verification case
  useRealtimeVerificationCase();

  // Set up real-time subscription for schedule changes
  useEffect(() => {
    const channel = supabase
      .channel('schedule-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'agent_schedules'
        },
        () => {
          refetchSchedules();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'agent_settings'
        },
        () => {
          refetchSettings();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'verification_cases'
        },
        () => {
          refetchSlots();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetchSchedules, refetchSettings, refetchSlots]);

  const isConfirmed = !!verificationCase?.scheduled_at;

  // Helper function to parse time string to minutes (handles HH:MM or HH:MM:SS format)
  const timeToMinutes = (time: string): number => {
    const parts = time.split(':').map(Number);
    const hours = parts[0] || 0;
    const minutes = parts[1] || 0;
    return hours * 60 + minutes;
  };

  // Helper function to check if agent has reached max bookings for the day
  const hasReachedMaxBookings = (agentId: string): boolean => {
    const settings = agentSettings.find(s => s.agent_id === agentId);
    if (!settings) return true; // If no settings, don't show slots

    const agentBookingsToday = bookedSlots.filter(
      slot => slot.agentId === agentId
    ).length;

    return agentBookingsToday >= settings.max_bookings_per_day;
  };

  // Helper function to check if slot conflicts with break time
  const isInBreakTime = (agentId: string, slotMinutes: number): boolean => {
    const settings = agentSettings.find(s => s.agent_id === agentId);
    if (!settings || settings.break_duration === 0) return false;

    // Check if any booking exists within break_duration minutes before this slot
    return bookedSlots.some(booking => {
      if (booking.agentId !== agentId || !booking.scheduledAt) return false;
      
      const bookedDate = new Date(booking.scheduledAt);
      const bookedMinutes = bookedDate.getHours() * 60 + bookedDate.getMinutes();
      const slotDuration = settings.slot_duration;
      
      // Check if this slot is within break time after the booked slot
      const breakEndMinutes = bookedMinutes + slotDuration + settings.break_duration;
      return slotMinutes >= bookedMinutes && slotMinutes < breakEndMinutes;
    });
  };

  // Generate time slots based on agent schedules and settings
  const generateTimeSlots = (): TimeSlot[] => {
    if (!selectedDate) return [];
    
    // If no agents or schedules, return empty but don't fail silently
    if (agents.length === 0) {
      console.log('No agents available');
      return [];
    }
    
    if (agentSchedules.length === 0) {
      console.log('No agent schedules found for', selectedDate.toDateString());
      return [];
    }
    
    if (agentSettings.length === 0) {
      console.log('No agent settings configured');
      return [];
    }

    const slots: TimeSlot[] = [];
    const generatedSlots = new Set<string>(); // Track unique time slots

    console.log('Generating slots for', agentSchedules.length, 'schedules');

    // For each agent that has a schedule for this day
    agentSchedules.forEach(schedule => {
      const agent = agents.find(a => a.id === schedule.agent_id);
      const settings = agentSettings.find(s => s.agent_id === schedule.agent_id);
      
      console.log('Processing schedule for agent:', schedule.agent_id, {
        hasAgent: !!agent,
        hasSettings: !!settings,
        isAcceptingBookings: settings?.is_accepting_bookings,
        startTime: schedule.start_time,
        endTime: schedule.end_time
      });
      
      // Skip if agent not found, has no settings, or isn't accepting bookings
      if (!agent || !settings || !settings.is_accepting_bookings) {
        console.log('Skipping agent:', schedule.agent_id, 'reason:', !agent ? 'no agent' : !settings ? 'no settings' : 'not accepting bookings');
        return;
      }
      
      // Check if agent has reached max bookings
      if (hasReachedMaxBookings(schedule.agent_id)) {
        console.log('Agent reached max bookings:', schedule.agent_id);
        return;
      }

      // Parse schedule times
      const startMinutes = timeToMinutes(schedule.start_time);
      const endMinutes = timeToMinutes(schedule.end_time);
      const slotDuration = settings.slot_duration;

      console.log('Generating slots from', schedule.start_time, 'to', schedule.end_time, 'with duration', slotDuration);

      // Generate slots for this agent's working hours
      for (let minutes = startMinutes; minutes < endMinutes; minutes += slotDuration) {
        const hour = Math.floor(minutes / 60);
        const minute = minutes % 60;
        
        const slotDate = setMinutes(setHours(new Date(selectedDate), hour), minute);
        const time = format(slotDate, "h:mm a");

        // Check if slot is in the past
        if (isBefore(slotDate, new Date())) continue;

        // Check if this agent is already booked at this time
        const isAgentBooked = bookedSlots.some(booking => {
          if (booking.agentId !== schedule.agent_id || !booking.scheduledAt) return false;
          const bookedDate = new Date(booking.scheduledAt);
          return bookedDate.getHours() === hour && bookedDate.getMinutes() === minute;
        });

        // Check if slot is in break time
        if (isInBreakTime(schedule.agent_id, minutes)) continue;

        if (!isAgentBooked) {
          // Add or update slot with multiple agents
          const existingSlot = slots.find(s => s.time === time);
          if (existingSlot) {
            // Add this agent to the existing slot
            if (!existingSlot.agentIds.includes(schedule.agent_id)) {
              existingSlot.agentIds.push(schedule.agent_id);
            }
          } else {
            // Create new slot with this agent
            slots.push({
              time,
              available: true,
              agentIds: [schedule.agent_id]
            });
            generatedSlots.add(time);
          }
        }
      }
    });

    // Sort slots by time
    const sortedSlots = slots.sort((a, b) => {
      const [aHour, aMin] = a.time.split(':');
      const [bHour, bMin] = b.time.split(':');
      return timeToMinutes(`${aHour}:${aMin}`) - timeToMinutes(`${bHour}:${bMin}`);
    });
    
    console.log('Generated', sortedSlots.length, 'available slots');
    return sortedSlots;
  };

  const timeSlots = generateTimeSlots();
  
  console.log('Available time slots:', timeSlots);

  // Disable dates before today and after 30 days
  const disabledDates = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const maxDate = addDays(today, 30);
    return date < today || date > maxDate;
  };

  // Handle booking confirmation
  const handleConfirmBooking = async () => {
    if (!selectedDate || !selectedTime || !selectedAgent) {
      toast({
        title: "Missing information",
        description: "Please select date, time, and agent",
        variant: "destructive"
      });
      return;
    }

    // Parse time and create scheduled datetime
    const [time, period] = selectedTime.split(" ");
    const [hoursStr, minutesStr] = time.split(":");
    let hour = parseInt(hoursStr);
    if (period === "PM" && hour !== 12) hour += 12;
    if (period === "AM" && hour === 12) hour = 0;

    const scheduledAt = setMinutes(setHours(new Date(selectedDate), hour), parseInt(minutesStr));

    await createBooking.mutateAsync({
      scheduledAt,
      agentId: selectedAgent.id
    });
  };

  // Set selected agent from verification case
  useEffect(() => {
    if (verificationCase?.scheduled_at && verificationCase?.agent_id) {
      const scheduledDate = new Date(verificationCase.scheduled_at);
      setSelectedDate(scheduledDate);
      setSelectedTime(format(scheduledDate, "h:mm a"));
      
      // Find and set the agent
      const agent = agents.find(a => a.id === verificationCase.agent_id);
      if (agent) {
        setSelectedAgent(agent);
      }
    }
  }, [verificationCase, agents]);

  // Countdown timer
  useEffect(() => {
    if (!isConfirmed || !verificationCase?.scheduled_at) return;

    const appointmentDate = new Date(verificationCase.scheduled_at);

    const interval = setInterval(() => {
      const now = new Date();
      const diff = appointmentDate.getTime() - now.getTime();

      if (diff <= 0) {
        setCountdown("Call is ready to join!");
        clearInterval(interval);
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const remainingHours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);

      if (days > 0) {
        setCountdown(`${days}d ${remainingHours}h ${mins}m`);
      } else if (remainingHours > 0) {
        setCountdown(`${remainingHours}h ${mins}m ${secs}s`);
      } else {
        setCountdown(`${mins}m ${secs}s`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isConfirmed, verificationCase]);

  // Get agents for a time slot
  const getAgentsForSlot = (slot: TimeSlot): Agent[] => {
    return agents.filter(a => slot.agentIds.includes(a.id));
  };

  // Handle time slot selection
  const handleTimeSlotClick = (slot: TimeSlot) => {
    const availableAgents = getAgentsForSlot(slot);
    
    if (availableAgents.length === 0) return;
    
    setSelectedTime(slot.time);
    
    if (availableAgents.length === 1) {
      // Auto-select if only one agent
      setSelectedAgent(availableAgents[0]);
      setShowAgentSelector(false);
    } else {
      // Show selector if multiple agents
      setCurrentSlotAgents(availableAgents);
      setShowAgentSelector(true);
    }
  };

  // Clear agent selector when date changes
  useEffect(() => {
    setShowAgentSelector(false);
    setCurrentSlotAgents([]);
  }, [selectedDate]);

  if (isConfirmed && verificationCase?.scheduled_at) {
    const scheduledDate = new Date(verificationCase.scheduled_at);
    const agent = agents.find(a => a.id === verificationCase.agent_id);

    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-secondary flex items-center justify-center p-4">
        <Card className="max-w-2xl w-full p-8 shadow-elevated animate-fade-in">
          <div className="text-center">
            <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="h-12 w-12 text-success" />
            </div>
            <h1 className="text-3xl font-bold mb-2">Appointment Confirmed!</h1>
            <p className="text-muted-foreground mb-8">
              Your video verification call has been scheduled
            </p>

            {/* Booking Details */}
            <div className="space-y-4 mb-8">
              <Card className="p-6 bg-gradient-to-br from-primary to-primary-glow text-primary-foreground">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-16 w-16 border-2 border-primary-foreground/20">
                      <AvatarFallback className="bg-primary-foreground/10 text-primary-foreground text-lg">
                        {agent?.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-left">
                      <p className="font-semibold text-lg">{agent?.name}</p>
                      <div className="flex items-center gap-1 text-sm opacity-90">
                        <Star className="h-4 w-4 fill-current" />
                        <span>{agent?.rating}</span>
                        <span className="mx-1">•</span>
                        <span>{agent?.completedCalls} calls</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-left">
                  <div>
                    <p className="text-sm opacity-75 mb-1">Date</p>
                    <p className="font-semibold flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4" />
                      {format(scheduledDate, "MMM dd, yyyy")}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm opacity-75 mb-1">Time</p>
                    <p className="font-semibold flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {format(scheduledDate, "h:mm a")}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Countdown */}
              <Card className="p-6">
                <p className="text-sm text-muted-foreground mb-2">Time until your call</p>
                <p className="text-4xl font-bold text-primary">{countdown}</p>
              </Card>

              {/* Booking ID */}
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Application ID</p>
                <p className="font-mono font-semibold">{verificationCase?.application_id}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button 
                size="lg" 
                className="flex-1 bg-primary hover:bg-primary/90"
                onClick={() => navigate("/customer/video-call")}
              >
                <Video className="h-5 w-5 mr-2" />
                Join Video Call
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => navigate("/customer/dashboard")}
              >
                Go to Dashboard
              </Button>
            </div>

            {/* Reminder */}
            <Card className="p-4 mt-6 bg-muted/50">
              <p className="text-sm text-muted-foreground">
                📧 Confirmation email sent to your inbox<br />
                💬 SMS reminder will be sent 15 minutes before your call
              </p>
            </Card>
          </div>
        </Card>
      </div>
    );
  }

  if (agentsLoading || schedulesLoading || settingsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading booking system...</p>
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
            <Link to="/customer/dashboard">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              <span className="text-xl font-bold">Book Appointment</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Progress Steps */}
        <div className="mb-8 animate-fade-in">
          <div className="flex items-center justify-center gap-4">
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold",
                selectedDate ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              )}>
                1
              </div>
              <span className={cn(
                "text-sm font-medium",
                selectedDate ? "text-foreground" : "text-muted-foreground"
              )}>
                Select Date
              </span>
            </div>
            <div className="w-12 h-0.5 bg-border" />
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold",
                selectedTime ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              )}>
                2
              </div>
              <span className={cn(
                "text-sm font-medium",
                selectedTime ? "text-foreground" : "text-muted-foreground"
              )}>
                Choose Time
              </span>
            </div>
            <div className="w-12 h-0.5 bg-border" />
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold",
                selectedAgent ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              )}>
                3
              </div>
              <span className={cn(
                "text-sm font-medium",
                selectedAgent ? "text-foreground" : "text-muted-foreground"
              )}>
                Confirm
              </span>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Calendar Section */}
          <Card className="p-6 shadow-card animate-slide-up">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-primary" />
              Select Date
            </h2>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => {
                setSelectedDate(date);
                setSelectedTime(null);
                setSelectedAgent(null);
              }}
              disabled={disabledDates}
              className="rounded-md border shadow-soft pointer-events-auto"
            />
            {selectedDate && (
              <div className="mt-4 p-3 bg-primary/10 rounded-lg">
                <p className="text-sm font-medium text-primary">
                  {format(selectedDate, "EEEE, MMMM dd, yyyy")}
                </p>
              </div>
            )}
          </Card>

          {/* Time Slots Section */}
          <Card className="p-6 shadow-card animate-slide-up" style={{ animationDelay: "0.1s" }}>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Available Times
            </h2>
            {!selectedDate ? (
              <div className="text-center py-12 text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>Please select a date first</p>
              </div>
            ) : slotsLoading || schedulesLoading ? (
              <div className="text-center py-12 text-muted-foreground">
                <Loader2 className="h-8 w-8 mx-auto mb-3 animate-spin" />
                <p>Loading available times...</p>
              </div>
            ) : timeSlots.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="font-medium mb-2">No available time slots</p>
                <p className="text-sm mb-1">
                  {agentSchedules.length === 0 
                    ? 'No agents have set their schedules for this day yet.'
                    : agentSettings.length === 0 
                    ? 'Agent booking settings are not configured.'
                    : 'All slots are booked or agents are not accepting bookings.'}
                </p>
                <p className="text-xs mt-2 opacity-75">
                  Try selecting a different date or check back later.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {timeSlots.map((slot, index) => {
                  const slotAgents = getAgentsForSlot(slot);
                  const agentCount = slotAgents.length;
                  return (
                    <button
                      key={index}
                      onClick={() => handleTimeSlotClick(slot)}
                      disabled={!slot.available}
                      className={cn(
                        "w-full p-3 rounded-lg border-2 text-left transition-all group",
                        selectedTime === slot.time
                          ? "border-primary bg-primary/10"
                          : slot.available
                          ? "border-border hover:border-primary/50 hover:bg-muted/50"
                          : "border-border bg-muted/30 opacity-50 cursor-not-allowed"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1.5">
                            <Clock className="h-4 w-4 text-primary" />
                            <span className="font-semibold">{slot.time}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-xs">
                              <User className="h-3 w-3 mr-1" />
                              {agentCount} {agentCount === 1 ? 'agent' : 'agents'}
                            </Badge>
                            {agentCount === 1 && slotAgents[0] && (
                              <span className="text-xs text-muted-foreground">
                                {slotAgents[0].name}
                              </span>
                            )}
                          </div>
                        </div>
                        {selectedTime === slot.time && (
                          <CheckCircle className="h-5 w-5 text-primary flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Agent Details & Selection */}
          <Card className="p-6 shadow-card animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              {showAgentSelector ? 'Select Your Agent' : 'Agent Details'}
            </h2>
            
            {showAgentSelector ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground mb-4">
                  Multiple agents are available for this time slot. Choose your preferred agent:
                </p>
                {currentSlotAgents.map((agent) => (
                  <button
                    key={agent.id}
                    onClick={() => {
                      setSelectedAgent(agent);
                      setShowAgentSelector(false);
                    }}
                    className={cn(
                      "w-full p-4 rounded-lg border-2 text-left transition-all hover:shadow-sm",
                      selectedAgent?.id === agent.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50 hover:bg-accent/50"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <Avatar className="h-12 w-12 border-2 border-background">
                        <AvatarImage src={agent.avatar} alt={agent.name} />
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {agent.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-semibold text-foreground">{agent.name}</p>
                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                            <span>{agent.rating}</span>
                          </div>
                          <span>•</span>
                          <span>{agent.completedCalls} calls</span>
                        </div>
                      </div>
                      {selectedAgent?.id === agent.id && (
                        <CheckCircle className="h-5 w-5 text-primary flex-shrink-0" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : !selectedAgent ? (
              <div className="text-center py-12 text-muted-foreground">
                <User className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>Select a time to view agent details</p>
              </div>
            ) : (
              <>
                {/* Agent Card */}
                <Card className="p-4 mb-6 bg-muted/50">
                  <div className="flex items-start gap-3 mb-4">
                    <Avatar className="h-16 w-16">
                      <AvatarFallback className="bg-primary/10 text-primary text-lg">
                        {selectedAgent.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{selectedAgent.name}</h3>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-warning text-warning" />
                          <span className="font-medium">{selectedAgent.rating}</span>
                        </div>
                        <span>•</span>
                        <span>{selectedAgent.completedCalls} verified calls</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "w-2 h-2 rounded-full",
                      selectedAgent.availability === "available" ? "bg-success animate-pulse" :
                      selectedAgent.availability === "limited" ? "bg-warning" : "bg-destructive"
                    )} />
                    <span className="text-sm capitalize">{selectedAgent.availability}</span>
                  </div>
                </Card>

                {/* Booking Summary */}
                <div className="space-y-3 mb-6">
                  <h3 className="font-semibold">Booking Summary</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Date</span>
                      <span className="font-medium">
                        {selectedDate && format(selectedDate, "MMM dd, yyyy")}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Time</span>
                      <span className="font-medium">{selectedTime}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Duration</span>
                      <span className="font-medium">30 minutes</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Agent</span>
                      <span className="font-medium">{selectedAgent.name}</span>
                    </div>
                  </div>
                </div>

                {/* Confirm Button */}
                <Button 
                  size="lg" 
                  className="w-full bg-primary hover:bg-primary/90"
                  onClick={handleConfirmBooking}
                  disabled={createBooking.isPending}
                >
                  {createBooking.isPending ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Confirming...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-5 w-5 mr-2" />
                      Confirm Booking
                    </>
                  )}
                </Button>

                {/* Note */}
                <p className="text-xs text-muted-foreground text-center mt-4">
                  You can reschedule or cancel anytime before your appointment
                </p>
              </>
            )}
          </Card>
        </div>

        {/* Help Section */}
        <Card className="p-6 mt-8 bg-muted/50">
          <h3 className="font-semibold mb-3">What to expect during your call</h3>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <div className="flex gap-3">
              <CheckCircle className="h-5 w-5 text-success flex-shrink-0" />
              <div>
                <p className="font-medium mb-1">Identity Verification</p>
                <p className="text-muted-foreground">Show your documents and answer verification questions</p>
              </div>
            </div>
            <div className="flex gap-3">
              <CheckCircle className="h-5 w-5 text-success flex-shrink-0" />
              <div>
                <p className="font-medium mb-1">Face Match</p>
                <p className="text-muted-foreground">AI-powered facial recognition and liveness detection</p>
              </div>
            </div>
            <div className="flex gap-3">
              <CheckCircle className="h-5 w-5 text-success flex-shrink-0" />
              <div>
                <p className="font-medium mb-1">Quick Approval</p>
                <p className="text-muted-foreground">Get verified in minutes with instant decision</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Booking;
