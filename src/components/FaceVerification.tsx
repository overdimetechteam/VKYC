import React, { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle2, Eye, Smile, MoveLeft, MoveRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface FaceVerificationProps {
  videoStream: MediaStream | null;
  documentImageUrl?: string;
  onVerificationComplete?: (result: { livenessScore: number; matchScore: number; passed: boolean }) => void;
}

export const FaceVerification: React.FC<FaceVerificationProps> = ({
  videoStream,
  documentImageUrl,
  onVerificationComplete
}) => {
  const { toast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [livenessScore, setLivenessScore] = useState(0);
  const [matchScore, setMatchScore] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState<'idle' | 'checking' | 'passed' | 'failed'>('idle');

  const steps = [
    { icon: Eye, text: 'Look at the camera', duration: 2000 },
    { icon: Smile, text: 'Smile naturally', duration: 2000 },
    { icon: MoveLeft, text: 'Turn head left', duration: 2000 },
    { icon: MoveRight, text: 'Turn head right', duration: 2000 },
  ];

  const captureFrame = (): Promise<string | null> => {
    if (!videoStream || !canvasRef.current) return Promise.resolve(null);

    const video = document.createElement('video');
    video.srcObject = videoStream;
    video.play();

    return new Promise((resolve) => {
      video.onloadedmetadata = () => {
        const canvas = canvasRef.current!;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(video, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
    });
  };

  const performLivenessCheck = async (imageData: string) => {
    const { data, error } = await supabase.functions.invoke('face-verification', {
      body: {
        liveImage: imageData,
        checkType: 'liveness'
      }
    });

    if (error) throw error;
    return data;
  };

  const performFaceMatch = async (liveImage: string, docImage: string) => {
    const { data, error } = await supabase.functions.invoke('face-verification', {
      body: {
        liveImage,
        documentImage: docImage,
        checkType: 'match'
      }
    });

    if (error) throw error;
    return data;
  };

  useEffect(() => {
    if (!videoStream || status !== 'idle') return;

    let timeoutId: NodeJS.Timeout;
    let currentStepIndex = 0;

    const runVerification = async () => {
      if (currentStepIndex >= steps.length) {
        setIsProcessing(true);
        setStatus('checking');

        try {
          // Capture final frame
          const frame = await captureFrame();
          if (!frame) throw new Error('Failed to capture frame');

          // Perform liveness check
          const livenessResult = await performLivenessCheck(frame);
          const liveness = Math.round(livenessResult.confidence);
          setLivenessScore(liveness);

          // Perform face match if document image provided
          let match = 0;
          if (documentImageUrl) {
            const matchResult = await performFaceMatch(frame, documentImageUrl);
            match = Math.round(matchResult.matchPercentage);
            setMatchScore(match);
          }

          // Determine pass/fail
          const passed = liveness >= 70 && (!documentImageUrl || match >= 75);
          setStatus(passed ? 'passed' : 'failed');

          if (onVerificationComplete) {
            onVerificationComplete({
              livenessScore: liveness,
              matchScore: match,
              passed
            });
          }

          toast({
            title: passed ? 'Verification Passed' : 'Verification Failed',
            description: passed 
              ? 'Face verification completed successfully'
              : 'Verification failed. Please try again.',
            variant: passed ? 'default' : 'destructive',
          });
        } catch (error) {
          console.error('Verification error:', error);
          setStatus('failed');
          toast({
            title: 'Verification Error',
            description: 'Failed to complete face verification',
            variant: 'destructive',
          });
        } finally {
          setIsProcessing(false);
        }
        return;
      }

      setCurrentStep(currentStepIndex);
      timeoutId = setTimeout(() => {
        currentStepIndex++;
        runVerification();
      }, steps[currentStepIndex].duration);
    };

    runVerification();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [videoStream, documentImageUrl, status]);

  const CurrentIcon = steps[currentStep]?.icon || Eye;
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <Card className="absolute top-4 right-4 p-4 bg-background/95 backdrop-blur-sm border-border w-80">
      <canvas ref={canvasRef} className="hidden" />
      
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Face Verification</h3>
          {status === 'passed' && (
            <Badge variant="default" className="bg-green-500">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Verified
            </Badge>
          )}
          {status === 'failed' && (
            <Badge variant="destructive">
              <AlertCircle className="w-3 h-3 mr-1" />
              Failed
            </Badge>
          )}
          {status === 'checking' && (
            <Badge variant="secondary">Processing...</Badge>
          )}
        </div>

        {status === 'idle' && (
          <>
            <div className="flex flex-col items-center space-y-3 py-4">
              <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
                <CurrentIcon className="w-8 h-8 text-primary animate-pulse" />
              </div>
              <p className="text-sm font-medium text-foreground text-center">
                {steps[currentStep]?.text}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Progress</span>
                <span>{currentStep + 1} / {steps.length}</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </>
        )}

        {(status === 'checking' || status === 'passed' || status === 'failed') && (
          <div className="space-y-3">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Liveness Score</span>
                <span className="font-semibold text-foreground">{livenessScore}%</span>
              </div>
              <Progress value={livenessScore} className="h-2" />
            </div>

            {documentImageUrl && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Face Match</span>
                  <span className="font-semibold text-foreground">{matchScore}%</span>
                </div>
                <Progress value={matchScore} className="h-2" />
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};
