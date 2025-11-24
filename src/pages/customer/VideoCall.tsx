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
  Smile,
  Eye,
  MoveHorizontal,
  Clock,
  FileText,
  AlertCircle,
  User
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import Webcam from "react-webcam";
import { cn } from "@/lib/utils";

interface Question {
  id: string;
  question: string;
  type: "text" | "choice" | "yes-no";
  options?: string[];
  answer?: string;
}

type LivenessStep = "look" | "blink" | "left" | "right" | "smile" | "complete";

const CustomerVideoCall = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const webcamRef = useRef<Webcam>(null);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [callDuration, setCallDuration] = useState(0);
  const [showFaceVerification, setShowFaceVerification] = useState(false);
  const [livenessStep, setLivenessStep] = useState<LivenessStep>("look");
  const [livenessProgress, setLivenessProgress] = useState(0);
  const [faceMatchScore, setFaceMatchScore] = useState(0);
  const [verificationComplete, setVerificationComplete] = useState(false);

  // Mock questionnaire
  const [questions, setQuestions] = useState<Question[]>([
    {
      id: "q1",
      question: "What is your date of birth?",
      type: "text",
      answer: ""
    },
    {
      id: "q2",
      question: "What is your current employment status?",
      type: "choice",
      options: ["Employed", "Self-Employed", "Unemployed", "Student", "Retired"],
      answer: ""
    },
    {
      id: "q3",
      question: "Do you have a prior banking relationship with us?",
      type: "yes-no",
      answer: ""
    }
  ]);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number | null>(null);
  const [showDocuments, setShowDocuments] = useState(false);

  // Mock documents
  const documents = [
    { id: "doc-1", type: "National ID", status: "verified" },
    { id: "doc-2", type: "Proof of Address", status: "verified" },
    { id: "doc-3", type: "Selfie", status: "verified" }
  ];

  // Call timer
  useEffect(() => {
    const interval = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Liveness check simulation
  useEffect(() => {
    if (!showFaceVerification) return;

    const steps: LivenessStep[] = ["look", "blink", "left", "right", "smile", "complete"];
    const currentStepIndex = steps.indexOf(livenessStep);

    if (currentStepIndex === steps.length - 1) {
      // Complete
      setTimeout(() => {
        setFaceMatchScore(96);
        setVerificationComplete(true);
        toast({
          title: "Verification complete!",
          description: "Face verification passed successfully",
        });
        setTimeout(() => {
          setShowFaceVerification(false);
        }, 2000);
      }, 1000);
      return;
    }

    const timer = setTimeout(() => {
      const nextStep = steps[currentStepIndex + 1];
      setLivenessStep(nextStep);
      setLivenessProgress(((currentStepIndex + 1) / (steps.length - 1)) * 100);
    }, 3000);

    return () => clearTimeout(timer);
  }, [livenessStep, showFaceVerification]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleToggleMic = () => {
    setIsMicOn(!isMicOn);
    toast({
      title: isMicOn ? "Microphone muted" : "Microphone unmuted",
      duration: 2000
    });
  };

  const handleToggleVideo = () => {
    setIsVideoOn(!isVideoOn);
    toast({
      title: isVideoOn ? "Camera off" : "Camera on",
      duration: 2000
    });
  };

  const handleEndCall = () => {
    if (confirm("Are you sure you want to end this call?")) {
      toast({
        title: "Call ended",
        description: `Thank you for completing your verification`,
      });
      navigate("/customer/dashboard");
    }
  };

  const handleStartFaceVerification = () => {
    setShowFaceVerification(true);
    setLivenessStep("look");
    setLivenessProgress(0);
    setVerificationComplete(false);
  };

  const handleAnswerQuestion = (questionId: string, answer: string) => {
    setQuestions(prev => prev.map(q =>
      q.id === questionId ? { ...q, answer } : q
    ));
  };

  const handleSubmitAnswer = (questionId: string) => {
    const question = questions.find(q => q.id === questionId);
    if (question?.answer) {
      toast({
        title: "Answer submitted",
        description: "Agent has received your response"
      });
      setCurrentQuestionIndex(null);
    } else {
      toast({
        title: "Please provide an answer",
        variant: "destructive"
      });
    }
  };

  const getLivenessInstruction = () => {
    switch (livenessStep) {
      case "look":
        return {
          icon: Eye,
          text: "Look directly at the camera",
          description: "Keep your face centered in the circle"
        };
      case "blink":
        return {
          icon: Eye,
          text: "Blink naturally",
          description: "Close and open your eyes normally"
        };
      case "left":
        return {
          icon: MoveHorizontal,
          text: "Turn your head left",
          description: "Slowly turn your head to the left"
        };
      case "right":
        return {
          icon: MoveHorizontal,
          text: "Turn your head right",
          description: "Slowly turn your head to the right"
        };
      case "smile":
        return {
          icon: Smile,
          text: "Smile naturally",
          description: "Show a natural smile"
        };
      case "complete":
        return {
          icon: CheckCircle,
          text: "Verification Complete!",
          description: `Face match: ${faceMatchScore}%`
        };
    }
  };

  const currentQuestion = currentQuestionIndex !== null ? questions[currentQuestionIndex] : null;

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
          {/* Agent Video Feed */}
          <div className="w-full h-full bg-gradient-to-br from-gray-900 to-black flex items-center justify-center">
            <Webcam
              audio={false}
              screenshotFormat="image/jpeg"
              className="w-full h-full object-cover"
              mirrored={false}
            />
            
            {/* Agent Info Overlay */}
            <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm px-4 py-2 rounded-lg">
              <p className="text-white font-medium">Sarah Williams</p>
              <p className="text-xs text-white/70">Verification Agent</p>
            </div>

            {/* Self View (PiP) */}
            <div className="absolute bottom-4 right-4 w-48 h-36 bg-gray-800 rounded-lg overflow-hidden border-2 border-white/20">
              <Webcam
                ref={webcamRef}
                audio={false}
                className="w-full h-full object-cover"
                mirrored={true}
              />
              <div className="absolute bottom-2 left-2 text-xs text-white">Your Video</div>
            </div>

            {/* Face Verification Overlay */}
            {showFaceVerification && (
              <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center animate-fade-in">
                <div className="text-center space-y-6 max-w-md">
                  {/* Face Detection Circle */}
                  <div className="relative w-64 h-64 mx-auto">
                    <div className={cn(
                      "absolute inset-0 rounded-full border-4 transition-all duration-300",
                      verificationComplete ? "border-success animate-pulse" : "border-primary"
                    )}>
                      <div className="absolute inset-4 rounded-full border-2 border-dashed border-primary/50" />
                      <div className="absolute inset-8 rounded-full border border-primary/30" />
                    </div>
                    
                    {/* Webcam in circle */}
                    <div className="absolute inset-0 rounded-full overflow-hidden">
                      <Webcam
                        audio={false}
                        className="w-full h-full object-cover"
                        mirrored={true}
                      />
                    </div>

                    {/* Success Checkmark */}
                    {verificationComplete && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <CheckCircle className="h-24 w-24 text-success animate-scale-in" />
                      </div>
                    )}
                  </div>

                  {/* Instructions */}
                  <Card className="p-6 bg-background/95 backdrop-blur">
                    <div className="flex items-center justify-center gap-3 mb-4">
                      {(() => {
                        const instruction = getLivenessInstruction();
                        const Icon = instruction.icon;
                        return (
                          <>
                            <Icon className={cn(
                              "h-8 w-8",
                              verificationComplete ? "text-success" : "text-primary"
                            )} />
                            <h3 className="text-xl font-semibold">{instruction.text}</h3>
                          </>
                        );
                      })()}
                    </div>
                    <p className="text-muted-foreground">
                      {getLivenessInstruction().description}
                    </p>

                    {/* Progress */}
                    <div className="mt-4">
                      <Progress value={livenessProgress} className="h-2" />
                      <p className="text-xs text-muted-foreground text-center mt-2">
                        {Math.round(livenessProgress)}% Complete
                      </p>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* Network Quality */}
            <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 backdrop-blur-sm px-3 py-2 rounded-lg">
              <div className="flex gap-1">
                <div className="w-1 h-3 bg-success rounded-full" />
                <div className="w-1 h-3 bg-success rounded-full" />
                <div className="w-1 h-3 bg-success rounded-full" />
              </div>
              <span className="text-xs text-white">Good</span>
            </div>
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

            {verificationComplete && (
              <Card className="p-4 bg-success/10 border-success/20">
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle className="h-5 w-5 text-success" />
                  <h3 className="font-semibold text-success">Verification Complete</h3>
                </div>
                <p className="text-sm text-muted-foreground">
                  Face match: {faceMatchScore}% • All checks passed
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
                      <span className="text-sm">{doc.type}</span>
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
