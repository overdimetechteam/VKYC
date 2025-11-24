import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Circle,
  CheckCircle,
  Clock,
  FileText,
  AlertCircle,
  User,
  Loader2
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useVerificationCase } from "@/hooks/useVerificationCase";
import { useWebRTCSignaling } from "@/hooks/useWebRTCSignaling";
import { useCallRecording } from "@/hooks/useCallRecording";
import { FaceVerification } from "@/components/FaceVerification";
import { supabase } from "@/integrations/supabase/client";

interface Question {
  id: string;
  question: string;
  type: "text" | "choice" | "yes-no";
  options?: string[];
  answer?: string;
}

const CustomerVideoCall = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: verificationCase } = useVerificationCase();
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [callDuration, setCallDuration] = useState(0);
  const [showFaceVerification, setShowFaceVerification] = useState(false);
  const [verificationComplete, setVerificationComplete] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);

  // WebRTC connection
  const {
    localStream,
    remoteStream,
    connectionState,
    startCall,
    endCall,
    toggleVideo: toggleVideoStream,
    toggleAudio: toggleAudioStream
  } = useWebRTCSignaling(
    verificationCase?.id || '',
    verificationCase?.agent_id || ''
  );

  // Call recording
  const { isRecording, startRecording, stopRecording } = useCallRecording(
    verificationCase?.id || ''
  );

  // Attach streams to video elements
  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
      console.log('Local stream attached');
      
      // Start recording when local stream is ready
      if (!isRecording) {
        startRecording(localStream);
      }
    }
  }, [localStream, isRecording, startRecording]);

  useEffect(() => {
    if (remoteStream && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
      console.log('Remote stream attached');
    }
  }, [remoteStream]);

  // Auto-start call when component mounts
  useEffect(() => {
    if (verificationCase?.id && verificationCase?.agent_id) {
      // Update case status to 'in-progress' so it shows in agent's active calls
      const updateCaseStatus = async () => {
        try {
          const { error } = await supabase
            .from('verification_cases')
            .update({ 
              status: 'in-progress',
              started_at: new Date().toISOString()
            })
            .eq('id', verificationCase.id);

          if (error) throw error;
          console.log('Case status updated to in-progress');
        } catch (error) {
          console.error('Failed to update case status:', error);
        }
      };

      updateCaseStatus();

      startCall().catch(error => {
        console.error('Failed to start call:', error);
        toast({
          title: "Connection Error",
          description: "Failed to connect to the verification call",
          variant: "destructive"
        });
      });
    }

    return () => {
      endCall();
    };
  }, [verificationCase?.id, verificationCase?.agent_id]);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number | null>(null);
  const [showDocuments, setShowDocuments] = useState(false);

  // Fetch questionnaire responses
  useEffect(() => {
    if (verificationCase?.id) {
      supabase
        .from('questionnaire_responses')
        .select('*')
        .eq('case_id', verificationCase.id)
        .then(({ data }) => {
          if (data) {
            setQuestions(data.map(resp => ({
              id: resp.question_id,
              question: resp.question_text,
              type: resp.question_type as "text" | "choice" | "yes-no",
              answer: resp.answer || ''
            })));
          }
        });
    }
  }, [verificationCase?.id]);

  const documents = verificationCase?.documents || [];

  // Call timer
  useEffect(() => {
    const interval = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleVerificationComplete = (result: any) => {
    setVerificationResult(result);
    setVerificationComplete(result.passed);
    
    if (result.passed) {
      setTimeout(() => {
        setShowFaceVerification(false);
      }, 2000);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleToggleMic = () => {
    const newState = !isMicOn;
    setIsMicOn(newState);
    toggleAudioStream(newState);
    toast({
      title: newState ? "Microphone unmuted" : "Microphone muted",
      duration: 2000
    });
  };

  const handleToggleVideo = () => {
    const newState = !isVideoOn;
    setIsVideoOn(newState);
    toggleVideoStream(newState);
    toast({
      title: newState ? "Camera on" : "Camera off",
      duration: 2000
    });
  };

  const handleEndCall = async () => {
    if (confirm("Are you sure you want to end this call?")) {
      // Stop recording first
      if (isRecording) {
        stopRecording();
      }

      // Update case status when call ends
      if (verificationCase?.id) {
        try {
          await supabase
            .from('verification_cases')
            .update({ 
              status: 'completed',
              completed_at: new Date().toISOString()
            })
            .eq('id', verificationCase.id);
        } catch (error) {
          console.error('Failed to update case status:', error);
        }
      }

      endCall();
      toast({
        title: "Call ended",
        description: `Thank you for completing your verification`,
      });
      navigate("/customer/dashboard");
    }
  };

  const handleStartFaceVerification = () => {
    setShowFaceVerification(true);
    setVerificationComplete(false);
    setVerificationResult(null);
  };

  const handleAnswerQuestion = (questionId: string, answer: string) => {
    setQuestions(prev => prev.map(q =>
      q.id === questionId ? { ...q, answer } : q
    ));
  };

  const handleSubmitAnswer = async (questionId: string) => {
    const question = questions.find(q => q.id === questionId);
    if (question?.answer) {
      try {
        const { error } = await supabase
          .from('questionnaire_responses')
          .update({
            answer: question.answer,
            answered_at: new Date().toISOString()
          })
          .eq('question_id', questionId)
          .eq('case_id', verificationCase?.id);

        if (error) throw error;

        toast({
          title: "Answer submitted",
          description: "Agent has received your response"
        });
        setCurrentQuestionIndex(null);
      } catch (error: any) {
        toast({
          title: "Error submitting answer",
          description: error.message,
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "Please provide an answer",
        variant: "destructive"
      });
    }
  };


  const currentQuestion = currentQuestionIndex !== null ? questions[currentQuestionIndex] : null;

  if (!verificationCase?.id || !verificationCase?.agent_id) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <h3 className="font-semibold mb-2">Setting up video call...</h3>
          <p className="text-sm text-muted-foreground">Please wait while we connect you to your agent</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* Top Bar */}
      <div className="bg-background border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Badge variant="secondary" className="bg-primary text-primary-foreground">
            <Circle className="h-3 w-3 mr-1 fill-current" />
            IN CALL
          </Badge>
          <div>
            <p className="font-semibold">Verification Call</p>
            <p className="text-xs text-muted-foreground">Agent: Sarah Williams</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 text-sm">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <span className="font-mono">{formatDuration(callDuration)}</span>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Video Area */}
        <div className="flex-1 bg-black relative flex items-center justify-center">
          {/* Remote Video Feed (Agent) */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
          
          {remoteStream && (
            <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm px-4 py-2 rounded-lg">
              <p className="text-white font-medium">Agent</p>
              <p className="text-xs text-white/70">
                {connectionState === 'connected' ? 'Connected' : 'Connecting...'}
              </p>
            </div>
          )}

          {/* Local View (PiP) */}
          <div className="absolute bottom-4 right-4 w-48 h-36 bg-gray-800 rounded-lg overflow-hidden border-2 border-white/20">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover mirror"
            />
            <div className="absolute bottom-2 left-2 text-xs text-white">Your Video</div>
          </div>

          {/* Face Verification Component */}
          {showFaceVerification && localStream && (
            <FaceVerification
              videoStream={localStream}
              onVerificationComplete={handleVerificationComplete}
            />
          )}

            {/* Connection Status */}
            <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 backdrop-blur-sm px-3 py-2 rounded-lg">
              <div className="flex gap-1">
                <div className={cn(
                  "w-1 h-3 rounded-full",
                  connectionState === 'connected' ? 'bg-success' : 'bg-warning'
                )} />
                <div className={cn(
                  "w-1 h-3 rounded-full",
                  connectionState === 'connected' ? 'bg-success' : 'bg-muted'
                )} />
                <div className={cn(
                  "w-1 h-3 rounded-full",
                  connectionState === 'connected' ? 'bg-success' : 'bg-muted'
                )} />
              </div>
              <span className="text-xs text-white capitalize">{connectionState}</span>
            </div>

          {/* Control Bar */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-background/95 backdrop-blur-sm px-6 py-4 rounded-full shadow-elevated">
            <Button
              size="lg"
              variant={isMicOn ? "secondary" : "destructive"}
              className="rounded-full w-12 h-12"
              onClick={handleToggleMic}
            >
              {isMicOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
            </Button>
            
            <Button
              size="lg"
              variant={isVideoOn ? "secondary" : "destructive"}
              className="rounded-full w-12 h-12"
              onClick={handleToggleVideo}
            >
              {isVideoOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
            </Button>

            <Button
              size="lg"
              variant="destructive"
              className="rounded-full w-12 h-12"
              onClick={handleEndCall}
            >
              <PhoneOff className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Right Sidebar - Instructions & Questionnaire */}
        <div className="w-96 border-l bg-background overflow-y-auto">
          <div className="p-4 space-y-4">
            {/* Current Task */}
            <Card className="p-4 bg-primary/5 border-primary/20">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold mb-1">Current Task</h3>
                  <p className="text-sm text-muted-foreground">
                    {showFaceVerification 
                      ? "Complete face verification"
                      : currentQuestion
                      ? "Answer the question below"
                      : "Waiting for agent instructions"}
                  </p>
                </div>
              </div>
            </Card>

            {/* Face Verification Card */}
            {!showFaceVerification && !verificationComplete && (
              <Card className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <User className="h-4 w-4 text-primary" />
                  Face Verification
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  We need to verify your identity through a quick face scan
                </p>
                <Button 
                  className="w-full bg-primary hover:bg-primary/90"
                  onClick={handleStartFaceVerification}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Start Verification
                </Button>
              </Card>
            )}

            {verificationComplete && verificationResult && (
              <Card className="p-4 bg-success/10 border-success/20">
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle className="h-5 w-5 text-success" />
                  <h3 className="font-semibold text-success">Verification Complete</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Liveness: {verificationResult.livenessScore}% • Face match: {verificationResult.matchScore}%
                </p>
              </Card>
            )}

            {/* Active Question */}
            {currentQuestion && (
              <Card className="p-4 animate-slide-up">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  Question
                </h3>
                <p className="font-medium mb-4">{currentQuestion.question}</p>

                {currentQuestion.type === "text" && (
                  <Input
                    placeholder="Type your answer..."
                    value={currentQuestion.answer || ""}
                    onChange={(e) => handleAnswerQuestion(currentQuestion.id, e.target.value)}
                    className="mb-3"
                  />
                )}

                {currentQuestion.type === "choice" && currentQuestion.options && (
                  <RadioGroup
                    value={currentQuestion.answer || ""}
                    onValueChange={(value) => handleAnswerQuestion(currentQuestion.id, value)}
                    className="space-y-2 mb-3"
                  >
                    {currentQuestion.options.map((option) => (
                      <div key={option} className="flex items-center space-x-2">
                        <RadioGroupItem value={option} id={option} />
                        <Label htmlFor={option} className="cursor-pointer">
                          {option}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}

                {currentQuestion.type === "yes-no" && (
                  <RadioGroup
                    value={currentQuestion.answer || ""}
                    onValueChange={(value) => handleAnswerQuestion(currentQuestion.id, value)}
                    className="flex gap-3 mb-3"
                  >
                    <div className="flex-1">
                      <RadioGroupItem value="yes" id="yes" className="peer sr-only" />
                      <Label
                        htmlFor="yes"
                        className="flex items-center justify-center p-3 rounded-lg border-2 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10"
                      >
                        Yes
                      </Label>
                    </div>
                    <div className="flex-1">
                      <RadioGroupItem value="no" id="no" className="peer sr-only" />
                      <Label
                        htmlFor="no"
                        className="flex items-center justify-center p-3 rounded-lg border-2 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10"
                      >
                        No
                      </Label>
                    </div>
                  </RadioGroup>
                )}

                <Button
                  className="w-full bg-primary hover:bg-primary/90"
                  onClick={() => handleSubmitAnswer(currentQuestion.id)}
                  disabled={!currentQuestion.answer}
                >
                  Submit Answer
                </Button>
              </Card>
            )}

            {/* Simulate receiving a question */}
            {!currentQuestion && verificationComplete && (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setCurrentQuestionIndex(0)}
              >
                Simulate Question (Demo)
              </Button>
            )}

            {/* Documents Status */}
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  Your Documents
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDocuments(!showDocuments)}
                >
                  {showDocuments ? "Hide" : "Show"}
                </Button>
              </div>

              {showDocuments && (
                <div className="space-y-2">
                  {documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between p-2 bg-muted rounded">
                      <span className="text-sm">{doc.document_type}</span>
                      <Badge variant="secondary" className="bg-success/10 text-success text-xs">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Verified
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Help Card */}
            <Card className="p-4 bg-muted/50">
              <h3 className="font-semibold mb-2 text-sm">Need Help?</h3>
              <p className="text-xs text-muted-foreground mb-3">
                If you're having issues, you can ask the agent for assistance
              </p>
              <Button variant="outline" size="sm" className="w-full text-xs">
                Request Agent Help
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerVideoCall;
