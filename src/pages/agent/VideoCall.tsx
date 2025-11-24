import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Camera,
  Circle,
  Square,
  CheckCircle,
  XCircle,
  AlertCircle,
  User,
  FileText,
  ClipboardList,
  Shield,
  ThumbsUp,
  ThumbsDown,
  Eye,
  MapPin,
  Clock,
  Star
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import Webcam from "react-webcam";
import { cn } from "@/lib/utils";

interface Document {
  id: string;
  type: string;
  url: string;
  status: "verified" | "pending" | "rejected";
  notes?: string;
}

const AgentVideoCall = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const webcamRef = useRef<Webcam>(null);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [selectedTab, setSelectedTab] = useState("info");
  const [decision, setDecision] = useState<"approve" | "reject" | "escalate" | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [notes, setNotes] = useState("");

  // Mock customer data
  const customerData = {
    id: "cust-001",
    name: "John Smith",
    email: "john.smith@email.com",
    phone: "+1 (555) 123-4567",
    applicationId: "KYC-2024-001",
    registrationDate: "Dec 20, 2024",
    customerType: "Individual",
    riskScore: 25,
    location: {
      latitude: "37.7749",
      longitude: "-122.4194",
      address: "123 Market St, San Francisco, CA 94102",
      accuracy: "High"
    }
  };

  // Mock documents
  const [documents, setDocuments] = useState<Document[]>([
    {
      id: "doc-1",
      type: "National ID",
      url: "/placeholder.svg",
      status: "pending"
    },
    {
      id: "doc-2",
      type: "Proof of Address",
      url: "/placeholder.svg",
      status: "pending"
    },
    {
      id: "doc-3",
      type: "Selfie",
      url: "/placeholder.svg",
      status: "pending"
    }
  ]);

  // Mock questionnaire
  const [questionnaire, setQuestionnaire] = useState([
    {
      id: "q1",
      question: "What is your date of birth?",
      answer: "January 15, 1990",
      answered: true
    },
    {
      id: "q2",
      question: "What is your current residential address?",
      answer: "123 Market St, San Francisco, CA 94102",
      answered: true
    },
    {
      id: "q3",
      question: "What is the purpose of opening this account?",
      answer: "",
      answered: false
    }
  ]);

  // Mock verification checks
  const [verificationChecks, setVerificationChecks] = useState({
    faceMatch: { status: "completed", score: 96, result: "pass" },
    livenessCheck: { status: "completed", score: 98, result: "pass" },
    documentAuthenticity: { status: "completed", score: 94, result: "pass" },
    geoLocation: { status: "completed", result: "verified" },
    watchlistScreening: { status: "completed", result: "clear" },
    pepCheck: { status: "completed", result: "clear" },
    duplicateCheck: { status: "completed", result: "no-match" }
  });

  // Call timer
  useEffect(() => {
    const interval = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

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

  const handleToggleRecording = () => {
    setIsRecording(!isRecording);
    toast({
      title: isRecording ? "Recording stopped" : "Recording started",
      description: isRecording ? "Call recording saved" : "Call is now being recorded",
    });
  };

  const handleScreenshot = () => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      toast({
        title: "Screenshot captured",
        description: "Screenshot saved to case file",
      });
    }
  };

  const handleEndCall = () => {
    if (confirm("Are you sure you want to end this call?")) {
      toast({
        title: "Call ended",
        description: `Call duration: ${formatDuration(callDuration)}`,
      });
      navigate("/agent/dashboard");
    }
  };

  const handleDocumentVerify = (docId: string, status: "verified" | "rejected") => {
    setDocuments(docs => docs.map(doc =>
      doc.id === docId ? { ...doc, status } : doc
    ));
    toast({
      title: `Document ${status}`,
      variant: status === "verified" ? "default" : "destructive"
    });
  };

  const handleSendQuestion = (questionId: string) => {
    toast({
      title: "Question sent",
      description: "Customer will see the question now"
    });
  };

  const handleSubmitDecision = () => {
    if (!decision) {
      toast({
        title: "No decision selected",
        description: "Please select approve, reject, or escalate",
        variant: "destructive"
      });
      return;
    }

    if (decision === "reject" && !rejectionReason) {
      toast({
        title: "Rejection reason required",
        description: "Please provide a reason for rejection",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Decision submitted",
      description: `Case has been ${decision}d`,
    });
    
    // Simulate saving and ending
    setTimeout(() => {
      navigate("/agent/dashboard");
    }, 2000);
  };

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* Top Bar */}
      <div className="bg-background border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Badge variant="secondary" className="bg-destructive text-destructive-foreground">
            <Circle className="h-3 w-3 mr-1 fill-current" />
            LIVE
          </Badge>
          <div>
            <p className="font-semibold">{customerData.name}</p>
            <p className="text-xs text-muted-foreground">{customerData.applicationId}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="font-mono">{formatDuration(callDuration)}</span>
          </div>
          {isRecording && (
            <Badge variant="secondary" className="bg-destructive/10 text-destructive animate-pulse">
              <Circle className="h-2 w-2 mr-1 fill-current" />
              Recording
            </Badge>
          )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Video Feed (60%) */}
        <div className="w-[60%] bg-black relative flex items-center justify-center">
          {/* Customer Video Feed */}
          <div className="w-full h-full bg-gradient-to-br from-gray-900 to-black flex items-center justify-center">
            <Webcam
              ref={webcamRef}
              audio={false}
              screenshotFormat="image/jpeg"
              className="w-full h-full object-cover"
              mirrored={true}
            />
            
            {/* Video Overlay Info */}
            <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm px-4 py-2 rounded-lg">
              <p className="text-white font-medium">{customerData.name}</p>
              <p className="text-xs text-white/70">Customer Video</p>
            </div>

            {/* Self View (PiP) */}
            <div className="absolute bottom-4 right-4 w-48 h-36 bg-gray-800 rounded-lg overflow-hidden border-2 border-white/20">
              <Webcam
                audio={false}
                className="w-full h-full object-cover"
                mirrored={false}
              />
              <div className="absolute bottom-2 left-2 text-xs text-white">Agent View</div>
            </div>

            {/* Network Quality Indicator */}
            <div className="absolute top-4 right-4 flex items-center gap-2 bg-black/50 backdrop-blur-sm px-3 py-2 rounded-lg">
              <div className="flex gap-1">
                <div className="w-1 h-3 bg-success rounded-full" />
                <div className="w-1 h-3 bg-success rounded-full" />
                <div className="w-1 h-3 bg-success rounded-full" />
              </div>
              <span className="text-xs text-white">Excellent</span>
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
              variant={isRecording ? "destructive" : "secondary"}
              className="rounded-full w-12 h-12"
              onClick={handleToggleRecording}
            >
              {isRecording ? <Square className="h-4 w-4" /> : <Circle className="h-5 w-5" />}
            </Button>

            <Button
              size="lg"
              variant="secondary"
              className="rounded-full w-12 h-12"
              onClick={handleScreenshot}
            >
              <Camera className="h-5 w-5" />
            </Button>

            <Separator orientation="vertical" className="h-8" />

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

        {/* Right Panel - Verification Panel (40%) */}
        <div className="w-[40%] border-l bg-background overflow-hidden flex flex-col">
          <Tabs value={selectedTab} onValueChange={setSelectedTab} className="flex flex-col h-full">
            <TabsList className="w-full grid grid-cols-5 rounded-none border-b">
              <TabsTrigger value="info" className="text-xs">
                <User className="h-4 w-4 mr-1" />
                Info
              </TabsTrigger>
              <TabsTrigger value="documents" className="text-xs">
                <FileText className="h-4 w-4 mr-1" />
                Docs
              </TabsTrigger>
              <TabsTrigger value="questions" className="text-xs">
                <ClipboardList className="h-4 w-4 mr-1" />
                Q&A
              </TabsTrigger>
              <TabsTrigger value="checks" className="text-xs">
                <Shield className="h-4 w-4 mr-1" />
                Checks
              </TabsTrigger>
              <TabsTrigger value="decision" className="text-xs">
                <CheckCircle className="h-4 w-4 mr-1" />
                Decision
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-y-auto">
              {/* Customer Info Tab */}
              <TabsContent value="info" className="p-4 space-y-4 m-0">
                <Card className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    Customer Details
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Name:</span>
                      <span className="font-medium">{customerData.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Email:</span>
                      <span className="font-medium">{customerData.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Phone:</span>
                      <span className="font-medium">{customerData.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Type:</span>
                      <span className="font-medium">{customerData.customerType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Registered:</span>
                      <span className="font-medium">{customerData.registrationDate}</span>
                    </div>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    Risk Assessment
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-muted-foreground">Risk Score</span>
                        <span className="font-semibold text-success">{customerData.riskScore}/100</span>
                      </div>
                      <Progress value={customerData.riskScore} className="h-2" />
                    </div>
                    <Badge variant="secondary" className="bg-success/10 text-success">
                      Low Risk Customer
                    </Badge>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    Location
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div>
                      <p className="text-muted-foreground text-xs mb-1">Address</p>
                      <p className="font-medium">{customerData.location.address}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-muted-foreground">Latitude</p>
                        <p className="font-mono">{customerData.location.latitude}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Longitude</p>
                        <p className="font-mono">{customerData.location.longitude}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-success/10 text-success text-xs">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Location Verified
                    </Badge>
                  </div>
                </Card>
              </TabsContent>

              {/* Documents Tab */}
              <TabsContent value="documents" className="p-4 space-y-3 m-0">
                {documents.map((doc) => (
                  <Card key={doc.id} className="p-4">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-20 h-20 bg-muted rounded flex items-center justify-center overflow-hidden">
                        <img src={doc.url} alt={doc.type} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-semibold text-sm">{doc.type}</p>
                          <Badge
                            variant="secondary"
                            className={cn(
                              "text-xs",
                              doc.status === "verified" && "bg-success/10 text-success",
                              doc.status === "rejected" && "bg-destructive/10 text-destructive"
                            )}
                          >
                            {doc.status}
                          </Badge>
                        </div>
                        <Button size="sm" variant="outline" className="w-full mb-2">
                          <Eye className="h-3 w-3 mr-1" />
                          View Full Size
                        </Button>
                        {doc.status === "pending" && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="flex-1 bg-success hover:bg-success/90"
                              onClick={() => handleDocumentVerify(doc.id, "verified")}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Verify
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              className="flex-1"
                              onClick={() => handleDocumentVerify(doc.id, "rejected")}
                            >
                              <XCircle className="h-3 w-3 mr-1" />
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </TabsContent>

              {/* Questionnaire Tab */}
              <TabsContent value="questions" className="p-4 space-y-3 m-0">
                {questionnaire.map((q) => (
                  <Card key={q.id} className="p-4">
                    <div className="space-y-2">
                      <p className="font-semibold text-sm">{q.question}</p>
                      {q.answered ? (
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-sm">{q.answer}</p>
                          <Badge variant="secondary" className="mt-2 bg-success/10 text-success text-xs">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Answered
                          </Badge>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => handleSendQuestion(q.id)}
                        >
                          Send Question
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
                
                <Card className="p-4">
                  <Label className="text-sm font-semibold mb-2 block">Add Custom Question</Label>
                  <Textarea
                    placeholder="Type your question here..."
                    className="mb-2"
                    rows={3}
                  />
                  <Button size="sm" className="w-full bg-primary">
                    Send to Customer
                  </Button>
                </Card>
              </TabsContent>

              {/* Verification Checks Tab */}
              <TabsContent value="checks" className="p-4 space-y-3 m-0">
                <Card className="p-4">
                  <h3 className="font-semibold mb-3">AI Verification</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">Face Match</p>
                        <p className="text-xs text-muted-foreground">ID vs Live Video</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-success">
                          {verificationChecks.faceMatch.score}%
                        </p>
                        <Badge variant="secondary" className="bg-success/10 text-success text-xs">
                          Pass
                        </Badge>
                      </div>
                    </div>

                    <Separator />

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">Liveness Check</p>
                        <p className="text-xs text-muted-foreground">Real person detected</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-success">
                          {verificationChecks.livenessCheck.score}%
                        </p>
                        <Badge variant="secondary" className="bg-success/10 text-success text-xs">
                          Pass
                        </Badge>
                      </div>
                    </div>

                    <Separator />

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">Document Authenticity</p>
                        <p className="text-xs text-muted-foreground">No tampering detected</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-success">
                          {verificationChecks.documentAuthenticity.score}%
                        </p>
                        <Badge variant="secondary" className="bg-success/10 text-success text-xs">
                          Pass
                        </Badge>
                      </div>
                    </div>
                  </div>
                </Card>

                <Card className="p-4">
                  <h3 className="font-semibold mb-3">Compliance Checks</h3>
                  <div className="space-y-2 text-sm">
                    {[
                      { label: "Watchlist Screening", value: "Clear" },
                      { label: "PEP Check", value: "Clear" },
                      { label: "Duplicate Check", value: "No Match" },
                      { label: "Geo-Location", value: "Verified" }
                    ].map((check, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <span className="text-muted-foreground">{check.label}</span>
                        <Badge variant="secondary" className="bg-success/10 text-success text-xs">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          {check.value}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              </TabsContent>

              {/* Decision Tab */}
              <TabsContent value="decision" className="p-4 space-y-4 m-0">
                <Card className="p-4">
                  <h3 className="font-semibold mb-4">Verification Decision</h3>
                  
                  <RadioGroup value={decision || ""} onValueChange={(value) => setDecision(value as any)}>
                    <div className="space-y-3">
                      <label className="flex items-center space-x-3 p-3 rounded-lg border-2 cursor-pointer hover:bg-muted/50 transition-colors">
                        <RadioGroupItem value="approve" id="approve" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <ThumbsUp className="h-4 w-4 text-success" />
                            <span className="font-medium">Approve</span>
                          </div>
                          <p className="text-xs text-muted-foreground">All checks passed</p>
                        </div>
                      </label>

                      <label className="flex items-center space-x-3 p-3 rounded-lg border-2 cursor-pointer hover:bg-muted/50 transition-colors">
                        <RadioGroupItem value="reject" id="reject" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <ThumbsDown className="h-4 w-4 text-destructive" />
                            <span className="font-medium">Reject</span>
                          </div>
                          <p className="text-xs text-muted-foreground">Failed verification</p>
                        </div>
                      </label>

                      <label className="flex items-center space-x-3 p-3 rounded-lg border-2 cursor-pointer hover:bg-muted/50 transition-colors">
                        <RadioGroupItem value="escalate" id="escalate" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-warning" />
                            <span className="font-medium">Escalate</span>
                          </div>
                          <p className="text-xs text-muted-foreground">Requires supervisor review</p>
                        </div>
                      </label>
                    </div>
                  </RadioGroup>

                  {decision === "reject" && (
                    <div className="mt-4">
                      <Label className="text-sm">Rejection Reason *</Label>
                      <Textarea
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Specify the reason for rejection..."
                        className="mt-2"
                        rows={3}
                      />
                    </div>
                  )}
                </Card>

                <Card className="p-4">
                  <Label className="text-sm font-semibold mb-2 block">Additional Notes</Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any additional observations or comments..."
                    rows={4}
                  />
                </Card>

                <Button
                  size="lg"
                  className="w-full bg-primary hover:bg-primary/90"
                  onClick={handleSubmitDecision}
                  disabled={!decision}
                >
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Submit Decision
                </Button>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default AgentVideoCall;
